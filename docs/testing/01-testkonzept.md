# Testkonzept

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Angelegt am 30.11.2026 für die Next.js/TypeScript-Umsetzung. Methoden nach dem Kursbuch, Kapitel 6 (statische QS) und 7 (dynamische QS).

## 1. Ziele

- Jede Must-Anforderung des MVP ([06-mvp.md](../requirements/06-mvp.md)) ist durch mindestens einen automatisierten Test abgedeckt; rein visuelle Kriterien durch einen manuellen Test.
- Die nichtfunktionalen Anforderungen NFR-01 bis NFR-04 (Abnahmekriterium des MVP) und NFR-06, NFR-08 sind automatisiert geprüft.
- Die Schichtenregeln (NFR-02) werden bei jedem Testlauf geprüft.

## 2. Teststufen

Die Stufen folgen dem Kursbuch, Abschnitt 7.4 (Unit, Komponente, Integration, System, Abnahme). Der Architekturtest führt keinen Code aus und gehört deshalb zur statischen Qualitätssicherung (Abschnitt 6), auch wenn er mit Vitest läuft.

| Stufe (Kursbuch 7.4) | Ordner | Was | Testobjekt | Werkzeug |
|---|---|---|---|---|
| Unit | `tests/unit/` | Fachregeln, Suchanfrage, Abschnitte, Dateinamen, Begrenzer | einzelne Funktionen und Methoden ohne Datenbank und Netz | Vitest |
| Komponente | `tests/unit/` (TC-U33 bis TC-U36, TC-U41, TC-U42) | eine Komponente als Ganzes über ihre Schnittstelle: `SqliteRepository` mit FTS5-Suche, `InhaltsSucheService`, `Dateiablage`, `Converter` | eine Komponente aus [02-komponenten.md](../architecture/02-komponenten.md); SQLite im Speicher bzw. temporärer Ordner | Vitest |
| Integration | `tests/integration/` | Sync über alle Schichten bis zur Datei auf der Platte; Stud.IP-Client gegen simulierten HTTP-Server; Route Handlers mit echten Diensten | Zusammenspiel mehrerer Komponenten, Schnittstellen zwischen ihnen | Vitest, `node:http` |
| System | – (Rauchtest, manuell) | Produktionsbuild starten, anmelden, suchen, fremden Host abweisen | ganzes System, `npm run build`, `npm run start:demo` | curl, Browser |
| Abnahme | `tests/akzeptanz/` und [03-akzeptanztests.md](03-akzeptanztests.md) | Akzeptanzkriterien der User Stories (Gegeben–Wenn–Dann) und NFRs; Darstellung in der Oberfläche manuell | System über die Dienste bzw. laufende App im Demo-Modus | Vitest, Browser |

Die Zuordnung der einzelnen Testfälle zu Unit oder Komponente steht in [02-testfaelle.md](02-testfaelle.md) in der Spalte „Stufe“. Testziel und Teststufe sind getrennt: Alle automatisierten Tests laufen bei jeder Änderung als Regressionstests (Abschnitt 7 und CI).

## 3. Testfallableitung

| Verfahren | Herkunft | Angewendet auf | Beispiele |
|---|---|---|---|
| Äquivalenzklassen | Kursbuch 7.2 | Frist-Eingabe, Ausschlussgründe, Abgabe-Erkennung, Suchanfragen | Abschnitt 3.1, TC-U01, TC-U23, TC-U24, TC-U30 |
| Grenzwerte (Grenze und direkte Nachbarn) | Kursbuch 7.2 | 50 MB, 300 Zeichen, 400 Token, 0/1 verbleibende Tage, 3/4/5 Tage Signalfarbe, Uhrzeit 00:00/23:59/24:00, Fälligkeit „genau jetzt“, 20 Treffer | Abschnitt 3.2 |
| Entscheidungstabelle | Folien QS dynamisch, Tabelle 1 (Spezifikation) | Delta-Regel (Änderungsdatum × Größe × Datei-ID × Name); Testfälle nach BCC ausgewählt | TC-U02 |
| Kombinationsstrategie | Kursbuch 7.2 (ECC, BCC) | Frist-Eingabe (ECC), Ausschlussgrund und Delta-Regel (BCC) | Abschnitt 3.3 |
| Anwendungsfälle / Akzeptanzkriterien | Kursbuch 7.4.5 | eine Prüfung je Akzeptanzkriterium | AT-01 bis AT-26 |
| Exploratives Testen | Folien QS dynamisch, Tabelle 1 (Erfahrung) | Oberfläche im Demo-Modus, Handyansicht 375 px | BUG-11 bis BUG-13 in [issues.md](issues.md) |
| Whitebox: Anweisungs- und Zweigüberdeckung | Kursbuch 7.3 | `src/lib` gesamt, gemessen mit V8 | Abschnitt 5 |
| Zustandsübergänge | Folien QS dynamisch, Tabelle 1 (Spezifikation) | Dateistatus NEU → AKTUELL/GEAENDERT/ENTFERNT/NICHT_LESBAR über mehrere Syncs | TC-I05, TC-I08 bis TC-I10, TC-I13 |
| Fehlerfälle (Error Guessing) | Folien QS dynamisch, Tabelle 1 (Erfahrung) | 401, nicht erreichbar, 403 bei Ankündigungen, Abbruch nach n Downloads | TC-I12, TC-I20, TC-I21, TC-I23 |

### 3.1 Äquivalenzklassen

Bezeichnung wie im Kursbuch: Merkmal `q`, gültige Klasse `v`, ungültige Klasse `i`. Die Klassen eines Merkmals sind disjunkt und decken den Eingaberaum vollständig ab.

**Frist eintragen, `fristPruefen()` (US-14, TC-U23).** Bezugszeitpunkt ist die feste Testuhr, Montag 30.11.2026, 15:00 Uhr.

| Merkmal | Klasse | Bedingung | Repräsentant |
|---|---|---|---|
| q1 Titel | v1 | nach Entfernen der Leerzeichen nicht leer | „Lerngruppe“ |
| | i1 | leer oder nur Leerzeichen | „  “ |
| q2 Datum | v1 | gültiges Kalenderdatum, Fälligkeit ≥ jetzt | 08.12.2026 |
| | i1 | leer | „“ |
| | i2 | Format stimmt, Datum existiert nicht | 31.02.2027 |
| | i3 | gültig, Fälligkeit < jetzt | 29.11.2026 |
| q3 Uhrzeit | v1 | leer (dann 23:59) | „“ |
| | v2 | 00:00 bis 23:59 | 12:30 |
| | i1 | außerhalb 00:00 bis 23:59 oder falsches Format | 24:00 |

**Ausschlussgrund einer Datei, `ausschlussgrund()` (US-04 AK4, TC-U01).**

| Merkmal | Klasse | Bedingung | Repräsentant |
|---|---|---|---|
| q1 Größe | v1 | 0 bis 50 MB | 1000 Byte |
| | i1 | über 50 MB | 50 MB + 1 Byte |
| q2 Dateityp | v1 | unterstützte Endung (Groß-/Kleinschreibung egal) | `Blatt.pdf`, `FOLIEN.PPTX` |
| | v2 | keine bekannte Endung, aber unterstützter MIME-Typ | `export`, `text/csv` |
| | i1 | weder Endung noch MIME-Typ unterstützt | `Aufzeichnung.mp4` |
| q3 herunterladbar | v1 | ja | `true` |
| | i1 | nein | `false` |

**Ausschnitt eines Treffers, `ausschnitt()` (US-09 AK3, TC-U06).** Beide Klassen sind gültig, das Ergebnis unterscheidet sich: v1 Länge ≤ 300 (Text bleibt), v2 Länge > 300 (gekürzt auf 300 mit „…“).

**Signalfarbe einer Frist, `istDringend()` (US-12 AK4, TC-U21).** v1 höchstens 4 verbleibende Kalendertage (Signal), v2 mindestens 5 Tage (kein Signal).

### 3.2 Grenzwerte

Zu jeder Grenze wird der Grenzwert selbst und der direkte Nachbar auf beiden Seiten geprüft.

| Grenze | unterhalb | Grenzwert | oberhalb | Testfall |
|---|---|---|---|---|
| Dateigröße 50 MB | 50 MB − 1 Byte: zulässig | 50 MB: zulässig | 50 MB + 1 Byte: ausgeschlossen | TC-U01 |
| Ausschnitt 300 Zeichen | 299: unverändert | 300: unverändert | 301: auf 300 gekürzt | TC-U06 |
| Signalfarbe 4 Tage | 3 Tage: Signal | 4 Tage: Signal | 5 Tage: kein Signal | TC-U21 |
| Fälligkeit jetzt | 14:59 heute: Vergangenheit | 15:00 heute: gültig | heute ohne Uhrzeit (23:59): gültig | TC-U22, TC-U23 |
| Uhrzeit | – | 00:00 und 23:59: gültig | 24:00: ungültig | TC-U23 |
| Dateigröße in der Anzeige | 1023 B, 1 MB − 1 | 1 KB, 1 MB | 1,4 MB | TC-U49 |
| Termin läuft | 09:59: nein | 10:00 und 11:30: ja | 11:31: nein | TC-U07 |
| Treffer je Suche | – | 20 (bei 30 passenden Abschnitten und angefragten 50) | – | TC-U36 |

### 3.3 Kombinationsstrategie

- **Frist-Eingabe: Each Choice (ECC).** Jede Klasse aus 3.1 kommt in mindestens einem Testfall vor. Je Testfall ist höchstens eine Klasse ungültig, damit klar ist, welche Eingabe die Meldung auslöst. Ausnahme ist der Testfall „beides fehlt“: Er prüft absichtlich, dass beide Meldungen gleichzeitig erscheinen (US-14 AK3).

| Testfall in TC-U23 | q1 | q2 | q3 | erwartet |
|---|---|---|---|---|
| gültig ohne Uhrzeit | v1 | v1 | v1 | fällig 08.12.2026 23:59 |
| gültig mit Uhrzeit | v1 | v1 | v2 | fällig 08.12.2026 12:30 |
| Titel fehlt | i1 | v1 | v1 | Meldung am Titel |
| Datum fehlt | v1 | i1 | v1 | Meldung am Datum |
| 31. Februar | v1 | i2 | v1 | „ungültig“ am Datum |
| gestern | v1 | i3 | v1 | „Vergangenheit“ am Datum |
| Uhrzeit 24:00 | v1 | v1 | i1 | „ungültig“ an der Uhrzeit |

- **Ausschlussgrund: Base Choice (BCC).** Basistest ist eine ladbare PDF unter 50 MB (q1 v1, q2 v1, q3 v1). Jeder weitere Testfall verändert genau ein Merkmal (Größe, Typ, herunterladbar).
- **Delta-Regel (TC-U02): Base Choice (BCC).** Basis ist die unveränderte Datei; je Testfall ändert sich genau ein Merkmal (Änderungsdatum, Größe, Datei-ID, Name).
- **Pair-wise (PWC)** wurde nicht eingesetzt: Kein Merkmal hängt in seiner Wirkung von einem anderen ab, jede Regel prüft die Merkmale einzeln.

## 4. Testumgebung und Testdaten

- **Demo-Stud.IP** (`src/lib/demo/studip.ts`): 5 Kurse des aktuellen Semesters, 1 Kurs aus dem Vorsemester, 1 Kurs ohne Dateibereich, Abgabeordner, Video über 50 MB, ZIP, gescanntes PDF, 2 Abgabetermine; beim 2. Sync eine neue und eine geänderte Datei, eine neue Ankündigung, Nachricht und Abgabe. Alle Personen und Inhalte sind erfunden; die PDF- und PPTX-Dateien werden im Test erzeugt.
- **Feste Uhr:** Montag, 30.11.2026, 15:00 Uhr, Zeitzone Europe/Berlin (`tests/hilfen.ts`, `vitest.config.ts`).
- **Isolierung:** jeder Test bekommt einen eigenen temporären Datenordner und eine eigene Datenbank; Schlüsselbund im Speicher; „Öffnen“ schreibt nur mit.
- **Kein echtes Stud.IP, kein echter Schlüsselbund** in automatisierten Tests (Datenschutz, Wiederholbarkeit).

## 5. Ein- und Ausgangskriterien

- **Eingang:** `npm run typecheck` und `npm run lint` ohne Fehler.
- **Ausgang (Release):** alle automatisierten Tests bestanden; Anweisungsüberdeckung (C0) von `src/lib` mindestens 85 %, Zweigüberdeckung (C1) mindestens 80 %, technisch erzwungen durch `coverage.thresholds` in `vitest.config.ts` (Stand 08.12.2026: C0 95,7 %, C1 86,9 %); manuelle Akzeptanztests im Demo-Modus durchgeführt; bekannte Fehler in [issues.md](issues.md) bzw. als GitHub-Issues erfasst.

## 6. Statische Qualitätssicherung

- **Werkzeuge:** ESLint und TypeScript-Compiler bei jeder Änderung (Coding-Standard) und in der CI.
- **Architekturtest** (`tests/architektur/`): prüft ohne Ausführung des Produktcodes, welche Schicht welche importieren darf und dass die Suche isoliert bleibt (NFR-02). Er läuft technisch mit Vitest, ist aber eine automatisierte statische Analyse der Abhängigkeiten.
- **Review:** checklistenbasierte Prüfung der Dokumente gegen den Code und gegen die Vorgaben vor dem Release, protokolliert in [04-review-protokoll.md](04-review-protokoll.md).

## 7. Ausführen

```powershell
npm test
```

```powershell
npm run test:coverage
```
