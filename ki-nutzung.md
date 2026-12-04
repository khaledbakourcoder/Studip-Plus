# KI-Nutzung



Offenlegung des Einsatzes generativer KI (Claude über Claude Code und OpenAI Codex) bei der Erstellung der Projektartefakte, wie von der Projektaufgabe verlangt. Die KI unterstützte die Erstellung und Prüfung der Projektartefakte sowie die Arbeit mit Git und GitHub. Das Produkt selbst (studip-plus) enthält keine KI-Funktionen (Entscheidung vom 10.11.2026, siehe `CHANGELOG.md`).

Die Prompts sind sinngemäß und sprachlich geglättet wiedergegeben; Inhalt und Umfang entsprechen den tatsächlichen Anweisungen. Die Angaben zu eigenen Entscheidungen, Prüfungen und Änderungen stammen vom Projektbearbeiter (Stand 04.12.2026).

## Übersicht

| Datum | Phase | Wofür wurde KI genutzt | Geprüft/verändert |
|---|---|---|---|
| 29.10.2026 | Erster Entwurf | Vision, Zielbaum, Epics, User Stories, NFR, Architekturstil, ADR-01 bis ADR-08, Klassendiagramm, Sequenzdiagramme, Datenmodell, Oberflächenentwurf (damals mit KI-Tutor-Funktion) | Dokumente gelesen und Teile selbst angepasst |
| 02.11.2026 | Testbericht | Testbericht zum damaligen Stand (inkl. KI-Funktionen) | Testbericht gelesen |
| 10.11.2026 | Entfernung der KI-Funktionen | Code und Dokumente angepasst: Sprachmodell, Tutor-Chat, Bedeutungssuche und Agenten entfernt, durch eine Volltextsuche ersetzt | Entfernung selbst entschieden; festgehalten in `CHANGELOG.md`; Dokumente gelesen und Teile selbst angepasst |
| 26.11.2026 | Umbenennung, Stack-Wechsel | Umbenennung „StudIP-Tutor“ → „studip-plus“ (keine KI-Assoziation mehr in Name und Produktbeschreibung); EP-08 (Fristen-Tracker) auf Must; Architektur und Requirements angepasst; Python-Implementierung entfernt; ADR-09 (Next.js/TypeScript); diese Datei angelegt | Git-Historie bewusst nicht zurückgesetzt, nur ergänzt; ADR-02/05/07/08 als verworfen/ersetzt stehen gelassen statt gelöscht; Neuausrichtung und Next.js selbst entschieden; neue Dokumente gelesen und Teile selbst angepasst |
| 30.11.2026 | Next.js-Implementierung, Tests, restliche Artefakte | Next.js/TypeScript-Projekt (ESLint, Vitest, Startskript); Portierung der Python-Logik (Domäne, Infrastruktur, Dienste); Fristen-Tracker (US-12, US-14); Route Handlers und React-Oberfläche; Demo-Stud.IP; 162 Tests; Stakeholder, Use Cases, ADR-10 bis ADR-12, Coding-Standard, Testkonzept, Testfälle, Akzeptanztests, Testbericht, Fehlerliste, Änderungsanforderungen, Traceability-Matrix, Entwurf der Reflexion; README, CHANGELOG | Code gelesen und Teile selbst angepasst; Dokumente gelesen und Teile selbst angepasst; Tests selbst ausgeführt (`npm test`) und Testbericht gelesen; Feldnamen des Stud.IP-Clients am 01.12. mit echtem Sync bestätigt (OFF-01); am 04.12.2026 geprüft: Annahme in ADR-11 (Abgaben als Kurstermine) und Wortlaut der Änderung vom 13.11.2026 in `docs/change-request.md` |
| 30.11.2026 | Neugestaltung der Oberfläche, exploratives Testen | Gestaltung „Modern hell“ (`globals.css`, Oberflächenkomponenten); Dateiansicht und Neuigkeiten aufgeräumt, Neuigkeiten nach Modulen gegliedert; BUG-09 bis BUG-13 gefunden und behoben; Spaltenberechnung der Zeitleiste ausgelagert, Test TC-U45; Abgleich mit Projektaufgabe und Coding-Standard; Branch `feature/oberflaeche-modern` | Erste Gestaltung verworfen, zweite übernommen; Aufräumen von Dateien und Neuigkeiten sowie Gliederung nach Modulen selbst vorgegeben; Abgleich mit der Projektaufgabe selbst angestoßen; Commits freigegeben; Code gelesen und Teile selbst angepasst; Tests selbst ausgeführt (`npm test`) und Testbericht gelesen |
| 01.12.2026 | Git-Historie, Reflexion, Test mit echten Daten | Git-Historie und Reihenfolge der Artefakte geprüft; Abschnitt „Entscheidung gegen KI-Funktionen“ in `docs/reflexion.md`; Lauffähigkeit geprüft; Test der echten Version mit eigenen Kursdaten, BUG-14 gefunden und behoben (`modulFuerNachricht`, Test TC-U46); offene Änderungen in thematische Commits aufgeteilt; diese Datei überarbeitet | Inhalt der Reflexion selbst vorgegeben; Test mit eigenem Konto freigegeben; Aufteilung der Commits vorgegeben; GitHub-Repository selbst angelegt und gepusht; Begründung aus der KI-Richtlinie (Datenschutz) selbst angegeben; Code gelesen und Teile selbst angepasst (BUG-14) |
| 01.12.2026 | GitHub-Projekt, Tags, Erinnerung | GitHub-Issues #1 bis #24 zu den behobenen Fehlern (BUG-01 bis BUG-14) und offenen Einschränkungen (OFF-01 bis OFF-07) angelegt, Board „studip-plus“, Verknüpfung in `docs/testing/issues.md`; Tags gepusht; tägliche Erinnerung (nur lesend, ohne Commit/Push) als geplante Aufgabe in Claude Code | Anlage von Projekt und Issues angestoßen; Tags-Push freigegeben; automatische tägliche Commits abgelehnt (nur echte Arbeit committen), stattdessen Erinnerung gewählt |
| 03.12.2026 | Zwei Funktionen über Issue, Branch und Pull Request | US-12 AK8 „Fristen wiederherstellen“ (#25, PR #26) und US-11 AK6 „Rückfrage vor ‚Alle als gelesen markieren‘“ (#27, PR #28): je Anforderung, Entwurf, Code, Tests (TC-U47, TC-I39, AT-27, TC-U48), Testdoku, Traceability, CHANGELOG; Konflikte zwischen den PRs in den Dokumenten gelöst; beide PRs gemergt | Funktionen 1 und 2 aus den Vorschlägen selbst ausgewählt; Merges von #26 und #28 freigegeben; Code und Dokumentation beider Funktionen am 04.12.2026 selbst geprüft |
| 04.12.2026 | Projektprüfung mit OpenAI Codex | Ordnerstruktur, Architektur, Git-Historie, GitHub-Board, Issues und Pull Requests analysiert, KI-Offenlegung mit der Projektaufgabe abgeglichen und aktualisiert | Alle Projektartefakte selbst geprüft und die Prüfung gegenüber Codex bestätigt |




## Prompts

| Nr. | Datum | Ausformulierte Fassung (nachträglich) |
|---|---|---|
| P-01 | 29.10.2026 | „Entwirf für eine Stud.IP-Begleit-App mit KI-Tutor-Funktion die Artefakte nach den Methoden des Kursbuchs: Produktvision, Zielbaum, Epics, User Stories und NFR; Architekturstil mit ADR-01 bis ADR-08; Klassendiagramm, Sequenzdiagramme, Datenmodell und Oberflächenentwurf. Lege sie unter `docs/requirements/`, `docs/architecture/` und `docs/design/` ab.“ |
| P-02 | 02.11.2026 | „Erstelle einen Testbericht zum aktuellen Stand einschließlich der KI-Funktionen und lege ihn als `docs/testing/testbericht-2026-11-02.md` ab.“ |
| P-03 | 10.11.2026 | „Entferne alle KI-Funktionen vollständig: Sprachmodell, Tutor-Chat, Bedeutungssuche und Agenten. Ersetze die Suche durch eine Volltextsuche. Zieh die Änderung durch Code, Anforderungen, Architektur und Design und halte sie im `CHANGELOG.md` fest.“ |
| P-04 | 26.11.2026 | „Richte das Projekt neu aus: Statt eines KI-Tutors entsteht eine bessere Oberfläche für Stud.IP mit Zusatzfunktionen, weil die Verarbeitung von Lehrmaterial durch KI heikel ist. Benenne das Projekt von ‚StudIP-Tutor‘ in ‚studip-plus‘ um und entferne KI-Bezüge aus Name und Produktbeschreibung. Stufe EP-08 (Fristen-Tracker) auf Must und passe Requirements und Architektur an. Setze die Git-Historie nicht zurück, sondern ergänze sie; markiere ADR-02, ADR-05, ADR-07 und ADR-08 als verworfen bzw. ersetzt, statt sie zu löschen.“ |
| P-05 | 26.11.2026 | „Setze das Projekt mit Next.js und TypeScript um. Halte die Entscheidung mit Begründung in ADR-09 fest und entferne die Python-Implementierung.“ |
| P-06 | 30.11.2026 | „Stelle das Projekt fertig. Richte ein Next.js/TypeScript-Projekt mit ESLint, Vitest und Startskript ein. Portiere die Python-Logik aus der Git-Historie (Domäne, Infrastruktur, Dienste). Setze den Fristen-Tracker (US-12, US-14), die Route Handlers, die React-Oberfläche und ein Demo-Stud.IP um und schreibe Tests. Ergänze die restlichen Pflichtartefakte der Projektaufgabe: Stakeholder, Use Cases, ADR-10 bis ADR-12, Coding-Standard, Testkonzept, Testfälle, Akzeptanztests, Testbericht, Fehlerliste, Änderungsanforderungen, Traceability-Matrix, Entwurf der Reflexion, README und CHANGELOG. Bediene die App im Demo-Modus im Browser und behebe gefundene Fehler. Führe Lint, Tests und Produktionsbuild aus und setze den Tag `v0.9`.“ |
| P-07 | 30.11.2026 | „Überarbeite die Gestaltung der Oberfläche. Erstelle zuerst einen Designplan, setze ihn um und prüfe das Ergebnis per Screenshot auf Desktop- und Handybreite.“ |
| P-08 | 30.11.2026 | „Verwirf die Variante ‚Leitsystem‘. Gestalte die Oberfläche moderner und hell (`globals.css`, Oberflächenkomponenten). Prüfe sie wieder auf Desktop- und Handybreite und behebe dabei gefundene Fehler.“ |
| P-09 | 30.11.2026 | _Verständnisfrage, nicht ausformuliert_ |
| P-10 | 30.11.2026 | _Verständnisfrage, nicht ausformuliert_ |
| P-11 | 30.11.2026 | _Verständnisfrage, nicht ausformuliert_ |
| P-12 | 30.11.2026 | „Gleiche Code und Artefakte mit der Projektaufgabe (`Software_Projekt_Aufgabe_WS_2026_27.pdf`) und dem Coding-Standard ab und liste die Lücken auf.“ |
| P-13 | 30.11.2026 | „Lege den Branch `feature/oberflaeche-modern` an und schließe dort die gefundenen Lücken. Lagere die Spaltenberechnung der Zeitleiste in eine eigene Funktion aus und teste sie (TC-U45). Ergänze danach `CHANGELOG.md` und diese Datei.“ |
| P-14 | 30.11.2026 | „Committe die Änderungen mit einer aussagekräftigen Nachricht.“ |
| P-15 | 30.11.2026 | _Verständnisfrage, nicht ausformuliert_ |
| P-16 | 30.11.2026 | „Räume die Dateiansicht auf und committe den Stand.“ |
| P-17 | 30.11.2026 | „Committe den aktuellen Stand und räume danach die Neuigkeiten auf.“ |
| P-18 | 30.11.2026 | „Gliedere die Neuigkeiten nach Modulen und biete einen Umschalter zwischen ‚Nach Modul‘ und ‚Nach Zeit‘.“ |
| P-19 | 30.11.2026 | „Teste die Anwendung explorativ im Browser. Spiele im Demo-Modus Anmeldung, Suche, Fristen, Neuigkeiten, Dateien, zweiten Sync, Abmelden und die Host-/Origin-Prüfung der API durch. Behebe gefundene Fehler, ergänze den Testbericht und liste die offenen Aufgaben auf.“ |
| P-20 | 01.12.2026 | „Prüfe die lokale Git-Historie: Werte Commit-Graph und Tags aus und melde Auffälligkeiten.“ |
| P-21 | 01.12.2026 | „Prüfe anhand der Historie, ob die Artefakte in einer sinnvollen Reihenfolge entstanden sind: Anforderung, dann Entwurf, dann Code.“ |
| P-22 | 01.12.2026 | „Ergänze in `docs/reflexion.md` einen Abschnitt ‚Entscheidung gegen KI-Funktionen‘: Ich habe das Projekt zuerst mit KI-Funktionen gebaut und mich dann wegen der KI-Richtlinie aus Datenschutzgründen dagegen entschieden.“ |
| P-23 | 01.12.2026 | „Prüfe die Lauffähigkeit: Lint, Typprüfung, Tests, Produktionsbuild und Start im Demo-Modus.“ |
| P-24 | 01.12.2026 | „Teste die echte Version in meinem Chrome mit meinem Konto. Rufe alle Seiten und APIs der echten Module auf und prüfe die Suche mit Sonderzeichen sowie einen echten Sync. Suche bei Fehlern die Ursache im Code, behebe sie mit einem Test und prüfe den Fix nur lesend gegen die echte Datenbank. Ergänze den Testbericht.“ |
| P-25 | 01.12.2026 | „Plane vier Pushes, je einen an den nächsten vier Tagen.“ |
| P-26 | 01.12.2026 | „Committe die offenen Änderungen in mehreren thematischen Commits statt in einem.“ |
| P-27 | 01.12.2026 | „Zeige die aktuelle KI-Offenlegung und prüfe, ob sie im letzten Push enthalten war.“ |
| P-28 | 01.12.2026 | „Formuliere die Prompts in dieser Datei professionell um und stelle sie als Tabelle mit der Spalte ‚Geprüft/verändert‘ dar.“ |
| P-29 | 01.12.2026 | „Lege auf GitHub ein Projekt ‚studip-plus‘ an. Erstelle Issues für die behobenen Fehler BUG-01 bis BUG-14 und die offenen Einschränkungen OFF-01 bis OFF-07 und verlinke sie in `docs/testing/issues.md`.“ |
| P-30 | 01.12.2026 | „Pushe die Tags auf GitHub.“ |
| P-31 | 01.12.2026 | „Richte keine automatischen täglichen Commits ein, sondern eine tägliche Erinnerung um 18 Uhr, die nur liest und nichts committet oder pusht.“ |
| P-32 | 03.12.2026 | „Schlage kleine, echte Funktionen vor, die sich heute jeweils mit Issue, Branch und Pull Request umsetzen lassen.“ |
| P-33 | 03.12.2026 | „Setze die Vorschläge 1 und 2 um: US-12 AK8 ‚Fristen wiederherstellen‘ und US-11 AK6 ‚Rückfrage vor Alle als gelesen markieren‘. Lege je Funktion ein Issue und einen Branch an. Committe in der Reihenfolge Anforderung, Entwurf, Code, Tests, Testdoku, Traceability, CHANGELOG. Führe je Branch Lint, Typprüfung und Tests aus und spiele den Ablauf im Demo-Modus mit Produktionsbuild im Browser durch. Öffne je Funktion einen Pull Request und setze den Board-Status.“ |
| P-34 | 03.12.2026 | „Merge PR #26 und danach PR #28. Löse Konflikte so, dass die Einträge beider Funktionen erhalten bleiben, und führe die Tests danach erneut aus.“ |
| P-35 | 03.12.2026 | „Ergänze diese Datei um die Arbeit vom 03.12.2026.“ |
| P-36 | 04.12.2026 | „Analysiere die Projektstruktur und untersuche jeden Ordner.“ |
| P-37 | 04.12.2026 | „Untersuche die Git-Historie, das GitHub-Projekt, die Issues und die Pull Requests.“ |
| P-38 | 04.12.2026 | „Prüfe die KI-Offenlegung. Was muss ich selbst prüfen und nachtragen?“ |
| P-39 | 04.12.2026 | „Sind unsere Gespräche bereits dokumentiert? Ich habe alles geprüft. Trage meine Bestätigung in die KI-Offenlegung ein.“ |

## Vorgaben des Projektbearbeiters

Zusammenfassung der Entscheidungen und Vorgaben, die der Projektbearbeiter selbst getroffen hat. Grundlage sind die Einträge in den Tabellen oben.

| Datum | Vorgabe | Bezug |
|---|---|---|
| 10.11.2026 | KI-Funktionen vollständig aus der App entfernen | P-03 |
| 26.11.2026 | Neuausrichtung: bessere Oberfläche für Stud.IP mit Zusatzfunktionen statt KI-Tutor; Begründung: Lehrmaterial nicht durch KI verarbeiten | P-04 |
| 26.11.2026 | Technologie Next.js | P-05 |
| 26.11.2026 | Git-Historie nicht zurücksetzen, nur ergänzen; verworfene ADRs (ADR-02/05/07/08) stehen lassen | Übersicht |
| 30.11.2026 | Gestaltung „Leitsystem“ verworfen, „Modern hell“ übernommen | P-07, P-08 |
| 30.11.2026 | Abgleich mit der Projektaufgabe angestoßen; Behebung der Lücken freigegeben | P-12, P-13 |
| 30.11.2026 | Dateiansicht und Neuigkeiten aufräumen; Neuigkeiten nach Modulen gliedern | P-16 bis P-18 |
| 01.12.2026 | Inhalt und Begründung (Datenschutz) des Reflexionsabschnitts | P-22 |
| 01.12.2026 | Test der echten Version mit eigenem Konto im eigenen Chrome | P-24 |
| 01.12.2026 | Offene Änderungen in mehrere thematische Commits aufteilen; GitHub-Repository selbst angelegt und gepusht | P-26 |
| 01.12.2026 | Tabellenform und Spalte „Geprüft/verändert“ in dieser Datei | P-28 |
| 01.12.2026 | Keine automatischen täglichen Commits, stattdessen Erinnerung | P-31 |
| 03.12.2026 | Funktionen 1 und 2 aus den Vorschlägen ausgewählt; Merges von PR #26 und PR #28 freigegeben | P-33, P-34 |

## Vorgehen der KI

| Datum | Vorgehen |
|---|---|
| 30.11.2026 (Implementierung) | Projektaufgabe (`Software_Projekt_Aufgabe_WS_2026_27.pdf`) und vorhandene Anforderungen gelesen; alten Python-Code aus der Git-Historie als Vorlage genutzt; App im Demo-Modus im Browser bedient und gefundene Fehler behoben (BUG-02 bis BUG-06); Tests, Lint und Produktionsbuild ausgeführt |
| 30.11.2026 (Oberfläche) | Oberfläche im Browser angesehen, Designplan erstellt, umgesetzt, per Screenshot auf Desktop- und Handybreite geprüft; Abläufe im Demo-Modus durchgespielt (Anmeldung, Suche, Fristen, Neuigkeiten, Dateien, zweiter Sync, Abmelden, Host-/Origin-Prüfung der API); Lint, Typprüfung, Tests und Produktionsbuild ausgeführt |
| 01.12.2026 | Commit-Graph, Tags und Reihenfolge ausgewertet; Lint, Typprüfung, Tests, Build und Demo-Start ausgeführt; in Chrome alle Seiten und APIs der 14 echten Module abgefragt, Suche mit Sonderzeichen und einen echten Sync geprüft; Ursache von BUG-14 im Code gesucht und den Fix gegen die echte Datenbank (nur lesend) gegengeprüft |
| 03.12.2026 | Je Funktion ein Issue und ein Branch; Commits in der Reihenfolge Anforderung, Entwurf, Code, Test, Testdoku; Lint, Typprüfung und Tests je Branch; beide Abläufe im Demo-Modus mit Produktionsbuild im Browser durchgespielt; Board-Status gesetzt; Konflikte nach dem ersten Merge per Skript gelöst (beide Einträge behalten) und erneut getestet |
| 04.12.2026 | OpenAI Codex untersuchte die Projektstruktur und die GitHub-Einträge, verglich die KI-Offenlegung mit der Aufgabenstellung und führte die sieben Architekturtests erfolgreich aus. Anschließend ergänzte Codex diese Datei auf Wunsch des Projektbearbeiters. |

## Persönlicher Prüfvermerk vom 04.12.2026

Ich habe alle Projektartefakte geprüft. Dazu gehören die Anforderungen, die Architektur, der Entwurf, der Quellcode, die Tests und Testberichte, die Traceability-Matrix, die Reflexion und die KI-Offenlegung. Die Prüfung umfasst auch die Annahme in ADR-11, den Wortlaut der Änderungsanforderung vom 13.11.2026 sowie den Code und die Dokumentation zu den Pull Requests #26 und #28.

Die Bestätigung bezieht sich auf die Durchsicht der Artefakte. Der Bedienbarkeitstest mit drei Personen (#17) und der Datenschutznachweis (#18) bleiben als eigene Aufgaben offen.
