"""Dateien eines Moduls anzeigen, suchen und öffnen (US-17)."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

from studip_tutor.domaene.modelle import Datei, DateiStatus
from studip_tutor.infrastruktur.dateiablage import IFileStore
from studip_tutor.infrastruktur.repository import IRepository


class KeineLokaleKopie(Exception):
    """Die Datei wurde übersprungen oder nicht geladen."""


@dataclass
class DateiEintrag:
    datei: Datei
    ordner: str
    modul_id: str
    modul_name: str

    @property
    def textstatus(self) -> str:
        """Ob der Inhalt der Datei durchsuchbar ist, in Worten der Oberfläche."""
        status = self.datei.status
        if status is DateiStatus.UEBERSPRUNGEN:
            return f"nicht übernommen: {self.datei.grund}"
        if status is DateiStatus.NICHT_LESBAR:
            return "nicht durchsuchbar (kein Text)"
        if status is DateiStatus.NEU:
            return "neu · durchsuchbar"
        if status is DateiStatus.GEAENDERT:
            return "geändert · durchsuchbar"
        return "durchsuchbar"

    @property
    def lesbar(self) -> bool:
        return self.datei.status in (DateiStatus.AKTUELL, DateiStatus.NEU, DateiStatus.GEAENDERT)


class DateienService:
    def __init__(self, repo: IRepository, ablage: IFileStore):
        self._repo = repo
        self._ablage = ablage

    def dateien(self, modul_id: str, suche: str = "", ordner: str | None = None, nur_neue: bool = False) -> list[DateiEintrag]:
        """Dateien eines Moduls, neueste zuerst; Suche ohne Groß- und Kleinschreibung (US-17 AK3)."""
        modul = self._repo.modul(modul_id)
        if modul is None:
            return []
        suche_klein = suche.strip().casefold()
        ergebnis = []
        for datei, ordner_name in self._repo.dateien_des_moduls(modul_id):
            if ordner and ordner_name != ordner:
                continue
            if suche_klein and suche_klein not in datei.name.casefold():
                continue
            if nur_neue and not datei.ist_neu_oder_geaendert:
                continue
            ergebnis.append(DateiEintrag(datei, ordner_name, modul.id, modul.name))
        return ergebnis

    def ordner(self, modul_id: str) -> dict[str, int]:
        """Ordnernamen eines Moduls mit Anzahl ihrer Dateien."""
        anzahl: dict[str, int] = {}
        for _, ordner_name in self._repo.dateien_des_moduls(modul_id):
            anzahl[ordner_name] = anzahl.get(ordner_name, 0) + 1
        return dict(sorted(anzahl.items()))

    def suchen(self, suche: str, grenze: int = 8) -> list[DateiEintrag]:
        """Dateinamen über alle Module, z. B. für das Suchfeld unter „Mein Tag“."""
        suche_klein = suche.strip().casefold()
        if len(suche_klein) < 2:
            return []
        woerter = suche_klein.split()
        treffer = []
        for datei, ordner_name, modul_id, modul_name in self._repo.alle_dateien():
            name = datei.name.casefold()
            if all(w in name for w in woerter):
                treffer.append(DateiEintrag(datei, ordner_name, modul_id, modul_name))
        return treffer[:grenze]

    def oeffnen(self, datei_id: str) -> None:
        """Öffnet die lokale Kopie mit dem Standardprogramm (US-17 AK4)."""
        datei = self._repo.datei(datei_id)
        if datei is None or not datei.lokaler_pfad or not Path(datei.lokaler_pfad).exists():
            raise KeineLokaleKopie(datei_id)
        self._ablage.oeffnen(Path(datei.lokaler_pfad))

    def ordner_oeffnen(self, modul_id: str) -> None:
        """Öffnet den lokalen Ordner des Moduls im Dateimanager (US-17 AK5)."""
        modul = self._repo.modul(modul_id)
        if modul is None:
            raise KeineLokaleKopie(modul_id)
        ordner = self._ablage.kursordner(modul.name)
        ordner.mkdir(parents=True, exist_ok=True)
        self._ablage.oeffnen(ordner)
