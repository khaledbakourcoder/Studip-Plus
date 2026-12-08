# Coding-Standard

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Angelegt am 30.11.2026 mit dem Next.js-Code (ADR-09). Kursbuch Kapitel 5 (Implementierung): Namenskonventionen, Kommentare, Code-Smells.

Der Standard gilt für alles unter `src/`, `tests/` und `scripts/`. Was ein Werkzeug prüfen kann, prüft ESLint (`npm run lint`, Konfiguration `eslint.config.mjs`) bzw. der TypeScript-Compiler (`npm run typecheck`). Beide laufen ohne Fehler; das ist Voraussetzung für jeden Merge nach `main`; die CI prüft das bei jedem Pull Request.

## 1. Sprache und Typen

| Regel | Prüfung |
|---|---|
| TypeScript im strikten Modus (`strict`, `noImplicitOverride`) | `tsc --noEmit` |
| Kein `any`; unbekannte Daten (JSON von Stud.IP) als `unknown` oder eigener Typ einlesen | ESLint `@typescript-eslint/no-explicit-any` |
| Typ-Importe mit `import type` | ESLint `@typescript-eslint/consistent-type-imports` |
| Vergleiche nur mit `===` / `!==` | ESLint `eqeqeq` |
| `const` statt `let`, wo nichts neu zugewiesen wird | ESLint `prefer-const` |
| Keine ungenutzten Variablen (absichtlich ungenutzte Parameter beginnen mit `_`) | ESLint `@typescript-eslint/no-unused-vars` |
| React-Regeln (Hooks, keine `setState`-Aufrufe direkt im Effect, Barrierefreiheit) | `eslint-config-next` (core-web-vitals) |
| Kein `console.log` im Produktivcode; `console.error` nur für unerwartete Serverfehler | ESLint `no-console` |

## 2. Namen

- **Fachsprache Deutsch**, wie in Anforderungen und Entwurf: `Frist`, `verbleibendeTage`, `SyncService`, `istAbgabetermin`. Umlaute in Bezeichnern werden umschrieben (`ae`, `oe`, `ue`, `ss`), in Texten der Oberfläche nicht.
- Technische Begriffe bleiben englisch, wenn sie feste Namen sind (`Route Handler`, `fetch`, `Promise`, Interfaces mit Präfix `I` wie `IRepository`).
- Klassen und Typen in `PascalCase`, Funktionen und Variablen in `camelCase`, Konstanten in `GROSSBUCHSTABEN` (`MAX_TREFFER`, `SIGNAL_TAGE`).
- Wahrheitswerte und Prüfungen beginnen mit `ist`/`hat` (`istAnstehend`, `dateiHatSichGeaendert`).
- Dateien in `kebab-case` (`studip-client.ts`, `neuigkeiten-liste.tsx`); Next.js-Konventionen (`page.tsx`, `route.ts`) bleiben.

## 3. Struktur

- **Schichten** wie in [02-komponenten.md](../architecture/02-komponenten.md). Erlaubte Importe prüft `tests/architektur/abhaengigkeiten.test.ts` bei jedem Testlauf.
- Eine Datei je Dienst bzw. Adapter. Fachregeln als reine Funktionen in `src/lib/domaene/`, damit sie ohne Datenbank testbar sind.
- Konkrete Klassen werden nur in `src/lib/container.ts` erzeugt (Composition Root).
- SQL steht nur in `src/lib/infrastruktur/` (Repository, Suchindex, Schema), immer mit Platzhaltern (`?` oder `@name`), nie mit eingesetzten Werten.
- Die Oberfläche spricht nur über `fetch` mit `/api/…` (Hilfen in `src/app/_komponenten/api.ts`).

## 4. Kommentare und Dokumentation

- Jede Datei beginnt mit einem Kommentarblock (Kursbuch 5.2.4): Zweck, Bezug zu Anforderungen/ADRs (z. B. „US-12, US-14“), Autor und Erstellungsdatum. Bei Client-Komponenten steht der Block vor `"use client"`.
- Jede exportierte Klasse, Funktion und Schnittstelle hat einen JSDoc-Kommentar (`/** … */`), der sagt, **was** sie leistet und welche Anforderung sie umsetzt. Das **Wie** steht im Code; Kommentare im Rumpf nur, wo der Grund nicht offensichtlich ist (z. B. „erst umbenennen, dann löschen: …“).
- Anforderungs-IDs in Kommentaren und Testnamen (`US-xx AKy`, `NFR-xx`, `TC-…`, `AT-…`) machen die Traceability im Code sichtbar ([traceability.md](../traceability.md)).

## 5. Fehlerbehandlung

- Fachliche Fehler sind eigene Klassen in `src/lib/domaene/fehler.ts` (z. B. `AnmeldungFehlgeschlagen`, `EingabeUngueltig`). Die Steuerung übersetzt sie in HTTP-Codes und deutsche Meldungen (`src/lib/steuerung/api.ts`).
- Kein stilles Verschlucken: Ein `catch` ohne Weitergabe braucht einen Kommentar, warum der Fehler erwartet ist (z. B. abgeschaltete Ankündigungen, HTTP 403).
- Geheimnisse (Passwort) erscheinen nie in Fehlermeldungen, Logs oder Antworten (NFR-01).

## 6. Formatierung

- 2 Leerzeichen Einrückung, doppelte Anführungszeichen, Semikolon am Zeilenende, Zeilen bis etwa 140 Zeichen.
- Zeilenenden in Git als LF (Git wandelt unter Windows um).

## 7. Tests

- Vitest (`npm test`). Testdateien unter `tests/<stufe>/*.test.ts`; Stufen: `unit`, `integration`, `architektur`, `akzeptanz` ([Testkonzept](../testing/01-testkonzept.md)).
- Jeder Test trägt im Namen seine ID (`TC-U20`, `AT-12`) und, wo möglich, das Akzeptanzkriterium.
- Tests nutzen nie das echte Stud.IP und nie den echten Schlüsselbund; dafür gibt es `DemoStudIP`, einen simulierten HTTP-Server und `SpeicherCredentials`.

## 8. Code-Smells und technische Schulden

Kursbuch 5.4: Code-Smells werden gesucht, behoben oder bewusst als technische Schuld festgehalten. Behoben am 08.12.2026 (#39):

| Smell | Fundstelle | Behebung |
|---|---|---|
| Magic Numbers | `86_400_000` in `domaene/fristen.ts` und `_komponenten/format.ts`; `1024 * 1024` in `repository.ts` | Konstanten `MS_PRO_TAG`, `BYTES_PRO_KB`, `BYTES_PRO_MB` in `domaene/modelle.ts`. Die Oberfläche hat eine eigene Konstante, weil sie die Domäne nicht importieren darf (TC-A04). |
| Duplicated Code | Zwei Funktionen für die Dateigröße (`repository.ts`, `datei-baum.tsx`); `kurs.modulId ?? kurs.id` an vier Stellen | Eine Funktion `groesseLesbar` in der Domäne, die API liefert `groesseText`; Funktion `modulIdVon` (Tests TC-U49, TC-U50) |
| Dead Code | `herkunftText`, `IRepository.termineDesKurses`, Zähler `StudIPClient.anfragen` | Entfernt |

**Register der technischen Schulden** (bewusst eingegangen, „prudent debt“):

| ID | Smell | Fundstelle | Warum noch nicht behoben | Abbau |
|---|---|---|---|---|
| TD-01 | Large Class | `SqliteRepository` (41 Methoden, davon 3 private Hilfsmethoden aus TD-02) und `IRepository` | Aufteilung betrifft alle Dienste und Tests; Risiko kurz vor der Abgabe zu hoch | Je Fachobjekt ein Repository (Fristen, Dateien, Nachrichten …), siehe SOLID-Bewertung in `04-entwurfsprinzipien.md` |
| TD-02 | Long Method | `SqliteRepository.neuigkeiten()` (75 Zeilen) | – | **behoben am 08.12.2026:** je Quellentyp eine Hilfsmethode (`neueDateien`, `ankuendigungenAlsNeuigkeit`, `nachrichtenAlsNeuigkeit`), höchstens 36 Zeilen |
| TD-03 | Long Parameter List | `SyncService.dateiAbgleichen()` (7 Parameter) | – | **behoben am 08.12.2026:** Parameterobjekt `Abgleichskontext`, jetzt 4 Parameter |

Die Schulden stehen auch in Issue #49. TD-02 und TD-03 sind abgebaut; TD-01 bleibt bis nach v1.0, weil die Aufteilung alle Dienste und Tests betrifft.
