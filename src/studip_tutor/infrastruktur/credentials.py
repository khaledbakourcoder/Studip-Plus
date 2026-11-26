"""Zugangsdaten nur im Schlüsselbund des Betriebssystems (ADR-04, NFR-01)."""

from __future__ import annotations

from typing import Protocol

DIENST = "studip-tutor"


class ICredentials(Protocol):
    def lesen(self, konto: str) -> str | None: ...
    def speichern(self, konto: str, geheimnis: str) -> None: ...
    def loeschen(self, konto: str) -> None: ...


class KeyringStore:
    """Unter Windows die Anmeldeinformationsverwaltung (US-02 AK1)."""

    def __init__(self, dienst: str = DIENST):
        import keyring

        self._keyring = keyring
        self._dienst = dienst

    def lesen(self, konto: str) -> str | None:
        return self._keyring.get_password(self._dienst, konto)

    def speichern(self, konto: str, geheimnis: str) -> None:
        self._keyring.set_password(self._dienst, konto, geheimnis)

    def loeschen(self, konto: str) -> None:
        try:
            self._keyring.delete_password(self._dienst, konto)
        except self._keyring.errors.PasswordDeleteError:
            pass


class SpeicherCredentials:
    """Hält Zugangsdaten nur im Arbeitsspeicher, für Tests und den Demo-Modus."""

    def __init__(self) -> None:
        self._daten: dict[str, str] = {}

    def lesen(self, konto: str) -> str | None:
        return self._daten.get(konto)

    def speichern(self, konto: str, geheimnis: str) -> None:
        self._daten[konto] = geheimnis

    def loeschen(self, konto: str) -> None:
        self._daten.pop(konto, None)
