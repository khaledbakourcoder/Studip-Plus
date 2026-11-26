"""Abschnitte bilden und Markdown mit Seitenmarken (US-07 AK2, ADR-06 Regel 2)."""

from studip_tutor.anwendung.aufbereitung import abschnitte_bilden, seiten_zu_markdown
from studip_tutor.domaene.modelle import MAX_TOKENS_ABSCHNITT


def test_markdown_hat_seitenmarken():
    md = seiten_zu_markdown([(1, "Erste Seite"), (2, "Zweite Seite")])
    assert "<!-- Seite 1 -->" in md and "<!-- Seite 2 -->" in md
    assert md.index("Erste Seite") < md.index("<!-- Seite 2 -->")


def test_ohne_seitennummer_keine_marke():
    assert "<!--" not in seiten_zu_markdown([(None, "Text aus einer TXT-Datei")])


def test_kurze_seite_ein_abschnitt_mit_seitennummer():
    abschnitte = abschnitte_bilden([(3, "Kurzer Text.")])
    assert len(abschnitte) == 1
    assert abschnitte[0].seite == 3


def test_lange_seite_wird_geteilt_und_bleibt_unter_400_token():
    absaetze = "\n\n".join(f"Absatz {i}: " + "Normalformen vermeiden Redundanz. " * 20 for i in range(12))
    abschnitte = abschnitte_bilden([(7, absaetze)])
    assert len(abschnitte) > 1
    assert all(a.tokens <= MAX_TOKENS_ABSCHNITT for a in abschnitte)
    assert all(a.seite == 7 for a in abschnitte)
    assert "Absatz 0" in abschnitte[0].inhalt and "Absatz 11" in abschnitte[-1].inhalt


def test_ein_riesiger_satz_ohne_punkt_wird_hart_geteilt():
    abschnitte = abschnitte_bilden([(1, "x" * 5000)])
    assert all(a.tokens <= MAX_TOKENS_ABSCHNITT for a in abschnitte)
    assert sum(len(a.inhalt) for a in abschnitte) == 5000


def test_leere_seiten_ergeben_keine_abschnitte():
    assert abschnitte_bilden([(1, "   "), (2, "")]) == []
