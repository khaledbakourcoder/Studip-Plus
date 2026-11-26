"""Aufbereitung: Dateien und Texte in Abschnitte teilen und indizieren (US-07, ADR-06)."""

from __future__ import annotations

import re
from pathlib import Path

from studip_tutor.domaene.modelle import MAX_TOKENS_ABSCHNITT, ZEICHEN_PRO_TOKEN, Abschnitt, Datei, DateiStatus, QuellenTyp, tokens_schaetzen
from studip_tutor.infrastruktur.converter import IConverter
from studip_tutor.infrastruktur.dateiablage import IFileStore
from studip_tutor.infrastruktur.repository import IRepository
from studip_tutor.infrastruktur.suchindex import ISearchIndex


def seiten_zu_markdown(seiten: list[tuple[int | None, str]]) -> str:
    """Markdown mit Markierungen für Seiten- bzw. Foliengrenzen (US-07 AK2)."""
    teile = []
    for nummer, text in seiten:
        if nummer is not None:
            teile.append(f"<!-- Seite {nummer} -->")
        teile.append(text.strip())
    return "\n\n".join(teile).strip() + "\n"


def _zerteilen(text: str, max_tokens: int) -> list[str]:
    """Teilt einen zu langen Absatz an Satzgrenzen, notfalls hart nach Zeichen."""
    if tokens_schaetzen(text) <= max_tokens:
        return [text]
    stuecke, puffer = [], ""
    for satz in re.split(r"(?<=[.!?])\s+", text):
        while tokens_schaetzen(satz) > max_tokens:
            if puffer:
                stuecke.append(puffer)
                puffer = ""
            stuecke.append(satz[: max_tokens * ZEICHEN_PRO_TOKEN])
            satz = satz[max_tokens * ZEICHEN_PRO_TOKEN :]
        kandidat = f"{puffer} {satz}".strip()
        if tokens_schaetzen(kandidat) <= max_tokens:
            puffer = kandidat
        else:
            stuecke.append(puffer)
            puffer = satz
    if puffer:
        stuecke.append(puffer)
    return [s for s in stuecke if s.strip()]


def abschnitte_bilden(seiten: list[tuple[int | None, str]], max_tokens: int = MAX_TOKENS_ABSCHNITT) -> list[Abschnitt]:
    """Ein Abschnitt pro Seite oder Folie; zu lange Seiten werden an Absätzen weiter geteilt (ADR-06, Regel 2)."""
    ergebnis: list[Abschnitt] = []
    for seite, text in seiten:
        puffer = ""
        for absatz in (a.strip() for a in re.split(r"\n\s*\n", text)):
            if not absatz:
                continue
            for stueck in _zerteilen(absatz, max_tokens):
                kandidat = f"{puffer}\n\n{stueck}" if puffer else stueck
                if tokens_schaetzen(kandidat) <= max_tokens:
                    puffer = kandidat
                else:
                    ergebnis.append(Abschnitt(puffer, seite))
                    puffer = stueck
        if puffer:
            ergebnis.append(Abschnitt(puffer, seite))
    return ergebnis


class AufbereitungService:
    def __init__(self, converter: IConverter, index: ISearchIndex, ablage: IFileStore, repo: IRepository):
        self._converter = converter
        self._index = index
        self._ablage = ablage
        self._repo = repo

    def aufbereiten(self, datei: Datei, modul_id: str) -> DateiStatus:
        """Wandelt eine geladene Datei in Markdown um und indiziert sie (US-07 AK1, AK2, AK4)."""
        pfad = Path(datei.lokaler_pfad or "")
        try:
            seiten = self._converter.zu_seiten(pfad)
        except Exception:  # beschädigte oder unbekannte Datei: die übrigen laufen weiter (US-07 AK4)
            seiten = []
        if not any(text.strip() for _, text in seiten):
            self._repo.datei_status_setzen(datei.id, DateiStatus.NICHT_LESBAR, "kein auslesbarer Text, z. B. ein Scan")
            self._index.entfernen(QuellenTyp.DATEI, datei.id)
            return DateiStatus.NICHT_LESBAR
        markdown = self._ablage.markdown_speichern(pfad, seiten_zu_markdown(seiten))
        self._repo.markdown_pfad_setzen(datei.id, str(markdown))
        if datei.status is DateiStatus.NICHT_LESBAR:  # z. B. nach einer besseren Umwandlung
            datei.status, datei.grund = DateiStatus.AKTUELL, None
            self._repo.datei_status_setzen(datei.id, DateiStatus.AKTUELL)
        if datei.inhalt_hash and self._repo.gleicher_inhalt_indiziert(datei.inhalt_hash, modul_id, datei.id):
            self._index.entfernen(QuellenTyp.DATEI, datei.id)  # ADR-06, Regel 6
            return datei.status
        self._index.datei_indizieren(datei.id, modul_id, abschnitte_bilden(seiten))
        return datei.status

    def text_aufbereiten(self, typ: QuellenTyp, objekt_id: str, modul_ids: list[str | None], titel: str, text: str) -> None:
        """Ankündigungen und Nachrichten für die Inhaltssuche indizieren (US-09 AK2, US-16 AK6)."""
        abschnitte = abschnitte_bilden([(None, f"{titel}\n\n{text}".strip())])
        self._index.text_indizieren(typ, objekt_id, modul_ids, abschnitte)

    def entfernen(self, datei_id: str) -> None:
        self._index.entfernen(QuellenTyp.DATEI, datei_id)
