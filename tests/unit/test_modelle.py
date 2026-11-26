"""Fachregeln der Domäne (docs/design/01-klassendiagramm.md, Fachregeln)."""

from datetime import datetime, timedelta, timezone

import pytest

from studip_tutor.domaene.modelle import (
    MAX_DATEIGROESSE,
    Datei,
    Kurs,
    QuellenTyp,
    Semester,
    Termin,
    Treffer,
    aktuelles_semester,
    tokens_schaetzen,
)

T0 = datetime(2026, 10, 1, 12, 0, tzinfo=timezone.utc)


def datei(**aenderungen) -> Datei:
    werte = dict(id="r1", ordner_id="o1", datei_id="f1", name="Blatt 5.pdf", chdate=T0, groesse=1000, mime_typ="application/pdf")
    werte.update(aenderungen)
    return Datei(**werte)


class TestDeltaRegel:
    """US-05 AK3: Änderungsdatum, Größe oder zugrunde liegende Datei."""

    def test_gleiche_datei_ist_unveraendert(self):
        assert not datei().hat_sich_geaendert(datei())

    @pytest.mark.parametrize("feld, wert", [("chdate", T0 + timedelta(minutes=1)), ("groesse", 1001), ("datei_id", "f2")])
    def test_jede_aenderung_zaehlt(self, feld, wert):
        assert datei(**{feld: wert}).hat_sich_geaendert(datei())

    def test_name_allein_ist_keine_aenderung(self):
        assert not datei(name="Blatt 5 neu.pdf").hat_sich_geaendert(datei())


class TestAusschluss:
    """US-04 AK4 und unterstützte Dateitypen."""

    def test_pdf_wird_uebernommen(self):
        assert datei().ausschlussgrund() is None

    def test_zu_gross(self):
        assert datei(groesse=MAX_DATEIGROESSE + 1).ausschlussgrund() == "größer als 50 MB"

    def test_genau_50_mb_ist_erlaubt(self):
        assert datei(groesse=MAX_DATEIGROESSE).ausschlussgrund() is None

    def test_nicht_herunterladbar(self):
        assert datei(herunterladbar=False).ausschlussgrund() == "nicht herunterladbar"

    @pytest.mark.parametrize("name, mime", [("video.mp4", "video/mp4"), ("projekt.zip", "application/zip"), ("abfrage.sql", "application/octet-stream")])
    def test_nicht_unterstuetzt(self, name, mime):
        assert datei(name=name, mime_typ=mime).ausschlussgrund() == "Dateityp nicht unterstützt"

    @pytest.mark.parametrize("name", ["a.PPTX", "b.docx", "c.xlsx", "d.csv", "e.txt"])
    def test_unterstuetzt_nach_endung(self, name):
        assert datei(name=name, mime_typ=None).ist_unterstuetzt()


def semester(sid, beginn_tage, ende_tage, aktuell=False):
    return Semester(sid, sid, T0 + timedelta(days=beginn_tage), T0 + timedelta(days=ende_tage), aktuell)


class TestSemester:
    def test_kurs_im_aktuellen_semester(self):
        alle = {"s1": semester("s1", -30, 120, True)}
        assert Kurs("k", "K", start_semester_id="s1").liegt_in(alle["s1"], alle)

    def test_kurs_aus_altem_semester_nicht(self):
        alle = {"alt": semester("alt", -300, -31), "neu": semester("neu", -30, 120, True)}
        assert not Kurs("k", "K", start_semester_id="alt", end_semester_id="alt").liegt_in(alle["neu"], alle)

    def test_kurs_ueber_mehrere_semester(self):
        alle = {"alt": semester("alt", -300, -31), "neu": semester("neu", -30, 120), "spaeter": semester("spaeter", 121, 300)}
        assert Kurs("k", "K", start_semester_id="alt", end_semester_id="spaeter").liegt_in(alle["neu"], alle)

    def test_aktuelles_semester_ueber_kennzeichen_oder_datum(self):
        alt, neu = semester("alt", -300, -31), semester("neu", -30, 120)
        assert aktuelles_semester([alt, neu], T0) is neu
        neu.ist_aktuell = False
        alt.ist_aktuell = True
        assert aktuelles_semester([alt, neu], T0) is alt


def test_termin_laeuft():
    t = Termin("t", "k", T0, T0 + timedelta(minutes=90))
    assert t.laeuft(T0 + timedelta(minutes=10))
    assert not t.laeuft(T0 - timedelta(minutes=1))
    assert not t.laeuft(T0 + timedelta(minutes=91))


class TestQuellenangabe:
    """NFR-04: Datei mit Seite bzw. Folie, sonst Titel mit Datum."""

    def test_pdf_mit_seite(self):
        assert Treffer(QuellenTyp.DATEI, "Blatt 5.pdf", "x", seite=2, modul_name="Datenbanken").quelle_beschreiben() == "Datenbanken · Blatt 5.pdf, Seite 2"

    def test_pptx_mit_folie(self):
        assert Treffer(QuellenTyp.DATEI, "DB-03.pptx", "x", seite=31).quelle_beschreiben() == "DB-03.pptx, Folie 31"

    def test_nachricht_mit_datum(self):
        t = Treffer(QuellenTyp.NACHRICHT, "Hinweis", "x", datum=T0)
        assert t.quelle_beschreiben() == "E-Mail „Hinweis“, 01.10.2026"


def test_token_schaetzung():
    assert tokens_schaetzen("a" * 300) == 100
    assert tokens_schaetzen("") == 1
