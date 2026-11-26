"""Neuigkeiten, Nachrichten und Lesestatus (US-11, US-16). Gelesen gilt nur lokal."""

from __future__ import annotations

from datetime import datetime
from typing import Callable

from studip_tutor.domaene.modelle import Neuigkeit, QuellenTyp, jetzt_utc
from studip_tutor.infrastruktur.repository import IRepository


class NachrichtenService:
    def __init__(self, repo: IRepository, uhr: Callable[[], datetime] = jetzt_utc):
        self._repo = repo
        self._uhr = uhr

    def neuigkeiten(
        self,
        modul_id: str | None = None,
        typ: QuellenTyp | None = None,
        nur_ungelesen: bool = False,
        nur_allgemein: bool = False,
    ) -> list[Neuigkeit]:
        """Einträge, neueste zuerst. ``nur_allgemein``: Nachrichten ohne Modul (US-16 AK7)."""
        eintraege = self._repo.neuigkeiten(None if nur_allgemein else modul_id)
        if nur_allgemein:
            eintraege = [e for e in eintraege if e.modul_id is None]
        if typ is not None:
            eintraege = [e for e in eintraege if e.typ is typ]
        if nur_ungelesen:
            eintraege = [e for e in eintraege if not e.gelesen]
        return eintraege

    def nachrichten_des_moduls(self, modul_id: str) -> list[Neuigkeit]:
        """Nachrichten der Lehrenden eines Moduls, neueste zuerst (US-16 AK2, AK3)."""
        return self.neuigkeiten(modul_id, QuellenTyp.NACHRICHT)

    def allgemeine_nachrichten(self) -> list[Neuigkeit]:
        return self.neuigkeiten(typ=QuellenTyp.NACHRICHT, nur_allgemein=True)

    def als_gelesen_markieren(self, typ: QuellenTyp, objekt_id: str) -> bool:
        return self._repo.als_gelesen(typ, objekt_id, self._uhr())

    def alle_als_gelesen_markieren(
        self, modul_id: str | None = None, typ: QuellenTyp | None = None, nur_allgemein: bool = False
    ) -> int:
        """Markiert alle Einträge des aktuellen Filters (US-11 AK5)."""
        anzahl = 0
        for e in self.neuigkeiten(modul_id, typ, nur_ungelesen=True, nur_allgemein=nur_allgemein):
            anzahl += int(self._repo.als_gelesen(e.typ, e.id, self._uhr()))
        return anzahl

    def ungelesen_je_modul(self) -> dict[str | None, int]:
        return self._repo.ungelesen_je_modul()
