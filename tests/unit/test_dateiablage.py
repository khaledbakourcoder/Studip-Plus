"""Dateinamen unter Windows (US-04 AK5) und Schutz der Ablage."""

import pytest

from studip_tutor.infrastruktur.dateiablage import LokaleDateiablage, bereinigter_name


@pytest.mark.parametrize(
    "roh, erwartet",
    [
        ("Blatt 1: Lösung?.pdf", "Blatt 1_ Lösung_.pdf"),
        ('a<b>c|d"e*.txt', "a_b_c_d_e_.txt"),
        ("CON.txt", "_CON.txt"),
        ("Ordner. ", "Ordner"),
        ("..", "_"),
    ],
)
def test_bereinigter_name(roh, erwartet):
    assert bereinigter_name(roh) == erwartet


def test_struktur_kurs_ordner_datei(tmp_path):
    ablage = LokaleDateiablage(tmp_path)
    pfad = ablage.datei_speichern("Datenbanken", ["Übungsblätter"], "Blatt 5.pdf", b"%PDF")
    assert pfad == (tmp_path / "Datenbanken" / "Übungsblätter" / "Blatt 5.pdf").resolve()
    assert pfad.read_bytes() == b"%PDF"
    assert not list(tmp_path.rglob("*.teil"))


def test_pfadangriff_bleibt_in_der_ablage(tmp_path):
    ablage = LokaleDateiablage(tmp_path / "ablage")
    pfad = ablage.datei_speichern("..", ["..", "..\\..\\windows"], "../../boese.txt", b"x")
    assert (tmp_path / "ablage").resolve() in pfad.parents


def test_oeffnen_ausserhalb_wird_abgelehnt(tmp_path):
    ablage = LokaleDateiablage(tmp_path / "ablage", oeffner=lambda p: None)
    with pytest.raises(ValueError):
        ablage.oeffnen(tmp_path / "anderswo.txt")
