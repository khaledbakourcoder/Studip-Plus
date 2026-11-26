"""SQLite-Datenbank und Repository (ADR-03, docs/design/07-datenbankschema.md).

Dienste kennen nur das Protokoll ``IRepository``. SQL steht ausschließlich in diesem Modul
und im Suchindex.
"""

from __future__ import annotations

import re
import sqlite3
import threading
from contextlib import contextmanager
from datetime import datetime, timezone
from importlib import resources
from pathlib import Path, PurePath
from typing import Iterator, Protocol

from studip_tutor.domaene.modelle import (
    Ankuendigung,
    Datei,
    DateiStatus,
    Kurs,
    Modul,
    Nachricht,
    Neuigkeit,
    Ordner,
    Person,
    QuellenTyp,
    Semester,
    SyncErgebnis,
    Termin,
)


def zu_text(zeitpunkt: datetime | None) -> str | None:
    """Speichert Zeitpunkte als ISO-8601-Text in UTC (03-datenmodell.md)."""
    if zeitpunkt is None:
        return None
    if zeitpunkt.tzinfo is None:
        zeitpunkt = zeitpunkt.replace(tzinfo=timezone.utc)
    return zeitpunkt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def aus_text(text: str | None) -> datetime | None:
    if not text:
        return None
    return datetime.fromisoformat(text.replace("Z", "+00:00"))


def schema_text() -> str:
    return resources.files("studip_tutor.infrastruktur").joinpath("schema.sql").read_text(encoding="utf-8")


def groesse_lesbar(groesse: int) -> str:
    if groesse >= 1024 * 1024:
        return f"{groesse / 1024 / 1024:.1f} MB".replace(".", ",")
    return f"{max(1, round(groesse / 1024))} KB"


class Datenbank:
    """Eine SQLite-Verbindung mit Sperre, damit Server-Threads sie gemeinsam nutzen können."""

    def __init__(self, pfad: Path | str):
        self.verbindung = sqlite3.connect(str(pfad), check_same_thread=False, isolation_level=None)
        self.verbindung.row_factory = sqlite3.Row
        self.sperre = threading.RLock()
        self._tiefe = 0
        self.verbindung.execute("PRAGMA foreign_keys = ON")
        vorhanden = self.verbindung.execute("SELECT 1 FROM sqlite_master WHERE name = 'kurs'").fetchone()
        if not vorhanden:
            self.verbindung.executescript(schema_text())
        else:
            # Tabellen, die später ins Schema kamen, in bestehenden Datenbanken nachtragen
            for befehl in re.findall(r"CREATE TABLE IF NOT EXISTS .*?\);", schema_text(), re.S):
                self.verbindung.execute(befehl)
            # Früher gab es hier Vektoren für eine Bedeutungssuche mit KI; die Tabelle wird nicht mehr gebraucht
            self.verbindung.execute("DROP TABLE IF EXISTS abschnitt_vektor")

    @contextmanager
    def transaktion(self) -> Iterator[sqlite3.Connection]:
        """Alles im Block wird gemeinsam gespeichert oder verworfen (NFR-06)."""
        with self.sperre:
            aussen = self._tiefe == 0
            if aussen:
                self.verbindung.execute("BEGIN")
            self._tiefe += 1
            try:
                yield self.verbindung
            except BaseException:
                self._tiefe -= 1
                if aussen:
                    self.verbindung.execute("ROLLBACK")
                raise
            self._tiefe -= 1
            if aussen:
                self.verbindung.execute("COMMIT")

    def abfrage(self, sql: str, parameter: dict | tuple = ()) -> list[sqlite3.Row]:
        with self.sperre:
            return self.verbindung.execute(sql, parameter).fetchall()

    def schliessen(self) -> None:
        with self.sperre:
            self.verbindung.close()


class IRepository(Protocol):
    def einstellung_lesen(self, schluessel: str) -> str | None: ...
    def einstellung_schreiben(self, schluessel: str, wert: str) -> None: ...
    def transaktion(self): ...
    def ist_erster_sync(self) -> bool: ...
    def sync_beginnen(self, jetzt: datetime) -> int: ...
    def sync_beenden(self, lauf_id: int, ergebnis: SyncErgebnis, status: str, jetzt: datetime) -> None: ...
    def letzter_sync(self) -> datetime | None: ...
    def semester_speichern(self, semester: Semester) -> None: ...
    def kurs_speichern(self, kurs: Kurs) -> None: ...
    def person_speichern(self, person: Person) -> None: ...
    def personen_ohne_namen(self, ids: list[str]) -> list[str]: ...
    def lehrende_setzen(self, kurs_id: str, lehrende: list[tuple[str, str]]) -> None: ...
    def ordner_speichern(self, ordner: Ordner) -> None: ...
    def dateien_des_kurses(self, kurs_id: str) -> dict[str, Datei]: ...
    def datei_speichern(self, datei: Datei, gelesen_zuruecksetzen: bool = False) -> None: ...
    def datei_status_setzen(self, datei_id: str, status: DateiStatus, grund: str | None = None) -> None: ...
    def markdown_pfad_setzen(self, datei_id: str, pfad: str) -> None: ...
    def datei(self, datei_id: str) -> Datei | None: ...
    def gleicher_inhalt_indiziert(self, inhalt_hash: str, modul_id: str, ausser_datei_id: str) -> bool: ...
    def termine_ersetzen(self, kurs_id: str, termine: list[Termin]) -> None: ...
    def termine_zwischen(self, von: datetime, bis: datetime) -> list[tuple[Termin, str, str]]: ...
    def naechster_termin(self, modul_id: str, ab: datetime) -> Termin | None: ...
    def ankuendigung_speichern(self, ankuendigung: Ankuendigung, als_gelesen: bool) -> bool: ...
    def nachricht_speichern(self, nachricht: Nachricht) -> bool: ...
    def module_fuer_person(self, person_id: str | None) -> list[str]: ...
    def als_gelesen(self, typ: QuellenTyp, objekt_id: str, jetzt: datetime) -> bool: ...
    def module(self) -> list[Modul]: ...
    def modul(self, modul_id: str) -> Modul | None: ...
    def modul_details(self, modul_id: str) -> dict: ...
    def neuigkeiten(self, modul_id: str | None = None) -> list[Neuigkeit]: ...
    def ungelesen_je_modul(self) -> dict[str | None, int]: ...
    def dateien_des_moduls(self, modul_id: str) -> list[tuple[Datei, str]]: ...
    def alle_dateien(self) -> list[tuple[Datei, str, str, str]]: ...


class SqliteRepository:
    """Liest und schreibt Fachobjekte, Dienste sehen kein SQL (Entwurfsmuster Repository)."""

    def __init__(self, db: Datenbank):
        self._db = db

    def transaktion(self):
        return self._db.transaktion()

    # --- Einstellungen und Sync-Protokoll -------------------------------------

    def einstellung_lesen(self, schluessel: str) -> str | None:
        zeilen = self._db.abfrage("SELECT wert FROM einstellung WHERE schluessel = ?", (schluessel,))
        return zeilen[0]["wert"] if zeilen else None

    def einstellung_schreiben(self, schluessel: str, wert: str) -> None:
        with self._db.transaktion() as v:
            v.execute(
                "INSERT INTO einstellung (schluessel, wert) VALUES (?, ?) "
                "ON CONFLICT(schluessel) DO UPDATE SET wert = excluded.wert",
                (schluessel, wert),
            )

    def ist_erster_sync(self) -> bool:
        return not self._db.abfrage("SELECT 1 FROM sync_lauf WHERE status = 'FERTIG' LIMIT 1")

    def sync_beginnen(self, jetzt: datetime) -> int:
        with self._db.transaktion() as v:
            return v.execute("INSERT INTO sync_lauf (beginn, status) VALUES (?, 'LAEUFT')", (zu_text(jetzt),)).lastrowid

    def sync_beenden(self, lauf_id: int, ergebnis: SyncErgebnis, status: str, jetzt: datetime) -> None:
        with self._db.transaktion() as v:
            v.execute(
                "UPDATE sync_lauf SET ende = ?, status = ?, neu = ?, geaendert = ?, entfernt = ?, uebersprungen = ? WHERE id = ?",
                (zu_text(jetzt), status, ergebnis.neu, ergebnis.geaendert, ergebnis.entfernt, ergebnis.uebersprungen, lauf_id),
            )

    def letzter_sync(self) -> datetime | None:
        zeilen = self._db.abfrage("SELECT max(ende) AS ende FROM sync_lauf WHERE status = 'FERTIG'")
        return aus_text(zeilen[0]["ende"]) if zeilen else None

    # --- Stud.IP-Struktur ----------------------------------------------------------

    def semester_speichern(self, semester: Semester) -> None:
        with self._db.transaktion() as v:
            if semester.ist_aktuell:
                v.execute("UPDATE semester SET ist_aktuell = 0")
            v.execute(
                "INSERT INTO semester (id, titel, beginn, ende, ist_aktuell) VALUES (?, ?, ?, ?, ?) "
                "ON CONFLICT(id) DO UPDATE SET titel = excluded.titel, beginn = excluded.beginn, "
                "ende = excluded.ende, ist_aktuell = excluded.ist_aktuell",
                (semester.id, semester.titel, zu_text(semester.beginn), zu_text(semester.ende), int(semester.ist_aktuell)),
            )

    def kurs_speichern(self, kurs: Kurs) -> None:
        """Speichert den Kurs und legt im MVP ein gleichnamiges Modul an (US-08 AK1)."""
        modul_id = kurs.modul_id or kurs.id
        with self._db.transaktion() as v:
            v.execute(
                "INSERT INTO modul (id, name) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name",
                (modul_id, kurs.titel),
            )
            v.execute(
                "INSERT INTO kurs (id, modul_id, semester_id, nummer, titel, dateibereich_aktiv) VALUES (?, ?, ?, ?, ?, ?) "
                "ON CONFLICT(id) DO UPDATE SET modul_id = excluded.modul_id, semester_id = excluded.semester_id, "
                "nummer = excluded.nummer, titel = excluded.titel, dateibereich_aktiv = excluded.dateibereich_aktiv",
                (kurs.id, modul_id, kurs.semester_id, kurs.nummer, kurs.titel, int(kurs.dateibereich_aktiv)),
            )

    def person_speichern(self, person: Person) -> None:
        with self._db.transaktion() as v:
            v.execute(
                "INSERT INTO person (id, name) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET name = coalesce(excluded.name, person.name)",
                (person.id, person.name),
            )

    def personen_ohne_namen(self, ids: list[str]) -> list[str]:
        if not ids:
            return []
        platzhalter = ",".join("?" * len(ids))
        bekannt = {r["id"] for r in self._db.abfrage(f"SELECT id FROM person WHERE name IS NOT NULL AND id IN ({platzhalter})", tuple(ids))}
        return [i for i in ids if i not in bekannt]

    def lehrende_setzen(self, kurs_id: str, lehrende: list[tuple[str, str]]) -> None:
        with self._db.transaktion() as v:
            v.execute("DELETE FROM kurs_lehrende WHERE kurs_id = ?", (kurs_id,))
            for person_id, rolle in lehrende:
                v.execute("INSERT INTO person (id) VALUES (?) ON CONFLICT(id) DO NOTHING", (person_id,))
                v.execute(
                    "INSERT INTO kurs_lehrende (kurs_id, person_id, rolle) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
                    (kurs_id, person_id, rolle),
                )

    def ordner_speichern(self, ordner: Ordner) -> None:
        with self._db.transaktion() as v:
            v.execute(
                "INSERT INTO ordner (id, kurs_id, eltern_id, name, typ) VALUES (?, ?, ?, ?, ?) "
                "ON CONFLICT(id) DO UPDATE SET kurs_id = excluded.kurs_id, eltern_id = excluded.eltern_id, "
                "name = excluded.name, typ = excluded.typ",
                (ordner.id, ordner.kurs_id, ordner.eltern_id, ordner.name, ordner.typ),
            )

    # --- Dateien -------------------------------------------------------------------

    @staticmethod
    def _datei(zeile: sqlite3.Row) -> Datei:
        return Datei(
            id=zeile["id"],
            ordner_id=zeile["ordner_id"],
            datei_id=zeile["datei_id"],
            name=zeile["name"],
            chdate=aus_text(zeile["chdate"]),
            groesse=zeile["groesse"],
            mime_typ=zeile["mime_typ"],
            nutzungsbedingung=zeile["nutzungsbedingung"],
            status=DateiStatus(zeile["status"]),
            grund=zeile["grund"],
            lokaler_pfad=zeile["lokaler_pfad"],
            markdown_pfad=zeile["markdown_pfad"],
            inhalt_hash=zeile["inhalt_hash"],
            gelesen_am=aus_text(zeile["gelesen_am"]),
        )

    def dateien_des_kurses(self, kurs_id: str) -> dict[str, Datei]:
        zeilen = self._db.abfrage(
            "SELECT d.* FROM datei d JOIN ordner o ON o.id = d.ordner_id WHERE o.kurs_id = ?", (kurs_id,)
        )
        return {z["id"]: self._datei(z) for z in zeilen}

    def datei_speichern(self, datei: Datei, gelesen_zuruecksetzen: bool = False) -> None:
        """Upsert; ``gelesen_am`` bleibt erhalten, außer die Datei hat sich geändert."""
        with self._db.transaktion() as v:
            v.execute(
                """
                INSERT INTO datei (id, ordner_id, datei_id, name, chdate, groesse, mime_typ, nutzungsbedingung,
                                   lokaler_pfad, markdown_pfad, inhalt_hash, status, grund, synchronisiert_am, gelesen_am)
                VALUES (:id, :ordner_id, :datei_id, :name, :chdate, :groesse, :mime_typ, :nutzungsbedingung,
                        :lokaler_pfad, :markdown_pfad, :inhalt_hash, :status, :grund, :jetzt, :gelesen_am)
                ON CONFLICT(id) DO UPDATE SET
                    ordner_id = excluded.ordner_id, datei_id = excluded.datei_id, name = excluded.name,
                    chdate = excluded.chdate, groesse = excluded.groesse, mime_typ = excluded.mime_typ,
                    nutzungsbedingung = excluded.nutzungsbedingung, lokaler_pfad = excluded.lokaler_pfad,
                    markdown_pfad = excluded.markdown_pfad, inhalt_hash = excluded.inhalt_hash,
                    status = excluded.status, grund = excluded.grund, synchronisiert_am = excluded.synchronisiert_am,
                    gelesen_am = CASE WHEN :zuruecksetzen THEN NULL ELSE datei.gelesen_am END
                """,
                {
                    "id": datei.id,
                    "ordner_id": datei.ordner_id,
                    "datei_id": datei.datei_id,
                    "name": datei.name,
                    "chdate": zu_text(datei.chdate),
                    "groesse": datei.groesse,
                    "mime_typ": datei.mime_typ,
                    "nutzungsbedingung": datei.nutzungsbedingung,
                    "lokaler_pfad": datei.lokaler_pfad,
                    "markdown_pfad": datei.markdown_pfad,
                    "inhalt_hash": datei.inhalt_hash,
                    "status": datei.status.value,
                    "grund": datei.grund,
                    "jetzt": zu_text(datetime.now(timezone.utc)),
                    "gelesen_am": zu_text(datei.gelesen_am),
                    "zuruecksetzen": int(gelesen_zuruecksetzen),
                },
            )

    def datei_status_setzen(self, datei_id: str, status: DateiStatus, grund: str | None = None) -> None:
        with self._db.transaktion() as v:
            v.execute("UPDATE datei SET status = ?, grund = ? WHERE id = ?", (status.value, grund, datei_id))

    def markdown_pfad_setzen(self, datei_id: str, pfad: str) -> None:
        with self._db.transaktion() as v:
            v.execute("UPDATE datei SET markdown_pfad = ? WHERE id = ?", (pfad, datei_id))

    def datei(self, datei_id: str) -> Datei | None:
        zeilen = self._db.abfrage("SELECT * FROM datei WHERE id = ?", (datei_id,))
        return self._datei(zeilen[0]) if zeilen else None

    def gleicher_inhalt_indiziert(self, inhalt_hash: str, modul_id: str, ausser_datei_id: str) -> bool:
        """ADR-06, Regel 6: Inhaltsgleiche Dateien im selben Modul nur einmal indizieren."""
        return bool(
            self._db.abfrage(
                "SELECT 1 FROM abschnitt a JOIN datei d ON d.id = a.datei_id "
                "WHERE d.inhalt_hash = ? AND a.modul_id = ? AND d.id <> ? LIMIT 1",
                (inhalt_hash, modul_id, ausser_datei_id),
            )
        )

    # --- Termine, Ankündigungen, Nachrichten ---------------------------------------

    @staticmethod
    def _termin(zeile: sqlite3.Row) -> Termin:
        return Termin(
            id=zeile["id"],
            kurs_id=zeile["kurs_id"],
            beginn=aus_text(zeile["beginn"]),
            ende=aus_text(zeile["ende"]),
            titel=zeile["titel"],
            art=zeile["art"],
            raum=zeile["raum"],
            faellt_aus=bool(zeile["faellt_aus"]),
        )

    def termine_ersetzen(self, kurs_id: str, termine: list[Termin]) -> None:
        with self._db.transaktion() as v:
            v.execute("DELETE FROM termin WHERE kurs_id = ?", (kurs_id,))
            for t in termine:
                v.execute(
                    "INSERT OR REPLACE INTO termin (id, kurs_id, beginn, ende, titel, art, raum, faellt_aus) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
                    (t.id, kurs_id, zu_text(t.beginn), zu_text(t.ende), t.titel, t.art, t.raum, int(t.faellt_aus)),
                )

    def termine_zwischen(self, von: datetime, bis: datetime) -> list[tuple[Termin, str, str]]:
        """Termine im Zeitraum mit Modul-ID und Modulname (US-13)."""
        zeilen = self._db.abfrage(
            "SELECT t.*, k.modul_id, m.name AS modul_name FROM termin t JOIN kurs k ON k.id = t.kurs_id "
            "JOIN modul m ON m.id = k.modul_id WHERE t.beginn >= ? AND t.beginn < ? ORDER BY t.beginn",
            (zu_text(von), zu_text(bis)),
        )
        return [(self._termin(z), z["modul_id"], z["modul_name"]) for z in zeilen]

    def naechster_termin(self, modul_id: str, ab: datetime) -> Termin | None:
        zeilen = self._db.abfrage(
            "SELECT t.* FROM termin t JOIN kurs k ON k.id = t.kurs_id "
            "WHERE k.modul_id = ? AND coalesce(t.ende, t.beginn) >= ? AND t.faellt_aus = 0 ORDER BY t.beginn LIMIT 1",
            (modul_id, zu_text(ab)),
        )
        return self._termin(zeilen[0]) if zeilen else None

    def ankuendigung_speichern(self, ankuendigung: Ankuendigung, als_gelesen: bool) -> bool:
        """Speichert eine Ankündigung. Liefert True, wenn sie neu ist oder sich ihr Text geändert hat."""
        with self._db.transaktion() as v:
            alt = v.execute("SELECT titel, inhalt FROM ankuendigung WHERE id = ?", (ankuendigung.id,)).fetchone()
            if alt and alt["titel"] == ankuendigung.titel and alt["inhalt"] == ankuendigung.inhalt:
                return False
            v.execute(
                "INSERT INTO ankuendigung (id, kurs_id, titel, inhalt, veroeffentlicht, gelesen_am) VALUES (?, ?, ?, ?, ?, ?) "
                "ON CONFLICT(id) DO UPDATE SET titel = excluded.titel, inhalt = excluded.inhalt, veroeffentlicht = excluded.veroeffentlicht",
                (
                    ankuendigung.id,
                    ankuendigung.kurs_id,
                    ankuendigung.titel,
                    ankuendigung.inhalt,
                    zu_text(ankuendigung.veroeffentlicht),
                    zu_text(datetime.now(timezone.utc)) if als_gelesen else None,
                ),
            )
            return True

    def nachricht_speichern(self, nachricht: Nachricht) -> bool:
        """Speichert eine Nachricht. Liefert True, wenn sie neu ist. ``gelesen_am`` bleibt erhalten."""
        with self._db.transaktion() as v:
            if nachricht.absender_id:
                v.execute(
                    "INSERT INTO person (id, name) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET name = coalesce(excluded.name, person.name)",
                    (nachricht.absender_id, nachricht.absender_name),
                )
            vorhanden = v.execute("SELECT 1 FROM nachricht WHERE id = ?", (nachricht.id,)).fetchone()
            v.execute(
                "INSERT INTO nachricht (id, absender_id, betreff, inhalt, gesendet, gelesen_am) VALUES (?, ?, ?, ?, ?, ?) "
                "ON CONFLICT(id) DO UPDATE SET betreff = excluded.betreff, inhalt = excluded.inhalt, "
                "gelesen_am = coalesce(nachricht.gelesen_am, excluded.gelesen_am)",
                (
                    nachricht.id,
                    nachricht.absender_id,
                    nachricht.betreff,
                    nachricht.inhalt,
                    zu_text(nachricht.gesendet),
                    zu_text(nachricht.gelesen_am),
                ),
            )
            return vorhanden is None

    def module_fuer_person(self, person_id: str | None) -> list[str]:
        if not person_id:
            return []
        zeilen = self._db.abfrage(
            "SELECT DISTINCT k.modul_id FROM kurs_lehrende kl JOIN kurs k ON k.id = kl.kurs_id WHERE kl.person_id = ? ORDER BY k.modul_id",
            (person_id,),
        )
        return [z["modul_id"] for z in zeilen]

    def als_gelesen(self, typ: QuellenTyp, objekt_id: str, jetzt: datetime) -> bool:
        """Markiert einen Eintrag nur lokal als gelesen (US-11 AK5, US-16 AK5)."""
        tabelle = {QuellenTyp.DATEI: "datei", QuellenTyp.ANKUENDIGUNG: "ankuendigung", QuellenTyp.NACHRICHT: "nachricht"}[typ]
        with self._db.transaktion() as v:
            cursor = v.execute(f"UPDATE {tabelle} SET gelesen_am = ? WHERE id = ? AND gelesen_am IS NULL", (zu_text(jetzt), objekt_id))
            return cursor.rowcount > 0

    # --- Abfragen für die Oberfläche -------------------------------------------------

    def module(self) -> list[Modul]:
        return [Modul(z["id"], z["name"]) for z in self._db.abfrage("SELECT id, name FROM modul ORDER BY name")]

    def modul(self, modul_id: str) -> Modul | None:
        zeilen = self._db.abfrage("SELECT id, name FROM modul WHERE id = ?", (modul_id,))
        return Modul(zeilen[0]["id"], zeilen[0]["name"]) if zeilen else None

    def modul_details(self, modul_id: str) -> dict:
        kurse = self._db.abfrage(
            "SELECT k.nummer, k.titel, s.titel AS semester FROM kurs k JOIN semester s ON s.id = k.semester_id WHERE k.modul_id = ?",
            (modul_id,),
        )
        lehrende = self._db.abfrage(
            "SELECT DISTINCT p.name, kl.rolle FROM kurs_lehrende kl JOIN kurs k ON k.id = kl.kurs_id "
            "JOIN person p ON p.id = kl.person_id WHERE k.modul_id = ? AND p.name IS NOT NULL ORDER BY kl.rolle, p.name",
            (modul_id,),
        )
        anzahl = self._db.abfrage(
            "SELECT count(*) AS n FROM datei d JOIN ordner o ON o.id = d.ordner_id JOIN kurs k ON k.id = o.kurs_id "
            "WHERE k.modul_id = ? AND d.status <> 'ENTFERNT'",
            (modul_id,),
        )[0]["n"]
        return {
            "nummern": [k["nummer"] for k in kurse if k["nummer"]],
            "semester": kurse[0]["semester"] if kurse else None,
            "lehrende": [z["name"] for z in lehrende if z["rolle"] == "dozent"],
            "tutoren": [z["name"] for z in lehrende if z["rolle"] == "tutor"],
            "dateien": anzahl,
        }

    def neuigkeiten(self, modul_id: str | None = None) -> list[Neuigkeit]:
        """Neue oder geänderte Dateien, Ankündigungen und Nachrichten, neueste zuerst.

        Ohne ``modul_id`` kommen alle Einträge, auch Nachrichten ohne Modul („Allgemein“).
        """
        filter_modul = "" if modul_id is None else "AND k.modul_id = :modul"
        eintraege: list[Neuigkeit] = []
        for z in self._db.abfrage(
            f"""
            SELECT d.id, d.name, d.status, d.chdate, d.groesse, d.gelesen_am, o.name AS ordner, k.modul_id, m.name AS modul_name
            FROM datei d JOIN ordner o ON o.id = d.ordner_id JOIN kurs k ON k.id = o.kurs_id JOIN modul m ON m.id = k.modul_id
            WHERE d.status IN ('NEU', 'GEAENDERT') {filter_modul}
            """,
            {"modul": modul_id},
        ):
            art = "Neue" if z["status"] == "NEU" else "Geänderte"
            endung = PurePath(z["name"]).suffix.lstrip(".").upper() or "Datei"
            eintraege.append(
                Neuigkeit(
                    typ=QuellenTyp.DATEI,
                    id=z["id"],
                    titel=z["name"],
                    unterzeile=f"{art} Datei in {z['ordner']}",
                    datum=aus_text(z["chdate"]),
                    gelesen=z["gelesen_am"] is not None,
                    modul_id=z["modul_id"],
                    modul_name=z["modul_name"],
                    text=f"{endung} · {groesse_lesbar(z['groesse'])} · Ordner {z['ordner']}",
                )
            )
        for z in self._db.abfrage(
            f"""
            SELECT a.id, a.titel, a.inhalt, a.veroeffentlicht, a.gelesen_am, k.modul_id, m.name AS modul_name, k.titel AS kurs
            FROM ankuendigung a JOIN kurs k ON k.id = a.kurs_id JOIN modul m ON m.id = k.modul_id
            WHERE 1 = 1 {filter_modul}
            """,
            {"modul": modul_id},
        ):
            eintraege.append(
                Neuigkeit(
                    typ=QuellenTyp.ANKUENDIGUNG,
                    id=z["id"],
                    titel=z["titel"],
                    unterzeile=f"Ankündigung im Kurs {z['kurs']}",
                    datum=aus_text(z["veroeffentlicht"]),
                    gelesen=z["gelesen_am"] is not None,
                    modul_id=z["modul_id"],
                    modul_name=z["modul_name"],
                    text=z["inhalt"],
                )
            )
        filter_nachricht = "" if modul_id is None else "WHERE nm.modul_id = :modul"
        gesehen: set[str] = set()
        for z in self._db.abfrage(
            f"""
            SELECT n.id, n.betreff, n.inhalt, n.gesendet, n.gelesen_am, p.name AS absender, nm.modul_id, m.name AS modul_name
            FROM nachricht n
            LEFT JOIN person p ON p.id = n.absender_id
            LEFT JOIN nachricht_modul nm ON nm.nachricht_id = n.id
            LEFT JOIN modul m ON m.id = nm.modul_id
            {filter_nachricht}
            ORDER BY m.name
            """,
            {"modul": modul_id},
        ):
            if z["id"] in gesehen:
                continue  # bei mehreren Modulen nur einmal anzeigen (US-16 AK3 gilt pro Modul)
            gesehen.add(z["id"])
            eintraege.append(
                Neuigkeit(
                    typ=QuellenTyp.NACHRICHT,
                    id=z["id"],
                    titel=z["betreff"],
                    unterzeile=z["absender"] or "Stud.IP",
                    datum=aus_text(z["gesendet"]),
                    gelesen=z["gelesen_am"] is not None,
                    modul_id=z["modul_id"],
                    modul_name=z["modul_name"],
                    text=z["inhalt"],
                )
            )
        return sorted(eintraege, key=lambda e: e.datum, reverse=True)

    def ungelesen_je_modul(self) -> dict[str | None, int]:
        """Ungelesene Einträge je Modul; Schlüssel None steht für allgemeine Nachrichten."""
        ergebnis: dict[str | None, int] = {
            m.id: sum(1 for e in self.neuigkeiten(m.id) if not e.gelesen) for m in self.module()
        }
        ergebnis[None] = sum(1 for e in self.neuigkeiten() if e.modul_id is None and not e.gelesen)
        return ergebnis

    def dateien_des_moduls(self, modul_id: str) -> list[tuple[Datei, str]]:
        zeilen = self._db.abfrage(
            "SELECT d.*, o.name AS ordner FROM datei d JOIN ordner o ON o.id = d.ordner_id JOIN kurs k ON k.id = o.kurs_id "
            "WHERE k.modul_id = ? AND d.status <> 'ENTFERNT' ORDER BY d.chdate DESC, d.name",
            (modul_id,),
        )
        return [(self._datei(z), z["ordner"]) for z in zeilen]

    def alle_dateien(self) -> list[tuple[Datei, str, str, str]]:
        zeilen = self._db.abfrage(
            "SELECT d.*, o.name AS ordner, k.modul_id, m.name AS modul_name FROM datei d JOIN ordner o ON o.id = d.ordner_id "
            "JOIN kurs k ON k.id = o.kurs_id JOIN modul m ON m.id = k.modul_id WHERE d.status <> 'ENTFERNT' ORDER BY d.chdate DESC"
        )
        return [(self._datei(z), z["ordner"], z["modul_id"], z["modul_name"]) for z in zeilen]
