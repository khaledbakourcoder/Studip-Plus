"""Anmelden und Zugangsdaten sichern (US-01, US-02, NFR-01).

Das Passwort geht nur an Stud.IP und in den Schlüsselbund. In der Datenbank stehen nur
Benutzername und Name (keine Geheimnisse).
"""

from __future__ import annotations

from typing import Callable

from studip_tutor.domaene.modelle import Person
from studip_tutor.infrastruktur.credentials import ICredentials
from studip_tutor.infrastruktur.repository import IRepository
from studip_tutor.infrastruktur.studip_client import IStudIP

StudIPFabrik = Callable[[str, str], IStudIP]


class AnmeldeService:
    def __init__(self, fabrik: StudIPFabrik, credentials: ICredentials, repo: IRepository):
        self._fabrik = fabrik
        self._credentials = credentials
        self._repo = repo

    def anmelden(self, benutzer: str, passwort: str) -> Person:
        """Prüft die Zugangsdaten bei Stud.IP und speichert sie erst danach (US-01 AK2, AK3)."""
        person = self._fabrik(benutzer, passwort).nutzer()  # wirft AnmeldungFehlgeschlagen oder StudIPNichtErreichbar
        self._credentials.speichern(benutzer, passwort)
        self._repo.einstellung_schreiben("benutzer", benutzer)
        self._repo.einstellung_schreiben("nutzer_name", person.name or benutzer)
        return person

    def client(self) -> IStudIP | None:
        """Client mit gespeicherten Zugangsdaten, ohne erneute Eingabe (US-02 AK3)."""
        benutzer = self._repo.einstellung_lesen("benutzer")
        if not benutzer:
            return None
        passwort = self._credentials.lesen(benutzer)
        if not passwort:
            return None
        return self._fabrik(benutzer, passwort)

    def status(self) -> dict:
        benutzer = self._repo.einstellung_lesen("benutzer")
        angemeldet = bool(benutzer and self._credentials.lesen(benutzer))
        return {"angemeldet": angemeldet, "name": self._repo.einstellung_lesen("nutzer_name") if angemeldet else None}
