"""Gemeinsame Testhilfen: Dienste mit Demo-Stud.IP und fester Uhr."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

import pytest

from studip_tutor.anwendung.anmeldung import AnmeldeService
from studip_tutor.anwendung.aufbereitung import AufbereitungService
from studip_tutor.anwendung.dateien import DateienService
from studip_tutor.anwendung.inhaltssuche import InhaltsSucheService
from studip_tutor.anwendung.nachrichten import NachrichtenService
from studip_tutor.anwendung.sync import SyncService
from studip_tutor.anwendung.uebersicht import UebersichtService
from studip_tutor.demo.studip import DemoStudIP, DemoWelt, demo_fabrik
from studip_tutor.infrastruktur.converter import MarkItDownConverter
from studip_tutor.infrastruktur.credentials import SpeicherCredentials
from studip_tutor.infrastruktur.dateiablage import LokaleDateiablage
from studip_tutor.infrastruktur.repository import Datenbank, SqliteRepository
from studip_tutor.infrastruktur.suchindex import Fts5Suchindex
from studip_tutor.steuerung.api import Dienste

# Donnerstag, 29.10.2026, 13:30 UTC – mitten im Wintersemester, nach den Vormittagsterminen
JETZT = datetime(2026, 10, 29, 13, 30, tzinfo=timezone.utc)

# Ein Converter für alle Tests: MarkItDown einmal laden spart Zeit
_CONVERTER = MarkItDownConverter()


def feste_uhr() -> datetime:
    return JETZT


@dataclass
class Umgebung:
    """Alle Teile einer App-Instanz für Tests."""

    daten: Path
    db: Datenbank
    repo: SqliteRepository
    index: Fts5Suchindex
    ablage: LokaleDateiablage
    welt: DemoWelt
    credentials: SpeicherCredentials
    dienste: Dienste
    geoeffnet: list[Path]

    def client(self) -> DemoStudIP:
        return DemoStudIP(self.welt)

    def sync(self, client=None):
        return self.dienste.sync.synchronisieren(client or self.client())


def baue_umgebung(daten: Path, *, mit_aenderungen: bool = True, fabrik=None) -> Umgebung:
    welt = DemoWelt(uhr=feste_uhr, zeitzone=timezone.utc, mit_aenderungen=mit_aenderungen)
    db = Datenbank(daten / "tutor.db")
    repo = SqliteRepository(db)
    index = Fts5Suchindex(db)
    geoeffnet: list[Path] = []
    ablage = LokaleDateiablage(daten / "Kurse", oeffner=geoeffnet.append)
    credentials = SpeicherCredentials()
    aufbereitung = AufbereitungService(_CONVERTER, index, ablage, repo)
    nachrichten = NachrichtenService(repo, uhr=feste_uhr)
    dienste = Dienste(
        anmeldung=AnmeldeService(fabrik or demo_fabrik(welt), credentials, repo),
        sync=SyncService(repo, ablage, aufbereitung, uhr=feste_uhr),
        inhaltssuche=InhaltsSucheService(index),
        nachrichten=nachrichten,
        dateien=DateienService(repo, ablage),
        uebersicht=UebersichtService(repo, nachrichten, uhr=feste_uhr, zeitzone=timezone.utc),
        demo=True,
    )
    return Umgebung(daten, db, repo, index, ablage, welt, credentials, dienste, geoeffnet)


@pytest.fixture
def umgebung(tmp_path) -> Umgebung:
    return baue_umgebung(tmp_path)


@pytest.fixture
def synchronisiert(umgebung) -> Umgebung:
    """Umgebung nach dem ersten Sync."""
    umgebung.sync()
    return umgebung
