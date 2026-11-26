"""Abgleich mit Stud.IP: Kurse, Dateien, Termine, Ankündigungen und Nachrichten (EP-02, US-11, US-13, US-16)."""

from __future__ import annotations

import hashlib
import threading
from dataclasses import asdict, dataclass
from datetime import datetime
from pathlib import Path
from typing import Callable

from studip_tutor.anwendung.aufbereitung import AufbereitungService
from studip_tutor.domaene.modelle import (
    Datei,
    DateiStatus,
    Kurs,
    Ordner,
    Person,
    QuellenTyp,
    Semester,
    SyncErgebnis,
    aktuelles_semester,
    jetzt_utc,
)
from studip_tutor.infrastruktur.dateiablage import IFileStore
from studip_tutor.infrastruktur.repository import IRepository
from studip_tutor.infrastruktur.studip_client import IStudIP, StudIPFehler


# Erhöhen, wenn sich die Umwandlung ändert; der nächste Sync bereitet dann alle lokalen Dateien neu auf.
# 2: PDF-Seiten über pdfminer, damit Seitenangaben auch bei Tabellen-Layouts stimmen.
AUFBEREITUNG_VERSION = "2"


class SyncLaeuftBereits(Exception):
    """Ein zweiter Sync wurde gestartet, während der erste noch läuft."""


class SyncFehler(Exception):
    """Der Sync kann nicht beginnen, z. B. weil es kein aktuelles Semester gibt."""


def ordnerpfade(ordner: list[Ordner]) -> dict[str, list[str] | None]:
    """Pfad je Ordner ab dem Wurzelordner. ``None`` für Abgabeordner und ihre Unterordner (US-04 AK2)."""
    nach_id = {o.id: o for o in ordner}
    pfade: dict[str, list[str] | None] = {}

    def pfad(o: Ordner, tiefe: int = 0) -> list[str] | None:
        if o.id in pfade:
            return pfade[o.id]
        if o.ist_abgabeordner or not o.lesbar or tiefe > 50:
            ergebnis = None
        elif o.eltern_id is None:
            ergebnis = []  # Wurzelordner des Kurses
        elif o.eltern_id not in nach_id:
            ergebnis = [o.name]
        else:
            oben = pfad(nach_id[o.eltern_id], tiefe + 1)
            ergebnis = None if oben is None else oben + [o.name]
        pfade[o.id] = ergebnis
        return ergebnis

    for o in ordner:
        pfad(o)
    return pfade


@dataclass
class SyncFortschritt:
    """Stand des laufenden oder letzten Syncs für die Fortschrittsanzeige."""

    laeuft: bool = False
    phase: str = ""  # anmelden, kurse, kurs, nachrichten, fertig, abgebrochen
    kurs: str | None = None
    kurs_nr: int = 0
    kurse_gesamt: int = 0
    dateien_geladen: int = 0
    fehler: str | None = None


class SyncService:
    def __init__(
        self,
        repo: IRepository,
        ablage: IFileStore,
        aufbereitung: AufbereitungService,
        uhr: Callable[[], datetime] = jetzt_utc,
    ):
        self._repo = repo
        self._ablage = ablage
        self._aufbereitung = aufbereitung
        self._uhr = uhr
        self._sperre = threading.Lock()
        self._stand = SyncFortschritt()
        self._stand_sperre = threading.Lock()

    def fortschritt(self) -> dict:
        """Momentaufnahme für die Oberfläche, auch während ein anderer Thread synchronisiert."""
        with self._stand_sperre:
            return asdict(self._stand)

    def _melden(self, **felder) -> None:
        with self._stand_sperre:
            for name, wert in felder.items():
                setattr(self._stand, name, wert)

    def synchronisieren(self, studip: IStudIP) -> SyncErgebnis:
        if not self._sperre.acquire(blocking=False):
            raise SyncLaeuftBereits()
        with self._stand_sperre:
            self._stand = SyncFortschritt(laeuft=True, phase="anmelden")
        try:
            ergebnis = self._synchronisieren(studip)
        except Exception as fehler:
            self._melden(laeuft=False, phase="abgebrochen", kurs=None, fehler=str(fehler) or type(fehler).__name__)
            raise
        finally:
            self._sperre.release()
        self._melden(laeuft=False, phase="fertig", kurs=None)
        return ergebnis

    def _synchronisieren(self, studip: IStudIP) -> SyncErgebnis:
        jetzt = self._uhr()
        erster = self._repo.ist_erster_sync()
        lauf = self._repo.sync_beginnen(jetzt)
        ergebnis = SyncErgebnis()
        try:
            nutzer = studip.nutzer()
            self._neu_aufbereiten_falls_noetig()
            alle_semester = studip.semester()
            semester = aktuelles_semester(alle_semester, jetzt)
            if semester is None:
                raise SyncFehler("Kein aktuelles Semester gefunden.")
            self._repo.semester_speichern(semester)
            nach_id = {s.id: s for s in alle_semester}
            self._melden(phase="kurse")
            kurse = [k for k in studip.kurse(nutzer.id) if k.liegt_in(semester, nach_id)]
            self._melden(kurse_gesamt=len(kurse))
            for nummer, kurs in enumerate(kurse, start=1):
                self._melden(phase="kurs", kurs=kurs.titel, kurs_nr=nummer)
                kurs.semester_id = semester.id
                kurs.modul_id = kurs.modul_id or kurs.id  # MVP: ein Modul je Kurs (US-08 AK1)
                self._repo.kurs_speichern(kurs)
                self._kurs_abgleichen(studip, kurs, erster, ergebnis)
            ergebnis.kurse = len(kurse)
            self._melden(phase="nachrichten", kurs=None)
            self._nachrichten_abgleichen(studip, nutzer, semester, ergebnis)
        except Exception:
            # z. B. AnmeldungFehlgeschlagen oder StudIPNichtErreichbar: bisher Geladenes bleibt gültig (NFR-06)
            self._repo.sync_beenden(lauf, ergebnis, "ABGEBROCHEN", self._uhr())
            raise
        self._repo.sync_beenden(lauf, ergebnis, "FERTIG", self._uhr())
        return ergebnis

    def _neu_aufbereiten_falls_noetig(self) -> None:
        """Bereitet vorhandene Dateien neu auf, ohne sie erneut herunterzuladen (siehe AUFBEREITUNG_VERSION)."""
        if self._repo.einstellung_lesen("aufbereitung_version") == AUFBEREITUNG_VERSION:
            return
        dateien = [
            (datei, modul_id)
            for datei, _, modul_id, _ in self._repo.alle_dateien()
            if datei.status is not DateiStatus.UEBERSPRUNGEN and datei.lokaler_pfad and Path(datei.lokaler_pfad).exists()
        ]
        for nummer, (datei, modul_id) in enumerate(dateien, start=1):
            self._melden(phase="aufbereiten", kurs=datei.name, kurs_nr=nummer, kurse_gesamt=len(dateien))
            self._aufbereitung.aufbereiten(datei, modul_id)
        self._repo.einstellung_schreiben("aufbereitung_version", AUFBEREITUNG_VERSION)
        self._melden(kurs=None, kurs_nr=0, kurse_gesamt=0)

    def _kurs_abgleichen(self, studip: IStudIP, kurs: Kurs, erster: bool, ergebnis: SyncErgebnis) -> None:
        try:
            self._lehrende_abgleichen(studip, kurs)
        except StudIPFehler as fehler:
            ergebnis.hinweise.append(f"Lehrende von {kurs.titel} nicht lesbar ({fehler}).")
        if kurs.dateibereich_aktiv:  # sonst ohne Fehlermeldung übersprungen (US-04 AK3)
            try:
                self._dateien_abgleichen(studip, kurs, erster, ergebnis)
            except StudIPFehler as fehler:
                ergebnis.hinweise.append(f"Dateien von {kurs.titel} nicht lesbar ({fehler}).")
        try:
            self._repo.termine_ersetzen(kurs.id, studip.termine(kurs.id))
        except StudIPFehler as fehler:
            ergebnis.hinweise.append(f"Termine von {kurs.titel} nicht lesbar ({fehler}).")
        try:
            for ankuendigung in studip.ankuendigungen(kurs.id):
                if self._repo.ankuendigung_speichern(ankuendigung, als_gelesen=erster):
                    self._aufbereitung.text_aufbereiten(
                        QuellenTyp.ANKUENDIGUNG, ankuendigung.id, [kurs.modul_id], ankuendigung.titel, ankuendigung.inhalt
                    )
        except StudIPFehler as fehler:
            ergebnis.hinweise.append(f"Ankündigungen von {kurs.titel} nicht lesbar ({fehler}).")

    def _lehrende_abgleichen(self, studip: IStudIP, kurs: Kurs) -> None:
        lehrende = studip.lehrende(kurs.id)
        self._repo.lehrende_setzen(kurs.id, lehrende)
        for person_id in self._repo.personen_ohne_namen([p for p, _ in lehrende]):
            person = studip.person(person_id)
            if person and person.name:
                self._repo.person_speichern(person)

    def _dateien_abgleichen(self, studip: IStudIP, kurs: Kurs, erster: bool, ergebnis: SyncErgebnis) -> None:
        lokal = self._repo.dateien_des_kurses(kurs.id)
        gesehen: set[str] = set()
        ordner_liste = studip.ordner(kurs.id)
        pfade = ordnerpfade(ordner_liste)
        for ordner in ordner_liste:
            if pfade.get(ordner.id) is None:
                continue  # Abgabeordner oder nicht lesbar (US-04 AK2)
            self._repo.ordner_speichern(ordner)
        for ordner in ordner_liste:
            pfad = pfade.get(ordner.id)
            if pfad is None or ordner.datei_anzahl == 0:
                continue
            for datei in studip.dateien(ordner.id):
                gesehen.add(datei.id)
                self._datei_abgleichen(studip, kurs, pfad, datei, lokal.get(datei.id), erster, ergebnis)
        for datei_id, alt in lokal.items():
            if datei_id not in gesehen and alt.status is not DateiStatus.ENTFERNT:
                self._repo.datei_status_setzen(datei_id, DateiStatus.ENTFERNT, alt.grund)
                self._aufbereitung.entfernen(datei_id)  # nicht mehr durchsuchbar (US-06 AK1)
                ergebnis.entfernt += 1

    def _datei_abgleichen(
        self, studip: IStudIP, kurs: Kurs, pfad: list[str], datei: Datei, alt: Datei | None, erster: bool, ergebnis: SyncErgebnis
    ) -> None:
        grund = datei.ausschlussgrund()
        if grund:  # US-04 AK4: übersprungen und mit Grund vermerkt
            datei.status, datei.grund = DateiStatus.UEBERSPRUNGEN, grund
            if alt is None or alt.hat_sich_geaendert(datei) or alt.status is not DateiStatus.UEBERSPRUNGEN:
                self._repo.datei_speichern(datei)
            ergebnis.uebersprungen += 1
            return
        unveraendert = (
            alt is not None
            and not datei.hat_sich_geaendert(alt)
            and alt.status is not DateiStatus.ENTFERNT
            and alt.lokaler_pfad
            and Path(alt.lokaler_pfad).exists()
        )
        if unveraendert:
            return  # US-05 AK1: nichts herunterladen
        inhalt = studip.herunterladen(datei.id)
        with self._stand_sperre:
            self._stand.dateien_geladen += 1
        with self._repo.transaktion():  # Datei und Datenbankeintrag gemeinsam (NFR-06)
            ziel = self._ablage.datei_speichern(kurs.titel, pfad, datei.name, inhalt)
            datei.lokaler_pfad = str(ziel)
            datei.inhalt_hash = hashlib.sha256(inhalt).hexdigest()
            if erster:
                datei.status = DateiStatus.AKTUELL  # erster Sync zeigt nicht alles als neu
            else:
                datei.status = DateiStatus.GEAENDERT if alt is not None else DateiStatus.NEU
            self._repo.datei_speichern(datei, gelesen_zuruecksetzen=alt is not None)
        if datei.status is DateiStatus.GEAENDERT:
            ergebnis.geaendert += 1
        elif datei.status is DateiStatus.NEU:
            ergebnis.neu += 1
        if self._aufbereitung.aufbereiten(datei, kurs.modul_id or kurs.id) is DateiStatus.NICHT_LESBAR:
            ergebnis.nicht_lesbar += 1

    def _nachrichten_abgleichen(self, studip: IStudIP, nutzer: Person, semester: Semester, ergebnis: SyncErgebnis) -> None:
        try:
            nachrichten = studip.nachrichten(nutzer.id, semester.beginn)
        except StudIPFehler as fehler:
            ergebnis.hinweise.append(f"Posteingang nicht lesbar ({fehler}).")
            return
        for nachricht in nachrichten:
            if nachricht.in_studip_gelesen:
                nachricht.gelesen_am = self._uhr()  # US-16 AK4: Lesestatus aus Stud.IP übernehmen
            self._repo.nachricht_speichern(nachricht)
            # Zuordnung kann sich mit den Lehrenden ändern, daher immer neu indizieren
            module = self._repo.module_fuer_person(nachricht.absender_id) or [None]
            self._aufbereitung.text_aufbereiten(QuellenTyp.NACHRICHT, nachricht.id, module, nachricht.betreff, nachricht.inhalt)
        ergebnis.nachrichten = len(nachrichten)
