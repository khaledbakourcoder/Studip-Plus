"""Fachklassen und Aufzählungen (siehe docs/design/01-klassendiagramm.md)."""

from __future__ import annotations

import enum
import math
from dataclasses import dataclass, field
from datetime import datetime, timezone
from pathlib import PurePath

MAX_DATEIGROESSE = 50 * 1024 * 1024  # US-04 AK4
MAX_TOKENS_ABSCHNITT = 400  # ADR-06: so groß ist ein Abschnitt im Suchindex höchstens
# Faustwert für deutschen Text: knapp 3 Zeichen je Token. Die Größe eines Abschnitts wird nur geschätzt.
ZEICHEN_PRO_TOKEN = 3

# Unterstützte Dateitypen (US-04, US-07): Endung und MIME-Typ
UNTERSTUETZTE_ENDUNGEN = {
    ".pdf": "application/pdf",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".csv": "text/csv",
    ".txt": "text/plain",
}
UNTERSTUETZTE_MIME = set(UNTERSTUETZTE_ENDUNGEN.values())


class DateiStatus(str, enum.Enum):
    NEU = "NEU"
    AKTUELL = "AKTUELL"
    GEAENDERT = "GEAENDERT"
    ENTFERNT = "ENTFERNT"
    NICHT_LESBAR = "NICHT_LESBAR"
    UEBERSPRUNGEN = "UEBERSPRUNGEN"


class QuellenTyp(str, enum.Enum):
    DATEI = "DATEI"
    ANKUENDIGUNG = "ANKUENDIGUNG"
    NACHRICHT = "NACHRICHT"


def tokens_schaetzen(text: str) -> int:
    """Schätzt Token als Zeichenzahl geteilt durch ZEICHEN_PRO_TOKEN (ADR-06, Regel 2)."""
    return max(1, math.ceil(len(text) / ZEICHEN_PRO_TOKEN))


def jetzt_utc() -> datetime:
    return datetime.now(timezone.utc)


@dataclass
class Semester:
    id: str
    titel: str
    beginn: datetime
    ende: datetime
    ist_aktuell: bool = False

    def enthaelt(self, zeitpunkt: datetime) -> bool:
        return self.beginn <= zeitpunkt <= self.ende


@dataclass
class Modul:
    id: str
    name: str


@dataclass
class Kurs:
    id: str
    titel: str
    nummer: str | None = None
    dateibereich_aktiv: bool = True
    start_semester_id: str | None = None
    end_semester_id: str | None = None  # None: unbegrenzter Kurs
    semester_id: str | None = None
    modul_id: str | None = None

    def liegt_in(self, aktuell: Semester, alle: dict[str, Semester]) -> bool:
        """Ein Kurs gehört zum aktuellen Semester, wenn dieses in seinem Zeitraum liegt."""
        start = alle.get(self.start_semester_id or "")
        if start is None or start.beginn > aktuell.beginn:
            return False
        if self.end_semester_id is None:
            return True
        ende = alle.get(self.end_semester_id)
        return ende is not None and ende.ende >= aktuell.ende


@dataclass
class Person:
    id: str
    name: str | None = None


@dataclass
class Ordner:
    id: str
    kurs_id: str
    name: str
    typ: str = "StandardFolder"
    eltern_id: str | None = None
    lesbar: bool = True
    datei_anzahl: int | None = None

    @property
    def ist_abgabeordner(self) -> bool:
        return self.typ == "HomeworkFolder"  # US-04 AK2


@dataclass
class Datei:
    id: str
    ordner_id: str
    datei_id: str
    name: str
    chdate: datetime
    groesse: int
    mime_typ: str | None = None
    nutzungsbedingung: str | None = None
    herunterladbar: bool = True
    status: DateiStatus = DateiStatus.NEU
    grund: str | None = None
    lokaler_pfad: str | None = None
    markdown_pfad: str | None = None
    inhalt_hash: str | None = None
    gelesen_am: datetime | None = None

    def hat_sich_geaendert(self, lokal: Datei) -> bool:
        """Delta-Regel (US-05 AK3): Änderungsdatum, Größe oder zugrunde liegende Datei."""
        return self.chdate != lokal.chdate or self.groesse != lokal.groesse or self.datei_id != lokal.datei_id

    def ist_unterstuetzt(self) -> bool:
        endung = PurePath(self.name).suffix.lower()
        return endung in UNTERSTUETZTE_ENDUNGEN or (self.mime_typ or "") in UNTERSTUETZTE_MIME

    def ausschlussgrund(self) -> str | None:
        """Grund, warum die Datei nicht übernommen wird (US-04 AK4), sonst None."""
        if not self.herunterladbar:
            return "nicht herunterladbar"
        if self.groesse > MAX_DATEIGROESSE:
            return "größer als 50 MB"
        if not self.ist_unterstuetzt():
            return "Dateityp nicht unterstützt"
        return None

    @property
    def ist_neu_oder_geaendert(self) -> bool:
        return self.status in (DateiStatus.NEU, DateiStatus.GEAENDERT)


@dataclass
class Termin:
    id: str
    kurs_id: str
    beginn: datetime
    ende: datetime | None = None
    titel: str | None = None
    art: str | None = None
    raum: str | None = None
    faellt_aus: bool = False

    def laeuft(self, jetzt: datetime) -> bool:
        return self.beginn <= jetzt <= (self.ende or self.beginn)


@dataclass
class Ankuendigung:
    id: str
    kurs_id: str
    titel: str
    inhalt: str
    veroeffentlicht: datetime
    gelesen_am: datetime | None = None


@dataclass
class Nachricht:
    id: str
    betreff: str
    inhalt: str
    gesendet: datetime
    absender_id: str | None = None
    absender_name: str | None = None
    in_studip_gelesen: bool = False
    gelesen_am: datetime | None = None


@dataclass
class Abschnitt:
    """Ein Textabschnitt für den Suchindex, höchstens 400 Token geschätzt (ADR-06)."""

    inhalt: str
    seite: int | None = None

    @property
    def tokens(self) -> int:
        return tokens_schaetzen(self.inhalt)


@dataclass
class Treffer:
    quelle_typ: QuellenTyp
    titel: str
    inhalt: str
    seite: int | None = None
    datum: datetime | None = None
    modul_id: str | None = None
    modul_name: str | None = None
    quelle_id: str | None = None

    def quelle_beschreiben(self) -> str:
        """Quellenangabe nach NFR-04: Datei mit Seite, sonst Titel mit Datum."""
        teile = []
        if self.modul_name:
            teile.append(self.modul_name)
        if self.quelle_typ is QuellenTyp.DATEI:
            einheit = "Folie" if self.titel.lower().endswith(".pptx") else "Seite"
            teile.append(f"{self.titel}, {einheit} {self.seite}" if self.seite else self.titel)
        else:
            art = "E-Mail" if self.quelle_typ is QuellenTyp.NACHRICHT else "Ankündigung"
            datum = f", {self.datum:%d.%m.%Y}" if self.datum else ""
            teile.append(f"{art} „{self.titel}“{datum}")
        return " · ".join(teile)

    def ausschnitt(self, laenge: int = 300) -> str:
        """Anfang des Abschnitts auf einer Zeile, für die Trefferliste."""
        text = " ".join(self.inhalt.split())
        return text if len(text) <= laenge else text[: laenge - 1].rstrip() + "…"


@dataclass
class Neuigkeit:
    """Ein Eintrag für „Neuigkeiten“: neue Datei, Ankündigung oder Nachricht (US-11, US-16)."""

    typ: QuellenTyp
    id: str
    titel: str
    unterzeile: str
    datum: datetime
    gelesen: bool
    modul_id: str | None = None
    modul_name: str | None = None
    text: str = ""


@dataclass
class SyncErgebnis:
    neu: int = 0
    geaendert: int = 0
    entfernt: int = 0
    uebersprungen: int = 0
    nicht_lesbar: int = 0
    kurse: int = 0
    nachrichten: int = 0
    hinweise: list[str] = field(default_factory=list)


def aktuelles_semester(semester: list[Semester], jetzt: datetime) -> Semester | None:
    for eintrag in semester:
        if eintrag.ist_aktuell:
            return eintrag
    for eintrag in semester:
        if eintrag.enthaelt(jetzt):
            return eintrag
    return None
