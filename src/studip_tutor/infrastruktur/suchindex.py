"""Volltextsuche mit SQLite FTS5 (ADR-06). Tabellen: abschnitt und abschnitt_fts."""

from __future__ import annotations

import re
from typing import Protocol

from studip_tutor.domaene.modelle import Abschnitt, QuellenTyp, Treffer
from studip_tutor.infrastruktur.repository import Datenbank, aus_text

# Häufige Wörter tragen zur Suche nichts bei und würden BM25 verwässern.
STOPPWOERTER = {
    "aber", "alle", "also", "auch", "auf", "aus", "bei", "bin", "bis", "bitte", "das", "dass", "dem", "den", "der",
    "des", "die", "dies", "im", "in", "es", "er", "an", "am", "um", "ob", "so", "da", "wenn", "dann", "denn",
    "diese", "dieser", "doch", "ein", "eine", "einem", "einen", "einer", "eines", "erklär",
    "erkläre", "erklären", "für", "gibt", "habe", "hat", "ich", "ihr", "ist", "kann", "kannst", "mal", "man", "mir",
    "mich", "mit", "noch", "nur", "oder", "sich", "sie", "sind", "soll", "und", "uns", "von", "vom", "war", "was",
    "welche", "welcher", "welches", "wie", "wir", "wird", "wo", "zu", "zum", "zur", "über", "the", "and", "what",
    "kam", "kommt", "vor", "wurde", "wurden", "steht", "stehen", "etwas", "gab", "hatte", "nach", "wann", "warum",
    "wer", "wieso", "muss", "müssen", "sollen", "einmal", "dazu", "darin", "davon", "geschrieben", "gesagt",
}


class ISearchIndex(Protocol):
    def datei_indizieren(self, datei_id: str, modul_id: str, abschnitte: list[Abschnitt]) -> None: ...
    def text_indizieren(self, typ: QuellenTyp, objekt_id: str, modul_ids: list[str | None], abschnitte: list[Abschnitt]) -> None: ...
    def entfernen(self, typ: QuellenTyp, objekt_id: str) -> None: ...
    def suchen(self, anfrage: str, modul_id: str | None, anzahl: int) -> list[Treffer]: ...


_ENDUNGEN = ("en", "er", "es", "e", "n", "s")


def stamm(wort: str) -> str:
    """Kappt eine deutsche Flexionsendung, damit „Normalformen“ auch „Normalform“ findet."""
    if len(wort) >= 6:
        for endung in _ENDUNGEN:
            if wort.endswith(endung):
                return wort[: -len(endung)]
    return wort


def suchanfrage(eingabe: str) -> str | None:
    """Macht aus der Eingabe eine FTS5-Anfrage, verknüpft mit OR.

    Ab 4 Zeichen mit Präfixsuche auf den Wortstamm („normalform*“ findet „Normalformen“),
    kürzere Wörter wie „3nf“ oder „sql“ nur exakt, damit sie nicht in jedem Wortanfang treffen.
    """
    woerter = []
    for wort in re.findall(r"\w+", eingabe.lower()):
        if wort in STOPPWOERTER or len(wort) < 2:
            continue
        wort = stamm(wort)
        if wort not in woerter:
            woerter.append(wort)
    if not woerter:
        return None
    return " OR ".join(f'"{w}"*' if len(w) >= 4 else f'"{w}"' for w in woerter)


# Bedingungen jeder Suche; erwartet die Aliase a (abschnitt) und d (datei)
FILTER_SQL = """(:modul_id IS NULL OR a.modul_id = :modul_id)
              AND (d.id IS NULL OR d.status NOT IN ('ENTFERNT', 'NICHT_LESBAR'))"""


_SPALTE = {QuellenTyp.DATEI: "datei_id", QuellenTyp.ANKUENDIGUNG: "ankuendigung_id", QuellenTyp.NACHRICHT: "nachricht_id"}


class Fts5Suchindex:
    """Adapter für SQLite FTS5 mit BM25-Ranking (ADR-06)."""

    def __init__(self, db: Datenbank):
        self._db = db

    def datei_indizieren(self, datei_id: str, modul_id: str, abschnitte: list[Abschnitt]) -> None:
        with self._db.transaktion() as v:
            v.execute("DELETE FROM abschnitt WHERE datei_id = ?", (datei_id,))
            for a in abschnitte:
                v.execute(
                    "INSERT INTO abschnitt (modul_id, datei_id, seite, tokens, inhalt) VALUES (?, ?, ?, ?, ?)",
                    (modul_id, datei_id, a.seite, a.tokens, a.inhalt),
                )

    def text_indizieren(self, typ: QuellenTyp, objekt_id: str, modul_ids: list[str | None], abschnitte: list[Abschnitt]) -> None:
        """Ankündigungen und Nachrichten; eine Nachricht bekommt ihre Abschnitte je Modul (07-datenbankschema.md)."""
        spalte = _SPALTE[typ]
        with self._db.transaktion() as v:
            v.execute(f"DELETE FROM abschnitt WHERE {spalte} = ?", (objekt_id,))
            for modul_id in modul_ids or [None]:
                for a in abschnitte:
                    v.execute(
                        f"INSERT INTO abschnitt (modul_id, {spalte}, tokens, inhalt) VALUES (?, ?, ?, ?)",
                        (modul_id, objekt_id, a.tokens, a.inhalt),
                    )

    def entfernen(self, typ: QuellenTyp, objekt_id: str) -> None:
        with self._db.transaktion() as v:
            v.execute(f"DELETE FROM abschnitt WHERE {_SPALTE[typ]} = ?", (objekt_id,))

    def suchen(self, anfrage: str, modul_id: str | None, anzahl: int) -> list[Treffer]:
        """Beste Abschnitte nach BM25. Ohne ``modul_id`` über alle Module (US-09 AK7)."""
        return self.treffer_laden(self.treffer_ids(anfrage, modul_id, anzahl))

    def treffer_ids(self, eingabe: str, modul_id: str | None, anzahl: int) -> list[int]:
        """IDs der besten Abschnitte nach BM25, die beste zuerst."""
        anfrage = suchanfrage(eingabe)
        if anfrage is None:
            return []
        zeilen = self._db.abfrage(
            f"""
            SELECT a.id
            FROM abschnitt_fts f
            JOIN abschnitt a ON a.id = f.rowid
            LEFT JOIN datei d ON d.id = a.datei_id
            WHERE abschnitt_fts MATCH :anfrage AND {FILTER_SQL}
            ORDER BY bm25(abschnitt_fts)
            LIMIT :anzahl
            """,
            {"anfrage": anfrage, "anzahl": anzahl, "modul_id": modul_id},
        )
        return [z["id"] for z in zeilen]

    def treffer_laden(self, ids: list[int]) -> list[Treffer]:
        """Abschnitte mit Quelle und Modul, in der Reihenfolge von ``ids``."""
        if not ids:
            return []
        zeilen = self._db.abfrage(
            f"""
            SELECT a.id, a.inhalt, a.seite, a.modul_id, m.name AS modul_name,
                   a.datei_id, d.name AS datei_name,
                   a.ankuendigung_id, an.titel AS ank_titel, an.veroeffentlicht,
                   a.nachricht_id, n.betreff, n.gesendet
            FROM abschnitt a
            LEFT JOIN modul m ON m.id = a.modul_id
            LEFT JOIN datei d ON d.id = a.datei_id
            LEFT JOIN ankuendigung an ON an.id = a.ankuendigung_id
            LEFT JOIN nachricht n ON n.id = a.nachricht_id
            WHERE a.id IN ({", ".join("?" * len(ids))})
            """,
            tuple(ids),
        )
        nach_id = {z["id"]: z for z in zeilen}
        treffer = []
        for z in (nach_id[i] for i in ids if i in nach_id):
            if z["datei_id"]:
                typ, quelle_id, titel, datum = QuellenTyp.DATEI, z["datei_id"], z["datei_name"], None
            elif z["ankuendigung_id"]:
                typ, quelle_id, titel, datum = QuellenTyp.ANKUENDIGUNG, z["ankuendigung_id"], z["ank_titel"], aus_text(z["veroeffentlicht"])
            else:
                typ, quelle_id, titel, datum = QuellenTyp.NACHRICHT, z["nachricht_id"], z["betreff"], aus_text(z["gesendet"])
            treffer.append(
                Treffer(
                    quelle_typ=typ,
                    titel=titel,
                    inhalt=z["inhalt"],
                    seite=z["seite"],
                    datum=datum,
                    modul_id=z["modul_id"],
                    modul_name=z["modul_name"],
                    quelle_id=quelle_id,
                )
            )
        return treffer
