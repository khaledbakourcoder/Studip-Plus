/**
 * Erfundenes Stud.IP für Demo und Tests. Erfüllt IStudIP ohne Netz und ohne echte Personen.
 *
 * Die Welt ändert sich beim zweiten Sync: eine neue Datei, eine geänderte Datei, eine neue
 * Ankündigung, eine neue Nachricht und eine neue Abgabe. So lassen sich US-05, US-11 und
 * US-12 ausprobieren.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { AnmeldungFehlgeschlagen } from "../domaene/fehler";
import { DateiStatus } from "../domaene/modelle";
import type { Ankuendigung, Datei, Kurs, Lehrende, Nachricht, Ordner, Person, Semester, Termin } from "../domaene/modelle";
import type { IStudIP, StudIPFabrik } from "../domaene/schnittstellen";
import { pdfAusSeiten, pptxAusFolien } from "./dokumente";

export const DEMO_BENUTZER = "demo";
export const DEMO_PASSWORT = "demo";
const PDF = "application/pdf";
const PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";
const TAG = 86_400_000;

export const PERSONEN: Record<string, string> = {
  "p-jansen": "Prof. Dr. Jansen",
  "p-petersen": "Mira Petersen",
  "p-berg": "Prof. Dr. Berg",
  "p-krause": "Prof. Dr. Krause",
  "p-weber": "Prof. Dr. Weber",
  "p-lund": "Prof. Dr. Lund",
  "p-koord": "Studiengangskoordination",
  "p-it": "Hochschul-IT",
};

/** Inhalt der Demo-PDFs: Seiten mit Zeilen. Eine leere Seite verhält sich wie ein Scan. */
export const SEITEN: Record<string, string[][]> = {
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
    ["Labor 4: Routing im Labornetz", "Konfigurieren Sie zwei Router mit statischen Routen.", "Prüfen Sie die Erreichbarkeit mit ping und traceroute."],
  ],
  "Skript Analysis.pdf": [
    ["Kapitel 1: Folgen und Grenzwerte", "Eine Folge konvergiert, wenn ihre Glieder sich einem Grenzwert beliebig annähern."],
    ["Kapitel 2: Ableitungen", "Die Ableitung beschreibt die momentane Änderungsrate einer Funktion.",
      "Produktregel: (f·g)' = f'·g + f·g'. Kettenregel: (f(g(x)))' = f'(g(x))·g'(x)."],
  ],
  "Übungsblatt 3.pdf": [["Übungsblatt 3: Grenzwerte", "Bestimmen Sie die Grenzwerte der Folgen a_n = (2n+1)/n und b_n = 1/n^2."]],
  "Übungsblatt 4.pdf": [["Übungsblatt 4: Ableitungen", "Leiten Sie f(x) = x^2·sin(x) mit der Produktregel ab.", "Leiten Sie g(x) = e^(3x) mit der Kettenregel ab."]],
  "SE-05 Entwurf.pdf": [
    ["Entwurf: Prinzipien", "Modularität, Kapselung und lose Kopplung erleichtern Änderungen."],
    ["Datenmodell", "Normalisierung vermeidet Redundanz im Datenmodell. Details dazu im Modul Datenbanken."],
  ],
  "SE-06 Architektur.pdf": [
    ["Softwarearchitektur", "Eine Schichtenarchitektur trennt Präsentation, Anwendung und Datenhaltung.",
      "Architekturentscheidungen werden als Architecture Decision Records (ADR) festgehalten."],
  ],
  "Abgabe Blatt 4.pdf": [["Abgabe einer anderen Person"]],
};

export const FOLIEN: Record<string, { titel: string; punkte: string[] }[]> = {
  "DB-03 Relationales Modell.pptx": [
    { titel: "Relationales Modell", punkte: ["Eine Relation ist eine Tabelle mit Attributen und Tupeln.", "Jede Relation hat einen Primärschlüssel."] },
    { titel: "Funktionale Abhängigkeiten", punkte: ["A → B: Der Wert von A bestimmt den Wert von B eindeutig."] },
    {
      titel: "Normalformen",
      punkte: ["1NF: atomare Werte.", "2NF: keine partielle Abhängigkeit vom Schlüssel.",
        "3NF: keine transitive Abhängigkeit eines Nichtschlüsselattributs vom Schlüssel.", "BCNF: jede Determinante ist ein Schlüsselkandidat."],
    },
  ],
  "WM-04 React.pptx": [
    { titel: "React: Komponenten", punkte: ["Komponenten sind Funktionen, die aus Props eine Oberfläche erzeugen."] },
    { titel: "State und Hooks", punkte: ["useState speichert Zustand, useEffect führt Seiteneffekte aus."] },
  ],
};

export const TEXTE: Record<string, string> = {
  "Projektregeln.txt":
    "Projektregeln Software Engineering\n\nArbeitet in Teams zu viert. Jede Woche gibt es ein kurzes Statustreffen.\n" +
    "Die Abgabe besteht aus Anforderungen, Architektur mit ADRs, Code und Tests.",
};

interface DemoDatei {
  id: string;
  ordnerId: string;
  name: string;
  mime: string;
  alterTage: number;
  /** nur für Dateien ohne Inhalt, z. B. Videos */
  groesse?: number;
  /** ursprünglicher Name, wenn die Datei „in Stud.IP umbenannt“ wurde */
  inhaltName?: string;
}

interface DemoKurs {
  id: string;
  titel: string;
  nummer: string;
  lehrende: Lehrende[];
  ordner: Ordner[];
  dateien: DemoDatei[];
  /** Tage ab heute für die wöchentliche Veranstaltung */
  versatz: number;
  stunde: number;
  minute: number;
  raum: string;
  art: string;
  gruppe: string | null;
}

/** Gemeinsamer Zustand aller Demo-Clients; `runde` zählt die Syncs. */
export class DemoWelt {
  runde = 0;
  /** Datei-IDs, die „in Stud.IP gelöscht“ wurden */
  readonly entfernt = new Set<string>();
  /** Datei-ID → neuer Name, „in Stud.IP umbenannt“ (US-06 AK2) */
  readonly umbenannt = new Map<string, string>();
  private readonly inhalte = new Map<string, Promise<Uint8Array>>();
  /** feste Zeitstempel, sonst wäre jede Datei bei jedem Sync „geändert“ */
  private readonly basis: Date;

  constructor(
    readonly uhr: () => Date = () => new Date(),
    readonly mitAenderungen = true,
  ) {
    const jetzt = uhr();
    this.basis = new Date(Math.floor(jetzt.getTime() / 1000) * 1000);
  }

  get zweiteRunde(): boolean {
    return this.mitAenderungen && this.runde >= 2;
  }

  inhalt(name: string): Promise<Uint8Array> {
    if (!this.inhalte.has(name)) {
      if (name in SEITEN) this.inhalte.set(name, Promise.resolve(pdfAusSeiten(SEITEN[name])));
      else if (name in FOLIEN) this.inhalte.set(name, pptxAusFolien(FOLIEN[name]));
      else this.inhalte.set(name, Promise.resolve(new TextEncoder().encode(TEXTE[name] ?? "")));
    }
    return this.inhalte.get(name)!;
  }

  chdate(datei: DemoDatei): Date {
    if (datei.id === "f-cn06" && this.zweiteRunde) return new Date(this.basis.getTime() + 5 * 60_000); // im 2. Sync geändert
    return new Date(this.basis.getTime() - datei.alterTage * TAG);
  }

  kurse(): DemoKurs[] {
    const ordner = (kurs: string, ...namen: [string, string, string][]): Ordner[] => [
      { id: `${kurs}-root`, kursId: kurs, name: "Hauptordner", typ: "RootFolder", elternId: null, lesbar: true, dateiAnzahl: null },
      ...namen.map(([id, name, typ]) => ({ id, kursId: kurs, name, typ, elternId: `${kurs}-root`, lesbar: true, dateiAnzahl: null })),
    ];
    const kurs = (k: Omit<DemoKurs, "ordner" | "dateien">, o: Ordner[], d: DemoDatei[]): DemoKurs => ({ ...k, ordner: o, dateien: d });
    const db = kurs(
      { id: "k-db", titel: "Datenbanken", nummer: "452520", lehrende: [{ personId: "p-jansen", rolle: "dozent" }, { personId: "p-petersen", rolle: "tutor" }],
        versatz: 0, stunde: 10, minute: 0, raum: "A 2.03", art: "Vorlesung", gruppe: null },
      ordner("k-db", ["db-vl", "Vorlesungsfolien", "StandardFolder"], ["db-ueb", "Übungsblätter", "StandardFolder"],
        ["db-lab", "Labor", "StandardFolder"], ["db-abg", "Abgaben", "HomeworkFolder"]),
      [
        { id: "f-db01", ordnerId: "db-vl", name: "DB-01 Einführung.pdf", mime: PDF, alterTage: 42 },
        { id: "f-db02", ordnerId: "db-vl", name: "DB-02 ER-Modell.pdf", mime: PDF, alterTage: 28 },
        { id: "f-db03", ordnerId: "db-vl", name: "DB-03 Relationales Modell.pptx", mime: PPTX, alterTage: 14 },
        { id: "f-b4", ordnerId: "db-ueb", name: "Blatt 4 – ER-Modell.pdf", mime: PDF, alterTage: 8 },
        { id: "f-b5", ordnerId: "db-ueb", name: "Blatt 5 – Normalformen.pdf", mime: PDF, alterTage: 1 },
        { id: "f-lab3", ordnerId: "db-lab", name: "Labor 3 – SQL-Abfragen.pdf", mime: PDF, alterTage: 13 },
        { id: "f-scan", ordnerId: "db-lab", name: "Labor 4 – Anleitung (Scan).pdf", mime: PDF, alterTage: 9 },
        { id: "f-abgabe", ordnerId: "db-abg", name: "Abgabe Blatt 4.pdf", mime: PDF, alterTage: 3 },
      ],
    );
    const cn = kurs(
      { id: "k-cn", titel: "Computernetze", nummer: "452530", lehrende: [{ personId: "p-berg", rolle: "dozent" }],
        versatz: 0, stunde: 14, minute: 0, raum: "D311", art: "Labor", gruppe: "Gruppe B" },
      ordner("k-cn", ["cn-vl", "Vorlesungsfolien", "StandardFolder"], ["cn-lab", "Labor", "StandardFolder"], ["cn-vid", "Videos", "StandardFolder"]),
      [
        { id: "f-cn05", ordnerId: "cn-vl", name: "CN-05 Adressierung.pdf", mime: PDF, alterTage: 9 },
        { id: "f-cn06", ordnerId: "cn-vl", name: "CN-06 Routing.pdf", mime: PDF, alterTage: 6 },
        { id: "f-wire", ordnerId: "cn-lab", name: "Labor 3 – Wireshark.pdf", mime: PDF, alterTage: 7 },
        { id: "f-cnlab4", ordnerId: "cn-lab", name: "Labor 4 – Anleitung.pdf", mime: PDF, alterTage: 0.1 },
        { id: "f-video", ordnerId: "cn-vid", name: "Aufzeichnung 05.mp4", mime: "video/mp4", alterTage: 6, groesse: 412 * 1024 * 1024 },
      ],
    );
    const m2 = kurs(
      { id: "k-m2", titel: "Mathematik 2", nummer: "452410", lehrende: [{ personId: "p-krause", rolle: "dozent" }],
        versatz: 0, stunde: 8, minute: 15, raum: "H 1", art: "Vorlesung", gruppe: null },
      ordner("k-m2", ["m2-skript", "Skript", "StandardFolder"], ["m2-ueb", "Übungen", "StandardFolder"]),
      [
        { id: "f-skript", ordnerId: "m2-skript", name: "Skript Analysis.pdf", mime: PDF, alterTage: 42 },
        { id: "f-m2u3", ordnerId: "m2-ueb", name: "Übungsblatt 3.pdf", mime: PDF, alterTage: 9 },
        { id: "f-m2u4", ordnerId: "m2-ueb", name: "Übungsblatt 4.pdf", mime: PDF, alterTage: 2 },
      ],
    );
    const se = kurs(
      { id: "k-se", titel: "Software Engineering", nummer: "452600", lehrende: [{ personId: "p-weber", rolle: "dozent" }],
        versatz: 1, stunde: 10, minute: 0, raum: "C 105", art: "Vorlesung", gruppe: null },
      ordner("k-se", ["se-folien", "Folien", "StandardFolder"], ["se-projekt", "Projekt", "StandardFolder"]),
      [
        { id: "f-se05", ordnerId: "se-folien", name: "SE-05 Entwurf.pdf", mime: PDF, alterTage: 10 },
        { id: "f-se06", ordnerId: "se-folien", name: "SE-06 Architektur.pdf", mime: PDF, alterTage: 3 },
        { id: "f-regeln", ordnerId: "se-projekt", name: "Projektregeln.txt", mime: "text/plain", alterTage: 42 },
      ],
    );
    const wm = kurs(
      { id: "k-wm", titel: "Web-/Mobile-Technologien", nummer: "452650", lehrende: [{ personId: "p-lund", rolle: "dozent" }],
        versatz: 5, stunde: 12, minute: 0, raum: "B 1.12", art: "Vorlesung", gruppe: null },
      ordner("k-wm", ["wm-folien", "Folien", "StandardFolder"], ["wm-mat", "Material", "StandardFolder"]),
      [
        { id: "f-wm04", ordnerId: "wm-folien", name: "WM-04 React.pptx", mime: PPTX, alterTage: 13 },
        { id: "f-zip", ordnerId: "wm-mat", name: "Beispielprojekt.zip", mime: "application/zip", alterTage: 13, groesse: 14 * 1024 * 1024 },
      ],
    );
    if (this.zweiteRunde) db.dateien.push({ id: "f-b6", ordnerId: "db-ueb", name: "Blatt 6 – Transaktionen.pdf", mime: PDF, alterTage: 0.05 });
    const kurse = [db, cn, m2, se, wm];
    for (const k of kurse) {
      k.dateien = k.dateien
        .filter((d) => !this.entfernt.has(d.id))
        .map((d) => (this.umbenannt.has(d.id) ? { ...d, name: this.umbenannt.get(d.id)!, inhaltName: d.name } : d));
    }
    return kurse;
  }
}

/** Erfüllt IStudIP mit der Demo-Welt. Zählt Downloads für Tests (US-05). */
export class DemoStudIP implements IStudIP {
  readonly heruntergeladen: string[] = [];

  constructor(private readonly welt: DemoWelt) {}

  private kurs(kursId: string) {
    return this.welt.kurse().find((k) => k.id === kursId);
  }

  private async dateiInhalt(d: DemoDatei): Promise<Uint8Array> {
    if (d.groesse !== undefined) return new Uint8Array();
    if (d.id === "f-cn06" && this.welt.zweiteRunde) {
      return pdfAusSeiten([...SEITEN["CN-06 Routing.pdf"], ["Nachtrag: Distanzvektor- und Link-State-Verfahren im Vergleich."]]);
    }
    return this.welt.inhalt(d.inhaltName ?? d.name);
  }

  async nutzer(): Promise<Person> {
    return { id: "me", name: "Alex Beispiel" };
  }

  async semester(): Promise<Semester[]> {
    this.welt.runde += 1; // ein Aufruf je Sync
    const jetzt = this.welt.uhr().getTime();
    return [
      { id: "s-alt", titel: "SoSe 2026", beginn: new Date(jetzt - 240 * TAG), ende: new Date(jetzt - 61 * TAG), istAktuell: false },
      { id: "s-aktuell", titel: "WiSe 2026/27", beginn: new Date(jetzt - 60 * TAG), ende: new Date(jetzt + 120 * TAG), istAktuell: true },
    ];
  }

  async kurse(): Promise<Kurs[]> {
    const kurse: Kurs[] = this.welt.kurse().map((k) => ({
      id: k.id,
      titel: k.titel,
      nummer: k.nummer,
      dateibereichAktiv: true,
      startSemesterId: "s-aktuell",
      endSemesterId: null,
    }));
    // altes Semester und ein Kurs ohne Dateibereich (US-04 AK1, AK3)
    kurse.push({ id: "k-alt", titel: "Programmierung 1", nummer: "451100", dateibereichAktiv: true, startSemesterId: "s-alt", endSemesterId: "s-alt" });
    kurse.push({ id: "k-info", titel: "Studiengangsinfo Wirtschaftsinformatik", nummer: null, dateibereichAktiv: false, startSemesterId: "s-aktuell", endSemesterId: null });
    return kurse;
  }

  async ordner(kursId: string): Promise<Ordner[]> {
    const kurs = this.kurs(kursId);
    if (!kurs) return [];
    return kurs.ordner.map((o) => ({ ...o, dateiAnzahl: kurs.dateien.filter((d) => d.ordnerId === o.id).length }));
  }

  async dateien(ordnerId: string): Promise<Datei[]> {
    const ergebnis: Datei[] = [];
    for (const kurs of this.welt.kurse()) {
      for (const d of kurs.dateien.filter((x) => x.ordnerId === ordnerId)) {
        const inhalt = await this.dateiInhalt(d);
        ergebnis.push({
          id: d.id,
          ordnerId,
          dateiId: `file-${d.id}-${inhalt.length}`,
          name: d.name,
          chdate: this.welt.chdate(d),
          groesse: d.groesse ?? inhalt.length,
          mimeTyp: d.mime,
          nutzungsbedingung: null,
          herunterladbar: true,
          status: DateiStatus.NEU,
          grund: null,
          lokalerPfad: null,
          markdownPfad: null,
          inhaltHash: null,
          gelesenAm: null,
        });
      }
    }
    return ergebnis;
  }

  async herunterladen(dateiRefId: string): Promise<Uint8Array> {
    this.heruntergeladen.push(dateiRefId);
    for (const kurs of this.welt.kurse()) {
      const d = kurs.dateien.find((x) => x.id === dateiRefId);
      if (d) return this.dateiInhalt(d);
    }
    throw new Error(`Unbekannte Datei ${dateiRefId}`);
  }

  async termine(kursId: string): Promise<Termin[]> {
    const kurs = this.kurs(kursId);
    if (!kurs) return [];
    const jetzt = this.welt.uhr();
    const termine: Termin[] = [];
    for (let woche = -6; woche <= 8; woche += 1) {
      const beginn = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + kurs.versatz + 7 * woche, kurs.stunde, kurs.minute);
      termine.push({
        id: `${kursId}-t${woche}`,
        kursId,
        beginn,
        ende: new Date(beginn.getTime() + 90 * 60_000),
        titel: kurs.titel,
        art: kurs.art,
        raum: kurs.raum,
        gruppe: kurs.gruppe,
        faelltAus: kursId === "k-cn" && woche === 1,
      });
    }
    // Abgabetermine; daraus werden Fristen „aus Stud.IP“ (US-12)
    const abgabe = (id: string, titel: string, tage: number, stunde: number): Termin => {
      const beginn = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + tage, stunde, 0);
      return { id, kursId, beginn, ende: null, titel, art: "Abgabe", raum: null, gruppe: null, faelltAus: false };
    };
    if (kursId === "k-db") {
      termine.push(abgabe("k-db-abgabe5", "Abgabe Übungsblatt 5", 3, 12));
      termine.push(abgabe("k-db-abgabe4", "Abgabe Übungsblatt 4", -4, 12)); // abgelaufen (US-12 AK6)
      if (this.welt.zweiteRunde) termine.push(abgabe("k-db-abgabe6", "Abgabe Übungsblatt 6", 10, 12));
    }
    if (kursId === "k-se") termine.push(abgabe("k-se-meilenstein", "Abgabe Projekt-Meilenstein v0.9", 9, 23));
    return termine;
  }

  async ankuendigungen(kursId: string): Promise<Ankuendigung[]> {
    const jetzt = this.welt.uhr().getTime();
    const a = (id: string, titel: string, inhalt: string, tage: number): Ankuendigung => ({
      id, kursId, titel, inhalt, veroeffentlicht: new Date(jetzt - tage * TAG), gelesenAm: null,
    });
    const alle: Record<string, Ankuendigung[]> = {
      "k-db": [a("a-raum", "Raumänderung am Donnerstag", "Die Vorlesung am Donnerstag findet ausnahmsweise in Raum B 1.12 statt.", 2)],
      "k-se": [a("a-gast", "Gastvortrag nächste Woche", "Nächste Woche spricht ein Gast aus der Praxis über Architektur-Reviews.", 3)],
    };
    if (this.welt.zweiteRunde) {
      alle["k-m2"] = [a("a-tutorium", "Zusatztutorium Analysis", "Ab nächster Woche gibt es donnerstags ein Zusatztutorium zu Ableitungen.", 0.02)];
    }
    return alle[kursId] ?? [];
  }

  async nachrichten(_nutzerId: string, seit: Date): Promise<Nachricht[]> {
    const jetzt = this.welt.uhr().getTime();
    const n = (id: string, absender: string, betreff: string, inhalt: string, tage: number, gelesen = false): Nachricht => ({
      id, betreff, inhalt, gesendet: new Date(jetzt - tage * TAG), absenderId: absender, absenderName: PERSONEN[absender],
      inStudipGelesen: gelesen, gelesenAm: null,
    });
    const nachrichten = [
      n("m-blatt5", "p-jansen", "Hinweis zu Blatt 5, Aufgabe 2",
        "Liebe Studierende,\nzerlegt in Aufgabe 2 bitte nur die Relation Bestellung. Die Relation Kunde ist bereits in dritter Normalform.\nViele Grüße\nJ. Jansen", 1),
      n("m-folien", "p-jansen", "Folien zum relationalen Modell aktualisiert", "In DB-03 ist die Folie zu Normalformen korrigiert.", 14, true),
      n("m-pruefung", "p-koord", "Prüfungsanmeldung läuft",
        "Liebe Studierende,\ndie Anmeldung zu den Prüfungen des Wintersemesters ist noch zwei Wochen im Prüfungsportal möglich.", 2),
      n("m-wartung", "p-it", "Wartung von Stud.IP am Samstag", "Stud.IP ist am Samstag von 8 bis 12 Uhr nicht erreichbar.", 5, true),
      n("m-teams", "p-weber", "Teams für das Projekt", "Bitte tragt eure Projektteams bis Freitag in die Liste ein.", 3),
      n("m-alt", "p-koord", "Willkommen im Sommersemester", "Diese Nachricht ist aus dem letzten Semester.", 90, true),
    ];
    if (this.welt.zweiteRunde) nachrichten.push(n("m-labor", "p-berg", "Labor 4 verschoben", "Das Labor 4 findet erst nächste Woche statt.", 0.02));
    return nachrichten.filter((m) => m.gesendet.getTime() >= seit.getTime());
  }

  async lehrende(kursId: string): Promise<Lehrende[]> {
    return [...(this.kurs(kursId)?.lehrende ?? [])];
  }

  async person(personId: string): Promise<Person | null> {
    return { id: personId, name: PERSONEN[personId] ?? null };
  }
}

/** Wie die echte Fabrik: Benutzer und Passwort rein, Client raus. Zugang: demo / demo. */
export function demoFabrik(welt: DemoWelt): StudIPFabrik {
  return (benutzer, passwort) => {
    if (!benutzer || passwort !== DEMO_PASSWORT) throw new AnmeldungFehlgeschlagen();
    return new DemoStudIP(welt);
  };
}
