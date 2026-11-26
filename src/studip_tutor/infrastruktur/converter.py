"""Umwandlung in Text mit Seiten- bzw. Folienmarken (US-07, Adapter für MarkItDown)."""

from __future__ import annotations

import re
from pathlib import Path
from typing import Protocol

Seite = tuple[int | None, str]

_FOLIE = re.compile(r"<!--\s*Slide number:\s*(\d+)\s*-->")


class IConverter(Protocol):
    def zu_seiten(self, pfad: Path) -> list[Seite]: ...


class MarkItDownConverter:
    """Kapselt MarkItDown. Der Import ist langsam und passiert erst bei der ersten Datei.

    PDFs liest pdfminer (eine Abhängigkeit von MarkItDown) direkt: MarkItDown 0.1.9 fügt Seiten
    mit Tabellen- oder Formularlayout ohne Seitentrenner zusammen, dann gäbe es nur „Seite 1“.
    """

    def __init__(self) -> None:
        self._markitdown = None

    def _konvertieren(self, pfad: Path) -> str:
        if self._markitdown is None:
            from markitdown import MarkItDown

            self._markitdown = MarkItDown(enable_plugins=False)
        return self._markitdown.convert(str(pfad)).text_content or ""

    def zu_seiten(self, pfad: Path) -> list[Seite]:
        endung = pfad.suffix.lower()
        if endung in (".txt", ".csv"):
            return [(None, pfad.read_text(encoding="utf-8", errors="replace"))]
        if endung == ".pdf":
            from pdfminer.high_level import extract_text

            # pdfminer trennt Seiten mit einem Seitenvorschub
            seiten = extract_text(str(pfad)).split("\f")
            if seiten and not seiten[-1].strip():
                seiten = seiten[:-1]
            return [(i, s) for i, s in enumerate(seiten, start=1)]
        text = self._konvertieren(pfad)
        if endung == ".pptx":
            teile = _FOLIE.split(text)
            # teile = [vorspann, nummer1, text1, nummer2, text2, ...]
            return [(int(teile[i]), teile[i + 1]) for i in range(1, len(teile) - 1, 2)]
        return [(None, text)]
