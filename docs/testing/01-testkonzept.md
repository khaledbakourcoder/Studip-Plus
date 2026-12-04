# Testkonzept

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Angelegt am 30.11.2026 für die Next.js/TypeScript-Umsetzung. Methoden nach dem Kursbuch, Kapitel 6 (statische QS) und 7 (dynamische QS).

## 1. Ziele

- Jede Must-Anforderung des MVP ([06-mvp.md](../requirements/06-mvp.md)) ist durch mindestens einen automatisierten Test abgedeckt; rein visuelle Kriterien durch einen manuellen Test.
- Die nichtfunktionalen Anforderungen NFR-01 bis NFR-04 (Abnahmekriterium des MVP) und NFR-06, NFR-08 sind automatisiert geprüft.
- Die Schichtenregeln (NFR-02) werden bei jedem Testlauf geprüft.

## 2. Teststufen

| Stufe | Ordner | Was | Testobjekt | Werkzeug |
|---|---|---|---|---|
| Unit | `tests/unit/` | Fachregeln, Suchanfrage, Abschnitte, Adapter ohne Netz | einzelne Funktionen und Klassen; SQLite im Speicher | Vitest |
| Integration | `tests/integration/` | Sync über alle Schichten bis zur Datei auf der Platte; Stud.IP-Client gegen simulierten HTTP-Server; Route Handlers mit echten Diensten | mehrere Komponenten zusammen | Vitest, `node:http` |
| Architektur | `tests/architektur/` | erlaubte Importe je Schicht, Isolation der Suche | Quelltext (statisch) | Vitest |
| Akzeptanz | `tests/akzeptanz/` | Akzeptanzkriterien der User Stories (Gegeben–Wenn–Dann) und NFRs | System über die Dienste, Demo-Stud.IP | Vitest |
| Akzeptanz (manuell) | [03-akzeptanztests.md](03-akzeptanztests.md) | Darstellung in der Oberfläche (Farben, Zeitleiste, Markierungen) | laufende App im Demo-Modus | Browser |
| System (Rauchtest) | – | Produktionsbuild starten, anmelden, suchen, fremden Host abweisen | `npm run build`, `npm run start:demo` | curl, Browser |

## 3. Testfallableitung

| Verfahren (Kursbuch) | Angewendet auf | Beispiele |
|---|---|---|
| Äquivalenzklassen | Dateitypen und Ausschlussgründe, Abgabe-Erkennung, Suchanfragen | TC-U01, TC-U24, TC-U30 |
| Grenzwerte | 50 MB, 300 Zeichen Ausschnitt, 400 Token, 0/1 verbleibende Tage, 4/5 Tage Signalfarbe, Fälligkeit „genau jetzt“, 20 Treffer | TC-U01, TC-U06, TC-U20 bis TC-U23, TC-U32, TC-U36 |
| Entscheidungstabelle | Delta-Regel (chdate × Größe × Datei-ID × Name) | TC-U02 |
| Zustandsbasiert | Dateistatus NEU → AKTUELL/GEAENDERT/ENTFERNT/NICHT_LESBAR über mehrere Syncs | TC-I05, TC-I08 bis TC-I10, TC-I13 |
| Fehlerfälle | 401, nicht erreichbar, 403 bei Ankündigungen, Abbruch nach n Downloads | TC-I12, TC-I20, TC-I21, TC-I23 |
| Anwendungsfälle | Akzeptanzkriterien der User Stories, eine Prüfung je Kriterium | AT-01 bis AT-26 |

## 4. Testumgebung und Testdaten

- **Demo-Stud.IP** (`src/lib/demo/studip.ts`): 5 Kurse des aktuellen Semesters, 1 Kurs aus dem Vorsemester, 1 Kurs ohne Dateibereich, Abgabeordner, Video über 50 MB, ZIP, gescanntes PDF, 2 Abgabetermine; beim 2. Sync eine neue und eine geänderte Datei, eine neue Ankündigung, Nachricht und Abgabe. Alle Personen und Inhalte sind erfunden; die PDF- und PPTX-Dateien werden im Test erzeugt.
- **Feste Uhr:** Montag, 30.11.2026, 15:00 Uhr, Zeitzone Europe/Berlin (`tests/hilfen.ts`, `vitest.config.ts`).
- **Isolierung:** jeder Test bekommt einen eigenen temporären Datenordner und eine eigene Datenbank; Schlüsselbund im Speicher; „Öffnen“ schreibt nur mit.
- **Kein echtes Stud.IP, kein echter Schlüsselbund** in automatisierten Tests (Datenschutz, Wiederholbarkeit).

## 5. Ein- und Ausgangskriterien

- **Eingang:** `npm run typecheck` und `npm run lint` ohne Fehler.
- **Ausgang (Release):** alle automatisierten Tests bestanden; Anweisungsüberdeckung von `src/lib` mindestens 85 %; manuelle Akzeptanztests im Demo-Modus durchgeführt; bekannte Fehler in [issues.md](issues.md) bzw. als GitHub-Issues erfasst.

## 6. Statische Qualitätssicherung

- ESLint und TypeScript-Compiler bei jeder Änderung (Coding-Standard).
- Architekturtest als automatisierte statische Analyse der Abhängigkeiten.
- Review der Dokumente gegen den Code vor dem Release (Abgleich Komponentenliste, Schnittstellen, Klassendiagramm, Schema).

## 7. Ausführen

```powershell
npm test
```

```powershell
npm run test:coverage
```
