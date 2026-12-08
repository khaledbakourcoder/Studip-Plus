# ADR-09 Next.js mit TypeScript statt Python und FastAPI

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** akzeptiert, in Teilen durch ADR-10 ergänzt · **Datum:** 26.11.2026, umgesetzt 30.11.2026 · **Bezug:** NFR-03, NFR-07, QS-02, ADR-02

> Ergänzt am 30.11.2026: Bei der Umsetzung zeigte sich, dass `officeparser` keine Seitengrenzen liefert. Die Dateiumwandlung nutzt deshalb `unpdf` und `jszip`, siehe [ADR-10](ADR-10-dateiumwandlung-unpdf-jszip.md). Die Steuerung nutzt nur Route Handlers, keine Server Actions. Getestet wird mit Vitest.

> **Ersetzt [ADR-02](ADR-02-lokale-web-app-python.md).** ADR-02 ist damit verworfen. Grund: Projektentscheidung vom 26.11.2026, die App als eigenständige, bessere Stud.IP-Oberfläche mit Next.js statt mit Python/FastAPI umzusetzen.

## Kontext

ADR-02 hatte Next.js verworfen, weil MarkItDown (Dateiumwandlung) eine zweite Laufzeitumgebung neben Node.js gebraucht hätte. Das Projekt wird jetzt komplett auf TypeScript umgestellt, auch um näher an den Werkzeugen für Weboberflächen zu bleiben, mit denen Next.js von Haus aus arbeitet (React, Routing, serverseitiges Rendering). Die Anforderungen NFR-03 (Kursinhalte bleiben lokal) und NFR-07 (einfache Einrichtung) gelten unverändert.

## Entscheidung

Die App wird eine **Next.js-Anwendung (App Router) mit TypeScript**, die lokal gestartet wird und nur auf `127.0.0.1` lauscht:

- **Präsentation:** React Server und Client Components im App Router.
- **Steuerung:** Next.js Route Handlers (`app/api/.../route.ts`) für lesende und ändernde Aufrufe. Server Actions waren erwogen, werden aber nicht genutzt (siehe Ergänzung oben).
- **Anwendung/Domäne:** reine TypeScript-Module, unabhängig von Next.js, wie bisher nach Anwendungsfall getrennt (Anmeldung, Sync, Aufbereitung, Inhaltssuche, Übersicht, Nachrichten, Dateien, Fristen).
- **Infrastruktur, Node-Äquivalente der bisherigen Python-Pakete:**
  | Aufgabe | Bisher (Python) | Jetzt (Node/TypeScript) |
  |---|---|---|
  | Dateiumwandlung in Text | MarkItDown | geplant `officeparser`; umgesetzt mit `unpdf` und `jszip` ([ADR-10](ADR-10-dateiumwandlung-unpdf-jszip.md)) |
  | Zugangsdaten im Schlüsselbund | `keyring` | `@napi-rs/keyring` (siehe [ADR-04](ADR-04-schluesselbund.md)) |
  | Metadaten, Suchindex | `sqlite3` (Python-Standardbibliothek) | `better-sqlite3` (synchron, unterstützt FTS5) |
  | HTTP-Server | FastAPI/Uvicorn | eingebauter Next.js-Server (`next start`) |

Ein Startbefehl (`npm start` bzw. ein gebautes Binary) startet den Next.js-Server und öffnet die Oberfläche im Standardbrowser, wie bisher mit FastAPI vorgesehen.

## Betrachtete Alternativen

- **Bei Python/FastAPI bleiben:** am wenigsten Umbauaufwand, aber nicht mehr der gewünschte Zielzustand des Projekts.
- **Next.js nur als Frontend, Python-Backend behalten:** zwei Laufzeitumgebungen und zwei Sprachen für ein Einzelprojekt – mehr Komplexität als Nutzen für den Projektumfang.
- **Reines Node/Express ohne Next.js:** weniger Vorgaben, aber Next.js bringt Routing, Server Components und Bündelung der Oberfläche bereits mit und spart dafür eigenen Aufwand.

## Konsequenzen

- **Positiv:** Eine Sprache (TypeScript) für Server und Oberfläche. React/Next.js vereinfachen den Bau einer "besseren Stud.IP-Oberfläche" mit Dashboard-Charakter gegenüber reinem HTML/CSS/JS.
- **Negativ:** Die Qualität der Textextraktion (insbesondere Seitengrenzen für die Volltextsuche, siehe [ADR-06](ADR-06-volltextsuche.md)) musste neu geprüft werden. Das Risiko trat ein: `officeparser` liefert keine Seitengrenzen, deshalb ADR-10. `@napi-rs/keyring` ist eine native Node-Erweiterung und muss pro Betriebssystem vorgebaut vorliegen.
- **Betroffene Artefakte:** Architektur ([01-architekturstil.md](../01-architekturstil.md)), Entwurf (`docs/design/`), gesamter Code (neu aufzusetzen), Tests (neu aufgesetzt mit Vitest statt pytest).
