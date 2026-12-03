# KI-Nutzung

Offenlegung des Einsatzes generativer KI (Claude, über Claude Code) bei der Erstellung der Projektartefakte, wie von der Projektaufgabe verlangt. Betrifft nur die **Erstellung der Dokumente und des Codes**. Das Produkt selbst (studip-plus) enthält keine KI-Funktionen (Entscheidung vom 10.11.2026, siehe `CHANGELOG.md`).

Die Prompts sind sinngemäß und sprachlich geglättet wiedergegeben; Inhalt und Umfang entsprechen den tatsächlichen Anweisungen. In „Geprüft/verändert“ steht, was der Projektbearbeiter nachweislich selbst entschieden, geprüft oder verändert hat; Angaben zum Lesen und Anpassen von Dokumenten und Code sowie zum Ausführen der Tests stammen vom Projektbearbeiter selbst (Stand 01.12.2026).

## Übersicht

| Datum | Phase | Wofür wurde KI genutzt | Geprüft/verändert |
|---|---|---|---|
| 29.10.2026 | Erster Entwurf | Vision, Zielbaum, Epics, User Stories, NFR, Architekturstil, ADR-01 bis ADR-08, Klassendiagramm, Sequenzdiagramme, Datenmodell, Oberflächenentwurf (damals mit KI-Tutor-Funktion) | Dokumente gelesen und Teile selbst angepasst |
| 02.11.2026 | Testbericht | Testbericht zum damaligen Stand (inkl. KI-Funktionen) | Testbericht gelesen |
| 10.11.2026 | Entfernung der KI-Funktionen | Code und Dokumente angepasst: Sprachmodell, Tutor-Chat, Bedeutungssuche und Agenten entfernt, durch eine Volltextsuche ersetzt | Entfernung selbst entschieden; festgehalten in `CHANGELOG.md`; Dokumente gelesen und Teile selbst angepasst |
| 26.11.2026 | Umbenennung, Stack-Wechsel | Umbenennung „StudIP-Tutor“ → „studip-plus“ (keine KI-Assoziation mehr in Name und Produktbeschreibung); EP-08 (Fristen-Tracker) auf Must; Architektur und Requirements angepasst; Python-Implementierung entfernt; ADR-09 (Next.js/TypeScript); diese Datei angelegt | Git-Historie bewusst nicht zurückgesetzt, nur ergänzt; ADR-02/05/07/08 als verworfen/ersetzt stehen gelassen statt gelöscht; Neuausrichtung und Next.js selbst entschieden; neue Dokumente gelesen und Teile selbst angepasst |
| 30.11.2026 | Next.js-Implementierung, Tests, restliche Artefakte | Next.js/TypeScript-Projekt (ESLint, Vitest, Startskript); Portierung der Python-Logik (Domäne, Infrastruktur, Dienste); Fristen-Tracker (US-12, US-14); Route Handlers und React-Oberfläche; Demo-Stud.IP; 162 Tests; Stakeholder, Use Cases, ADR-10 bis ADR-12, Coding-Standard, Testkonzept, Testfälle, Akzeptanztests, Testbericht, Fehlerliste, Änderungsanforderungen, Traceability-Matrix, Entwurf der Reflexion; README, CHANGELOG | Code gelesen und Teile selbst angepasst; Dokumente gelesen und Teile selbst angepasst; Tests selbst ausgeführt (`npm test`) und Testbericht gelesen; Feldnamen des Stud.IP-Clients am 01.12. mit echtem Sync bestätigt (OFF-01); noch offen: Annahme in ADR-11 (Abgaben als Kurstermine) und Wortlaut der Änderung vom 13.11.2026 in `docs/change-request.md` |
| 30.11.2026 | Neugestaltung der Oberfläche, exploratives Testen | Gestaltung „Modern hell“ (`globals.css`, Oberflächenkomponenten); Dateiansicht und Neuigkeiten aufgeräumt, Neuigkeiten nach Modulen gegliedert; BUG-09 bis BUG-13 gefunden und behoben; Spaltenberechnung der Zeitleiste ausgelagert, Test TC-U45; Abgleich mit Projektaufgabe und Coding-Standard; Branch `feature/oberflaeche-modern` | Erste Gestaltung verworfen, zweite übernommen; Aufräumen von Dateien und Neuigkeiten sowie Gliederung nach Modulen selbst vorgegeben; Abgleich mit der Projektaufgabe selbst angestoßen; Commits freigegeben; Code gelesen und Teile selbst angepasst; Tests selbst ausgeführt (`npm test`) und Testbericht gelesen |
| 01.12.2026 | Git-Historie, Reflexion, Test mit echten Daten | Git-Historie und Reihenfolge der Artefakte geprüft; Abschnitt „Entscheidung gegen KI-Funktionen“ in `docs/reflexion.md`; Lauffähigkeit geprüft; Test der echten Version mit eigenen Kursdaten, BUG-14 gefunden und behoben (`modulFuerNachricht`, Test TC-U46); offene Änderungen in thematische Commits aufgeteilt; diese Datei überarbeitet | Inhalt der Reflexion selbst vorgegeben; Test mit eigenem Konto freigegeben; Aufteilung der Commits vorgegeben; GitHub-Repository selbst angelegt und gepusht; Begründung aus der KI-Richtlinie (Datenschutz) selbst angegeben; Code gelesen und Teile selbst angepasst (BUG-14) |
| 01.12.2026 | GitHub-Projekt, Tags, Erinnerung | GitHub-Issues #1 bis #24 zu den behobenen Fehlern (BUG-01 bis BUG-14) und offenen Einschränkungen (OFF-01 bis OFF-07) angelegt, Board „studip-plus“, Verknüpfung in `docs/testing/issues.md`; Tags gepusht; tägliche Erinnerung (nur lesend, ohne Commit/Push) als geplante Aufgabe in Claude Code | Anlage von Projekt und Issues angestoßen; Tags-Push freigegeben; automatische tägliche Commits abgelehnt (nur echte Arbeit committen), stattdessen Erinnerung gewählt |
| 03.12.2026 | Zwei Funktionen über Issue, Branch und Pull Request | US-12 AK8 „Fristen wiederherstellen“ (#25, PR #26) und US-11 AK6 „Rückfrage vor ‚Alle als gelesen markieren‘“ (#27, PR #28): je Anforderung, Entwurf, Code, Tests (TC-U47, TC-I39, AT-27, TC-U48), Testdoku, Traceability, CHANGELOG; Konflikte zwischen den PRs in den Dokumenten gelöst; beide PRs gemergt | Funktionen 1 und 2 aus den Vorschlägen selbst ausgewählt; Merges von #26 und #28 freigegeben; Lesen und Anpassen von Code und Dokumenten: _offen_ |

## Prompts

| Nr. | Datum | Prompt (sinngemäß) | Ergebnis | Geprüft/verändert (Projektbearbeiter) |
|---|---|---|---|---|
| P-01 | 29.10.2026 | „Entwirf Anforderungen, Architektur und Design für eine Stud.IP-Begleit-App nach den Methoden des Kursbuchs, zunächst mit KI-Tutor-Funktion.“ | Erste Fassung von `docs/requirements/`, `docs/architecture/`, `docs/design/` | Dokumente gelesen und Teile selbst angepasst |
| P-02 | 02.11.2026 | _Wortlaut nicht festgehalten_ (Auftrag: Testbericht zum damaligen Stand) | `docs/testing/testbericht-2026-11-02.md` | Testbericht gelesen |
| P-03 | 10.11.2026 | „Entferne alle KI-Funktionen vollständig aus der App.“ | Änderung durch Code, Anforderungen, Architektur, Design und CHANGELOG gezogen | Entfernung selbst entschieden; Dokumente gelesen und Teile selbst angepasst |
| P-04 | 26.11.2026 | „Ändere die Ausrichtung des Projekts: Statt eines KI-Tutors entsteht eine bessere Oberfläche für Stud.IP mit Zusatzfunktionen. Grund: Die Verarbeitung von Lehrmaterial durch KI ist heikel.“ | Umbenennung zu studip-plus, Fristen-Tracker auf Must | Neuausrichtung selbst entschieden (Lehrmaterial nicht durch KI verarbeiten) |
| P-05 | 26.11.2026 | „Setze das Projekt vollständig mit Next.js um.“ | ADR-09, Python-Implementierung entfernt | Technologie Next.js selbst gewählt |
| P-06 | 30.11.2026 | „Stelle das Projekt vollständig fertig.“ | Implementierung, Tests und restliche Pflichtartefakte, Tag `v0.9` | Code gelesen und Teile selbst angepasst; Dokumente gelesen und Teile selbst angepasst; Tests selbst ausgeführt (`npm test`) und Testbericht gelesen |
| P-07 | 30.11.2026 | „Überarbeite die Gestaltung der Oberfläche.“ | Variante „Leitsystem“ | Ergebnis angesehen und verworfen, siehe P-08 |
| P-08 | 30.11.2026 | „Gestalte die Oberfläche moderner.“ | Variante „Modern hell“, BUG-09 | Ergebnis angesehen und übernommen |
| P-09 | 30.11.2026 | „Warum werden Fristen nicht automatisch aus den ausgelesenen Dateien übernommen? Wie werden Dateien ausgelesen – mit oder ohne KI, mit welchen Technologien?“ | Erklärung (ADR-11, `converter.ts`); keine Änderung | Verständnisfrage, kein Artefakt |
| P-10 | 30.11.2026 | „Wie werden die Texte in Abschnitte aufgeteilt?“ | Erklärung (`aufbereitung.ts`); keine Änderung | Verständnisfrage, kein Artefakt |
| P-11 | 30.11.2026 | „Welche Funktionen bietet die App, die Stud.IP nicht hat?“ | Erklärung; keine Änderung | Verständnisfrage, kein Artefakt |
| P-12 | 30.11.2026 | „Prüfe, ob der Code den Vorgaben der Projektaufgabe entspricht.“ | Vier Lücken benannt | Abgleich mit der Projektaufgabe selbst angestoßen |
| P-13 | 30.11.2026 | „Schließe die gefundenen Lücken.“ | Feature-Branch, Test TC-U45, Einträge in CHANGELOG und dieser Datei | Behebung der Lücken freigegeben |
| P-14 | 30.11.2026 | „Committe die Änderungen mit einer aussagekräftigen Nachricht.“ | Commit `defde95` | Commit freigegeben |
| P-15 | 30.11.2026 | „Stammen die angezeigten Daten aus Stud.IP oder aus dem Demo-Modus?“ | Erklärung; keine Änderung | Herkunft der angezeigten Daten selbst hinterfragt |
| P-16 | 30.11.2026 | „Räume die Dateiansicht auf.“ | Dateiansicht neu, Commit `f74007a` | Aufräumbedarf selbst erkannt |
| P-17 | 30.11.2026 | „Committe den Stand und räume auch die Neuigkeiten auf.“ | Neuigkeiten neu | Commit freigegeben; Aufräumbedarf selbst erkannt |
| P-18 | 30.11.2026 | „Gliedere die Neuigkeiten nach Modulen.“ | Umschalter „Nach Modul / Nach Zeit“ | Gliederung nach Modulen selbst vorgegeben |
| P-19 | 30.11.2026 | „Teste die Anwendung ausführlich durch Bedienen im Browser und nenne die offenen Aufgaben.“ | BUG-10 bis BUG-13 behoben, Nachtrag im Testbericht, Liste offener Aufgaben | Tests angestoßen; Tests selbst ausgeführt (`npm test`) und Testbericht gelesen |
| P-20 | 01.12.2026 | „Prüfe, ob die lokale Git-Historie korrekt ist.“ | Befund: technisch sauber, alle Commits an zwei Tagen | Git-Historie selbst hinterfragt |
| P-21 | 01.12.2026 | „Liegen die Dateien in der Historie in einer sinnvollen Reihenfolge?“ | Befund: in Phase 2 Dokumentation nach dem Code | Reihenfolge der Artefakte selbst hinterfragt |
| P-22 | 01.12.2026 | „Ergänze die Reflexion: Ich habe das Projekt zuerst mit KI-Funktionen gebaut und mich dann wegen der KI-Richtlinie dagegen entschieden.“ | Abschnitt in `docs/reflexion.md` | Inhalt und Begründung selbst vorgegeben (Datenschutz) |
| P-23 | 01.12.2026 | „Prüfe, ob das Projekt lauffähig ist.“ | Lint, Typprüfung, Tests, Build, Demo-Start erfolgreich | — |
| P-24 | 01.12.2026 | „Teste die echte Version in meinem Chrome.“ | BUG-14 behoben, Test TC-U46, Nachtrag im Testbericht | Test mit eigenem Konto im eigenen Chrome freigegeben |
| P-25 | 01.12.2026 | „Plane vier Pushes, je einen an den nächsten vier Tagen.“ | Plan (nicht im Repository) | Umsetzung des Plans erfolgt selbst |
| P-26 | 01.12.2026 | „Committe die offenen Änderungen, aber nicht alle auf einmal.“ | Sieben Commits `cf58870` bis `9173eed` | Aufteilung in mehrere Commits vorgegeben; GitHub-Repository selbst angelegt und gepusht |
| P-27 | 01.12.2026 | „Wie sieht die KI-Offenlegung aus? Wurde sie mitgepusht?“ | Befund zu dieser Datei | Offenlegung selbst hinterfragt |
| P-28 | 01.12.2026 | „Formuliere die Prompts in dieser Datei professionell um und stelle sie als Tabelle dar.“ | Diese Fassung | Tabellenform und Spalte „Geprüft/verändert“ selbst vorgegeben |
| P-29 | 01.12.2026 | „Lege auf GitHub ein Projekt und Issues für alle bearbeiteten Punkte an.“ | Issues #1 bis #24, Board, Links in `docs/testing/issues.md` | Anlage selbst angestoßen; Commit freigegeben |
| P-30 | 01.12.2026 | „Pushe die Tags.“ | Tags auf GitHub | Push freigegeben |
| P-31 | 01.12.2026 | „Sorge dafür, dass jeden Tag automatisch ein Teil gepusht wird.“ | Abgelehnt, weil künstlich verteilte Commits die Historie verfälschen; stattdessen tägliche Erinnerung um 18 Uhr, die nur liest | Erinnerung statt automatischer Commits selbst gewählt |
| P-32 | 03.12.2026 | „Überlege, welche Funktionen wir heute ergänzen können, damit die GitHub-Historie wächst.“ | Vorschläge für echte, kleine Funktionen mit Issue, Branch und PR; Hinweis, dass nur echte Arbeit committet wird | Auswahl selbst getroffen, siehe P-33 |
| P-33 | 03.12.2026 | „Setze die Vorschläge 1 und 2 um.“ | Issues #25 und #27, Branches, PRs #26 und #28 (je Anforderung → Entwurf → Code → Test → Testdoku) | Funktionen selbst ausgewählt; Lesen und Anpassen des Codes: _offen_ |
| P-34 | 03.12.2026 | „Merge PR #26.“ / „Merge PR #28.“ | Merge-Commits `cb2f9af` und `c977efa`; Konflikte in PR #28 so gelöst, dass die Einträge beider Funktionen bleiben (`ec39866`); 185 Tests bestanden | Merges freigegeben |
| P-35 | 03.12.2026 | „Ergänze die KI-Offenlegung um die Arbeit vom 03.12.“ | Einträge in dieser Datei | — |

## Vorgehen der KI

| Datum | Vorgehen |
|---|---|
| 30.11.2026 (Implementierung) | Projektaufgabe (`Software_Projekt_Aufgabe_WS_2026_27.pdf`) und vorhandene Anforderungen gelesen; alten Python-Code aus der Git-Historie als Vorlage genutzt; App im Demo-Modus im Browser bedient und gefundene Fehler behoben (BUG-02 bis BUG-06); Tests, Lint und Produktionsbuild ausgeführt |
| 30.11.2026 (Oberfläche) | Oberfläche im Browser angesehen, Designplan erstellt, umgesetzt, per Screenshot auf Desktop- und Handybreite geprüft; Abläufe im Demo-Modus durchgespielt (Anmeldung, Suche, Fristen, Neuigkeiten, Dateien, zweiter Sync, Abmelden, Host-/Origin-Prüfung der API); Lint, Typprüfung, Tests und Produktionsbuild ausgeführt |
| 01.12.2026 | Commit-Graph, Tags und Reihenfolge ausgewertet; Lint, Typprüfung, Tests, Build und Demo-Start ausgeführt; in Chrome alle Seiten und APIs der 14 echten Module abgefragt, Suche mit Sonderzeichen und einen echten Sync geprüft; Ursache von BUG-14 im Code gesucht und den Fix gegen die echte Datenbank (nur lesend) gegengeprüft |
| 03.12.2026 | Je Funktion ein Issue und ein Branch; Commits in der Reihenfolge Anforderung, Entwurf, Code, Test, Testdoku; Lint, Typprüfung und Tests je Branch; beide Abläufe im Demo-Modus mit Produktionsbuild im Browser durchgespielt; Board-Status gesetzt; Konflikte nach dem ersten Merge per Skript gelöst (beide Einträge behalten) und erneut getestet |

## Noch offen

| Punkt | Zuständig |
|---|---|
| Annahme in ADR-11 und Wortlaut der Änderung vom 13.11.2026 prüfen | Projektbearbeiter |
| „Geprüft/verändert“ für den 03.12.2026 (P-33) eintragen: Code und Dokumente gelesen bzw. angepasst? | Projektbearbeiter |
