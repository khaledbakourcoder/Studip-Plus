"""HTTP-API mit TestClient: Anmeldung, Sync, Ansichten, Lesestatus, Inhaltssuche und Schutzmaßnahmen."""

import pytest
from fastapi.testclient import TestClient

from studip_tutor.infrastruktur.studip_client import StudIPNichtErreichbar
from studip_tutor.steuerung.api import erstelle_app, kuerzel
from tests.conftest import baue_umgebung

KOPF = {"X-StudIP-Tutor": "1"}


def http(umgebung) -> TestClient:
    return TestClient(erstelle_app(umgebung.dienste), base_url="http://127.0.0.1:8765")


@pytest.fixture
def api(umgebung):
    return http(umgebung)


@pytest.fixture
def angemeldet(umgebung):
    client = http(umgebung)
    assert client.post("/api/anmelden", json={"benutzer": "demo", "passwort": "demo"}, headers=KOPF).status_code == 200
    assert client.post("/api/sync", headers=KOPF).status_code == 200
    return client


class TestAnmeldung:
    def test_status_vor_anmeldung(self, api):
        assert api.get("/api/status").json()["angemeldet"] is False

    def test_falsches_passwort(self, api, umgebung):
        """US-01 AK2: Meldung und nichts gespeichert."""
        antwort = api.post("/api/anmelden", json={"benutzer": "demo", "passwort": "falsch"}, headers=KOPF)
        assert antwort.status_code == 401
        assert antwort.json()["fehler"] == "Benutzername oder Passwort falsch"
        assert umgebung.credentials.lesen("demo") is None
        assert umgebung.repo.einstellung_lesen("benutzer") is None

    def test_studip_nicht_erreichbar(self, tmp_path):
        """US-01 AK3."""

        def fabrik(benutzer, passwort):
            raise StudIPNichtErreichbar()

        umgebung = baue_umgebung(tmp_path, fabrik=fabrik)
        antwort = http(umgebung).post("/api/anmelden", json={"benutzer": "a", "passwort": "b"}, headers=KOPF)
        assert (antwort.status_code, antwort.json()["fehler"]) == (503, "Stud.IP nicht erreichbar")
        assert umgebung.credentials.lesen("a") is None

    def test_erfolgreich_mit_name(self, api, umgebung):
        """US-01 AK1 und US-02 AK1."""
        antwort = api.post("/api/anmelden", json={"benutzer": "demo", "passwort": "demo"}, headers=KOPF)
        assert antwort.json() == {"name": "Alex Beispiel"}
        assert umgebung.credentials.lesen("demo") == "demo"
        status = api.get("/api/status").json()
        assert status["angemeldet"] and status["name"] == "Alex Beispiel"

    def test_angemeldet_nach_neustart(self, tmp_path):
        """US-02 AK3: gleiche Daten und Schlüsselbund, neue App-Instanz."""
        erste = baue_umgebung(tmp_path)
        http(erste).post("/api/anmelden", json={"benutzer": "demo", "passwort": "demo"}, headers=KOPF)
        zweite = baue_umgebung(tmp_path)
        zweite.dienste.anmeldung._credentials = erste.credentials  # derselbe Schlüsselbund
        assert http(zweite).get("/api/status").json()["angemeldet"] is True

    def test_sync_ohne_anmeldung(self, api):
        assert api.post("/api/sync", headers=KOPF).status_code == 401

    def test_fortschritt(self, api):
        assert api.get("/api/sync/fortschritt").json()["laeuft"] is False
        api.post("/api/anmelden", json={"benutzer": "demo", "passwort": "demo"}, headers=KOPF)
        api.post("/api/sync", headers=KOPF)
        stand = api.get("/api/sync/fortschritt").json()
        assert (stand["phase"], stand["kurse_gesamt"], stand["kurs_nr"]) == ("fertig", 6, 6)

    def test_studip_fehler_beim_sync_als_klare_meldung(self, tmp_path):
        """Statt „Fehler 500“ eine lesbare Meldung mit dem Grund aus Stud.IP."""
        from studip_tutor.demo.studip import DemoStudIP, DemoWelt
        from studip_tutor.infrastruktur.studip_client import StudIPFehler

        class Kaputt(DemoStudIP):
            def semester(self):
                raise StudIPFehler(404, "/jsonapi.php/v1/semesters")

        umgebung = baue_umgebung(tmp_path, fabrik=lambda b, p: Kaputt(DemoWelt()))
        client = http(umgebung)
        client.post("/api/anmelden", json={"benutzer": "a", "passwort": "b"}, headers=KOPF)
        antwort = client.post("/api/sync", headers=KOPF)
        assert antwort.status_code == 502
        assert antwort.json() == {"fehler": "Stud.IP meldet einen Fehler", "detail": "HTTP 404 bei /jsonapi.php/v1/semesters"}
        lauf = umgebung.db.abfrage("SELECT status FROM sync_lauf ORDER BY id DESC LIMIT 1")[0]["status"]
        assert lauf == "ABGEBROCHEN"


class TestAnsichten:
    def test_mein_tag(self, angemeldet):
        """US-13: drei Termine am 29.10.; Kennzahlen und Module."""
        t = angemeldet.get("/api/mein-tag").json()
        assert [x["modul_name"] for x in t["termine"]] == ["Mathematik 2", "Datenbanken", "Computernetze"]
        assert t["kennzahlen"] == {"dateien": 0, "ankuendigungen": 0, "nachrichten": 3, "termine": 3}
        assert t["semester"] == "WiSe 2026/27"
        assert {m["kuerzel"] for m in t["module"]} >= {"DB", "CN", "M2", "SE"}
        assert [e["titel"] for e in t["allgemein"]][0] == "Prüfungsanmeldung bis 15.11."

    def test_ausgefallener_termin(self, angemeldet, umgebung):
        """US-13 AK5: In der Demo fällt das Labor Computernetze in einer Woche aus."""
        from datetime import timedelta

        from tests.conftest import JETZT

        termine = umgebung.repo.termine_zwischen(JETZT, JETZT + timedelta(days=14))
        assert any(t.faellt_aus for t, modul_id, _ in termine if modul_id == "k-cn")

    def test_neuigkeiten_filter(self, angemeldet):
        alle = angemeldet.get("/api/neuigkeiten").json()["eintraege"]
        nachrichten = angemeldet.get("/api/neuigkeiten", params={"typ": "NACHRICHT", "nur_ungelesen": True}).json()["eintraege"]
        allgemein = angemeldet.get("/api/neuigkeiten", params={"allgemein": True}).json()["eintraege"]
        modul = angemeldet.get("/api/neuigkeiten", params={"modul": "k-db"}).json()["eintraege"]
        assert len(alle) > len(nachrichten) == 3
        assert {e["modul_name"] for e in allgemein} == {"Allgemein"}
        assert {e["modul_id"] for e in modul} == {"k-db"}

    def test_gelesen_markieren(self, angemeldet):
        """US-11 AK5 und US-16 AK5."""
        vorher = angemeldet.get("/api/module").json()["ungelesen_gesamt"]
        assert angemeldet.post("/api/gelesen", json={"typ": "NACHRICHT", "id": "m-blatt5"}, headers=KOPF).json() == {"geaendert": True}
        assert angemeldet.get("/api/module").json()["ungelesen_gesamt"] == vorher - 1
        assert angemeldet.post("/api/gelesen/alle", json={"allgemein": True}, headers=KOPF).json() == {"anzahl": 1}

    def test_dateien_eines_moduls(self, angemeldet):
        """US-17 AK1 bis AK3."""
        d = angemeldet.get("/api/module/k-db/dateien").json()
        assert {o["name"] for o in d["ordner"]} == {"Vorlesungsfolien", "Übungsblätter", "Labor"}
        assert d["gesamt"] == 7 and d["lesbar"] == 6
        scan = next(x for x in d["dateien"] if "Scan" in x["name"])
        assert scan["textstatus"] == "nicht durchsuchbar (kein Text)" and not scan["lesbar"]
        gesucht = angemeldet.get("/api/module/k-db/dateien", params={"suche": "BLATT"}).json()["dateien"]
        assert {x["name"] for x in gesucht} == {"Blatt 4 – ER-Modell.pdf", "Blatt 5 – Normalformen.pdf"}
        ordner = angemeldet.get("/api/module/k-db/dateien", params={"ordner": "Labor"}).json()["dateien"]
        assert {x["ordner"] for x in ordner} == {"Labor"}

    def test_suche_ueber_alle_module(self, angemeldet):
        namen = [x["name"] for x in angemeldet.get("/api/suche", params={"q": "übungsblatt"}).json()["dateien"]]
        assert set(namen) == {"Übungsblatt 3.pdf", "Übungsblatt 4.pdf"}

    def test_datei_oeffnen(self, angemeldet, umgebung):
        """US-17 AK4 und AK5 (der Öffner ist im Test ein Rekorder)."""
        assert angemeldet.post("/api/dateien/f-b5/oeffnen", headers=KOPF).status_code == 200
        assert angemeldet.post("/api/module/k-db/ordner-oeffnen", headers=KOPF).status_code == 200
        assert umgebung.geoeffnet[0].name == "Blatt 5 – Normalformen.pdf"
        assert umgebung.geoeffnet[1].name == "Datenbanken"
        assert angemeldet.post("/api/dateien/f-video/oeffnen", headers=KOPF).status_code == 404


class TestInhaltssuche:
    def test_treffer_mit_quelle_und_ausschnitt(self, angemeldet):
        """US-09 AK2 und NFR-04: Jeder Treffer nennt seine Quelle."""
        d = angemeldet.get("/api/inhaltssuche", params={"q": "dritte Normalform", "modul": "k-db"}).json()
        assert d["treffer"]
        assert any(t["quelle"] == "Datenbanken · Blatt 5 – Normalformen.pdf, Seite 1" for t in d["treffer"])
        for t in d["treffer"]:
            assert t["quelle"] and t["ausschnitt"] and len(t["ausschnitt"]) <= 300

    def test_nichts_gefunden(self, angemeldet):
        assert angemeldet.get("/api/inhaltssuche", params={"q": "Quantenchromodynamik", "modul": "k-db"}).json() == {"treffer": []}

    def test_leere_suche_ohne_treffer(self, angemeldet):
        assert angemeldet.get("/api/inhaltssuche", params={"q": "  "}).json() == {"treffer": []}

    def test_ueber_alle_module(self, angemeldet):
        """US-09 AK7: Ohne Modul wird in allen Modulen gesucht."""
        module = {t["modul_id"] for t in angemeldet.get("/api/inhaltssuche", params={"q": "Normalisierung Prüfungsanmeldung"}).json()["treffer"]}
        assert {"k-se", None} <= module

    def test_zu_lange_suche_abgelehnt(self, angemeldet):
        assert angemeldet.get("/api/inhaltssuche", params={"q": "a" * 201}).status_code == 422


class TestSchutz:
    def test_ohne_app_kennung_abgelehnt(self, api):
        """Fremde Webseiten können ändernde Anfragen nicht auslösen."""
        assert api.post("/api/anmelden", json={"benutzer": "demo", "passwort": "demo"}).status_code == 403

    def test_fremder_host_abgelehnt(self, umgebung):
        """Gegen DNS-Rebinding: nur 127.0.0.1 und localhost."""
        fremd = TestClient(erstelle_app(umgebung.dienste), base_url="http://boese.example")
        assert fremd.get("/api/status").status_code == 400

    def test_seite_und_sicherheitskoepfe(self, api):
        seite = api.get("/")
        assert seite.status_code == 200 and "StudIP-Tutor" in seite.text
        assert "default-src 'self'" in seite.headers["Content-Security-Policy"]
        assert api.get("/static/app.js").status_code == 200

    def test_keine_externen_quellen_in_der_oberflaeche(self, api):
        """NFR-03: Die Oberfläche lädt nichts aus dem Internet, auch keine Schriften."""
        for pfad in ["/", "/static/app.css", "/static/app.js"]:
            text = api.get(pfad).text
            assert "http://" not in text.replace("http://www.w3.org/2000/svg", "")
            assert "https://" not in text


@pytest.mark.parametrize("name, kurz", [("Datenbanken", "DB"), ("Computernetze", "CN"), ("Mathematik 2", "M2"),
                                         ("Software Engineering", "SE"), ("ERP-Systeme", "ERP"), ("#AP - Advanced Programming", "AP")])
def test_kuerzel(name, kurz):
    assert kuerzel(name) == kurz
