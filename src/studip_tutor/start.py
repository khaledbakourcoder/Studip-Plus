"""Composition Root: erzeugt alle Adapter und Dienste und startet den Server auf 127.0.0.1.

Nur hier werden konkrete Klassen ausgewählt (docs/design/04-entwurfsprinzipien.md).
"""

from __future__ import annotations

import argparse
import os
import shutil
import socket
import sys
import threading
import webbrowser
from pathlib import Path

HOST = "127.0.0.1"  # ADR-02: nur auf dem eigenen Rechner erreichbar
STANDARD_PORT = 8765
DEMO_PORT = 8766  # eigener Port, damit Demo und echte App nicht verwechselt werden


def port_frei(port: int, host: str = HOST) -> bool:
    """True, wenn auf dem Port noch kein anderer Server lauscht."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as probe:
        try:
            probe.bind((host, port))
        except OSError:
            return False
    return True


def daten_leeren(daten: Path) -> None:
    """Löscht den Datenordner ganz oder gar nicht.

    Erst umbenennen, dann löschen: Unter Windows schlägt das Umbenennen fehl, solange ein anderer
    Server die Datenbank darin offen hat. So bleibt der Ordner heil statt halb gelöscht.
    """
    alt = daten.with_name(daten.name + ".alt")
    shutil.rmtree(alt, ignore_errors=True)  # Rest eines früheren Abbruchs
    try:
        daten.rename(alt)
    except OSError:
        sys.exit(
            f"{daten} wird noch benutzt, z. B. von einer laufenden Demo. "
            "Beende das andere Fenster mit Strg+C oder starte mit --daten <anderer Ordner>."
        )
    shutil.rmtree(alt)


def standard_datenordner() -> Path:
    basis = os.environ.get("LOCALAPPDATA")
    return Path(basis) / "StudIP-Tutor" if basis else Path.home() / ".studip-tutor"


def erstelle_dienste(daten: Path, demo: bool = False):
    from studip_tutor.anwendung.anmeldung import AnmeldeService
    from studip_tutor.anwendung.aufbereitung import AufbereitungService
    from studip_tutor.anwendung.dateien import DateienService
    from studip_tutor.anwendung.inhaltssuche import InhaltsSucheService
    from studip_tutor.anwendung.nachrichten import NachrichtenService
    from studip_tutor.anwendung.sync import SyncService
    from studip_tutor.anwendung.uebersicht import UebersichtService
    from studip_tutor.infrastruktur.converter import MarkItDownConverter
    from studip_tutor.infrastruktur.dateiablage import LokaleDateiablage
    from studip_tutor.infrastruktur.repository import Datenbank, SqliteRepository
    from studip_tutor.infrastruktur.suchindex import Fts5Suchindex
    from studip_tutor.steuerung.api import Dienste

    daten.mkdir(parents=True, exist_ok=True)
    db = Datenbank(daten / "tutor.db")
    repo = SqliteRepository(db)
    index = Fts5Suchindex(db)
    ablage = LokaleDateiablage(daten / "Kurse")

    if demo:
        from studip_tutor.demo.studip import demo_fabrik
        from studip_tutor.infrastruktur.credentials import SpeicherCredentials

        fabrik = demo_fabrik()
        credentials = SpeicherCredentials()
    else:
        from studip_tutor.infrastruktur.credentials import KeyringStore
        from studip_tutor.infrastruktur.studip_client import studip_fabrik

        fabrik = studip_fabrik()
        credentials = KeyringStore()

    aufbereitung = AufbereitungService(MarkItDownConverter(), index, ablage, repo)
    nachrichten = NachrichtenService(repo)
    return Dienste(
        anmeldung=AnmeldeService(fabrik, credentials, repo),
        sync=SyncService(repo, ablage, aufbereitung),
        inhaltssuche=InhaltsSucheService(index),
        nachrichten=nachrichten,
        dateien=DateienService(repo, ablage),
        uebersicht=UebersichtService(repo, nachrichten),
        demo=demo,
    )


def server_konfiguration(app, port: int):
    import uvicorn

    return uvicorn.Config(app, host=HOST, port=port, log_level="warning", access_log=False)


def argumente(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(prog="studip-tutor", description="Lokale Web-App für Stud.IP-Kurse")
    parser.add_argument("--demo", action="store_true", help="Erfundene Stud.IP-Daten statt der echten (Anmeldung: demo / demo)")
    parser.add_argument("--neu", action="store_true", help="Im Demo-Modus mit leeren Demo-Daten beginnen")
    parser.add_argument("--daten", type=Path, help="Datenordner (Standard: LOCALAPPDATA\\StudIP-Tutor, im Demo-Modus ./demo-daten)")
    parser.add_argument("--port", type=int, help=f"Port (Standard: {STANDARD_PORT}, im Demo-Modus {DEMO_PORT})")
    parser.add_argument("--kein-browser", action="store_true", help="Browser nicht automatisch öffnen")
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> None:
    args = argumente(argv)
    port = args.port or (DEMO_PORT if args.demo else STANDARD_PORT)
    if not port_frei(port):
        # Sonst öffnet der Browser die Seite des anderen Servers, z. B. einer laufenden Demo
        sys.exit(
            f"Port {port} ist schon belegt. Läuft StudIP-Tutor bereits, z. B. im Demo-Modus? "
            f"Beende das andere Fenster mit Strg+C oder starte mit --port {port + 10}."
        )
    daten = args.daten or (Path("demo-daten") if args.demo else standard_datenordner())
    if args.demo and args.neu and daten.exists():
        daten_leeren(daten)

    from studip_tutor.steuerung.api import erstelle_app

    app = erstelle_app(erstelle_dienste(daten, args.demo))
    url = f"http://{HOST}:{port}/"
    modus = "Demo-Modus (Anmeldung: demo / demo)" if args.demo else "Stud.IP der HS Flensburg"
    print(f"StudIP-Tutor läuft unter {url} · {modus} · Daten in {daten.resolve()}")
    print("Beenden mit Strg+C.")
    if not args.kein_browser:
        threading.Timer(1.0, webbrowser.open, [url]).start()
    import uvicorn

    try:
        uvicorn.Server(server_konfiguration(app, port)).run()
    except KeyboardInterrupt:
        sys.exit(0)
