"""FTS5-Suchindex (ADR-06, docs/design/07-datenbankschema.md)."""

from datetime import datetime, timezone

import pytest

from studip_tutor.domaene.modelle import Abschnitt, Datei, DateiStatus, Kurs, Nachricht, Ordner, QuellenTyp
from studip_tutor.infrastruktur.repository import Datenbank, SqliteRepository
from studip_tutor.infrastruktur.suchindex import Fts5Suchindex, suchanfrage

T0 = datetime(2026, 10, 1, tzinfo=timezone.utc)


@pytest.fixture
def index():
    db = Datenbank(":memory:")
    repo = SqliteRepository(db)
    from studip_tutor.domaene.modelle import Semester

    repo.semester_speichern(Semester("s", "WiSe", T0, T0.replace(year=2027), True))
    for kid, titel in [("k-db", "Datenbanken"), ("k-se", "Software Engineering")]:
        repo.kurs_speichern(Kurs(kid, titel, semester_id="s", modul_id=kid))
        repo.ordner_speichern(Ordner(f"o-{kid}", kid, "Folien"))
    repo.datei_speichern(Datei("d-db", "o-k-db", "f1", "Blatt 5.pdf", T0, 10, status=DateiStatus.AKTUELL))
    repo.datei_speichern(Datei("d-se", "o-k-se", "f2", "SE-05.pdf", T0, 10, status=DateiStatus.AKTUELL))
    repo.nachricht_speichern(Nachricht("n1", "Hinweis Blatt 5", "Nur Bestellung zerlegen", T0, "p1", "Prof. Jansen"))
    repo.nachricht_speichern(Nachricht("n2", "Prüfungsanmeldung", "Die Prüfungen beginnen im Februar", T0, "p2", "Koordination"))
    idx = Fts5Suchindex(db)
    idx.datei_indizieren("d-db", "k-db", [Abschnitt("Die dritte Normalform verbietet transitive Abhängigkeiten.", 1)])
    idx.datei_indizieren("d-se", "k-se", [Abschnitt("Normalisierung vermeidet Redundanz im Datenmodell.", 2)])
    idx.text_indizieren(QuellenTyp.NACHRICHT, "n1", ["k-db"], [Abschnitt("Hinweis Blatt 5: Nur die Relation Bestellung in dritte Normalform bringen.")])
    idx.text_indizieren(QuellenTyp.NACHRICHT, "n2", [None], [Abschnitt("Die Prüfungen beginnen im Februar.")])
    idx.repo = repo
    return idx


def test_suchanfrage_ohne_fuellwoerter():
    assert suchanfrage("Was ist die dritte Normalform?") == '"dritt"* OR "normalform"*'


def test_endungen_werden_gekappt():
    assert suchanfrage("Normalformen Prüfungen") == '"normalform"* OR "prüfung"*'


def test_kurze_begriffe_exakt():
    assert suchanfrage("SQL und 3NF") == '"sql" OR "3nf"'


def test_nur_fuellwoerter_ergibt_keine_anfrage(index):
    assert suchanfrage("Was ist das?") is None
    assert index.suchen("Was ist das?", None, 5) == []


def test_praefixsuche_findet_wortformen(index):
    treffer = index.suchen("Normalformen", "k-db", 5)
    assert {t.titel for t in treffer} == {"Blatt 5.pdf", "Hinweis Blatt 5"}


def test_modulfilter(index):
    """US-09 AK2: nur Abschnitte des Moduls."""
    assert all(t.modul_id == "k-se" for t in index.suchen("Normalisierung Normalform", "k-se", 5))


def test_ueber_alle_module_mit_allgemeinen_nachrichten(index):
    """US-09 AK7."""
    titel = {t.titel for t in index.suchen("Prüfungen Normalisierung", None, 5)}
    assert {"SE-05.pdf", "Prüfungsanmeldung"} <= titel


def test_umlaute_egal(index):
    assert [t.titel for t in index.suchen("prufungen", None, 5)] == ["Prüfungsanmeldung"]


def test_findet_dateien_und_nachrichten(index):
    """US-16 AK6: Nachrichten sind durchsuchbar wie Dateien."""
    typen = {t.quelle_typ for t in index.suchen("Normalform Bestellung", "k-db", 5)}
    assert QuellenTyp.DATEI in typen and QuellenTyp.NACHRICHT in typen


def test_anzahl_begrenzt(index):
    assert len(index.suchen("Normalform Normalisierung Prüfungen Bestellung", None, 2)) == 2


def test_entfernte_datei_nicht_mehr_gefunden(index):
    """US-06 AK1."""
    index.repo.datei_status_setzen("d-db", DateiStatus.ENTFERNT)
    assert all(t.titel != "Blatt 5.pdf" for t in index.suchen("Normalform", None, 5))


def test_neu_indizieren_ersetzt_alte_abschnitte(index):
    index.datei_indizieren("d-db", "k-db", [Abschnitt("Jetzt geht es um Transaktionen.", 1)])
    assert index.suchen("transitive", "k-db", 5) == []
    assert [t.titel for t in index.suchen("Transaktionen", "k-db", 5)] == ["Blatt 5.pdf"]
