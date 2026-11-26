"""Erfundenes Stud.IP für Demo und Tests. Erfüllt IStudIP, ohne Netz und ohne echte Personen.

Die Welt ändert sich beim zweiten Sync: eine neue Datei, eine geänderte Datei, eine neue
Ankündigung und eine neue Nachricht. So lassen sich US-05 und US-11 ausprobieren.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import date, datetime, time, timedelta, timezone, tzinfo
from typing import Callable

from studip_tutor.demo.dokumente import pdf_aus_seiten, pptx_aus_folien
from studip_tutor.domaene.modelle import Ankuendigung, Datei, Kurs, Nachricht, Ordner, Person, Semester, Termin, jetzt_utc
from studip_tutor.infrastruktur.studip_client import AnmeldungFehlgeschlagen

DEMO_PASSWORT = "demo"
PDF = "application/pdf"
PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation"

PERSONEN = {
    "p-jansen": "Prof. Dr. Jansen",
    "p-petersen": "Mira Petersen",
    "p-berg": "Prof. Dr. Berg",
    "p-krause": "Prof. Dr. Krause",
    "p-weber": "Prof. Dr. Weber",
    "p-lund": "Prof. Dr. Lund",
    "p-koord": "Studiengangskoordination",
    "p-it": "Hochschul-IT",
}

# Inhalt der Dateien: Seiten mit Zeilen (PDF) oder Folien mit Titel und Punkten (PPTX)
SEITEN = {
    "DB-01 Einführung.pdf": [
        ["Datenbanksysteme – Einführung", "Ein Datenbanksystem besteht aus der Datenbank und dem Datenbankmanagementsystem (DBMS).",
         "Es trennt die Daten von den Anwendungen und sichert Konsistenz, Mehrbenutzerbetrieb und Datenschutz."],
        ["Drei-Ebenen-Architektur nach ANSI/SPARC", "Externe Ebene: Sichten der Anwender.", "Konzeptionelle Ebene: logisches Gesamtschema.",
         "Interne Ebene: physische Speicherung. Die Ebenen sorgen für Datenunabhängigkeit."],
    ],
    "DB-02 ER-Modell.pdf": [
        ["Entity-Relationship-Modell (ERM) nach Chen", "Entitäten sind unterscheidbare Objekte, z. B. Kunde oder Bestellung.",
         "Beziehungen verbinden Entitäten. Kardinalitäten: 1:1, 1:n und n:m."],
        ["Schwache Entitäten und Attribute", "Eine schwache Entität ist ohne ihre übergeordnete Entität nicht eindeutig identifizierbar.",
         "Schlüsselattribute werden im ER-Diagramm unterstrichen."],
    ],
    "Blatt 4 – ER-Modell.pdf": [
        ["Übungsblatt 4: ER-Modell", "Aufgabe 1: Modellieren Sie eine Bibliothek mit Büchern, Exemplaren und Ausleihen.",
         "Aufgabe 2: Bestimmen Sie die Kardinalitäten der Beziehungen."],
    ],
    "Blatt 5 – Normalformen.pdf": [
        ["Übungsblatt 5: Normalformen", "Aufgabe 1: Prüfen Sie, ob die Relation Kunde in zweiter Normalform ist.",
         "Aufgabe 2: Bringen Sie die Relation Bestellung in die dritte Normalform (3NF).",
         "Hinweis: In 3NF hängt kein Nichtschlüsselattribut transitiv vom Primärschlüssel ab."],
        ["Aufgabe 3", "Zerlegen Sie Mitarbeiter(PersNr, Name, AbtNr, AbtName) verlustfrei.",
         "Begründen Sie, warum AbtName transitiv von PersNr abhängt."],
    ],
    "Blatt 6 – Transaktionen.pdf": [
        ["Übungsblatt 6: Transaktionen", "Aufgabe 1: Erklären Sie die ACID-Eigenschaften Atomarität, Konsistenz, Isolation und Dauerhaftigkeit.",
         "Aufgabe 2: Zeigen Sie an einem Beispiel ein Lost-Update-Problem."],
    ],
    "Labor 3 – SQL-Abfragen.pdf": [
        ["Labor 3: SQL-Abfragen", "Ein INNER JOIN liefert nur Zeilen mit passenden Werten in beiden Tabellen.",
         "Ein LEFT OUTER JOIN liefert alle Zeilen der linken Tabelle, fehlende Werte werden NULL.",
         "Mit GROUP BY und HAVING werden Gruppen gebildet und gefiltert."],
    ],
    "Labor 4 – Anleitung (Scan).pdf": [[], []],
    "CN-05 Adressierung.pdf": [
        ["IPv4-Adressierung", "Eine IPv4-Adresse hat 32 Bit. Die Subnetzmaske trennt Netzanteil und Hostanteil.",
         "Beispiel: 192.168.10.0/24 hat 254 nutzbare Hostadressen."],
        ["Subnetting", "Durch Verlängern der Maske entstehen kleinere Subnetze, z. B. vier /26-Netze aus einem /24-Netz."],
    ],
    "CN-06 Routing.pdf": [
        ["Routing", "Router leiten Pakete anhand ihrer Routingtabelle weiter. Der längste passende Präfix gewinnt.",
         "Statisches Routing wird von Hand gepflegt, dynamisches Routing nutzt Protokolle wie OSPF oder RIP."],
    ],
    "Labor 3 – Wireshark.pdf": [
        ["Labor 3: Wireshark", "Zeichnen Sie einen TCP-Verbindungsaufbau auf und markieren Sie SYN, SYN-ACK und ACK.",
         "Filtern Sie mit tcp.port == 80 auf HTTP-Verkehr."],
    ],
    "Labor 4 – Anleitung.pdf": [
        ["Labor 4: Routing im Labornetz", "Konfigurieren Sie zwei Router mit statischen Routen.",
         "Prüfen Sie die Erreichbarkeit mit ping und traceroute."],
    ],
    "Skript Analysis.pdf": [
        ["Kapitel 1: Folgen und Grenzwerte", "Eine Folge konvergiert, wenn ihre Glieder sich einem Grenzwert beliebig annähern."],
        ["Kapitel 2: Ableitungen", "Die Ableitung beschreibt die momentane Änderungsrate einer Funktion.",
         "Produktregel: (f·g)' = f'·g + f·g'. Kettenregel: (f(g(x)))' = f'(g(x))·g'(x)."],
    ],
    "Übungsblatt 3.pdf": [["Übungsblatt 3: Grenzwerte", "Bestimmen Sie die Grenzwerte der Folgen a_n = (2n+1)/n und b_n = 1/n²."]],
    "Übungsblatt 4.pdf": [["Übungsblatt 4: Ableitungen", "Leiten Sie f(x) = x²·sin(x) mit der Produktregel ab.",
                           "Leiten Sie g(x) = e^(3x) mit der Kettenregel ab."]],
    "SE-05 Entwurf.pdf": [
        ["Entwurf: Prinzipien", "Modularität, Kapselung und lose Kopplung erleichtern Änderungen."],
        ["Datenmodell", "Normalisierung vermeidet Redundanz im Datenmodell. Details dazu im Modul Datenbanken."],
    ],
    "SE-06 Architektur.pdf": [
        ["Softwarearchitektur", "Eine Schichtenarchitektur trennt Präsentation, Anwendung und Datenhaltung.",
         "Architekturentscheidungen werden als Architecture Decision Records (ADR) festgehalten."],
    ],
    "Abgabe Blatt 4.pdf": [["Abgabe einer anderen Person"]],
}
FOLIEN = {
    "DB-03 Relationales Modell.pptx": [
        ("Relationales Modell", ["Eine Relation ist eine Tabelle mit Attributen und Tupeln.", "Jede Relation hat einen Primärschlüssel."]),
        ("Funktionale Abhängigkeiten", ["A → B: Der Wert von A bestimmt den Wert von B eindeutig."]),
        ("Normalformen", ["1NF: atomare Werte.", "2NF: keine partielle Abhängigkeit vom Schlüssel.",
                          "3NF: keine transitive Abhängigkeit eines Nichtschlüsselattributs vom Schlüssel.",
                          "BCNF: jede Determinante ist ein Schlüsselkandidat."]),
    ],
    "WM-04 React.pptx": [
        ("React: Komponenten", ["Komponenten sind Funktionen, die aus Props eine Oberfläche erzeugen."]),
        ("State und Hooks", ["useState speichert Zustand, useEffect führt Seiteneffekte aus."]),
    ],
}
TEXTE = {
    "Projektregeln.txt": "Projektregeln Software Engineering\n\nArbeitet in Teams zu viert. Jede Woche gibt es ein kurzes Statustreffen.\n"
    "Die Abgabe besteht aus Anforderungen, Architektur mit ADRs, Code und Tests.",
}


@dataclass
class _DemoDatei:
    id: str
    ordner_id: str
    name: str
    mime: str
    alter_tage: float
    groesse: int | None = None  # nur für Dateien ohne Inhalt, z. B. Videos


@dataclass
class _DemoKurs:
    id: str
    titel: str
    nummer: str
    lehrende: list[tuple[str, str]]
    ordner: list[Ordner] = field(default_factory=list)
    dateien: list[_DemoDatei] = field(default_factory=list)
    wochentag_versatz: int = 0  # Tage ab heute für die wöchentliche Vorlesung
    uhrzeit: time = time(10, 0)
    raum: str = ""
    art: str = "Vorlesung"


class DemoWelt:
    """Gemeinsamer Zustand aller Demo-Clients; ``runde`` zählt die Syncs."""

    def __init__(self, uhr: Callable[[], datetime] = jetzt_utc, zeitzone: tzinfo | None = None, mit_aenderungen: bool = True):
        self.uhr = uhr
        self.zeitzone = zeitzone or datetime.now().astimezone().tzinfo
        self.mit_aenderungen = mit_aenderungen
        self.runde = 0
        self.entfernt: set[str] = set()  # Datei-IDs, die „in Stud.IP gelöscht“ wurden
        self.zusaetzlich: dict[str, list[_DemoDatei]] = {}  # Kurs-ID → weitere Dateien
        self._inhalte: dict[str, bytes] = {}
        self._basis = uhr().replace(microsecond=0)  # feste Zeitstempel, sonst wäre jede Datei bei jedem Sync „geändert“

    def inhalt(self, name: str) -> bytes:
        if name not in self._inhalte:
            if name in SEITEN:
                self._inhalte[name] = pdf_aus_seiten(SEITEN[name])
            elif name in FOLIEN:
                self._inhalte[name] = pptx_aus_folien(FOLIEN[name])
            else:
                self._inhalte[name] = TEXTE[name].encode("utf-8")
        return self._inhalte[name]

    def kurse(self) -> list[_DemoKurs]:
        def ordner(kurs: str, *namen: tuple[str, str, str]) -> list[Ordner]:
            wurzel = Ordner(f"{kurs}-root", kurs, "Hauptordner", "RootFolder", None)
            return [wurzel] + [Ordner(oid, kurs, name, typ, f"{kurs}-root") for oid, name, typ in namen]

        db = _DemoKurs("k-db", "Datenbanken", "452520", [("p-jansen", "dozent"), ("p-petersen", "tutor")],
                       wochentag_versatz=0, uhrzeit=time(10, 0), raum="A 2.03")
        db.ordner = ordner("k-db", ("db-vl", "Vorlesungsfolien", "StandardFolder"), ("db-ueb", "Übungsblätter", "StandardFolder"),
                           ("db-lab", "Labor", "StandardFolder"), ("db-abg", "Abgaben", "HomeworkFolder"))
        db.dateien = [
            _DemoDatei("f-db01", "db-vl", "DB-01 Einführung.pdf", PDF, 42),
            _DemoDatei("f-db02", "db-vl", "DB-02 ER-Modell.pdf", PDF, 28),
            _DemoDatei("f-db03", "db-vl", "DB-03 Relationales Modell.pptx", PPTX, 14),
            _DemoDatei("f-b4", "db-ueb", "Blatt 4 – ER-Modell.pdf", PDF, 8),
            _DemoDatei("f-b5", "db-ueb", "Blatt 5 – Normalformen.pdf", PDF, 1),
            _DemoDatei("f-lab3", "db-lab", "Labor 3 – SQL-Abfragen.pdf", PDF, 13),
            _DemoDatei("f-scan", "db-lab", "Labor 4 – Anleitung (Scan).pdf", PDF, 9),
            _DemoDatei("f-abgabe", "db-abg", "Abgabe Blatt 4.pdf", PDF, 3),
        ]
        cn = _DemoKurs("k-cn", "Computernetze", "452530", [("p-berg", "dozent")],
                       wochentag_versatz=0, uhrzeit=time(14, 0), raum="D311", art="Labor")
        cn.ordner = ordner("k-cn", ("cn-vl", "Vorlesungsfolien", "StandardFolder"), ("cn-lab", "Labor", "StandardFolder"),
                           ("cn-vid", "Videos", "StandardFolder"))
        cn.dateien = [
            _DemoDatei("f-cn05", "cn-vl", "CN-05 Adressierung.pdf", PDF, 9),
            _DemoDatei("f-cn06", "cn-vl", "CN-06 Routing.pdf", PDF, 6),
            _DemoDatei("f-wire", "cn-lab", "Labor 3 – Wireshark.pdf", PDF, 7),
            _DemoDatei("f-cnlab4", "cn-lab", "Labor 4 – Anleitung.pdf", PDF, 0.1),
            _DemoDatei("f-video", "cn-vid", "Aufzeichnung 05.mp4", "video/mp4", 6, groesse=412 * 1024 * 1024),
        ]
        m2 = _DemoKurs("k-m2", "Mathematik 2", "452410", [("p-krause", "dozent")],
                       wochentag_versatz=0, uhrzeit=time(8, 15), raum="H 1")
        m2.ordner = ordner("k-m2", ("m2-skript", "Skript", "StandardFolder"), ("m2-ueb", "Übungen", "StandardFolder"))
        m2.dateien = [
            _DemoDatei("f-skript", "m2-skript", "Skript Analysis.pdf", PDF, 42),
            _DemoDatei("f-m2u3", "m2-ueb", "Übungsblatt 3.pdf", PDF, 9),
            _DemoDatei("f-m2u4", "m2-ueb", "Übungsblatt 4.pdf", PDF, 2),
        ]
        se = _DemoKurs("k-se", "Software Engineering", "452600", [("p-weber", "dozent")],
                       wochentag_versatz=1, uhrzeit=time(10, 0), raum="C 105")
        se.ordner = ordner("k-se", ("se-folien", "Folien", "StandardFolder"), ("se-projekt", "Projekt", "StandardFolder"))
        se.dateien = [
            _DemoDatei("f-se05", "se-folien", "SE-05 Entwurf.pdf", PDF, 10),
            _DemoDatei("f-se06", "se-folien", "SE-06 Architektur.pdf", PDF, 3),
            _DemoDatei("f-regeln", "se-projekt", "Projektregeln.txt", "text/plain", 42),
        ]
        wm = _DemoKurs("k-wm", "Web-/Mobile-Technologien", "452650", [("p-lund", "dozent")],
                       wochentag_versatz=5, uhrzeit=time(12, 0), raum="B 1.12")
        wm.ordner = ordner("k-wm", ("wm-folien", "Folien", "StandardFolder"), ("wm-mat", "Material", "StandardFolder"))
        wm.dateien = [
            _DemoDatei("f-wm04", "wm-folien", "WM-04 React.pptx", PPTX, 13),
            _DemoDatei("f-zip", "wm-mat", "Beispielprojekt.zip", "application/zip", 13, groesse=14 * 1024 * 1024),
        ]
        if self.zweite_runde:
            db.dateien.append(_DemoDatei("f-b6", "db-ueb", "Blatt 6 – Transaktionen.pdf", PDF, 0.05))
        kurse = [db, cn, m2, se, wm]
        for kurs in kurse:
            kurs.dateien = [d for d in kurs.dateien + self.zusaetzlich.get(kurs.id, []) if d.id not in self.entfernt]
        return kurse

    @property
    def zweite_runde(self) -> bool:
        return self.mit_aenderungen and self.runde >= 2

    def chdate(self, datei: _DemoDatei) -> datetime:
        if datei.id == "f-cn06" and self.zweite_runde:
            return self._basis + timedelta(minutes=5)  # im zweiten Sync geändert
        return self._basis - timedelta(days=datei.alter_tage)


_STANDARD_WELT: DemoWelt | None = None


def standard_welt() -> DemoWelt:
    global _STANDARD_WELT
    if _STANDARD_WELT is None:
        _STANDARD_WELT = DemoWelt()
    return _STANDARD_WELT


class DemoStudIP:
    """Erfüllt IStudIP mit der Demo-Welt."""

    def __init__(self, welt: DemoWelt):
        self._welt = welt
        self.heruntergeladen: list[str] = []

    def _kurs(self, kurs_id: str) -> _DemoKurs | None:
        return next((k for k in self._welt.kurse() if k.id == kurs_id), None)

    def nutzer(self) -> Person:
        return Person("me", "Alex Beispiel")

    def semester(self) -> list[Semester]:
        self._welt.runde += 1  # ein Aufruf je Sync
        jetzt = self._welt.uhr()
        return [
            Semester("s-alt", "SoSe 2026", jetzt - timedelta(days=240), jetzt - timedelta(days=61)),
            Semester("s-aktuell", "WiSe 2026/27", jetzt - timedelta(days=60), jetzt + timedelta(days=120), ist_aktuell=True),
        ]

    def kurse(self, nutzer_id: str) -> list[Kurs]:
        kurse = [Kurs(k.id, k.titel, k.nummer, True, "s-aktuell", None) for k in self._welt.kurse()]
        kurse.append(Kurs("k-alt", "Programmierung 1", "451100", True, "s-alt", "s-alt"))  # altes Semester
        kurse.append(Kurs("k-info", "Studiengangsinfo Wirtschaftsinformatik", None, False, "s-aktuell", None))  # ohne Dateibereich
        return kurse

    def ordner(self, kurs_id: str) -> list[Ordner]:
        kurs = self._kurs(kurs_id)
        if kurs is None:
            return []
        return [
            Ordner(o.id, o.kurs_id, o.name, o.typ, o.eltern_id, True, sum(1 for d in kurs.dateien if d.ordner_id == o.id))
            for o in kurs.ordner
        ]

    def dateien(self, ordner_id: str) -> list[Datei]:
        ergebnis = []
        for kurs in self._welt.kurse():
            for d in kurs.dateien:
                if d.ordner_id != ordner_id:
                    continue
                inhalt = self._inhalt(d)
                ergebnis.append(Datei(d.id, ordner_id, f"file-{d.id}-{len(inhalt)}", d.name, self._welt.chdate(d),
                                      d.groesse or len(inhalt), d.mime))
        return ergebnis

    def _inhalt(self, d: _DemoDatei) -> bytes:
        if d.groesse is not None:
            return b""
        inhalt = self._welt.inhalt(d.name)
        if d.id == "f-cn06" and self._welt.zweite_runde:
            inhalt = pdf_aus_seiten(SEITEN["CN-06 Routing.pdf"] + [["Nachtrag: Distanzvektor- und Link-State-Verfahren im Vergleich."]])
        return inhalt

    def herunterladen(self, datei_ref_id: str) -> bytes:
        self.heruntergeladen.append(datei_ref_id)
        for kurs in self._welt.kurse():
            for d in kurs.dateien:
                if d.id == datei_ref_id:
                    return self._inhalt(d)
        raise KeyError(datei_ref_id)

    def termine(self, kurs_id: str) -> list[Termin]:
        kurs = self._kurs(kurs_id)
        if kurs is None:
            return []
        heute = self._welt.uhr().astimezone(self._welt.zeitzone).date()
        termine = []
        for woche in range(-6, 9):
            tag: date = heute + timedelta(days=kurs.wochentag_versatz + 7 * woche)
            beginn = datetime.combine(tag, kurs.uhrzeit, tzinfo=self._welt.zeitzone)
            termine.append(
                Termin(f"{kurs_id}-t{woche}", kurs_id, beginn.astimezone(timezone.utc), (beginn + timedelta(minutes=90)).astimezone(timezone.utc),
                       kurs.titel, kurs.art, kurs.raum, faellt_aus=(kurs_id == "k-cn" and woche == 1))
            )
        return termine

    def ankuendigungen(self, kurs_id: str) -> list[Ankuendigung]:
        jetzt = self._welt.uhr()
        alle = {
            "k-db": [Ankuendigung("a-raum", "k-db", "Raumänderung am 05.11.", "Die Vorlesung am 05.11. findet ausnahmsweise in Raum B 1.12 statt.",
                                  jetzt - timedelta(days=2))],
            "k-se": [Ankuendigung("a-gast", "k-se", "Gastvortrag am 12.11.", "Am 12.11. spricht ein Gast aus der Praxis über Architektur-Reviews.",
                                  jetzt - timedelta(days=3))],
        }
        if self._welt.zweite_runde:
            alle["k-m2"] = [Ankuendigung("a-tutorium", "k-m2", "Zusatztutorium Analysis", "Ab nächster Woche gibt es donnerstags ein Zusatztutorium zu Ableitungen.",
                                         jetzt - timedelta(minutes=30))]
        return alle.get(kurs_id, [])

    def nachrichten(self, nutzer_id: str, seit: datetime) -> list[Nachricht]:
        jetzt = self._welt.uhr()

        def n(nid, absender, betreff, inhalt, tage, gelesen=False):
            return Nachricht(nid, betreff, inhalt, jetzt - timedelta(days=tage), absender, PERSONEN[absender], gelesen)

        nachrichten = [
            n("m-blatt5", "p-jansen", "Hinweis zu Blatt 5, Aufgabe 2",
              "Liebe Studierende,\nzerlegt in Aufgabe 2 bitte nur die Relation Bestellung. Die Relation Kunde ist bereits in dritter Normalform.\nViele Grüße\nJ. Jansen", 1),
            n("m-folien", "p-jansen", "Folien zum relationalen Modell aktualisiert", "In DB-03 ist die Folie zu Normalformen korrigiert.", 14, gelesen=True),
            n("m-pruefung", "p-koord", "Prüfungsanmeldung bis 15.11.",
              "Liebe Studierende,\ndie Anmeldung zu den Prüfungen des Wintersemesters ist bis 15.11. im Prüfungsportal möglich.", 2),
            n("m-wartung", "p-it", "Wartung von Stud.IP am Samstag", "Stud.IP ist am Samstag von 8 bis 12 Uhr nicht erreichbar.", 5, gelesen=True),
            n("m-teams", "p-weber", "Teams für das Projekt", "Bitte tragt eure Projektteams bis Freitag in die Liste ein.", 3),
            n("m-alt", "p-koord", "Willkommen im Sommersemester", "Diese Nachricht ist aus dem letzten Semester.", 90, gelesen=True),
        ]
        if self._welt.zweite_runde:
            nachrichten.append(n("m-labor", "p-berg", "Labor 4 verschoben", "Das Labor 4 findet erst nächste Woche statt.", 0.02))
        return [m for m in nachrichten if m.gesendet >= seit]

    def lehrende(self, kurs_id: str) -> list[tuple[str, str]]:
        kurs = self._kurs(kurs_id)
        return list(kurs.lehrende) if kurs else []

    def person(self, person_id: str) -> Person | None:
        return Person(person_id, PERSONEN.get(person_id))


def demo_fabrik(welt: DemoWelt | None = None):
    """Wie die echte Fabrik: Benutzer und Passwort rein, Client raus. Passwort ist „demo“."""

    def erzeugen(benutzer: str, passwort: str) -> DemoStudIP:
        if not benutzer or passwort != DEMO_PASSWORT:
            raise AnmeldungFehlgeschlagen()
        return DemoStudIP(welt or standard_welt())

    return erzeugen
