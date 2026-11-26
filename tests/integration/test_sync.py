"""Sync mit Demo-Stud.IP, echter SQLite-Datenbank, Dateiablage und MarkItDown.

Abgeleitet aus US-04, US-05, US-06, US-07, US-11, US-16 und NFR-06.
"""

from pathlib import Path

import pytest

from studip_tutor.demo.studip import PDF, DemoStudIP, _DemoDatei
from studip_tutor.domaene.modelle import DateiStatus, QuellenTyp
from studip_tutor.infrastruktur.studip_client import StudIPNichtErreichbar
from tests.conftest import baue_umgebung


def status(umgebung, datei_id):
    return umgebung.repo.datei(datei_id)


class TestErstsync:
    def test_dateien_liegen_in_kurs_ordner_datei(self, synchronisiert):
        """US-04 AK1."""
        d = status(synchronisiert, "f-b5")
        erwartet = synchronisiert.daten / "Kurse" / "Datenbanken" / "Übungsblätter" / "Blatt 5 – Normalformen.pdf"
        assert Path(d.lokaler_pfad) == erwartet.resolve()
        assert erwartet.read_bytes().startswith(b"%PDF")

    def test_abgabeordner_uebersprungen(self, synchronisiert):
        """US-04 AK2."""
        assert synchronisiert.repo.datei("f-abgabe") is None
        assert not list(synchronisiert.daten.rglob("Abgabe Blatt 4.pdf"))

    def test_kurs_ohne_dateibereich_ohne_fehler(self, umgebung):
        """US-04 AK3."""
        ergebnis = umgebung.sync()
        assert ergebnis.hinweise == []
        assert umgebung.repo.modul("k-info") is not None

    def test_zu_grosse_und_fremde_typen_mit_grund(self, synchronisiert):
        """US-04 AK4."""
        assert (status(synchronisiert, "f-video").status, status(synchronisiert, "f-video").grund) == (DateiStatus.UEBERSPRUNGEN, "größer als 50 MB")
        assert status(synchronisiert, "f-zip").grund == "Dateityp nicht unterstützt"
        assert status(synchronisiert, "f-video").lokaler_pfad is None

    def test_nur_kurse_des_aktuellen_semesters(self, synchronisiert):
        assert synchronisiert.repo.modul("k-alt") is None

    def test_erster_sync_zeigt_nichts_als_neu(self, synchronisiert):
        """07-datenbankschema.md, Lesestatus: Dateien AKTUELL, Ankündigungen gelesen, Nachrichten nach Stud.IP."""
        eintraege = synchronisiert.dienste.nachrichten.neuigkeiten(nur_ungelesen=True)
        assert {e.typ for e in eintraege} == {QuellenTyp.NACHRICHT}
        assert {e.titel for e in eintraege} == {"Hinweis zu Blatt 5, Aufgabe 2", "Prüfungsanmeldung bis 15.11.", "Teams für das Projekt"}

    def test_termine_und_lehrende(self, synchronisiert):
        details = synchronisiert.repo.modul_details("k-db")
        assert details["lehrende"] == ["Prof. Dr. Jansen"] and details["tutoren"] == ["Mira Petersen"]
        assert details["nummern"] == ["452520"]


class TestAufbereitung:
    def test_markdown_mit_seitenmarken(self, synchronisiert):
        """US-07 AK1 und AK2 für PDF und PPTX."""
        pdf = Path(status(synchronisiert, "f-b5").markdown_pfad).read_text(encoding="utf-8")
        pptx = Path(status(synchronisiert, "f-db03").markdown_pfad).read_text(encoding="utf-8")
        assert "<!-- Seite 1 -->" in pdf and "<!-- Seite 2 -->" in pdf and "dritte Normalform" in pdf
        assert "<!-- Seite 3 -->" in pptx and "BCNF" in pptx

    def test_scan_nicht_lesbar_andere_laufen_weiter(self, umgebung):
        """US-07 AK4."""
        ergebnis = umgebung.sync()
        assert ergebnis.nicht_lesbar == 1
        assert status(umgebung, "f-scan").status is DateiStatus.NICHT_LESBAR
        assert status(umgebung, "f-lab3").markdown_pfad

    def test_neue_aufbereitung_ohne_neuen_download(self, tmp_path):
        """Nach einer Änderung der Umwandlung bereitet der nächste Sync alles neu auf, lädt aber nichts."""
        from studip_tutor.anwendung.sync import AUFBEREITUNG_VERSION

        umgebung = baue_umgebung(tmp_path, mit_aenderungen=False)
        umgebung.sync()
        assert umgebung.repo.einstellung_lesen("aufbereitung_version") == AUFBEREITUNG_VERSION
        umgebung.repo.einstellung_schreiben("aufbereitung_version", "1")
        umgebung.db.verbindung.execute("DELETE FROM abschnitt WHERE datei_id = 'f-b5'")
        zweiter = umgebung.client()
        umgebung.sync(zweiter)
        assert zweiter.heruntergeladen == []
        seiten = {r["seite"] for r in umgebung.db.abfrage("SELECT seite FROM abschnitt WHERE datei_id = 'f-b5'")}
        assert seiten == {1, 2}
        assert umgebung.repo.einstellung_lesen("aufbereitung_version") == AUFBEREITUNG_VERSION

    def test_gleicher_inhalt_nur_einmal_indiziert(self, tmp_path):
        """ADR-06, Regel 6."""
        umgebung = baue_umgebung(tmp_path)
        umgebung.welt.zusaetzlich["k-db"] = [_DemoDatei("f-kopie", "db-vl", "Blatt 5 – Normalformen.pdf", PDF, 1)]
        umgebung.sync()
        zeilen = umgebung.db.abfrage("SELECT DISTINCT datei_id FROM abschnitt WHERE datei_id IN ('f-b5', 'f-kopie')")
        assert len(zeilen) == 1


class TestDelta:
    def test_ohne_aenderung_wird_nichts_geladen(self, tmp_path):
        """US-05 AK1."""
        umgebung = baue_umgebung(tmp_path, mit_aenderungen=False)
        umgebung.sync()
        zweiter = umgebung.client()
        ergebnis = umgebung.sync(zweiter)
        assert zweiter.heruntergeladen == []
        assert (ergebnis.neu, ergebnis.geaendert) == (0, 0)

    def test_nur_neue_und_geaenderte_dateien(self, synchronisiert):
        """US-05 AK2 und AK3: im zweiten Sync ist Blatt 6 neu und CN-06 geändert."""
        zweiter = synchronisiert.client()
        ergebnis = synchronisiert.sync(zweiter)
        assert sorted(zweiter.heruntergeladen) == ["f-b6", "f-cn06"]
        assert (ergebnis.neu, ergebnis.geaendert) == (1, 1)
        assert status(synchronisiert, "f-b6").status is DateiStatus.NEU
        assert status(synchronisiert, "f-cn06").status is DateiStatus.GEAENDERT

    def test_geloeschte_datei_wird_entfernt_markiert(self, synchronisiert):
        """US-06 AK1."""
        synchronisiert.welt.entfernt.add("f-b5")
        ergebnis = synchronisiert.sync()
        assert ergebnis.entfernt == 1
        assert status(synchronisiert, "f-b5").status is DateiStatus.ENTFERNT
        treffer = synchronisiert.index.suchen("Normalform Bestellung", "k-db", 5)
        assert all(t.titel != "Blatt 5 – Normalformen.pdf" for t in treffer)

    def test_abbruch_und_fortsetzung(self, tmp_path):
        """NFR-06: Nach Abbruch lädt der nächste Sync genau die fehlenden Dateien."""
        umgebung = baue_umgebung(tmp_path, mit_aenderungen=False)

        class Abbrechend(DemoStudIP):
            def herunterladen(self, datei_ref_id):
                if len(self.heruntergeladen) >= 4:
                    raise StudIPNichtErreichbar("WLAN weg")
                return super().herunterladen(datei_ref_id)

        erster = Abbrechend(umgebung.welt)
        with pytest.raises(StudIPNichtErreichbar):
            umgebung.sync(erster)
        geladen = set(erster.heruntergeladen[:4])
        assert all(Path(status(umgebung, d).lokaler_pfad).exists() for d in geladen)
        lauf = umgebung.db.abfrage("SELECT status FROM sync_lauf ORDER BY id DESC LIMIT 1")[0]["status"]
        assert lauf == "ABGEBROCHEN"

        zweiter = umgebung.client()
        umgebung.sync(zweiter)
        assert geladen.isdisjoint(zweiter.heruntergeladen)
        alle = {r["id"] for r in umgebung.db.abfrage("SELECT id FROM datei WHERE lokaler_pfad IS NOT NULL")}
        assert alle == geladen | set(zweiter.heruntergeladen)


class TestNeuigkeitenUndNachrichten:
    def test_aenderungen_erscheinen_als_neuigkeiten(self, synchronisiert):
        """US-11 AK1, AK2, AK4."""
        synchronisiert.sync()
        neu = synchronisiert.dienste.nachrichten.neuigkeiten(nur_ungelesen=True)
        titel = {e.titel: e for e in neu}
        assert titel["Blatt 6 – Transaktionen.pdf"].unterzeile == "Neue Datei in Übungsblätter"
        assert titel["CN-06 Routing.pdf"].unterzeile == "Geänderte Datei in Vorlesungsfolien"
        assert titel["Zusatztutorium Analysis"].typ is QuellenTyp.ANKUENDIGUNG
        ungelesen = synchronisiert.dienste.nachrichten.ungelesen_je_modul()
        assert ungelesen["k-db"] == 2 and ungelesen["k-cn"] == 2 and ungelesen["k-m2"] == 1

    def test_als_gelesen_markieren(self, synchronisiert):
        """US-11 AK5 und US-16 AK5: nur lokal, zählt nicht mehr."""
        dienst = synchronisiert.dienste.nachrichten
        assert dienst.als_gelesen_markieren(QuellenTyp.NACHRICHT, "m-blatt5")
        assert dienst.ungelesen_je_modul()["k-db"] == 0
        assert not dienst.als_gelesen_markieren(QuellenTyp.NACHRICHT, "m-blatt5")  # schon gelesen

    def test_gelesen_bleibt_nach_sync_erhalten(self, synchronisiert):
        synchronisiert.dienste.nachrichten.als_gelesen_markieren(QuellenTyp.NACHRICHT, "m-blatt5")
        synchronisiert.sync()
        e = next(e for e in synchronisiert.dienste.nachrichten.neuigkeiten() if e.id == "m-blatt5")
        assert e.gelesen

    def test_geaenderte_datei_wird_wieder_ungelesen(self, synchronisiert):
        """Der Sync setzt ``gelesen_am`` nur bei einer geänderten Datei zurück (07-datenbankschema.md)."""
        synchronisiert.sync()
        dienst = synchronisiert.dienste.nachrichten
        dienst.als_gelesen_markieren(QuellenTyp.DATEI, "f-cn06")
        datei = synchronisiert.repo.datei("f-cn06")
        synchronisiert.repo.datei_speichern(datei)  # unveränderter Upsert
        assert next(e for e in dienst.neuigkeiten() if e.id == "f-cn06").gelesen
        synchronisiert.repo.datei_speichern(datei, gelesen_zuruecksetzen=True)  # wie bei einer Änderung
        assert not next(e for e in dienst.neuigkeiten() if e.id == "f-cn06").gelesen

    def test_alle_als_gelesen_je_filter(self, synchronisiert):
        dienst = synchronisiert.dienste.nachrichten
        assert dienst.alle_als_gelesen_markieren(modul_id="k-db") == 1
        assert dienst.ungelesen_je_modul()["k-se"] == 1

    def test_nachrichten_beim_modul_und_allgemein(self, synchronisiert):
        """US-16 AK2 und AK7."""
        dienst = synchronisiert.dienste.nachrichten
        assert [e.titel for e in dienst.nachrichten_des_moduls("k-db")] == ["Hinweis zu Blatt 5, Aufgabe 2", "Folien zum relationalen Modell aktualisiert"]
        assert {e.titel for e in dienst.allgemeine_nachrichten()} == {"Prüfungsanmeldung bis 15.11.", "Wartung von Stud.IP am Samstag"}

    def test_nachricht_bei_mehreren_modulen(self, synchronisiert):
        """US-16 AK3: Lehrt der Absender in zwei Modulen, erscheint die Nachricht bei beiden."""
        synchronisiert.repo.lehrende_setzen("k-se", [("p-weber", "dozent"), ("p-jansen", "dozent")])
        assert "Hinweis zu Blatt 5, Aufgabe 2" in [e.titel for e in synchronisiert.dienste.nachrichten.nachrichten_des_moduls("k-se")]
        assert "Hinweis zu Blatt 5, Aufgabe 2" in [e.titel for e in synchronisiert.dienste.nachrichten.nachrichten_des_moduls("k-db")]


class TestFortschritt:
    def test_stand_waehrend_und_nach_dem_sync(self, umgebung):
        """Die Oberfläche sieht Kurs, Nummer und geladene Dateien, während der Sync läuft."""
        momente = []

        class Beobachtet(DemoStudIP):
            def herunterladen(self, datei_ref_id):
                momente.append(umgebung.dienste.sync.fortschritt())
                return super().herunterladen(datei_ref_id)

        assert umgebung.dienste.sync.fortschritt()["laeuft"] is False
        umgebung.sync(Beobachtet(umgebung.welt))
        assert momente and all(m["laeuft"] and m["phase"] == "kurs" for m in momente)
        assert {m["kurse_gesamt"] for m in momente} == {6}
        assert momente[0]["kurs"] == "Datenbanken" and momente[0]["kurs_nr"] == 1
        assert [m["dateien_geladen"] for m in momente] == list(range(len(momente)))
        ende = umgebung.dienste.sync.fortschritt()
        assert (ende["laeuft"], ende["phase"], ende["dateien_geladen"]) == (False, "fertig", len(momente))

    def test_abbruch_wird_gemeldet(self, umgebung):
        class Abbrechend(DemoStudIP):
            def herunterladen(self, datei_ref_id):
                raise StudIPNichtErreichbar("WLAN weg")

        with pytest.raises(StudIPNichtErreichbar):
            umgebung.sync(Abbrechend(umgebung.welt))
        ende = umgebung.dienste.sync.fortschritt()
        assert (ende["laeuft"], ende["phase"], ende["fehler"]) == (False, "abgebrochen", "WLAN weg")


class TestInhaltssucheNachSync:
    def test_suche_im_modul_nutzt_nur_dieses_modul(self, synchronisiert):
        """US-09 AK2 und AK3."""
        treffer = synchronisiert.dienste.inhaltssuche.suchen("dritte Normalform", "k-db")
        assert treffer and all(t.modul_id == "k-db" for t in treffer)
        assert any(t.titel == "Blatt 5 – Normalformen.pdf" and t.seite == 1 for t in treffer)

    def test_suche_ueber_alle_module(self, synchronisiert):
        """US-09 AK7."""
        treffer = synchronisiert.dienste.inhaltssuche.suchen("Normalisierung Prüfungsanmeldung", None)
        module = {t.modul_id for t in treffer}
        assert {"k-se", None} <= module

    def test_nichts_gefunden(self, synchronisiert):
        """US-09 AK4."""
        assert synchronisiert.dienste.inhaltssuche.suchen("Quantenchromodynamik", "k-db") == []
