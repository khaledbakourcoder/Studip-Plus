# Testbericht 09.12.2026 (Release v1.0)

> Erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Die Läufe und den Browsertest hat Claude am 09.12.2026 im Auftrag des Projektbearbeiters durchgeführt (#58).
>
> Zusammengefasster Bericht für das Release v1.0. Er löst den [Bericht vom 30.11.2026](testbericht-2026-11-30.md) mit seinen Nachträgen ab; dieser bleibt als Verlauf stehen, ebenso der [Bericht vom 02.11.2026](testbericht-2026-11-02.md) zur gelöschten Python-Implementierung.

## Testobjekt und Umgebung

| Angabe | Wert |
|---|---|
| Version | 1.0.0, Branch `docs/v1.0-korrekturen` (#58). Der Code (`src/`, `scripts/`, `package.json`, `package-lock.json`) ist identisch mit dem ersten Tag `v1.0` (`d5fc235`); geändert wurden nur Dokumente. |
| Arbeitskopie | frischer Klon des Repositorys, Installation mit `npm ci` |
| Laufzeit | Windows 11, Node.js 24.14.0, npm 11.9.0 |
| Werkzeuge | Vitest 3.2.7 mit @vitest/coverage-v8, ESLint 9 mit `eslint-config-next` 16, TypeScript 6, Next.js 16.4.6 |
| Testdaten | Demo-Stud.IP mit erfundenen Kursen (siehe [Testkonzept](01-testkonzept.md)) |
| Automatisch | dieselben Prüfungen laufen in der CI für jeden Pull Request (`.github/workflows/ci.yml`, Node.js 24) |

## Statische Prüfung

| Prüfung | Befehl | Ergebnis |
|---|---|---|
| Typprüfung | `npm run typecheck` | 0 Fehler |
| Coding-Standard | `npm run lint -- --max-warnings=0` | 0 Fehler, 0 Warnungen |
| Architektur (Abhängigkeiten) | Teil von `npm test` | 7 von 7 bestanden |
| Produktionsbuild | `npm run build` | erfolgreich (geprüft am Code-Stand `d5fc235`, seitdem unverändert) |

## Automatisierte Tests (`npm test`)

| Stufe | Dateien | Tests | bestanden |
|---|---|---|---|
| Unit und Komponente | 6 | 132 | 132 |
| Integration | 3 | 29 | 29 |
| Architektur (statisch) | 1 | 7 | 7 |
| Akzeptanz | 2 | 32 | 32 |
| **Summe** | **12** | **200** | **200** |

Laufzeit etwa 15 Sekunden.

## Testabdeckung (`npm run test:coverage`, nur `src/lib`)

| Maß | Wert | Schwelle |
|---|---|---|
| Anweisungen (C0) | 95,7 % (2.478 von 2.588) | 85 % |
| Zweige (C1) | 87,0 % (782 von 899) | 80 % |
| Funktionen | 93,8 % (259 von 276) | – |

Die Zahl der gemessenen Zweige schwankt zwischen zwei Läufen um einen (899 bzw. 900); der Wert bleibt bei 87,0 %. Nicht abgedeckt sind vor allem `KeyringStore` (echter Schlüsselbund, 58 %), der Standard-Öffner und einzelne Fehlerzweige des Stud.IP-Clients. Die Oberfläche (`src/app`) ist nicht in der Messung; sie ist über die API-Tests und die manuellen Akzeptanztests geprüft.

## Systemtest nach README

Durchgeführt am 09.12.2026 gegen 10:15 Uhr im frischen Klon, Demo-Modus, Browser.

| Schritt | Eingabe | Ergebnis |
|---|---|---|
| Installation | `npm ci` (statt `npm install`, damit die Versionen aus `package-lock.json` gelten) | erfolgreich |
| Start | `npm run start:demo -- --neu --kein-browser`, Seite `http://127.0.0.1:8766` von Hand geöffnet | Server bereit in unter 1 s |
| Anmeldung | demo / demo | erster Sync startet von selbst, danach „Mein Tag“ mit 3 Terminen, 2 Fristen, 3 Nachrichten |
| Zeitleiste (AT-M04) | „Mein Tag“ → „Heute“ | rote Linie mit „10:14“, vergangener Termin Mathematik 2 blasser, Datenbanken 10:00–11:30 grün mit „läuft“: **bestanden** |
| Suche | „Normalform“ über alle Module | Dateiname-Treffer und 4 Inhaltstreffer, jeder mit Quelle: „Blatt 5 – Normalformen.pdf, Seite 1“, „DB-03 Relationales Modell.pptx, Folie 3“, zwei E-Mails mit Betreff und Datum |
| Zweiter Sync | „Jetzt synchronisieren“ | „7 NEU“ bei Neuigkeiten; Seite „Fristen“ zeigt 3 statt 2 Fristen (neu: „Abgabe Übungsblatt 6“, T−10) |
| Abmelden | „Abmelden“ | Die Rückfrage (Browser-Dialog) ließ sich im eingesetzten Testbrowser nicht bestätigen. Dieselbe Aktion über `POST /api/abmelden`: 200, nach dem Neuladen erscheint die Anmeldung. |

## Manuelle Akzeptanztests

Stand in [03-akzeptanztests.md](03-akzeptanztests.md): AT-M01 bis AT-M09, AT-M12 und AT-M13 bestanden; AT-M04 seit dem 09.12.2026 vollständig. Offen sind AT-M10 (ausgefallener Termin liegt in der Demo nicht auf „heute“; Logik durch AT-22 und TC-I23 geprüft) und AT-M11 (NFR-07, Test mit 3 Personen, #17). Außer AT-M04 wurden die manuellen Tests für v1.0 nicht wiederholt; sie stammen vom 30.11. und 03.12.2026. Der Code wurde seitdem nur in PR #50 (Kommentare, Konstanten, doppelte Logik) und PR #54 (TD-02, TD-03) geändert, jeweils ohne gewollte Änderung des Verhaltens und durch die automatisierten Tests abgesichert.

## Abdeckung der Anforderungen

| Anforderung | Abdeckung |
|---|---|
| Must-Stories des MVP (US-01, US-02, US-04, US-05, US-07, US-09, US-12, US-14) | jedes Akzeptanzkriterium automatisiert (siehe [Traceability](../traceability.md)) |
| Should-Stories des MVP (US-11, US-13, US-16, US-17), US-08 AK1 | automatisiert; visuelle Teile manuell (AT-M04 bis AT-M09, AT-M12, AT-M13); AT-M10 offen |
| Nicht im MVP, trotzdem umgesetzt: US-03, US-06 | automatisiert (AT-04, TC-I10, TC-I13) |
| NFR-01 bis NFR-04 | automatisiert (AT-N01 bis AT-N03, TC-A01 bis TC-A06, TC-I24); Einschränkungen siehe [Stand der Abnahme](../requirements/06-mvp.md#stand-der-abnahme-bei-release-v10) |
| NFR-05, NFR-06, NFR-08 | automatisiert mit Demo-Daten (AT-N04, TC-I12, TC-I25); NFR-05 gegen das echte Stud.IP nur ein Lauf (etwa 6 s, 01.12.2026) statt Mittelwert aus 5 Läufen |
| NFR-07 | eigener Durchlauf bestanden (AT-M02); Test mit 3 Personen offen (#17) |

## Gefundene Fehler

Am 09.12.2026 keine neuen Fehler. Insgesamt 14 Fehler gefunden und behoben (BUG-01 bis BUG-14). Liste mit Ursache und Behebung: [issues.md](issues.md).

## Offene Punkte und Einschränkungen

| Punkt | Issue |
|---|---|
| Echter Schlüsselbund nicht automatisiert getestet (OFF-02) | [#16](https://github.com/khaledbakourcoder/Studip-Plus/issues/16) |
| Test mit 3 Personen ohne Vorkenntnisse (OFF-03, NFR-07) | [#17](https://github.com/khaledbakourcoder/Studip-Plus/issues/17) |
| Netzwerkmitschnitt eines Syncs gegen das echte Stud.IP (OFF-04, NFR-03) | [#18](https://github.com/khaledbakourcoder/Studip-Plus/issues/18) |
| Dienste im Entwicklungsmodus nach Codeänderung (OFF-05) | [#19](https://github.com/khaledbakourcoder/Studip-Plus/issues/19) |
| DOCX und XLSX ohne Seitenangabe, keine OCR (OFF-06, NFR-04) | [#20](https://github.com/khaledbakourcoder/Studip-Plus/issues/20) |
| Mehrere Kurse je Modul (OFF-07, US-08 AK2) | [#21](https://github.com/khaledbakourcoder/Studip-Plus/issues/21) |
| Technische Schuld TD-01 (`SqliteRepository` als Large Class) | [#49](https://github.com/khaledbakourcoder/Studip-Plus/issues/49) |

Weitere Einschränkungen dieses Laufs:

- Nur unter Windows 11 mit Node.js 24 geprüft; die im README genannte Mindestversion Node.js 20 ist nicht getestet.
- Kein Lauf gegen das echte Stud.IP am 09.12.2026; der letzte war am 01.12.2026.
- `npm audit` meldet 7 Schwachstellen (5 mittel, 2 kritisch), alle in Entwicklungswerkzeugen (`vitest`, `@vitest/coverage-v8` und deren Abhängigkeiten). Die ausgelieferte App ist nicht betroffen. Die Behebung bräuchte einen Versionssprung der Testwerkzeuge und unterbleibt vor der Abgabe.

## Bewertung

Alle 200 automatisierten Tests bestehen, Typprüfung, Lint und Abdeckungsschwelle sind eingehalten, und die App startet mit den Schritten aus dem README. Die Abnahmekriterien des MVP sind nicht vollständig erfüllt: Es fehlen der Netzwerkmitschnitt (NFR-03) und der Bedienbarkeitstest mit 3 Personen (NFR-07); bei DOCX und XLSX fehlt die Seitenangabe (NFR-04).
