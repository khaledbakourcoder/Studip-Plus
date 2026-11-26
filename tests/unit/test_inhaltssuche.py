"""Inhaltssuche: Anfrage an den Suchindex, Ausschnitt und Aufräumen alter Vektor-Tabellen (US-09, ADR-06)."""

from studip_tutor.anwendung.inhaltssuche import MAX_TREFFER, InhaltsSucheService
from studip_tutor.domaene.modelle import QuellenTyp, Treffer
from studip_tutor.infrastruktur.repository import Datenbank


class FalscherIndex:
    """Merkt sich die Aufrufe und liefert feste Treffer."""

    def __init__(self):
        self.aufrufe = []

    def suchen(self, anfrage, modul_id, anzahl):
        self.aufrufe.append((anfrage, modul_id, anzahl))
        return [Treffer(QuellenTyp.DATEI, "Blatt 5.pdf", "Text", seite=1)]


def test_leere_anfrage_ruft_den_index_nicht_auf():
    index = FalscherIndex()
    assert InhaltsSucheService(index).suchen("   ") == []
    assert index.aufrufe == []


def test_anfrage_wird_bereinigt_und_weitergereicht():
    index = FalscherIndex()
    treffer = InhaltsSucheService(index).suchen("  Normalform ", "k-db")
    assert len(treffer) == 1
    assert index.aufrufe == [("Normalform", "k-db", MAX_TREFFER)]


def test_ausschnitt_kuerzt_und_entfernt_zeilenumbrueche():
    kurz = Treffer(QuellenTyp.DATEI, "a.pdf", "Erste Zeile\n\nzweite   Zeile")
    assert kurz.ausschnitt() == "Erste Zeile zweite Zeile"
    lang = Treffer(QuellenTyp.DATEI, "a.pdf", "wort " * 200)
    ausschnitt = lang.ausschnitt(50)
    assert len(ausschnitt) <= 50 and ausschnitt.endswith("…")


def test_alte_vektor_tabelle_wird_beim_oeffnen_entfernt(tmp_path):
    """Datenbanken aus der Zeit mit Bedeutungssuche enthalten noch abschnitt_vektor."""
    pfad = tmp_path / "tutor.db"
    Datenbank(pfad).schliessen()
    import sqlite3

    verbindung = sqlite3.connect(pfad)
    verbindung.execute("CREATE TABLE abschnitt_vektor (abschnitt_id INTEGER PRIMARY KEY, modell TEXT, vektor BLOB)")
    verbindung.commit()
    verbindung.close()

    db = Datenbank(pfad)
    namen = {z["name"] for z in db.abfrage("SELECT name FROM sqlite_master WHERE type = 'table'")}
    assert "abschnitt_vektor" not in namen
    assert "abschnitt" in namen
