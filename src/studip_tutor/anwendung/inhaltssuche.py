"""Inhaltssuche: Volltextsuche in Dateien, Ankündigungen und Nachrichten, jeder Treffer mit Quelle (US-09, NFR-04, ADR-06).

Dieses Modul importiert weder den Stud.IP-Client noch den Schlüsselbund noch den
NachrichtenService. Ein Architekturtest prüft das.
"""

from __future__ import annotations

from studip_tutor.domaene.modelle import Treffer
from studip_tutor.infrastruktur.suchindex import ISearchIndex

MAX_TREFFER = 20


class InhaltsSucheService:
    def __init__(self, index: ISearchIndex):
        self._index = index

    def suchen(self, anfrage: str, modul_id: str | None = None, anzahl: int = MAX_TREFFER) -> list[Treffer]:
        """Beste Abschnitte zur Anfrage, der beste zuerst. Ohne ``modul_id`` über alle Module (US-09 AK2, AK7)."""
        anfrage = anfrage.strip()
        if not anfrage:
            return []
        return self._index.suchen(anfrage, modul_id, anzahl)
