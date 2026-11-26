"""Daten für das Dashboard „Mein Tag“: heutige Termine, Module, Kennzahlen (US-13, US-11, US-16)."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timedelta, tzinfo
from typing import Callable

from studip_tutor.anwendung.nachrichten import NachrichtenService
from studip_tutor.domaene.modelle import Modul, Neuigkeit, QuellenTyp, Termin, jetzt_utc
from studip_tutor.infrastruktur.repository import IRepository


@dataclass
class ModulZeile:
    modul: Modul
    ungelesen: int
    naechster_termin: Termin | None
    details: dict


@dataclass
class MeinTag:
    jetzt: datetime
    termine: list[tuple[Termin, str, str]]
    module: list[ModulZeile]
    kennzahlen: dict[str, int]
    neueste: list[Neuigkeit]
    allgemein: list[Neuigkeit]
    ungelesen_allgemein: int = 0
    semester: str | None = None
    letzter_sync: datetime | None = None
    hinweise: list[str] = field(default_factory=list)


class UebersichtService:
    def __init__(
        self,
        repo: IRepository,
        nachrichten: NachrichtenService,
        uhr: Callable[[], datetime] = jetzt_utc,
        zeitzone: tzinfo | None = None,
    ):
        self._repo = repo
        self._nachrichten = nachrichten
        self._uhr = uhr
        self._zeitzone = zeitzone or datetime.now().astimezone().tzinfo

    def letzter_sync(self) -> datetime | None:
        return self._repo.letzter_sync()

    def heute(self) -> tuple[datetime, datetime]:
        """Beginn und Ende des heutigen Tages in Ortszeit."""
        lokal = self._uhr().astimezone(self._zeitzone)
        beginn = lokal.replace(hour=0, minute=0, second=0, microsecond=0)
        return beginn, beginn + timedelta(days=1)

    def module(self) -> list[ModulZeile]:
        jetzt = self._uhr()
        ungelesen = self._nachrichten.ungelesen_je_modul()
        return [
            ModulZeile(m, ungelesen.get(m.id, 0), self._repo.naechster_termin(m.id, jetzt), self._repo.modul_details(m.id))
            for m in self._repo.module()
        ]

    def mein_tag(self) -> MeinTag:
        beginn, ende = self.heute()
        alle = self._nachrichten.neuigkeiten()
        ungelesen = [e for e in alle if not e.gelesen]
        module = self.module()
        semester = next((z.details.get("semester") for z in module if z.details.get("semester")), None)
        return MeinTag(
            jetzt=self._uhr(),
            termine=self._repo.termine_zwischen(beginn, ende),
            module=module,
            kennzahlen={
                "dateien": sum(1 for e in ungelesen if e.typ is QuellenTyp.DATEI),
                "ankuendigungen": sum(1 for e in ungelesen if e.typ is QuellenTyp.ANKUENDIGUNG),
                "nachrichten": sum(1 for e in ungelesen if e.typ is QuellenTyp.NACHRICHT),
            },
            neueste=[e for e in ungelesen if e.modul_id is not None][:5],
            allgemein=[e for e in alle if e.typ is QuellenTyp.NACHRICHT and e.modul_id is None][:6],
            ungelesen_allgemein=sum(1 for e in ungelesen if e.modul_id is None),
            semester=semester,
            letzter_sync=self._repo.letzter_sync(),
        )
