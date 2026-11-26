"""Lokale Ablage der Originaldateien und ihrer Markdown-Fassungen (ADR-03)."""

from __future__ import annotations

import os
import re
import subprocess
import sys
from pathlib import Path
from typing import Protocol

# Unter Windows unzulässige Zeichen und reservierte Namen (US-04 AK5)
_UNZULAESSIG = re.compile(r'[<>:"/\\|?*\x00-\x1f]')
_RESERVIERT = {"CON", "PRN", "AUX", "NUL", *(f"COM{i}" for i in range(1, 10)), *(f"LPT{i}" for i in range(1, 10))}


def bereinigter_name(name: str) -> str:
    """Macht aus einem Stud.IP-Namen einen gültigen Datei- oder Ordnernamen unter Windows."""
    sauber = _UNZULAESSIG.sub("_", name).strip().rstrip(". ")
    if not sauber or sauber in {".", ".."}:
        sauber = "_"
    if sauber.split(".")[0].upper() in _RESERVIERT:
        sauber = "_" + sauber
    return sauber[:150]


class IFileStore(Protocol):
    def datei_speichern(self, kurs: str, ordner: list[str], name: str, inhalt: bytes) -> Path: ...
    def markdown_speichern(self, original: Path, text: str) -> Path: ...
    def kursordner(self, kurs: str) -> Path: ...
    def oeffnen(self, pfad: Path) -> None: ...


class LokaleDateiablage:
    """Struktur ``<Wurzel>/<Kurs>/<Ordner>/<Datei>`` (US-04 AK1)."""

    def __init__(self, wurzel: Path, oeffner=None):
        self.wurzel = Path(wurzel).resolve()
        self.wurzel.mkdir(parents=True, exist_ok=True)
        self._oeffner = oeffner or _mit_standardprogramm_oeffnen

    def _innerhalb(self, pfad: Path) -> Path:
        pfad = pfad.resolve()
        if self.wurzel != pfad and self.wurzel not in pfad.parents:
            raise ValueError("Pfad liegt außerhalb der Ablage")
        return pfad

    def kursordner(self, kurs: str) -> Path:
        return self._innerhalb(self.wurzel / bereinigter_name(kurs))

    def datei_speichern(self, kurs: str, ordner: list[str], name: str, inhalt: bytes) -> Path:
        ziel = self.kursordner(kurs).joinpath(*(bereinigter_name(o) for o in ordner), bereinigter_name(name))
        ziel = self._innerhalb(ziel)
        ziel.parent.mkdir(parents=True, exist_ok=True)
        zwischen = ziel.with_name(ziel.name + ".teil")
        zwischen.write_bytes(inhalt)
        os.replace(zwischen, ziel)  # erst vollständig, dann sichtbar (NFR-06)
        return ziel

    def markdown_speichern(self, original: Path, text: str) -> Path:
        ziel = self._innerhalb(Path(original).with_name(Path(original).name + ".md"))
        ziel.write_text(text, encoding="utf-8")
        return ziel

    def oeffnen(self, pfad: Path) -> None:
        self._oeffner(self._innerhalb(Path(pfad)))


def _mit_standardprogramm_oeffnen(pfad: Path) -> None:
    """Öffnet Datei oder Ordner mit dem Standardprogramm des Betriebssystems (US-17 AK4, AK5)."""
    if sys.platform.startswith("win"):
        os.startfile(pfad)  # noqa: S606 – Pfad liegt geprüft in der Ablage
    elif sys.platform == "darwin":
        subprocess.run(["open", str(pfad)], check=False)
    else:
        subprocess.run(["xdg-open", str(pfad)], check=False)
