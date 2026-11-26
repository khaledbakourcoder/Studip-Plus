# StudIP-Tutor (MVP)

Lokale Web-App für Studierende der HS Flensburg. Sie lädt Dateien, Termine, Ankündigungen und Nachrichten aus Stud.IP, wandelt die Dateien in Text um und durchsucht sie mit einer Volltextsuche, jeder Treffer mit Quellenangabe. Es gibt keine KI-Funktionen. Stud.IP wird nur gelesen.

Der Umfang folgt [docs/requirements/06-mvp.md](docs/requirements/06-mvp.md), die Architektur [docs/architecture/](docs/architecture/) und der Entwurf [docs/design/](docs/design/).

> Entwurf und Code erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Die App selbst enthält seit dem 10.11.2026 keine KI mehr: Sprachmodell, Tutor-Chat, Bedeutungssuche und Agenten sind entfernt.

## Einrichten

Voraussetzung ist Python 3.11 oder neuer (getestet mit 3.14). Im Projektordner:

```bash
python -m venv .venv
```

```bash
.venv/Scripts/python -m pip install -e ".[test]"
```

## Starten

### Demo-Modus (ohne Stud.IP)

```bash
.venv/Scripts/python -m studip_tutor --demo --neu
```

Der Browser öffnet `http://127.0.0.1:8766/`. Anmeldung mit Benutzer `demo` und Passwort `demo`. Die Demo hat einen eigenen Port, damit sie nicht mit der echten App (Port 8765) verwechselt wird. Die Daten sind erfunden: Module mit echten PDF- und PPTX-Dateien, Termine, Ankündigungen und Nachrichten.

Beim **zweiten** Klick auf „Synchronisieren“ (Symbol unten links) ändert sich die Demo-Welt: eine neue Datei, eine geänderte Datei, eine neue Ankündigung und eine neue Nachricht. So lassen sich Delta-Sync und Neuigkeiten ausprobieren. `--neu` löscht vorher den Ordner `demo-daten/`.

### Mit dem echten Stud.IP

```bash
.venv/Scripts/python -m studip_tutor
```

- Anmeldung mit dem Stud.IP-Konto der HS Flensburg. Das Passwort liegt danach nur im Schlüsselbund des Betriebssystems (unter Windows: Anmeldeinformationsverwaltung).
- Die Daten liegen in `%LOCALAPPDATA%\StudIP-Tutor` (Datenbank `tutor.db`, Dateien unter `Kurse\`).
- Die App läuft auf `http://127.0.0.1:8765/`. Ist der Port belegt, bricht sie mit einem Hinweis ab, statt die Seite eines anderen Servers zu öffnen.

Weitere Optionen: `--port`, `--daten`, `--kein-browser` (siehe `--help`).

## Testen

```bash
.venv/Scripts/python -m pytest
```

Die Tests brauchen kein Netz und kein Stud.IP. Sie laufen etwa eine Minute, weil MarkItDown echte PDF- und PPTX-Dateien umwandelt.

| Ordner | Was geprüft wird |
|---|---|
| `tests/unit/` | Fachregeln (Delta, Ausschlussgründe, Semester), Abschnitte bis 400 Token, Suchindex, Inhaltssuche, Dateinamen unter Windows |
| `tests/integration/` | Stud.IP-Client gegen aufgezeichnete JSON:API-Antworten, Sync mit SQLite und Dateiablage, HTTP-API |
| `tests/architektur/` | verbotene Abhängigkeiten (NFR-02), Isolation der Inhaltssuche (NFR-02), Schichten (ADR-01), Bindung an 127.0.0.1 (ADR-02), Schema gleich dem Entwurf |
| `tests/akzeptanz/` | NFR-01 (Passwort in keiner Datei und keinem Log), NFR-02 und NFR-03 (keine Verbindung bei der Suche), NFR-04 mit 20 Suchanfragen, Abschnittsgröße aus ADR-06 |

### Wo welche Anforderung getestet wird

| Anforderung | Test |
|---|---|
| US-01, US-02 | `tests/integration/test_api.py::TestAnmeldung`, `tests/integration/test_studip_client.py` |
| US-04 | `tests/integration/test_sync.py::TestErstsync` |
| US-05, US-06 AK1, NFR-06 | `tests/integration/test_sync.py::TestDelta` |
| US-07 | `tests/integration/test_sync.py::TestAufbereitung`, `tests/unit/test_aufbereitung.py` |
| US-09 | `tests/unit/test_inhaltssuche.py`, `tests/unit/test_suchindex.py`, `tests/integration/test_sync.py::TestInhaltssucheNachSync`, `tests/integration/test_api.py::TestInhaltssuche` |
| US-11, US-16 | `tests/integration/test_sync.py::TestNeuigkeitenUndNachrichten`, `tests/integration/test_api.py::TestAnsichten` |
| US-13 | `tests/integration/test_api.py::TestAnsichten::test_mein_tag` |
| US-17 | `tests/integration/test_api.py::TestAnsichten::test_dateien_eines_moduls` |
| NFR-01 bis NFR-04, ADR-06 | `tests/akzeptanz/test_nfr.py` |
| NFR-02, ADR-01, ADR-02 | `tests/architektur/test_abhaengigkeiten.py` |

### Von Hand durchklicken (Demo)

1. Mit `--demo --neu` starten und mit `demo` / `demo` anmelden. Der erste Sync läuft, danach erscheint „Mein Tag“.
2. **Mein Tag:** drei Termine, allgemeine Nachrichten, Neues aus den Modulen. Eine Nachricht aufklappen: Sie gilt danach als gelesen, die Zahlen links sinken.
3. **Suchfeld:** „Normalform“ suchen. Es erscheinen Dateien mit diesem Namen und darunter Treffer aus den Inhalten aller Module, jeder mit Quelle.
4. **Modulansicht Datenbanken:** „dritte Normalform“ suchen. Der erste Treffer nennt „Blatt 5 – Normalformen.pdf, Seite 1“. „Quantenchromodynamik“ ergibt „Keine Treffer“.
5. **Dateien:** Modul wechseln, „Blatt“ suchen, Ordner „Labor“ wählen. Der Scan ist grau und „nicht lesbar“. Ein Klick auf einen Namen öffnet die lokale Kopie.
6. **Synchronisieren** unten links: Danach sind Blatt 6 (neu), CN-06 (geändert), eine Ankündigung und eine Nachricht unter „Neuigkeiten“ zu sehen.
7. **Neuigkeiten:** nach Art und Modul filtern, „Alle als gelesen markieren“.

## Aufbau

```
src/studip_tutor/
├── praesentation/   Weboberfläche (HTML, CSS, JavaScript, keine externen Quellen)
├── steuerung/       api.py – HTTP-API (FastAPI)
├── anwendung/       anmeldung, sync, aufbereitung, inhaltssuche, nachrichten, dateien, uebersicht
├── domaene/         modelle.py – Fachklassen und Fachregeln
├── infrastruktur/   Stud.IP-Client, Schlüsselbund, SQLite, Suchindex, Dateiablage, MarkItDown
├── demo/            erfundenes Stud.IP für Demo und Tests
└── start.py         Composition Root, Server nur auf 127.0.0.1
tests/               unit, integration, architektur, akzeptanz
```

## Datenschutz

- Das Passwort steht in keiner Datei, Datenbank oder Logdatei (NFR-01, automatisch getestet).
- Der Server ist nur auf `127.0.0.1` erreichbar. Er nimmt nur die Hosts `127.0.0.1` und `localhost` an, und ändernde Anfragen brauchen eine App-Kennung. Andere Webseiten im Browser können die App deshalb nicht fernsteuern.
- Kursinhalte und Nachrichten verlassen den Rechner nicht (NFR-03). Suche und Anzeige laufen lokal und bauen keine Verbindung auf.
- `demo-daten/` und der Datenordner enthalten Kursinhalte und gehören nicht ins Repository (siehe `.gitignore`).
