"""Nichtfunktionale Anforderungen und ADR-06 als automatische Akzeptanztests (docs/requirements/05-nfr.md)."""

import logging
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from studip_tutor.domaene.modelle import MAX_TOKENS_ABSCHNITT, QuellenTyp
from studip_tutor.steuerung.api import erstelle_app
from tests.conftest import baue_umgebung

KOPF = {"X-StudIP-Tutor": "1"}
TESTPASSWORT = "Geheim-Test-4711!"

# 20 Suchanfragen zum Testmaterial und darüber hinaus (NFR-04)
TESTSUCHEN = [
    ("dritte Normalform", "k-db"),
    ("Normalformen", "k-db"),
    ("schwache Entität", "k-db"),
    ("Drei-Ebenen-Architektur", "k-db"),
    ("LEFT OUTER JOIN", "k-db"),
    ("Kardinalitäten ER-Modell", "k-db"),
    ("Primärschlüssel", "k-db"),
    ("Aufgabe 2 Blatt 5", "k-db"),
    ("BCNF", "k-db"),
    ("GROUP BY", "k-db"),
    ("/24-Netz Hosts", "k-cn"),
    ("Routing", "k-cn"),
    ("Wireshark", "k-cn"),
    ("Produktregel", "k-m2"),
    ("Folge konvergiert", "k-m2"),
    ("Schichtenarchitektur", "k-se"),
    ("Projektteams", "k-se"),
    ("useState", "k-wm"),
    ("Normalisierung", None),
    ("Prüfungsanmeldung", None),
]


@pytest.fixture
def mit_passwort(tmp_path, caplog):
    """Anmeldung mit Testpasswort, Sync und 20 Suchanfragen über die API."""
    from studip_tutor.demo.studip import demo_fabrik

    umgebung = baue_umgebung(tmp_path)
    welt = umgebung.welt
    fabrik = demo_fabrik(welt)
    umgebung.dienste.anmeldung._fabrik = lambda benutzer, passwort: fabrik(benutzer, "demo" if passwort == TESTPASSWORT else passwort)
    caplog.set_level(logging.DEBUG)
    api = TestClient(erstelle_app(umgebung.dienste), base_url="http://127.0.0.1:8765")
    assert api.post("/api/anmelden", json={"benutzer": "demo", "passwort": TESTPASSWORT}, headers=KOPF).status_code == 200
    assert api.post("/api/sync", headers=KOPF).status_code == 200
    ergebnisse = []
    for anfrage, modul in TESTSUCHEN:
        params = {"q": anfrage, **({"modul": modul} if modul else {})}
        ergebnisse.append(api.get("/api/inhaltssuche", params=params).json()["treffer"])
    return umgebung, ergebnisse, caplog


def test_nfr01_passwort_in_keiner_datei_und_keinem_log(mit_passwort):
    """NFR-01: Volltextsuche nach dem Testpasswort im Datenordner und im Log ergibt 0 Treffer."""
    umgebung, _, caplog = mit_passwort
    umgebung.db.verbindung.execute("PRAGMA wal_checkpoint(FULL)")
    gesucht = TESTPASSWORT.encode("utf-8")
    treffer = [p for p in umgebung.daten.rglob("*") if p.is_file() and gesucht in p.read_bytes()]
    assert treffer == []
    assert TESTPASSWORT not in caplog.text
    assert umgebung.credentials.lesen("demo") == TESTPASSWORT  # nur im Schlüsselbund


def test_nfr04_jeder_treffer_hat_eine_existierende_quelle(mit_passwort):
    """NFR-04: 100 % der Treffer nennen eine Quelle, und die Stelle existiert."""
    umgebung, ergebnisse, _ = mit_passwort
    mit_treffern = [r for r in ergebnisse if r]
    assert len(mit_treffern) >= 18  # fast alle Suchanfragen sind im Demo-Material auffindbar
    for treffer in mit_treffern:
        for t in treffer:
            assert t["quelle"], t
            if t["typ"] == "DATEI":
                datei = umgebung.repo.datei(t["quelle_id"])
                markdown = Path(datei.markdown_pfad).read_text(encoding="utf-8")
                if t["seite"]:
                    assert f"<!-- Seite {t['seite']} -->" in markdown


def test_adr06_abschnitte_hoechstens_400_token(mit_passwort):
    """ADR-06: Kein Abschnitt im Suchindex ist größer als 400 Token (geschätzt)."""
    umgebung, _, _ = mit_passwort
    groesster = umgebung.db.abfrage("SELECT MAX(tokens) AS m FROM abschnitt")[0]["m"]
    assert 0 < groesster <= MAX_TOKENS_ABSCHNITT


def test_nfr02_nfr03_suche_baut_keine_verbindung_nach_aussen_auf(synchronisiert, monkeypatch):
    """NFR-02 und NFR-03: 20 Suchanfragen, 0 Verbindungen nach außen (Netzwerkmitschnitt per httpx)."""
    gesendet = []
    original = httpx.Client.send
    monkeypatch.setattr(httpx.Client, "send", lambda self, anfrage, **kw: gesendet.append(anfrage) or original(self, anfrage, **kw))
    for anfrage, modul in TESTSUCHEN:
        synchronisiert.dienste.inhaltssuche.suchen(anfrage, modul)
    assert gesendet == []


def test_us16_ak6_suche_findet_auch_nachrichten(synchronisiert):
    treffer = synchronisiert.dienste.inhaltssuche.suchen("Aufgabe 2 Bestellung", "k-db")
    assert QuellenTyp.NACHRICHT in {t.quelle_typ for t in treffer}
