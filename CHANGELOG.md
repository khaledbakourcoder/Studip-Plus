# Changelog

## Unveröffentlicht

### Geändert (26.11.2026): Umbenennung zu studip-plus, Stack-Wechsel auf Next.js/TypeScript

Auslöser: Projektentscheidung, das Produkt klar als Nicht-KI-Anwendung zu positionieren ("bessere Stud.IP-Oberfläche" statt "Tutor") und auf Next.js/TypeScript umzusteigen.

**Name und Funktionsumfang**
- Arbeitstitel von „StudIP-Tutor“ zu „studip-plus“ geändert (`docs/requirements/01-vision.md`).
- EP-08 Fristenübersicht (Fristen-Tracker) von Should auf Must hochgestuft und ins MVP aufgenommen (US-12, US-14). Die drei Kernfunktionen sind jetzt: Dashboard „Mein Tag“, Volltextsuche, Fristen-Tracker.

**Stack**
- Neu: [ADR-09](docs/architecture/adr/ADR-09-nextjs-typescript.md) — Next.js (App Router) mit TypeScript statt Python/FastAPI.
- Ersetzt: [ADR-02](docs/architecture/adr/ADR-02-lokale-web-app-python.md) (Python/FastAPI). Überarbeitet: [ADR-04](docs/architecture/adr/ADR-04-schluesselbund.md) (Node-Bibliothek statt Python `keyring`).
- Node-Äquivalente: `better-sqlite3` statt Pythons `sqlite3`, `officeparser` statt MarkItDown, `@napi-rs/keyring` statt `keyring`.

**Code**
- Gelöscht: die komplette Python-Implementierung (`src/`, `tests/`, `pyproject.toml`), die Python-Launch-Konfiguration und die virtuelle Umgebung. Das Next.js-Projekt wird neu aufgesetzt.

**Nicht geprüft:** Next.js-Projekt ist noch nicht aufgesetzt; Design-Dokumente (Klassendiagramm, Sequenzdiagramme, Datenbankschema, Oberfläche) sind noch nicht auf TypeScript/Next.js aktualisiert.

### Entfernt (10.11.2026): alle KI-Funktionen

Auslöser: Entscheidung des Projektbearbeiters, die App ohne KI weiterzuführen. Die KI-Unterstützung bei der Erstellung von Entwurf und Code bleibt offengelegt (`ki-nutzung.md`).

**Code**
- Gelöscht: `infrastruktur/sprachmodell/` (Ollama, Embeddings, Schnittstelle), `infrastruktur/vektorsuche.py` (Hybridsuche), `anwendung/tutor.py` (Tutor mit Prompt und Nachbearbeitung), `demo/modell.py`.
- Neu: `anwendung/inhaltssuche.py` (`InhaltsSucheService`): Volltextsuche mit BM25, höchstens 20 Treffer, jeder mit Quelle und Ausschnitt.
- HTTP-API: `POST /api/fragen` entfernt. Neu ist `GET /api/inhaltssuche?q=&modul=`. `GET /api/status` enthält kein Feld `modell` mehr. In den Dateilisten heißt `fuer_tutor` jetzt `textstatus`.
- Start: Die Optionen `--modell` und `--ollama-url` sind entfernt.
- Datenbank: Die Tabelle `abschnitt_vektor` entfällt. Bestehende Datenbanken löschen sie beim Öffnen.
- Abhängigkeiten: `numpy` entfernt.
- Oberfläche: Der Chat im Modul ist eine Suche mit Trefferliste. Die Anzeige „KI lokal bereit“ ist entfernt.

**Anforderungen und Entwurf**
- Entfallen: US-10 (Cloud-Sprachmodell), US-15 (Tagesbriefing), US-18 (Arbeitsbereich), US-19 (Agenten), EP-06 (Knowledge Graph), Ziele G-03.3, G-04.3 und G-06.
- Umformuliert: US-09 (jetzt „Inhalte durchsuchen“), EP-04 (jetzt „Inhaltssuche“), NFR-02, NFR-03 und NFR-04, die Ziele G-02.2, G-02.3 und G-03.
- Verworfen: ADR-05 (Sprachmodell), ADR-07 (Agenten), ADR-08 (Hybridsuche). Überarbeitet: ADR-02, ADR-04, ADR-06.
- Aktualisiert: Architektur (Stil, Komponenten, Verteilung), Klassendiagramm, Sequenzdiagramme, Datenmodell, Datenbankschema, Entwurfsprinzipien, Oberfläche, README. Der Persona-Walkthrough und der Testbericht vom 02.11.2026 tragen einen Überholt-Hinweis.

**Tests**
- 154 Tests, alle bestanden (vorher 189). Gelöscht: Tests zu Ollama, Vektorsuche und Tutor. Neu oder angepasst: Inhaltssuche, API, Sync, Akzeptanz (20 Suchanfragen), Architektur.

**Nicht geprüft:** Sync und Suche gegen das echte Stud.IP, Auswirkung auf die Traceability-Matrix (noch nicht angelegt), Impact-Analyse in `docs/change-request.md` (für die Änderungsanforderung vom 13.11.2026 vorgesehen).
