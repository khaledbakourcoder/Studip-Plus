"""Erzeugt kleine, echte PDF- und PPTX-Dateien für Demo und Tests."""

from __future__ import annotations

import io


def _pdf_text(zeile: str) -> bytes:
    roh = zeile.encode("cp1252", errors="replace")
    return roh.replace(b"\\", b"\\\\").replace(b"(", b"\\(").replace(b")", b"\\)")


def pdf_aus_seiten(seiten: list[list[str]]) -> bytes:
    """Baut ein PDF mit einer Seite pro Eintrag, jede Seite mit den angegebenen Zeilen.

    Eine leere Zeilenliste ergibt eine Seite ohne Text, wie bei einem Scan.
    """
    objekte: list[bytes] = []
    seiten_ids = []
    erste_seite = 4
    for i, zeilen in enumerate(seiten):
        seite_id = erste_seite + 2 * i
        inhalt_id = seite_id + 1
        seiten_ids.append(seite_id)
        strom = b"BT /F1 12 Tf 50 780 Td 16 TL " + b" ".join(b"(" + _pdf_text(z) + b") Tj T*" for z in zeilen) + b" ET"
        objekte.append(
            b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents %d 0 R >>" % inhalt_id
        )
        objekte.append(b"<< /Length %d >>\nstream\n" % len(strom) + strom + b"\nendstream")
    kopf = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [" + b" ".join(b"%d 0 R" % s for s in seiten_ids) + b"] /Count %d >>" % len(seiten_ids),
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    ]
    alle = kopf + objekte
    ausgabe = io.BytesIO()
    ausgabe.write(b"%PDF-1.4\n")
    positionen = []
    for nummer, objekt in enumerate(alle, start=1):
        positionen.append(ausgabe.tell())
        ausgabe.write(b"%d 0 obj\n" % nummer + objekt + b"\nendobj\n")
    xref = ausgabe.tell()
    ausgabe.write(b"xref\n0 %d\n0000000000 65535 f \n" % (len(alle) + 1))
    for position in positionen:
        ausgabe.write(b"%010d 00000 n \n" % position)
    ausgabe.write(b"trailer\n<< /Size %d /Root 1 0 R >>\nstartxref\n%d\n%%%%EOF\n" % (len(alle) + 1, xref))
    return ausgabe.getvalue()


def pptx_aus_folien(folien: list[tuple[str, list[str]]]) -> bytes:
    """Baut eine PPTX-Datei mit Titel und Aufzählungspunkten pro Folie."""
    from pptx import Presentation

    praesentation = Presentation()
    layout = praesentation.slide_layouts[1]
    for titel, punkte in folien:
        folie = praesentation.slides.add_slide(layout)
        folie.shapes.title.text = titel
        rahmen = folie.placeholders[1].text_frame
        rahmen.text = punkte[0] if punkte else ""
        for punkt in punkte[1:]:
            rahmen.add_paragraph().text = punkt
    ausgabe = io.BytesIO()
    praesentation.save(ausgabe)
    return ausgabe.getvalue()
