"""Start: belegter Port führt zu einem klaren Abbruch statt zur Seite eines anderen Servers."""

import socket
import sys

import pytest

from studip_tutor.start import DEMO_PORT, HOST, STANDARD_PORT, daten_leeren, main, port_frei


@pytest.fixture
def belegter_port():
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as server:
        server.bind((HOST, 0))
        server.listen()
        yield server.getsockname()[1]


def test_freier_und_belegter_port(belegter_port):
    assert not port_frei(belegter_port)
    with socket.socket() as probe:
        probe.bind((HOST, 0))
        frei = probe.getsockname()[1]
    assert port_frei(frei)


def test_start_bricht_bei_belegtem_port_ab(belegter_port, tmp_path):
    with pytest.raises(SystemExit) as abbruch:
        main(["--port", str(belegter_port), "--daten", str(tmp_path), "--kein-browser"])
    assert f"Port {belegter_port} ist schon belegt" in str(abbruch.value)
    assert not (tmp_path / "tutor.db").exists()  # nichts gestartet, nichts angelegt


def test_demo_hat_eigenen_port():
    assert DEMO_PORT != STANDARD_PORT


def test_daten_leeren_loescht_ordner(tmp_path):
    daten = tmp_path / "demo-daten"
    (daten / "Kurse").mkdir(parents=True)
    (daten / "tutor.db").write_text("x")
    daten_leeren(daten)
    assert not daten.exists()
    assert not (tmp_path / "demo-daten.alt").exists()


@pytest.mark.skipif(sys.platform != "win32", reason="nur Windows sperrt offene Dateien")
def test_daten_leeren_bricht_bei_offener_datenbank_ab(tmp_path):
    daten = tmp_path / "demo-daten"
    (daten / "Kurse").mkdir(parents=True)
    (daten / "Kurse" / "Folie.pdf").write_text("x")
    with open(daten / "tutor.db", "w"):  # wie eine laufende Demo
        with pytest.raises(SystemExit) as abbruch:
            daten_leeren(daten)
    assert "wird noch benutzt" in str(abbruch.value)
    assert (daten / "Kurse" / "Folie.pdf").exists()  # nichts halb gelöscht
