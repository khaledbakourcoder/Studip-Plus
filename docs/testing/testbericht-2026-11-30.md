# Testbericht 30.11.2026

> Erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft: am 04.12.2026 vom Projektbearbeiter.
>
> Erster Testbericht für die Next.js/TypeScript-Umsetzung (ADR-09). Der Bericht vom [02.11.2026](testbericht-2026-11-02.md) betrifft die gelöschte Python-Implementierung und bleibt als Verlauf stehen.

## Testobjekt

| Angabe | Wert |
|---|---|
| Version | 0.9.0 (Branch `feature/nextjs-mvp`) |
| Laufzeit | Node.js 24.14.0, Windows 11 |
| Werkzeuge | Vitest 3.2.7, @vitest/coverage-v8, ESLint 9 mit `eslint-config-next` 16, TypeScript 6 |
| Testdaten | Demo-Stud.IP mit erfundenen Kursen (siehe [Testkonzept](01-testkonzept.md)) |

## Ergebnisse

### Statische Prüfung

| Prüfung | Befehl | Ergebnis |
|---|---|---|
| Typprüfung | `npm run typecheck` | 0 Fehler |
| Coding-Standard | `npm run lint` | 0 Fehler, 0 Warnungen |
| Architektur (Abhängigkeiten) | Teil von `npm test` | 7 von 7 bestanden |
| Produktionsbuild | `npm run build` | erfolgreich, 0 Warnungen (nach Behebung von BUG-08) |

### Automatisierte Tests (`npm test`)

| Stufe | Dateien | Tests | bestanden |
|---|---|---|---|
| Unit | 4 | 96 | 96 |
| Integration | 3 | 28 | 28 |
| Architektur | 1 | 7 | 7 |
| Akzeptanz | 2 | 31 | 31 |
| **Summe** | **10** | **162** | **162** |

Laufzeit etwa 7 Sekunden.

**Nachtrag (Branch `feature/oberflaeche-modern`, nach v0.9):** Beim Umbau der Oberfläche fiel mit echten Kursdaten BUG-09 auf (überschneidende Termine in der Zeitleiste übereinander). Die Spaltenberechnung ist als reine Funktion ausgelagert und mit TC-U45 (6 Tests) geprüft. Stand danach: Unit 5 Dateien / 102 Tests, Summe 11 Dateien / 168 Tests, alle bestanden; Typprüfung und Lint ohne Fehler. Die Abdeckungszahlen unten betreffen nur `src/lib` und ändern sich dadurch nicht.

**Nachtrag exploratives Testen (30.11.2026, nach dem Umbau der Oberfläche):** Produktionsbuild (`npm run build`) im Demo-Modus, Desktop 1440 px und Handy 375 px, außerdem Ansicht (nur lesend) mit echten Kursdaten. Durchgespielt: Anmeldung (leer → „Pflichtfeld“, falsches Passwort → „Benutzername oder Passwort falsch“, demo/demo → erster Sync), Suche über alle Module und im Modul (Treffer mit Seite/Folie, ohne Treffer), Fristen (eintragen mit Prüfung auf Pflichtfeld und Vergangenheit, ändern, abhaken, löschen mit Rückfrage; Kurzinfo „T−n“ in der Navigation aktualisiert sich), Neuigkeiten (Art-Filter, Modulauswahl inkl. „Allgemein“, „Nur ungelesene“, nach Modul/nach Zeit, Aufklappen markiert als gelesen, „Alle als gelesen markieren“, Einstieg über `?typ=DATEI`), Dateien (Modulwechsel, Namensfilter mit und ohne Treffer, Status „kein Text“ bei Scan), zweiter Sync (neue Dateien, Ankündigung, Frist; abgehakte Frist bleibt erledigt), Abmelden mit Rückfrage. API: fremder `Host` und fremder `Origin` werden mit 403 abgewiesen (ADR-12). Gefunden und behoben: BUG-10 bis BUG-13. Nicht geprüft: Öffnen einer Datei bzw. eines Ordners mit dem Standardprogramm (startet Programme auf dem Rechner).

**Nachtrag Test mit echten Daten (01.12.2026, Chrome, Konto des Projektbearbeiters):** 14 Module, je Modulseite, Modul-API und Dateibaum sowie alle Hauptseiten und APIs ohne Fehler, Antwortzeit höchstens 157 ms. Suche mit „Normalform“, „Klausur“, „SQL“, „Übung“ in 31–47 ms; Sonderzeichen (`"`, `((`, `*`, einzelnes `ä`) ohne Fehler. Sync gegen das echte Stud.IP der HS Flensburg: 14 Kurse, 26 Nachrichten, 122 nicht unterstützte Dateien übersprungen, Dauer etwa 6 s ohne Änderungen (Delta-Sync), Fortschritt je Kurs sichtbar. Damit ist der Sync gegen das echte Stud.IP (OFF-01) praktisch bestätigt; ein Netzwerkmitschnitt (OFF-04) fehlt weiter. Gefunden und behoben: BUG-14 (Mail beim falschen Modul). Stand danach: 173 Tests, alle bestanden.

**Nachtrag (04.12.2026, Stand `main` nach PR #26 und PR #28):** Neu sind die Tests zu „Fristen wiederherstellen“ (US-12 AK8: TC-U47, TC-I39, AT-27) und zur Rückfrage vor „Alle als gelesen markieren“ (US-11 AK6: TC-U48). Typprüfung (`npx tsc --noEmit`) und Lint (`npm run lint`) ohne Fehler. Aktueller Stand von `npm test`:

| Stufe | Dateien | Tests | bestanden |
|---|---|---|---|
| Unit | 6 | 117 | 117 |
| Integration | 3 | 29 | 29 |
| Architektur | 1 | 7 | 7 |
| Akzeptanz | 2 | 32 | 32 |
| **Summe** | **12** | **185** | **185** |

Laufzeit etwa 12 Sekunden.

### Testabdeckung (`npm run test:coverage`, nur `src/lib`)

| Maß | 30.11.2026 | 04.12.2026 |
|---|---|---|
| Anweisungen | 95,5 % (2.420 von 2.534) | 95,6 % (2.464 von 2.578) |
| Zweige | 86,1 % | 86,5 % (771 von 891) |
| Funktionen | 92,9 % | 93,1 % (255 von 274) |

Nicht abgedeckt sind vor allem `KeyringStore` (echter Schlüsselbund, 58 %), der Standard-Öffner (`explorer.exe`) und einzelne Fehlerzweige des Stud.IP-Clients. Die Oberfläche (`src/app`) ist nicht in der Messung; sie ist über die API-Tests und die manuellen Akzeptanztests geprüft.

### Manuelle Akzeptanztests und Systemtest

- Demo-Modus im Browser: AT-M01 bis AT-M09 bestanden, AT-M04 teilweise, AT-M10 und AT-M11 offen (siehe [03-akzeptanztests.md](03-akzeptanztests.md)).
- Rauchtest Produktionsbuild: `npm run start:demo` startet in unter 1 s; Anmeldung über die API liefert den Namen, die Suche nach „Kettenregel“ liefert Treffer aus Mathematik 2 mit Seitenangabe; eine Anfrage mit `Host: evil.example` wird mit 403 abgewiesen.

### Abdeckung der Anforderungen

| Anforderung | Abdeckung |
|---|---|
| Must-Stories des MVP (US-01, US-02, US-04, US-05, US-07, US-09, US-12, US-14) | jedes Akzeptanzkriterium automatisiert (siehe [Traceability](../traceability.md)) |
| Should-Stories des MVP (US-11, US-13, US-16, US-17), US-08 AK1 | automatisiert; visuelle Teile von US-12 AK4 und US-13 AK1/AK3/AK4 manuell |
| Nicht im MVP, trotzdem umgesetzt: US-03, US-06 | automatisiert (AT-04, TC-I10, TC-I13) |
| NFR-01 bis NFR-04 (Abnahme) | automatisiert (AT-N01 bis AT-N03, TC-A06, TC-I24) |
| NFR-05, NFR-06, NFR-08 | automatisiert mit Demo-Daten (AT-N04, TC-I12, TC-I25) |
| NFR-07 | eigener Durchlauf bestanden (AT-M02); Test mit 3 Personen offen |

## Gefundene Fehler

Bis zum 30.11.2026 acht Fehler beim Umsetzen und Testen gefunden und behoben (BUG-01 bis BUG-08), danach sechs weitere (BUG-09 bis BUG-14, siehe Nachträge oben); alle 14 sind behoben. Von den bekannten Einschränkungen ist OFF-01 erledigt, OFF-02 bis OFF-07 sind offen. Liste mit Ursache und Behebung: [issues.md](issues.md).

## Bewertung

Alle automatisierten Tests bestehen; die Abnahmekriterien des MVP ([06-mvp.md](../requirements/06-mvp.md)) sind mit Demo-Daten erfüllt. Der Sync gegen das echte Stud.IP ist seit dem 01.12.2026 bestätigt (OFF-01). Für die Abnahme fehlen noch: der Netzwerkmitschnitt eines Syncs gegen das echte Stud.IP (OFF-04) und der Bedienbarkeitstest mit 3 Personen (OFF-03).
