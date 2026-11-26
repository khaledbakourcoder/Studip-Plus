"""Architekturregeln (ADR-01, NFR-02, docs/architecture/02-komponenten.md, 04-entwurfsprinzipien.md)."""

import ast
from pathlib import Path

import pytest

PAKET = Path(__file__).resolve().parents[2] / "src" / "studip_tutor"
DOKU = Path(__file__).resolve().parents[2] / "docs"

ERLAUBTE_AUSNAHMEN = {"AnmeldungFehlgeschlagen", "StudIPNichtErreichbar", "StudIPFehler"}


def importe(datei: Path) -> list[tuple[str, str]]:
    """(Modul, Name) aller Importe einer Datei."""
    baum = ast.parse(datei.read_text(encoding="utf-8"))
    ergebnis = []
    for knoten in ast.walk(baum):
        if isinstance(knoten, ast.ImportFrom) and knoten.module:
            ergebnis += [(knoten.module, a.name) for a in knoten.names]
        elif isinstance(knoten, ast.Import):
            ergebnis += [(a.name, "") for a in knoten.names]
    return ergebnis


def dateien(schicht: str) -> list[Path]:
    return sorted((PAKET / schicht).rglob("*.py"))


@pytest.mark.parametrize("datei", [PAKET / "anwendung" / "inhaltssuche.py"], ids=lambda p: p.name)
def test_inhaltssuche_ist_isoliert(datei):
    """NFR-02: Die Inhaltssuche kennt weder Stud.IP-Client noch Schlüsselbund noch Nachrichtendienst."""
    verboten = ("studip_tutor.infrastruktur.studip_client", "studip_tutor.infrastruktur.credentials", "studip_tutor.anwendung.nachrichten")
    for modul, _ in importe(datei):
        assert not modul.startswith(verboten), f"{datei.name} importiert {modul}"


@pytest.mark.parametrize("datei", dateien("anwendung"), ids=lambda p: p.name)
def test_dienste_nutzen_nur_schnittstellen(datei):
    """Ein Dienst importiert aus der Infrastruktur nur Protokolle (I…) und deren Ausnahmen."""
    for modul, name in importe(datei):
        if modul.startswith("studip_tutor.infrastruktur"):
            ist_protokoll = len(name) > 1 and name[0] == "I" and name[1].isupper()
            assert ist_protokoll or name in ERLAUBTE_AUSNAHMEN, f"{datei.name} importiert {name} aus {modul}"
        assert not modul.startswith(("studip_tutor.steuerung", "studip_tutor.demo", "studip_tutor.start")), f"{datei.name} importiert {modul}"


@pytest.mark.parametrize("datei", dateien("domaene"), ids=lambda p: p.name)
def test_domaene_haengt_von_nichts_ab(datei):
    for modul, _ in importe(datei):
        assert not modul.startswith("studip_tutor") or modul.startswith("studip_tutor.domaene"), f"{datei.name} importiert {modul}"


@pytest.mark.parametrize("datei", dateien("infrastruktur"), ids=lambda p: p.name)
def test_infrastruktur_kennt_keine_hoeheren_schichten(datei):
    """ADR-01: Jede Schicht nutzt nur Schichten darunter."""
    for modul, _ in importe(datei):
        assert not modul.startswith(("studip_tutor.anwendung", "studip_tutor.steuerung")), f"{datei.name} importiert {modul}"


def test_server_bindet_nur_an_localhost():
    """ADR-02: Der Server ist nur auf dem eigenen Rechner erreichbar."""
    from studip_tutor.start import HOST, server_konfiguration

    assert HOST == "127.0.0.1"
    assert server_konfiguration(object(), 8765).host == "127.0.0.1"


def test_schema_im_paket_gleich_dem_entwurf():
    """Traceability: Die DDL im Code ist genau die aus docs/design/schema.sql."""
    im_paket = (PAKET / "infrastruktur" / "schema.sql").read_text(encoding="utf-8")
    im_entwurf = (DOKU / "design" / "schema.sql").read_text(encoding="utf-8")
    assert im_paket == im_entwurf
