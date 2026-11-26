# studip-plus (MVP)

Lokale Next.js-Web-App für Studierende der HS Flensburg: eine bessere Nutzeroberfläche für Stud.IP mit Dashboard, Volltextsuche und Fristen-Tracker. Die App lädt Dateien, Termine, Ankündigungen und Nachrichten aus Stud.IP, wandelt die Dateien in Text um und durchsucht sie mit einer Volltextsuche, jeder Treffer mit Quellenangabe. Es gibt keine KI-Funktionen. Stud.IP wird nur gelesen.

Der Umfang folgt [docs/requirements/06-mvp.md](docs/requirements/06-mvp.md), die Architektur [docs/architecture/](docs/architecture/) und der Entwurf [docs/design/](docs/design/).

> Entwurf und Code erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Die App selbst enthält keine KI: Sprachmodell, Tutor-Chat, Bedeutungssuche und Agenten sind nicht Teil des Produkts (siehe `CHANGELOG.md`, Einträge vom 10.11.2026 und 26.11.2026).

## Stand

Das Projekt wechselt von einer Python/FastAPI-Implementierung auf **Next.js mit TypeScript** ([ADR-09](docs/architecture/adr/ADR-09-nextjs-typescript.md)). Der bisherige Python-Code ist entfernt; das Next.js-Projekt wird neu aufgesetzt. Bis dahin gelten die Anleitungen unten als Zielbild, nicht als lauffähiger Stand.

## Geplante Einrichtung

Voraussetzung ist Node.js (LTS). Im Projektordner:

```bash
npm install
```

## Geplanter Start

### Demo-Modus (ohne Stud.IP)

```bash
npm run dev:demo
```

Erfundene Demo-Daten, damit sich die App ohne Stud.IP-Zugang vorführen lässt (wie bisher unter `demo-daten/`, siehe `.gitignore`).

### Mit dem echten Stud.IP

```bash
npm start
```

- Anmeldung mit dem Stud.IP-Konto der HS Flensburg. Das Passwort liegt danach nur im Schlüsselbund des Betriebssystems.
- Die App läuft lokal und lauscht nur auf `127.0.0.1`.

## Testen (geplant)

Teststufen wie bisher (Unit, Integration, Architektur, Akzeptanz), neu aufgesetzt mit einem TypeScript-Testwerkzeug (z. B. Vitest) statt pytest. Details folgen mit dem neuen Code in `docs/tests/`.

## Aufbau (Zielbild)

```
app/            Next.js App Router: Seiten (Dashboard, Modul, Suche, Fristen) und Route Handlers
lib/
├── anwendung/    Anwendungsfälle: Anmeldung, Sync, Aufbereitung, Inhaltssuche, Übersicht, Nachrichten, Dateien, Fristen
├── domaene/      Fachklassen und Fachregeln
└── infrastruktur/ Stud.IP-Client, Schlüsselbund, SQLite, Suchindex, Dateiablage, Dateiumwandlung
tests/          unit, integration, architektur, akzeptanz
```

## Datenschutz

- Das Passwort steht in keiner Datei, Datenbank oder Logdatei (NFR-01).
- Der Server ist nur auf `127.0.0.1` erreichbar.
- Kursinhalte und Nachrichten verlassen den Rechner nicht (NFR-03). Suche und Anzeige laufen lokal und bauen keine Verbindung auf.
- Lokale Daten (Kursinhalte, Datenbank) gehören nicht ins Repository (siehe `.gitignore`).
