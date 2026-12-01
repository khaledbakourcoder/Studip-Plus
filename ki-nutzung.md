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

## 30.11.2026 – Next.js-Implementierung, Tests und restliche Artefakte

- **Wofür:** Aufsetzen des Next.js/TypeScript-Projekts (`package.json`, ESLint, Vitest, Startskript); Portierung der früheren Python-Logik nach TypeScript (Domäne, Infrastruktur, Dienste); neue Umsetzung des Fristen-Trackers (US-12, US-14); Route Handlers und React-Oberfläche; Demo-Stud.IP mit erzeugten PDF-/PPTX-Dateien; 162 automatisierte Tests; Überarbeitung von Architektur- und Entwurfsdokumenten; neue Dokumente Stakeholder, Use Cases, ADR-10 bis ADR-12, Coding-Standard, Testkonzept, Testfälle, Akzeptanztests, Testbericht, Fehlerliste, Änderungsanforderungen, Traceability-Matrix, Entwurf der Reflexion; README und CHANGELOG.
- **Prompt (sinngemäß):** „Mache das Projekt komplett fertig.“
- **Vorgehen der KI:** Projektaufgabe (`Software_Projekt_Aufgabe_WS_2026_27.pdf`) und vorhandene Anforderungen gelesen; alten Python-Code aus der Git-Historie als Vorlage genutzt; App im Demo-Modus im Browser bedient und dabei gefundene Fehler behoben (BUG-02 bis BUG-06, siehe `docs/testing/issues.md`); Tests, Lint und Produktionsbuild ausgeführt.
- **Geprüft/verändert:** _offen_ – vom Projektbearbeiter einzutragen: welche Teile gelesen, nachvollzogen, geändert wurden. Besonders zu prüfen: die Annahme in ADR-11 (Abgaben als Kurstermine), die Feldnamen des Stud.IP-Clients gegen das echte Stud.IP (OFF-01), die Inhalte von `docs/change-request.md` (Wortlaut der Änderung vom 13.11.2026) und `docs/reflexion.md` (muss eigene Erfahrungen wiedergeben).

## 30.11.2026 – Neugestaltung der Oberfläche („Modern hell“), BUG-09

- **Wofür:** Überarbeitung des Aussehens (`src/app/globals.css` und Oberflächenkomponenten): zuerst eine Variante „Leitsystem“ (Petrol-Navigation, Bahnschrift), auf Wunsch dann „Modern hell“ (helle Navigation mit Symbolen, Modulfarben, weiche Karten). Dabei im Browser mit den eigenen Kursdaten BUG-09 gefunden und behoben (überschneidende Termine); Spaltenberechnung als reine Funktion ausgelagert und mit TC-U45 getestet; `05-oberflaeche.md`, Fehlerliste, Testfälle, Traceability, Testbericht (Nachtrag) und CHANGELOG ergänzt. Arbeit auf dem Branch `feature/oberflaeche-modern`.
- **Prompt (sinngemäß):** „Design die Seite besser“, danach „Design soll modern ausschauen“ „die Dateiansicht soll aufgeräumt werden“ „Neuigkeiten auch“, „teile die Neuigkeiten in Modulen auf“ und „führe ausführliche Tests durch und klicke dich rum“ (exploratives Testen im Demo-Modus, BUG-10 bis BUG-13) und „benutze meinen Chrome, um die echte Version zu testen“ (Test mit echten Daten, BUG-14; die echte Datenbank wurde dabei nur lesend geöffnet); anschließend „hast du den Code nach den Angaben vom Prof geschrieben?“ und „Ja, schließen“ (fehlende KI-Offenlegung, CHANGELOG, Branch und Test nachziehen).
- **Vorgehen der KI:** Oberfläche im Browser angesehen, Designplan erstellt, umgesetzt, per Screenshot auf Desktop- und Handybreite geprüft; Lint, Typprüfung und alle Tests ausgeführt; Änderungen gegen Projektaufgabe und Coding-Standard geprüft.
- **Geprüft/verändert:** _offen_ – vom Projektbearbeiter einzutragen.

## Noch offen

- Die „Geprüft/verändert“-Felder oben sind vom Projektbearbeiter noch auszufüllen (konsistent mit dem `_offen_`-Hinweis in den übrigen Dokumenten).
