# studip-plus

Lokale Web-App für Studierende der HS Flensburg: eine bessere Oberfläche für Stud.IP mit drei Kernfunktionen.

- **Mein Tag** – Veranstaltungen des Tages auf einer Zeitleiste, anstehende Fristen, Neues aus allen Modulen und allgemeine Nachrichten auf einen Blick.
- **Volltextsuche** – findet Begriffe im Text der Kursdateien (PDF, PPTX, DOCX, XLSX, CSV, TXT), in Ankündigungen und in Nachrichten, je Modul oder über alle Module; jeder Treffer nennt Datei und Seite bzw. Folie.
- **Fristen-Tracker** – Abgaben aus Stud.IP und selbst eingetragene Fristen mit verbleibenden Tagen, zum Abhaken.

Die App lädt die Materialien der Kurse des aktuellen Semesters auf den eigenen Rechner und hält sie bei jedem Sync aktuell. Stud.IP wird nur gelesen. Es gibt keine KI-Funktionen; Kursinhalte und Nachrichten verlassen den Rechner nicht.

> Entwurf und Code erstellt mit KI-Unterstützung (Claude), siehe [ki-nutzung.md](ki-nutzung.md).

## Installation

Voraussetzung: [Node.js](https://nodejs.org) ab Version 20; getestet mit Node.js 24 LTS (Testbericht, CI). Im Projektordner:

```powershell
npm install
```

## Start

### Demo-Modus (ohne Stud.IP-Zugang)

```powershell
npm run start:demo
```

Der Browser öffnet `http://127.0.0.1:8766`. Anmeldung mit **demo** / **demo**. Die Demo nutzt erfundene Kurse, Personen und Dateien (Daten im Ordner `demo-daten/`). Ein zweiter Klick auf „Jetzt synchronisieren“ spielt Änderungen ein: eine neue und eine geänderte Datei, eine Ankündigung, eine Nachricht und eine weitere Abgabe.

Mit leeren Demo-Daten neu beginnen:

```powershell
npm run start:demo -- --neu
```

### Mit dem echten Stud.IP der HS Flensburg

```powershell
npm start
```

Der Browser öffnet `http://127.0.0.1:8765`. Beim ersten Start baut die App die Oberfläche (etwa eine Minute).

- Anmeldung mit dem Stud.IP-Konto der HS Flensburg. Danach startet der erste Sync von selbst.
- Das Passwort liegt nur im Schlüsselbund des Betriebssystems (Windows: Anmeldeinformationsverwaltung), nie in einer Datei.
- Daten liegen unter `%LOCALAPPDATA%\studip-plus` (Datenbank `studip-plus.db`, Dateien unter `Kurse\<Kurs>\<Ordner>\`).

Weitere Optionen nach `--`: `--port <n>`, `--daten <ordner>`, `--kein-browser`. Beenden mit Strg+C.

## Bedienung

| Ansicht | Was du dort tust |
|---|---|
| **Mein Tag** (Start) | Suchfeld oben durchsucht alle Module. Kennzahlen führen zu gefilterten Listen. „Heute“ zeigt die Zeitleiste mit Markierung „läuft“ und „fällt aus“. Fristen per Kästchen abhaken, „+ Frist eintragen“. |
| **Modul** (Navigation links) | Suche nur in diesem Modul. Rechts die Reiter **Aktuell** (Nachrichten, Ankündigungen, neue Dateien; „Alle als gelesen markieren“), **Fristen** (abhaken, eintragen, eigene ändern/löschen) und **Dateien** (Ordnerbaum, Filter, Datei oder Ordner öffnen). |
| **Fristen** | alle anstehenden Fristen aller Module |
| **Neuigkeiten** | alles Neue seit dem letzten Sync, filterbar nach Typ, Modul und „ungelesen“ |
| **Dateien** | Ordnerbaum je Modul |
| Navigation unten | Stand des letzten Syncs, „Jetzt synchronisieren“, „Abmelden“ |

Kurzinfos in der Navigation: `T−3` = nächste Frist in 3 Tagen (ab 4 Tagen in Orange), `1 MAIL` = ungelesene Nachrichten, `2 NEU` = neue Dateien und Ankündigungen. „Gelesen“ und „erledigt“ gelten nur in der App.

## Entwicklung

```powershell
npm run dev:demo
```

| Befehl | Zweck |
|---|---|
| `npm test` | alle automatisierten Tests (Vitest): Unit, Integration, Architektur, Akzeptanz |
| `npm run test:coverage` | Tests mit Abdeckung von `src/lib` |
| `npm run lint` | Coding-Standard (ESLint) |
| `npm run typecheck` | TypeScript-Prüfung |
| `npm run build` | Produktionsbuild |

## Aufbau

```
src/
├── app/                 Präsentation (React-Seiten, _komponenten/) und Steuerung (api/**/route.ts)
└── lib/
    ├── steuerung/       Prüfung und Fehlerbehandlung der Route Handlers
    ├── container.ts     Composition Root
    ├── anwendung/       Anmeldung, Sync, Aufbereitung, Inhaltssuche, Übersicht, Nachrichten, Dateien, Fristen
    ├── domaene/         Fachobjekte, Fachregeln, Schnittstellen
    ├── infrastruktur/   Stud.IP-Client, Schlüsselbund, SQLite, Suchindex (FTS5), Dateiablage, Converter
    └── demo/            erfundenes Stud.IP für Demo und Tests
tests/                   unit/, integration/, architektur/, akzeptanz/
scripts/start.mjs        Startbefehl (nur 127.0.0.1, öffnet den Browser)
docs/                    Anforderungen, Architektur, Entwurf, Implementierung, Tests, Traceability
```

## Dokumentation

| Bereich | Einstieg |
|---|---|
| Anforderungen | [Vision](docs/requirements/01-vision.md), [Stakeholder](docs/requirements/07-stakeholder.md), [Use Cases](docs/requirements/08-use-cases.md), [User Stories](docs/requirements/04-user-stories.md), [NFR](docs/requirements/05-nfr.md), [MVP](docs/requirements/06-mvp.md), [Kontext, Randbedingungen, Annahmen](docs/requirements/09-kontext-randbedingungen-annahmen.md) |
| Architektur | [Architekturstil](docs/architecture/01-architekturstil.md), [Komponenten](docs/architecture/02-komponenten.md), [Verteilung](docs/architecture/03-verteilung.md), [Prozesssicht](docs/architecture/05-prozesssicht.md), [ADRs](docs/architecture/adr/), [ADR ↔ NFR](docs/architecture/04-adr-nfr-zuordnung.md) |
| Entwurf | [Klassendiagramm](docs/design/01-klassendiagramm.md), [Sequenzdiagramme](docs/design/02-sequenzdiagramme.md), [Datenmodell](docs/design/03-datenmodell.md), [Entwurfsprinzipien](docs/design/04-entwurfsprinzipien.md) |
| Implementierung | [Coding-Standard](docs/implementation/coding-standard.md), [Definition of Done](docs/definition-of-done.md), [CI-Workflow](.github/workflows/ci.yml) |
| Tests | [Testkonzept](docs/testing/01-testkonzept.md), [Testfälle](docs/testing/02-testfaelle.md), [Akzeptanztests](docs/testing/03-akzeptanztests.md), [Review-Protokoll](docs/testing/04-review-protokoll.md), [Testbericht](docs/testing/testbericht-2026-12-09.md), [Fehler](docs/testing/issues.md) |
| Evolution | [CHANGELOG](CHANGELOG.md), [Änderungsanforderungen](docs/change-request.md), [Traceability](docs/traceability.md), [Reflexion](docs/reflexion.md) |

## Datenschutz

- Das Passwort steht in keiner Datei, Datenbank oder Logdatei (NFR-01).
- Der Server ist nur auf `127.0.0.1` erreichbar und beantwortet keine Anfragen fremder Webseiten (ADR-12).
- Kursinhalte und Nachrichten verlassen den Rechner nicht (NFR-03). Suche und Anzeige laufen lokal.
- Lokale Daten (Kursinhalte, Datenbank, `demo-daten/`) gehören nicht ins Repository (siehe `.gitignore`).
