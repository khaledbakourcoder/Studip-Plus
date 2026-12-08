# Review-Protokoll vor dem Release v1.0

> Durchgeführt am 08.12.2026 mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Die Befunde hat die KI erhoben; über die Nacharbeit hat der Projektbearbeiter entschieden. Die Nacharbeit wurde ebenfalls mit KI-Unterstützung umgesetzt (Pull Requests unten).

## 1. Art des Reviews

Inspektion nach dem Kursbuch (Kapitel 6, statische QS), sinngemäß für eine Einzelarbeit angewendet: Die Rollen Moderator, Protokollant und mehrere Reviewer gibt es nicht. Die sechs Aktivitäten wurden so durchlaufen:

| Aktivität | Umsetzung |
|---|---|
| Planung | Prüfgegenstand: alle Artefakte auf `main` (Stand v0.9 und spätere Commits bis 08.12.2026), GitHub-Issues, Projektboard, Commit-Historie |
| Kick-off | Prüfziel festgelegt: Reicht die Abgabe nach Aufgabenstellung und Folien aus? |
| Vorbereitung | Checklisten aus der Aufgabenstellung (Abschnitt Abgabe) und aus den Folien bzw. dem Kursbuch je Kapitel (Abschnitt 3) |
| Prüfung | Lesen der Artefakte gegen die Checklisten, Abgleich Dokumente gegen Code (`schema.sql`, `src/`), Abgleich `ki-nutzung.md` gegen die Chatverläufe |
| Nacharbeit | je Themenbereich ein Issue, ein Branch und ein Pull Request (Abschnitt 4) |
| Follow-up | Nachprüfung nach jeder Nacharbeit: `npm run typecheck`, `npm run lint`, `npm test` (200 Tests bestanden), Parser-Prüfung aller 14 Mermaid-Diagramme |

## 2. Rollen

| Rolle | Wer |
|---|---|
| Autor | Projektbearbeiter |
| Prüfer | Claude (KI), im Auftrag des Projektbearbeiters |
| Entscheidung über die Nacharbeit | Projektbearbeiter |

Ein Review durch eine zweite Person hat nicht stattgefunden. Dieses Protokoll ersetzt es nicht.

## 3. Checklisten und Lesetechnik

- **Anforderungen (checklistenbasiert):** Struktur nach Kursbuch 2.6 vollständig? Randbedingungen und Annahmen dokumentiert? Jede Anforderung mit Herkunft (Ziel, Stakeholder)? Eindeutig und testbar?
- **Architektur und Entwurf (perspektivenbasiert und nutzungsbasiert):** Stimmt jedes Diagramm mit dem Code überein (Multiplizitäten gegen `schema.sql`, Methoden gegen `src/`)? Sind die 4+1-Sichten richtig zugeordnet? Lassen sich die Use Cases durch die Schichten verfolgen (ADD-Schritt 7)?
- **Code (checklistenbasiert):** Dateikopf mit Zweck, Autor und Datum? Öffentliche Funktionen kommentiert? Magische Zahlen, doppelte Logik, toter Code?
- **Tests:** Äquivalenzklassen und Grenzwerte mit Nachbarn? Teststufen wie im Kursbuch? Erwartetes Ergebnis angegeben? Ausgangskriterium technisch geprüft?
- **Abgabe und Prozess:** Tags, CHANGELOG, Änderungsanforderung, Reflexion, KI-Offenlegung, Zugriff für den Lehrenden, Commits mit Issue-Bezug.

## 4. Befunde

Schwere wie in [issues.md](issues.md): hoch, mittel, niedrig.

| ID | Fundstelle | Befund | Art | Schwere | Nacharbeit | Status |
|---|---|---|---|---|---|---|
| R-01 | `ki-nutzung.md` | Prompts stimmten nicht durchgehend mit den Chatverläufen überein; Motive und abgelehnte Bitten (automatisches Pushen, längere History) fehlten; ein Prüfvermerk nannte eine nicht vorhandene Änderungsanforderung | Dokumentation | hoch | PR #43 | behoben |
| R-02 | `docs/change-request.md` | Platzhalter statt Aussage zur angekündigten Änderungsanforderung des Lehrenden | Dokumentation | hoch | PR #44 | behoben |
| R-03 | `docs/reflexion.md` | Platzhalter „[eigene Sicht]“, falscher Grund für den Wechsel am 10.11. | Dokumentation | hoch | PR #45 | behoben; Inhalt vom Projektbearbeiter selbst zu prüfen |
| R-04 | `docs/requirements/` | Randbedingungen, Annahmen und Kontextfacetten fehlten; Traceability nur vorwärts ohne Herkunft | Anforderungen | mittel | PR #46 | behoben |
| R-05 | `docs/requirements/03-epics.md` | Rest „Aufbereitung und Tutor“ aus dem verworfenen KI-Tutor | Anforderungen | niedrig | PR #46 | behoben |
| R-06 | `docs/architecture/01-architekturstil.md` | 4+1-Zuordnung ungenau, Prozesssicht fehlte, ADD-Schritt 7 nicht nachgewiesen, keine Qualitätsszenarien für NFR-04 und NFR-07 | Architektur | mittel | PR #47 | behoben |
| R-07 | `ADR-09` | „Server Actions“ und `officeparser` genannt, obwohl nicht (mehr) verwendet | Architektur | niedrig | PR #47 | behoben |
| R-08 | `docs/architecture/02-komponenten.md` | Legende der Pfeilarten fehlte | Architektur | niedrig | PR #47 | behoben |
| R-09 | `docs/design/01-klassendiagramm.md` | Multiplizitäten widersprachen `schema.sql` (Absender optional, Kurs–Semester); Assoziationen ohne Namen und Rollen; Parameter ohne Typen; Methoden, die es im Code nicht gibt | Entwurf | mittel | PR #48 | behoben |
| R-10 | `docs/design/03-datenmodell.md` | `KURS_LEHRENDE` ohne Spalte `rolle`, Beziehungen ohne optionale Seite | Entwurf | mittel | PR #48 | behoben |
| R-11 | `docs/design/04-entwurfsprinzipien.md` | SOLID nur mit DIP begründet | Entwurf | niedrig | PR #48 | behoben |
| R-12 | `src/` | 30 Dateien ohne Dateikopf, Autor und Datum fehlten überall; öffentliche Klassen ohne JSDoc | Code | mittel | PR #50 | behoben |
| R-13 | `src/` | magische Zahlen (`1024 * 1024`, `86_400_000`), doppelte Größenformatierung, `kurs.modulId ?? kurs.id` viermal, toter Code (`herkunftText`, `termineDesKurses`, `anfragen`) | Code | mittel | PR #50 | behoben |
| R-14 | `SqliteRepository`, `neuigkeiten()`, `dateiAbgleichen()` | Large Class, Long Method, Long Parameter List | Code | niedrig | Register TD-01 bis TD-03 in `coding-standard.md`, Issue #49; TD-02 und TD-03 am 08.12.2026 behoben | TD-01 offen (bewusste technische Schuld) |
| R-15 | `docs/implementation/coding-standard.md` | Branch `master` statt `main` | Prozess | niedrig | PR #46 | behoben |
| R-16 | `docs/testing/01-testkonzept.md` | Teststufen ohne Komponentenstufe, Architekturtest als dynamische Stufe, keine Äquivalenzklassentabellen und keine Kombinationsstrategie | Test | mittel | dieser PR (#40) | behoben |
| R-17 | `docs/testing/01-testkonzept.md` | Entscheidungstabelle und Zustandsübergänge als „nicht im Kursbuch“ gemeldet | Test | – | keine | Fehlbefund: beide Verfahren stehen in den Folien „QS dynamisch“, Tabelle 1; Herkunft jetzt angegeben |
| R-18 | `tests/unit/` | untere Grenznachbarn fehlten (50 MB − 1, 299 Zeichen, 3 Tage, Uhrzeit 23:59) | Test | mittel | dieser PR (#40) | behoben |
| R-19 | `docs/testing/02-testfaelle.md`, `issues.md` | keine Spalte „Erwartet“ bzw. „Schwere“ | Test | niedrig | dieser PR (#40) | behoben |
| R-20 | `vitest.config.ts` | Ausgangskriterium 85 % nicht technisch erzwungen | Test | mittel | dieser PR (#40) | behoben |
| R-21 | `testbericht-2026-11-30.md` | falscher Branchname, Liste der manuellen Tests unvollständig, Testanzahl veraltet | Test | niedrig | dieser PR (#40) | behoben |
| R-22 | Repository | keine CI, keine Definition of Done | Prozess | mittel | PR #52 (Issue #41) | behoben |
| R-23 | Commit-Historie | nur wenige Commits mit Issue-Bezug, einige sehr große Commits, gemischte Sprache | Prozess | niedrig | ab 08.12.2026 kleine Commits auf Deutsch mit `(#n)`; alte Commits bleiben unverändert | Vorgehen geändert |
| R-24 | Repository | alte Branches (`master`, `feature/nextjs-mvp` und zwei weitere) nach dem Merge nicht gelöscht | Prozess | niedrig | gelöscht | behoben |
| R-25 | Repository und Board | privat, Lehrender hat keinen Lesezugriff | Abgabe | hoch | Repository vom Projektbearbeiter am 08.12.2026 auf öffentlich gestellt | behoben; das Projektboard ist seit dem 08.12.2026, nach dem Tag `v1.0`, ebenfalls öffentlich |
| R-26 | NFR-07, AT-M11 | Test mit 3 Personen ohne Vorkenntnisse fehlt | Test | hoch | nur durch den Projektbearbeiter mit echten Testpersonen möglich, Issue #17 | offen |
| R-27 | `package.json`, CHANGELOG | Version 0.9.0, kein Abschnitt für 1.0.0, Tag v1.0 fehlt | Abgabe | mittel | PR #53 und PR #55 (Issue #42), Tag `v1.0` am 08.12.2026 | behoben |

## 5. Ergebnis

27 Befunde, davon ein Fehlbefund (R-17). 24 sind behoben oder durch ein geändertes Vorgehen erledigt (Stand beim Tag `v1.0`). Offen sind die technische Schuld TD-01 (R-14) und der Test mit drei Personen (R-26), den nur der Projektbearbeiter mit echten Testpersonen durchführen kann.
