"""Adapter für die Stud.IP-JSON:API (docs/requirements, Spike in spike-studip/).

Verbirgt Basic Auth, Paginierung über ``links.next`` und das JSON:API-Format.
Nach außen gibt es nur Fachobjekte. Der Client liest nur (GET), er schreibt nie nach Stud.IP.
"""

from __future__ import annotations

import html
import re
from datetime import datetime, timezone
from typing import Callable, Protocol
from urllib.parse import urljoin

import httpx

from studip_tutor.domaene.modelle import Ankuendigung, Datei, Kurs, Nachricht, Ordner, Person, Semester, Termin

BASIS_URL = "https://elearning.hs-flensburg.de/jsonapi.php/v1/"
LEHRENDE_RECHTE = {"dozent", "tutor"}


class AnmeldungFehlgeschlagen(Exception):
    """Stud.IP lehnt Benutzername oder Passwort ab (HTTP 401)."""


class StudIPNichtErreichbar(Exception):
    """Keine Verbindung zu Stud.IP."""


class StudIPFehler(Exception):
    def __init__(self, status: int, pfad: str):
        super().__init__(f"HTTP {status} bei {pfad}")
        self.status = status


class IStudIP(Protocol):
    def nutzer(self) -> Person: ...
    def semester(self) -> list[Semester]: ...
    def kurse(self, nutzer_id: str) -> list[Kurs]: ...
    def ordner(self, kurs_id: str) -> list[Ordner]: ...
    def dateien(self, ordner_id: str) -> list[Datei]: ...
    def herunterladen(self, datei_ref_id: str) -> bytes: ...
    def termine(self, kurs_id: str) -> list[Termin]: ...
    def ankuendigungen(self, kurs_id: str) -> list[Ankuendigung]: ...
    def nachrichten(self, nutzer_id: str, seit: datetime) -> list[Nachricht]: ...
    def lehrende(self, kurs_id: str) -> list[tuple[str, str]]: ...
    def person(self, person_id: str) -> Person | None: ...


def html_zu_text(wert: object) -> str:
    """Macht aus Stud.IP-HTML lesbaren Text. Bilder, Skripte und Links fallen weg."""
    if not wert:
        return ""
    text = re.sub(r"(?is)<(script|style)\b.*?</\1>|<!--.*?-->", "", str(wert))
    text = re.sub(r"(?i)<br\s*/?>|</(p|div|h[1-6]|tr|ul|ol)>", "\n", text)
    text = re.sub(r"(?i)<li\b[^>]*>", "\n• ", text)
    text = re.sub(r"<[^>]+>", "", text)
    text = html.unescape(text).replace("\xa0", " ")
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r" *\n *", "\n", text)
    return re.sub(r"\n{3,}", "\n\n", text).strip()


def _zeit(wert: object) -> datetime | None:
    if not wert:
        return None
    try:
        zeitpunkt = datetime.fromisoformat(str(wert))
    except ValueError:
        return None
    return zeitpunkt if zeitpunkt.tzinfo else zeitpunkt.replace(tzinfo=timezone.utc)


def _rel_id(ressource: dict, name: str) -> str | None:
    daten = (ressource.get("relationships", {}).get(name) or {}).get("data")
    return daten.get("id") if isinstance(daten, dict) else None


def _erstes(attribute: dict, *schluessel: str):
    for s in schluessel:
        if attribute.get(s) not in (None, ""):
            return attribute[s]
    return None


class StudIPClient:
    """Lese-Client für die Stud.IP-JSON:API mit Basic Auth (Entwurfsmuster Adapter)."""

    def __init__(self, benutzer: str, passwort: str, basis_url: str = BASIS_URL, transport: httpx.BaseTransport | None = None):
        self._basis_url = basis_url
        self._http = httpx.Client(
            auth=(benutzer, passwort),
            headers={"Accept": "application/vnd.api+json"},
            timeout=30.0,
            transport=transport,
            follow_redirects=True,
        )
        self.anfragen = 0

    def _get(self, pfad: str, parameter: dict | None = None) -> httpx.Response:
        # urljoin statt base_url: Stud.IP liefert links.next als Pfad ab der Wurzel
        # ("/jsonapi.php/v1/semesters?page[offset]=30"), den httpx sonst an die Basis anhängen würde.
        url = urljoin(self._basis_url, pfad)
        try:
            antwort = self._http.get(url, params=parameter)
        except httpx.TransportError as fehler:
            raise StudIPNichtErreichbar(str(fehler)) from fehler
        self.anfragen += 1
        if antwort.status_code == 401:
            raise AnmeldungFehlgeschlagen()
        if antwort.status_code >= 400:
            raise StudIPFehler(antwort.status_code, pfad.split("?")[0])
        return antwort

    def _alle(self, pfad: str, parameter: dict | None = None, max_seiten: int = 50) -> list[dict]:
        """Lädt alle Seiten einer Liste, indem es ``links.next`` folgt."""
        daten = self._get(pfad, parameter).json()
        eintraege = list(daten.get("data", []))
        seiten = 1
        while daten.get("links", {}).get("next") and seiten < max_seiten:
            daten = self._get(daten["links"]["next"]).json()
            eintraege.extend(daten.get("data", []))
            seiten += 1
        return eintraege

    # --- Konto und Semester ---------------------------------------------------------

    def nutzer(self) -> Person:
        daten = self._get("users/me").json()["data"]
        a = daten.get("attributes", {})
        return Person(daten["id"], _erstes(a, "formatted-name", "username"))

    def semester(self) -> list[Semester]:
        ergebnis = []
        for s in self._alle("semesters"):
            a = s.get("attributes", {})
            beginn, ende = _zeit(a.get("start")), _zeit(a.get("end"))
            if beginn and ende:
                ergebnis.append(Semester(s["id"], a.get("title", ""), beginn, ende, bool(a.get("is-current"))))
        return ergebnis

    def kurse(self, nutzer_id: str) -> list[Kurs]:
        ergebnis = []
        for k in self._alle(f"users/{nutzer_id}/courses"):
            a = k.get("attributes", {})
            ergebnis.append(
                Kurs(
                    id=k["id"],
                    titel=a.get("title") or "Kurs",
                    nummer=a.get("course-number") or None,
                    dateibereich_aktiv="folders" in k.get("relationships", {}),
                    start_semester_id=_rel_id(k, "start-semester"),
                    end_semester_id=_rel_id(k, "end-semester"),
                )
            )
        return ergebnis

    # --- Dateien ---------------------------------------------------------------------

    def ordner(self, kurs_id: str) -> list[Ordner]:
        ergebnis = []
        for o in self._alle(f"courses/{kurs_id}/folders"):
            a = o.get("attributes", {})
            anzahl = (o.get("relationships", {}).get("file-refs") or {}).get("meta", {}).get("count")
            ergebnis.append(
                Ordner(
                    id=o["id"],
                    kurs_id=kurs_id,
                    name=a.get("name") or "Ordner",
                    typ=a.get("folder-type") or "StandardFolder",
                    eltern_id=_rel_id(o, "parent"),
                    lesbar=a.get("is-readable", True),
                    datei_anzahl=anzahl,
                )
            )
        return ergebnis

    def dateien(self, ordner_id: str) -> list[Datei]:
        ergebnis = []
        for r in self._alle(f"folders/{ordner_id}/file-refs"):
            a = r.get("attributes", {})
            ergebnis.append(
                Datei(
                    id=r["id"],
                    ordner_id=ordner_id,
                    datei_id=_rel_id(r, "file") or r["id"],
                    name=a.get("name") or "Datei",
                    chdate=_zeit(a.get("chdate")) or datetime.now(timezone.utc),
                    groesse=int(a.get("filesize") or 0),
                    mime_typ=a.get("mime-type"),
                    nutzungsbedingung=_rel_id(r, "terms-of-use"),
                    herunterladbar=a.get("is-downloadable", True),
                )
            )
        return ergebnis

    def herunterladen(self, datei_ref_id: str) -> bytes:
        return self._get(f"file-refs/{datei_ref_id}/content").content

    # --- Termine, Ankündigungen, Nachrichten, Personen --------------------------------

    def termine(self, kurs_id: str) -> list[Termin]:
        ergebnis = []
        for t in self._alle(f"courses/{kurs_id}/events", max_seiten=10):
            a = t.get("attributes", {})
            beginn = _zeit(_erstes(a, "start", "begin", "start-date"))
            if beginn is None:
                continue
            art = _erstes(a, "categories", "category")
            ergebnis.append(
                Termin(
                    id=t["id"],
                    kurs_id=kurs_id,
                    beginn=beginn,
                    ende=_zeit(_erstes(a, "end", "end-date")),
                    titel=_erstes(a, "title", "summary"),
                    art=", ".join(map(str, art)) if isinstance(art, list) else art,
                    raum=_erstes(a, "location", "room"),
                    faellt_aus=bool(_erstes(a, "is-cancelled", "cancelled", "canceled")),
                )
            )
        return ergebnis

    def ankuendigungen(self, kurs_id: str) -> list[Ankuendigung]:
        try:
            eintraege = self._alle(f"courses/{kurs_id}/news", max_seiten=5)
        except StudIPFehler as fehler:
            if fehler.status in (403, 404):
                return []  # Ankündigungen im Kurs abgeschaltet
            raise
        ergebnis = []
        for n in eintraege:
            a = n.get("attributes", {})
            ergebnis.append(
                Ankuendigung(
                    id=n["id"],
                    kurs_id=kurs_id,
                    titel=a.get("title") or "Ankündigung",
                    inhalt=html_zu_text(_erstes(a, "content", "body")),
                    veroeffentlicht=_zeit(_erstes(a, "publication-start", "mkdate", "chdate")) or datetime.now(timezone.utc),
                )
            )
        return ergebnis

    def nachrichten(self, nutzer_id: str, seit: datetime) -> list[Nachricht]:
        """Posteingang seitenweise, bis die Nachrichten älter als ``seit`` sind."""
        parameter = {"page[limit]": 50, "include": "sender"}
        try:
            daten = self._get(f"users/{nutzer_id}/inbox", parameter).json()
        except StudIPFehler:
            parameter.pop("include")
            daten = self._get(f"users/{nutzer_id}/inbox", parameter).json()
        nachrichten: list[Nachricht] = []
        namen: dict[str, str] = {}
        seiten = 0
        while True:
            for nutzer in daten.get("included", []):
                if nutzer.get("type") == "users":
                    namen[nutzer["id"]] = _erstes(nutzer.get("attributes", {}), "formatted-name", "username")
            for m in daten.get("data", []):
                a = m.get("attributes", {})
                absender_id = _rel_id(m, "sender")
                nachrichten.append(
                    Nachricht(
                        id=m["id"],
                        betreff=a.get("subject") or "(ohne Betreff)",
                        inhalt=html_zu_text(_erstes(a, "message", "content", "body")),
                        gesendet=_zeit(_erstes(a, "mkdate", "date")) or datetime.now(timezone.utc),
                        absender_id=absender_id,
                        absender_name=namen.get(absender_id or ""),
                        in_studip_gelesen=bool(a.get("is-read")),
                    )
                )
            seiten += 1
            aelteste = min((n.gesendet for n in nachrichten), default=None)
            weiter = daten.get("links", {}).get("next")
            if not weiter or seiten >= 10 or (aelteste and aelteste < seit):
                break
            daten = self._get(weiter).json()
        return [n for n in nachrichten if n.gesendet >= seit]

    def lehrende(self, kurs_id: str) -> list[tuple[str, str]]:
        ergebnis = []
        for m in self._alle(f"courses/{kurs_id}/memberships", {"page[limit]": 100}, max_seiten=10):
            recht = m.get("attributes", {}).get("permission")
            if recht in LEHRENDE_RECHTE:
                ergebnis.append((_rel_id(m, "user") or m["id"].split("_")[-1], recht))
        return ergebnis

    def person(self, person_id: str) -> Person | None:
        try:
            daten = self._get(f"users/{person_id}").json()["data"]
        except StudIPFehler:
            return None
        return Person(person_id, _erstes(daten.get("attributes", {}), "formatted-name", "username"))


def studip_fabrik(basis_url: str = BASIS_URL) -> Callable[[str, str], IStudIP]:
    """Erzeugt für Benutzer und Passwort einen Client. Nur start.py ruft das auf."""

    def erzeugen(benutzer: str, passwort: str) -> IStudIP:
        return StudIPClient(benutzer, passwort, basis_url)

    return erzeugen
