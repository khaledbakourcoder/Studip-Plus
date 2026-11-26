# KI-Nutzung

Offenlegung des Einsatzes generativer KI (Claude, über Claude Code) bei der Erstellung der Projektartefakte, wie von der Projektaufgabe verlangt. Betrifft nur die **Erstellung der Dokumente und des Codes**. Das Produkt selbst (studip-plus) enthält keine KI-Funktionen (Entscheidung vom 10.11.2026, siehe `CHANGELOG.md`).

Jeder Eintrag folgt: Wofür wurde KI genutzt, mit welchem Prompt (sinngemäß), was wurde selbst geprüft oder verändert.

## 29.10.2026 – Erster Entwurf (Requirements, Architektur, Design)

- **Wofür:** Erstentwurf von Vision, Zielbaum, Epics, User Stories, NFR, Architekturstil, ADR-01 bis ADR-08, Klassendiagramm, Sequenzdiagramme, Datenmodell, Oberflächenentwurf.
- **Prompt (sinngemäß):** Anforderungen und Architektur für eine Stud.IP-Begleit-App nach den Methoden des Kursbuchs (Kapitel Requirements, Architektur, Design) entwerfen, zunächst mit KI-Tutor-Funktion.
- **Geprüft/verändert:** _offen_ — vom Projektbearbeiter noch einzutragen, welche Teile unverändert übernommen bzw. angepasst wurden.

## 02.11.2026 – Testbericht

- **Wofür:** Testbericht zum damaligen Stand (inkl. KI-Funktionen) erstellt.
- **Geprüft/verändert:** _offen_.

## 10.11.2026 – Entfernung aller KI-Funktionen

- **Wofür:** Code und Dokumente auf die Entscheidung angepasst, alle KI-Funktionen aus der App zu entfernen (Sprachmodell, Tutor-Chat, Bedeutungssuche, Agenten) und durch eine Volltextsuche zu ersetzen.
- **Prompt (sinngemäß):** Nutzeranweisung „KI soll komplett weg sein“ — Code, Requirements, Architektur, Design, CHANGELOG entsprechend durchziehen.
- **Geprüft/verändert:** Festgehalten in `CHANGELOG.md`. Details (welche Dateien der Projektbearbeiter selbst noch einmal gelesen/angepasst hat): _offen_.

## 26.11.2026 – Umbenennung zu studip-plus, Stack-Wechsel auf Next.js

- **Wofür:** Projekt von „StudIP-Tutor“ zu „studip-plus“ umbenannt (keine Tutor-/KI-Assoziation mehr im Namen und in der Produktbeschreibung), EP-08 (Fristen-Tracker) auf Must hochgestuft; Architektur- und Requirements-Dokumente angepasst; Python-Implementierung entfernt; ADR-09 (Next.js/TypeScript) erstellt; `ki-nutzung.md` (diese Datei) angelegt.
- **Prompt (sinngemäß):** „Ich möchte das Projekt ändern … nur eine bessere Seite als Stud.IP bauen mit vielleicht Zusatzfunktionen, denn KI und Uni-Folien ist sehr sensibel“, danach „und ich würde das ganz mit Next.js nutzen“.
- **Geprüft/verändert:** Git-Historie bewusst nicht zurückgesetzt, nur ergänzt (siehe Commit-Historie). ADR-02/05/07/08 als verworfen/ersetzt stehen gelassen statt gelöscht. Inhaltliche Prüfung der neuen Docs durch den Projektbearbeiter: _offen_.

## Noch offen

- Code-Erstellung mit KI-Unterstützung (Next.js-Projekt ist noch nicht aufgesetzt) wird hier nachgetragen, sobald sie stattfindet.
- Die „Geprüft/verändert“-Felder oben sind vom Projektbearbeiter noch auszufüllen (konsistent mit dem `_offen_`-Hinweis in den übrigen Dokumenten).
