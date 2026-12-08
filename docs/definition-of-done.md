# Definition of Done

> Erstellt am 08.12.2026 mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`.

Die Definition of Done legt fest, wann eine Änderung als fertig gilt. Sie gilt für jedes Issue ab dem 08.12.2026. Ältere Änderungen sind nicht nachträglich daran gemessen; was davon abweicht, steht im [Review-Protokoll](testing/04-review-protokoll.md).

## Für jede Änderung (Issue und Pull Request)

1. **Issue:** Die Änderung hat ein GitHub-Issue mit Ziel und, bei Fachlichem, Bezug auf User Story, NFR oder Change Request.
2. **Branch und Commits:** Ein eigener Branch je Issue. Jeder Commit enthält eine logische Änderung, ist auf Deutsch formuliert und nennt das Issue als `(#n)`.
3. **Akzeptanzkriterien:** Alle Akzeptanzkriterien der betroffenen User Story sind erfüllt und durch mindestens einen Test belegt. Ausnahme sind rein visuelle Kriterien; sie haben einen manuellen Akzeptanztest in [03-akzeptanztests.md](testing/03-akzeptanztests.md).
4. **Tests:** Neue Fachregeln haben Unit-Tests nach Äquivalenzklassen und Grenzwerten mit Nachbarn ([Testkonzept](testing/01-testkonzept.md), Abschnitt 3). Neue Testfälle stehen in [02-testfaelle.md](testing/02-testfaelle.md) mit erwartetem Ergebnis.
5. **CI grün:** Der Workflow [`ci.yml`](../.github/workflows/ci.yml) besteht: Typprüfung, ESLint ohne Warnungen, alle Tests, Abdeckungsschwelle (C0 ≥ 85 %, C1 ≥ 80 %).
6. **Code:** Der [Coding-Standard](implementation/coding-standard.md) ist eingehalten, auch Dateikopf und JSDoc. Neue Code-Smells, die bleiben sollen, stehen im Register technischer Schulden (Abschnitt 8).
7. **Dokumente:** Betroffene Dokumente sind nachgezogen, mindestens [Traceability](traceability.md), Klassendiagramm bzw. Schema bei Strukturänderungen und ein ADR bei Architekturentscheidungen. Alle Mermaid-Diagramme lassen sich darstellen.
8. **Fehler:** Gefundene Fehler und Einschränkungen sind als GitHub-Issue angelegt und in [issues.md](testing/issues.md) mit Schwere eingetragen.
9. **KI-Nutzung:** Wurde KI eingesetzt, steht der Prompt sinngemäß in [ki-nutzung.md](../ki-nutzung.md) mit dem, was selbst geprüft oder verändert wurde.
10. **Pull Request:** Der Pull Request beschreibt die Änderung und wie sie geprüft wurde und enthält `Closes #n`.

## Zusätzlich für ein Release

1. Version in `package.json` und Abschnitt im [CHANGELOG](../CHANGELOG.md).
2. Testbericht mit Stand, Ergebnis und Abdeckung.
3. Manuelle Akzeptanztests im Demo-Modus durchgeführt, Ergebnis eingetragen.
4. Annotierter Tag (`v0.1`, `v0.2`, `v0.3`, `v0.9`, `v1.0`) auf dem Merge-Commit in `main`.
