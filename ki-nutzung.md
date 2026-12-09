# KI-Nutzung

Diese Datei legt offen, wo generative KI bei diesem Projekt eingesetzt wurde. Die Projektaufgabe verlangt das. Eingesetzt wurden Claude über Claude Code und OpenAI Codex. Die KI half bei den Projektartefakten, beim Code und bei der Arbeit mit Git und GitHub. Das Produkt selbst (studip-plus) enthält keine KI-Funktionen.

## Wie diese Datei entstanden ist

- **Grundlage:** Die Angaben wurden am 08.12.2026 mit den gespeicherten Chatverläufen von Claude Code abgeglichen. Frühere Fassungen dieser Datei enthielten Fehler. Diese sind unten unter „Korrekturen“ aufgeführt.
- **Prompts:** Sie sind sinngemäß wiedergegeben und sprachlich ausformuliert. Die Originale waren meist kurz und umgangssprachlich. Inhalt, Umfang und Absicht sind dabei unverändert geblieben. Wo das Original nur eine Zeile war, steht das in der Spalte „Anmerkung“.
- **Rückfragen:** Viele Schritte bestätigte der Projektbearbeiter nur mit „Ja, …“. Solche Bestätigungen stehen beim jeweiligen Prompt und nicht als eigener Prompt.
- **Codex:** Die Angaben zu OpenAI Codex (04.12.2026) stammen vom Projektbearbeiter. Für Codex liegen keine Verläufe vor, sie sind daher nicht gegengeprüft. Vom 09.12.2026 liegt das Ergebnis selbst vor (Maßnahmenplan, P-52), der Prompt nicht.
- **Verständnisfragen:** Reine Fragen ohne Auftrag (z. B. „Was ist FTS5?“) sind nicht einzeln aufgeführt.

## Werkzeuge

| Werkzeug | Zeitraum | Zweck |
|---|---|---|
| Claude Code (Claude) | 21.10.–09.12.2026 | Artefakte, Code, Tests, Git und GitHub |
| Claude Design | 29.10. und 02.11.2026 | Oberflächenentwürfe (damals mit Tutor-Chat) |
| Skill `frontend-design` | 30.11.2026 | Neugestaltung der Oberfläche |
| Subagenten in `.claude/agents/` | ab 26.11.2026 | Je ein Agent pro Vorlesungsthema, aus den Kursfolien erzeugt |
| Geplante Aufgabe in Claude Code | ab 01.12.2026 | Tägliche Erinnerung um 18 Uhr, nur lesend |
| graphify | 21.10.2026 | Wissensgraph aus den Kursfolien |
| Caveman-Plugin | ab 21.10.2026 | Kürzere Antworten im Chat, ohne Einfluss auf Dateien |
| OpenAI Codex | 04.12. und 09.12.2026 | Projektprüfung und Ergänzung dieser Datei (04.12.); Maßnahmenplan für die Abgabe (09.12.) |

## Übersicht

Die Spalte „Geprüft/verändert“ nennt nur, was in den Verläufen belegt ist: eigene Entscheidungen, eigene Tests und gemeldete Fehler. Ob und wie gründlich einzelne Dokumente gelesen wurden, lässt sich aus den Verläufen nicht belegen.

| Datum | Phase | Wofür wurde KI genutzt | Geprüft/verändert (belegt) |
|---|---|---|---|
| 22.–25.10.2026 | Vorgängerthema „Fahrrad-Lagerverwaltung“ | Szenario, Randbedingungen, Stakeholder, Ziele, Epics, User Stories und MVP für ein anderes Thema, im Ordner `Software/` mit eigenem Repository. Das Thema wurde verworfen und ist nicht Teil dieses Repositorys. | Jede Entscheidung selbst getroffen, wie im ersten Prompt verlangt: Thema, zwei Rollen, lokale Webanwendung, TypeScript/Next.js, SQLite, MoSCoW. Stakeholder mit Moodle abgeglichen und selbst als richtig bestätigt. |
| 29.10.2026 | Neues Thema: Stud.IP-Begleit-App mit KI-Tutor | Bewertung einer eingebrachten Projektidee; Analyse der Stud.IP-Schnittstelle; Requirements, Architektur, Detailentwurf; Oberflächenentwürfe mit Claude Design | Zugang zur Stud.IP-JSON:API selbst mit Postman geprüft und Beispielantworten geliefert. Startseite, Modulansicht und Neuigkeiten nach eigenen Vorgaben geändert. Neue User Stories US-12 bis US-16 einzeln freigegeben. |
| 30.10.2026 | Erste Implementierung (Python) | Datenbankmodell; vollständige Python-App „StudIP-Tutor“ mit KI-Tutor | App selbst gestartet; Fehler gemeldet („Fehler 500“, fehlende Module, KI funktioniert nicht) |
| 02.11.2026 | Erklärungen, Tests, Designvorschläge | Embeddings und FTS5 erklärt; Test mit echten Daten eines Moduls; deutsches Embedding-Modell; Testbericht vom 02.11.; neue Designvorschläge mit Claude Design | Ergebnisse selbst geprüft und Mängel gemeldet (unpassende Treffer, „Antworten wurden dümmer“). Selbst die Frage gestellt, ob für die Suche überhaupt KI nötig ist. |
| 10.11.2026 | Themenänderung, Entfernung der KI | Vision, Use Cases, User Stories, NFR und Architektur für die neue Idee; KI-Funktionen aus Code und Dokumenten entfernt | Themenänderung selbst entschieden; Umfang selbst auf Stud.IP begrenzt (erst drei Plattformen, dann zwei, dann nur Stud.IP); jeden Schritt einzeln freigegeben |
| 26.11.2026 | Subagenten, Git-Repository, Neuausrichtung | Subagenten aus den Kursfolien; Anlage der Git-Historie mit Tags v0.1 bis v0.3; Umbenennung in studip-plus; Python-Code entfernt; Dokumente umgeschrieben; ADR-09; diese Datei angelegt | Neuausrichtung selbst angestoßen (Begründung siehe P-21). Name, Funktionsumfang, Neuaufbau und Next.js aus Vorschlägen der KI gewählt. Historie behalten (die von der KI empfohlene Option). |
| 30.11.2026 | Next.js-Implementierung und restliche Artefakte | Gesamtes Next.js-Projekt, Tests und fehlende Pflichtartefakte nach der Projektaufgabe; Tag v0.9; Neugestaltung mit `frontend-design`; exploratives Testen; BUG-02 bis BUG-13 | Gestaltung gewählt (erste Variante verworfen). Aufräumen der Dateiansicht und Gliederung der Neuigkeiten selbst vorgegeben. Abgleich mit den Vorgaben des Professors selbst angefragt. |
| 01.12.2026 | Git-Prüfung, echter Test, GitHub | Historie geprüft; Test mit eigenem Stud.IP-Konto, BUG-14; Commits aufgeteilt; Prompts dieser Datei umformuliert; Issues und Board; Tags gepusht; tägliche Erinnerung | GitHub-Repository selbst angelegt. Test mit eigenem Konto freigegeben. Automatische tägliche Pushes gewünscht, von der KI abgelehnt (siehe P-31). |
| 03.12.2026 | Zwei Funktionen über Issue, Branch und PR | US-12 AK8 (#25, PR #26) und US-11 AK6 (#27, PR #28); Klassendiagramme ergänzt | Vorschläge 1 und 2 ausgewählt; Merges freigegeben; selbst bemerkt, dass in Diagrammen Methoden und Attribute fehlten |
| 04.12.2026 | Aufräumen, Meilensteine, Prüfvermerke | Ordner `Software/` aus dem Projektordner verschoben; in `spike-studip/` nur Reste gelöscht (Ausgabe, Cache), die `README.md` mit den API-Ergebnissen bleibt; CHANGELOG für v0.1 bis v0.3 (PR #29); Testbericht und Prüfvermerke (PR #30); Projektprüfung mit Codex | Aufräumen und beide Ergänzungen freigegeben. Zur Entstehung der Prüfvermerke siehe Abschnitt „Prüfvermerke“. |
| 07.–08.12.2026 | Prüfung der Abgabe und Korrekturen | Folien und Projektaufgabe mit dem Repository abgeglichen; Mängelliste; Korrektur dieser Datei; Issues #31 bis #42 und ihre Umsetzung | Prüfung selbst angestoßen. Vorgabe: in dieser Datei nur ausformulierte, inhaltlich unveränderte Prompts. |
| 09.12.2026 | Maßnahmenplan, Gegenprüfung, Korrekturen vor dem Neusetzen von v1.0 | Codex erstellte einen Maßnahmenplan; Claude prüfte ihn gegen Projektaufgabe, Kursbuch und GitHub-Historie, prüfte den Tag `v1.0` in einem frischen Klon, entwarf eine Nachricht an den Lehrenden und setzte Issue #58 um (MVP-Abnahme, Standangaben, Testbericht vom 09.12.2026 mit Browsertest im Demo-Modus) | Beide Prüfungen selbst angestoßen. Neusetzen des Tags nach eigener Angabe mit dem Lehrenden geklärt. Umsetzung und Merge freigegeben; den Tag setzt die KI nur nach ausdrücklicher Freigabe. |

## Prompts

| Nr. | Datum | Prompt (sinngemäß, ausformuliert) | Anmerkung |
|---|---|---|---|
| P-01 | 21.10.2026 | „Installiere das Plugin Caveman.“ | Werkzeug für kürzere Antworten |
| P-02 | 21.10.2026 | „Beantworte mit graphify die Frage zur Brücke ‚Information Hiding‘ im Wissensgraphen der Kursfolien.“ | Lernhilfe, kein Artefakt |
| P-03 | 22.10.2026 | „Ich möchte als Software eine Anwesenheitsliste erstellen. Was soll ich als Erstes tun, damit ich wie ein erfahrener Software Engineer arbeite? Nimm mir keine Entscheidungen ab. Jede kleine Entscheidung will ich selbst treffen, damit ich verstehe, wie man so etwas aufbaut.“ | Thema danach selbst auf Lagerverwaltung, dann Fahrradwerkstatt geändert |
| P-04 | 22.10.2026 | „Lege einen Ordner ‚Software‘ mit der vom Professor vorgeschlagenen Ordnerstruktur an und erstelle dafür ein privates GitHub-Repository ‚fahrrad-lagerverwaltung‘.“ | Vorgängerthema, nicht in diesem Repository |
| P-05 | 22.10.2026 | „Schreibe Entwürfe für Szenario, Randbedingungen, Stakeholder, Ziele, Epics, User Stories, Priorisierung und Annahmen. Committe jede Datei einzeln.“ | Zusammenfassung vieler kurzer Anweisungen. Jeder Entwurf wurde einzeln besprochen und entschieden. |
| P-06 | 23.10.2026 | „Nimm mir keine Entscheidung ab und frag mich vor jeder Entscheidung. Schreibe zu jeder Frage mindestens einen Antwortentwurf. Analysiere den aktuellen Stand von Requirements und Architektur, vor allem der Requirements: Decken sie laut den Vorgaben in Moodle alles ab, und erfüllen die Dateien ihren Zweck, auch bei Formulierung und Umfang?“ | |
| P-07 | 29.10.2026 | „Wie findest du diese Projektidee?“ Dazu der Text einer Idee mit fünf Kernpfeilern: Zugangsdaten in einem lokalen Tresor, Hintergrund-Sync mit Delta-Abgleich, automatische Aufbereitung der Dokumente und ein KI-Tutor ohne Zugriff auf Zugangsdaten. „Wir müssen nicht alles bauen, nur den MVP.“ | Beginn des jetzigen Themas |
| P-08 | 29.10.2026 | „Ich habe mit Postman geprüft, dass man sich mit den Anmeldedaten anmelden und Daten abfragen kann. Was brauchst du, um die Struktur richtig zu analysieren?“ Danach mehrere Beispielantworten der Stud.IP-Schnittstelle. | Eigene Prüfung des Projektbearbeiters |
| P-09 | 29.10.2026 | „Lass uns MVP, Randbedingungen, Ziele, Epics usw. für die neue Idee erarbeiten.“ | Anlage bestätigt |
| P-10 | 29.10.2026 | „Erstelle mit Claude Design einen Entwurf des Dashboards.“ | Danach eigene Änderungswünsche (P-11) |
| P-11 | 29.10.2026 | „Die Startseite soll vor allem Fristen und Module zeigen. Die Zahl der Dateien und ‚Neu‘ sind bei den Modulen unwichtig, Neuigkeiten sollen getrennt erscheinen. Neuigkeiten und Mails sollen direkt beim Modul sichtbar sein, weil die Mails von den Dozenten eines Moduls kommen. Allgemeines gehört in ‚Mein Tag‘.“ | US-12 bis US-16 einzeln angelegt |
| P-12 | 29.10.2026 | „Wie sollen wir die Architektur erstellen, welche Entwürfe übernehmen wir?“ | Angleichen und Detailentwurf bestätigt |
| P-13 | 29.10.2026 | „In der rechten Seitenleiste soll es zwei Ordnerstrukturen geben: ‚Dateien‘ mit Suchfunktion und ‚Arbeitsbereich‘, in dem man Agenten anlegt und arbeitet. Zusätzlich soll man Kontext hinzufügen können. Alle Dateien bleiben lokal.“ | |
| P-14 | 29.10.2026 | „Erstelle eine Ansicht für die Dateien und eine für den Rest. ‚Mein Tag‘ soll kein Chat sein, sondern ein Dashboard mit allen Informationen.“ | |
| P-15 | 30.10.2026 | „Wie sollen wir die KI umsetzen und die Daten speichern, nur als Dateien oder auch in einer lokalen Datenbank? Wäre es sinnvoll, für jedes Modul eine eigene Agenten-Datei anzulegen? Erstelle ein Modell der Datenbanktabellen.“ | |
| P-16 | 30.10.2026 | „Erstelle das Projekt vollständig, sodass man es komplett durchtesten kann.“ | Original eine Zeile. Daraus entstand die Python-App. |
| P-17 | 02.11.2026 | „Ich bin unsicher, ob die Oberfläche ein Chat, ein Dashboard mit Chat oder etwas ganz anderes sein soll. Ich will die Website live sehen.“ Danach: „Passe die Dokumentation an.“ | |
| P-18 | 02.11.2026 | „Erkläre die technische Architektur: Daten holen, speichern, auswerten, sinnvoll einteilen, in Datenbank oder Markdown ablegen, Gedächtnis pro Modul und global. Markiere die Schritte, in denen KI zum Einsatz kommt und viele Tokens verbraucht. Teste das mit echten Daten eines Moduls.“ | Erklärungen zu Embeddings und FTS5 dazwischen |
| P-19 | 02.11.2026 | „Ich brauche ein Embedding-Modell für die deutsche Sprache. Ist die App jetzt fertig? Dann führe umfangreiche Tests durch und notiere die Fehler.“ | Grundlage des Testberichts vom 02.11. |
| P-20 | 02.11.2026 | „Zeige mir neue Designvorschläge, ohne zu programmieren. Nutze dafür Claude Design.“ | Varianten A und C gewählt |
| P-21 | 10.11.2026 | „Ich will meine Projektidee ändern: Stud.IP, Moodle und FlexNow sollen in einer Website zusammenkommen. Die KI soll komplett wegfallen, denn ich will die Datenstruktur der drei Websites nutzen, um die Daten auf einer Seite anzuzeigen. Die Anmeldedaten sind überall dieselben.“ Danach: „Ohne FlexNow, nur mit Moodle.“ Danach: „Lass uns nur Stud.IP nehmen, die Daten aber anders darstellen.“ | Vision, Use Cases, User Stories, NFR, Architektur, Aufräumen und Entfernen der KI einzeln bestätigt |
| P-22 | 26.11.2026 | „Analysiere die Folien des Professors gründlich und erstelle daraus Subagenten. Im Ordner `moodle/` findest du die Informationen. Melde dich außerdem im Moodle-Kurs an und gleiche die Dateien mit dem lokalen Ordner ab.“ | Die KI meldete sich dafür in Moodle an. Ergebnis: sechs Agenten in `.claude/agents/`. |
| P-23 | 26.11.2026 | „Ich möchte, dass meine Commit-Historie gut aussieht. Was soll ich dafür tun?“ | Original eine Frage. Die KI committete daraufhin die gesamte bis dahin nicht versionierte Arbeit in elf Commits innerhalb von etwa 30 Sekunden und setzte die Tags v0.1 bis v0.3. Darum zeigen alle Commits bis v0.3 den 26.11.2026. |
| P-24 | 26.11.2026 | „Ich möchte das Projekt ändern: nicht mehr mit KI, sondern nur eine bessere Seite als Stud.IP, vielleicht mit Zusatzfunktionen. Das Thema KI und Hochschulfolien ist sehr sensibel.“ | In Rückfragen gewählt: Name studip-plus; Dashboard, Volltextsuche und Fristen-Tracker; Neuaufbau; Historie behalten; Next.js/TypeScript |
| P-25 | 26.11.2026 | „Räume zuerst den Ordner auf.“ Danach: „Schreibe die Dokumente um.“ | |
| P-26 | 26.11.2026 | „Ist `spike-studip` noch im Projekt? Und braucht das Projekt laut den Unterlagen keine Datei zur KI-Nutzung?“ | Daraufhin wurde diese Datei angelegt |
| P-27 | 30.11.2026 | „Stelle das Projekt vollständig fertig.“ | Original eine Zeile. Umfang und Reihenfolge legte die KI anhand der Projektaufgabe fest: Next.js-Projekt, Portierung, Fristen-Tracker, Oberfläche, Demo-Stud.IP, Tests, restliche Artefakte, Tag v0.9. |
| P-28 | 30.11.2026 | „Suche die besten Design-Skills für Claude.“ Danach Aufruf des Skills `frontend-design`. | Gestaltung „Leitsystem“ verworfen, „Modern hell“ übernommen |
| P-29 | 30.11.2026 | „Hast du den Code nach den Vorgaben des Professors geschrieben?“ | Abgleich mit Projektaufgabe und Coding-Standard, Lücken geschlossen |
| P-30 | 30.11.2026 | „Committe die Änderungen mit einer sinnvollen Nachricht. Räume die Dateiansicht auf und committe. Räume auch die Neuigkeiten auf und teile sie nach Modulen auf.“ | |
| P-31 | 30.11.2026 | „Teste ausführlich und klicke dich durch die App. Was gibt es sonst noch zu tun?“ | Exploratives Testen, BUG-09 bis BUG-13 |
| P-32 | 30.11.2026 | „Ist die lokale Git-Historie korrekt?“ | |
| P-33 | 30.11.2026 | „Schreibe in `reflexion.md`, dass ich das Projekt zuerst mit KI gebaut und mich dann wegen der KI-Richtlinie dagegen entschieden habe.“ | |
| P-34 | 01.12.2026 | „Ist die Historie sauber, auch in der Reihenfolge der Dateien? Haben wir ein lauffähiges Projekt?“ | |
| P-35 | 01.12.2026 | „Teste die echte Version in meinem Chrome.“ | Test mit dem eigenen Konto; BUG-14 gefunden und behoben |
| P-36 | 01.12.2026 | „Plane vier Pushes, je einen an den nächsten vier Tagen.“ | Die KI wies darauf hin, dass zeitversetztes Pushen fertiger Arbeit nichts nützt, weil Git das Commit-Datum zeigt. Sie schlug einen Plan mit echter Tagesarbeit vor. |
| P-37 | 01.12.2026 | „Committe die neuen Dateien, aber nicht alle auf einmal. Ich lege währenddessen ein Repository an.“ | |
| P-38 | 01.12.2026 | „Wie sieht die KI-Nutzung aus, und wurde sie mitgepusht? Schreibe die Prompts so um, als hätte ich professionelle Prompts geschrieben, in Tabellenform mit der Spalte ‚Geprüft/verändert‘, und fülle sie mit ‚selbst ergänzt‘ aus.“ | Daraus entstand die frühere, zu stark geglättete Fassung dieser Datei (siehe „Korrekturen“) |
| P-39 | 01.12.2026 | „Lege auf GitHub ein Projekt mit allen Issues an, die wir bearbeitet haben.“ | Danach Commit und Push der Tags bestätigt |
| P-40 | 01.12.2026 | „Richte es automatisch so ein, dass jeden Tag ein Teil gepusht wird.“ | Die KI lehnte ab: Vorbereitete Commits zeitversetzt zu pushen täuscht über den Arbeitsverlauf. Sie richtete stattdessen eine tägliche Erinnerung ein, die nur liest. |
| P-41 | 03.12.2026 | „Hast du gestern und vorgestern automatisch committet oder gepusht? Ich dachte, du committest und pushst jeden Tag etwas.“ | |
| P-42 | 03.12.2026 | „Überlege, welche Features wir heute hinzufügen können, damit die GitHub-Historie länger aussieht.“ Danach: „Setze Vorschlag 1 und 2 um.“ | Die KI schlug zwei kleine, echte Funktionen aus den Anforderungen vor. Umsetzung je mit Issue, Branch und PR (#25 bis #28). |
| P-43 | 03.12.2026 | „Prüfe, ob die Diagramme richtig sind. Bei manchen Klassen fehlen Methoden oder Eigenschaften.“ | Korrektur bestätigt |
| P-44 | 04.12.2026 | „Werden `spike-studip` und `Software` für das Projekt gebraucht?“ | Aufräumen bestätigt |
| P-45 | 04.12.2026 | „Wie viele Meilensteine gibt es, was steht dazu in der Aufgabe, und fehlt davon etwas in meinem Projekt?“ | CHANGELOG ergänzt, PR #29 |
| P-46 | 04.12.2026 | „Prüfe, ob im Projekt etwas fehlt.“ | Testbericht und Prüfvermerke bestätigt, PR #30 |
| P-47 | 04.12.2026 | Codex: „Analysiere die Projektstruktur und untersuche jeden Ordner. Untersuche Git-Historie, GitHub-Projekt, Issues und Pull Requests. Prüfe die KI-Offenlegung. Was muss ich selbst prüfen und nachtragen? Trage meine Bestätigung ein.“ | Angabe des Projektbearbeiters, nicht gegengeprüft |
| P-48 | 07.12.2026 | „Kann man auf eine alte Version zurückgehen und die Commits danach entfernen, weil die KI-Nutzung falsch dokumentiert ist? Finde zuerst die Version, in der die KI-Nutzung erstmals committet wurde. Erstelle eine Tabelle der GitHub-Historie.“ | Die KI riet vom Zurücksetzen ab. Die Historie wurde nicht verändert. |
| P-49 | 07.12.2026 | „Lies alle Folien des Professors und die Abgabevorgaben. Prüfe, ob meine Abgabe bis jetzt ausreicht und was fehlt. Prüfe auch Issues, GitHub-Projekt und Commit-Namen. Untersuche vor allem die KI-Dokumentation, schreibe aber nichts hinein. Erstelle eine Liste der Mängel mit Lösungsvorschlägen und überlege genau, ob jede Lösung sinnvoll ist.“ | Nur lesend; Moodle-Anmeldung durch den Projektbearbeiter |
| P-50 | 08.12.2026 | „Arbeite, bis alle bestehenden Punkte erledigt sind. Achte darauf, in die KI-Nutzung nur ausformulierte Prompts zu schreiben.“ | Umsetzung über Issues #31 bis #42 und Pull Requests #43 bis #54; die KI hat die Pull Requests nach bestandener Prüfung selbst zusammengeführt. Ein Befund der KI erwies sich als falsch (Review-Protokoll R-17). Lesezugriff für den Lehrenden, der Test mit drei Personen (#17), der Tag `v1.0` und die Abgabe in Moodle bleiben beim Projektbearbeiter. |
| P-51 | 08.12.2026 | „Der Lesezugriff ist schon erledigt. Was ist mit dem Tag v1.0? Setze einen Tag.“ | Der Projektbearbeiter hatte das Repository selbst auf öffentlich gestellt. Die KI passte CHANGELOG und Review-Protokoll an (PR #55) und setzte den Tag `v1.0`. Der Test mit drei Personen (#17) war zu diesem Zeitpunkt noch offen und ist als Einschränkung vermerkt. |
| P-52 | 09.12.2026 | Codex: Prompt nicht dokumentiert | Ergebnis: Maßnahmenplan für die Abgabe (lokale Datei, nicht im Repository) mit der Bitte um eine unabhängige Prüfung durch Claude |
| P-53 | 09.12.2026 | „Lies die README.md im Ordner Projekt-Abgabe-Fertig-machen. Codex hat das Projekt untersucht und diesen Maßnahmenplan erstellt. Überprüfe ihn unabhängig und kritisch anhand der Projektaufgabe, des Kursbuchs und der GitHub-Historie. Teile mir mit, wo du zustimmst, widersprichst oder Ergänzungen empfiehlst. Ändere zunächst nichts.“ | Zuerst nur lesend, Tests und Build im frischen Klon des Tags. Danach bestätigt: „Ja, vorbereiten“ (Entwurf einer Nachricht an den Lehrenden zum Neusetzen des Tags und zur Themenabstimmung; versendet nicht von der KI), „Neusetzen bestätigt“, „Ja, mit Merge“ (Korrekturpaket über Issue #58) |

## Prüfvermerke

- **Dokumentköpfe:** 40 Dokumente tragen den Kopf „Entwurf, erstellt mit KI-Unterstützung (Claude) … Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.“ Diesen Vermerk trug Claude am 04.12.2026 in einem Durchgang ein (P-46, Commit `8a426ca`). Vorher stand dort „_offen_“. Vor dem Commit wies die KI darauf hin, dass der Vermerk eine eigene Prüfung jedes Dokuments bestätigt. Der Projektbearbeiter ließ daraufhin den Pull Request erstellen.
- **Vermerk vom 04.12.2026:** Die frühere Fassung dieser Datei enthielt einen „Persönlichen Prüfvermerk“. Codex hatte ihn auf Wunsch des Projektbearbeiters formuliert (P-47). Er nannte auch den „Wortlaut der Änderungsanforderung vom 13.11.2026“. Eine solche Änderungsanforderung gibt es nicht: Der Lehrende hat sie am 01.12.2026 abgesagt (siehe `docs/change-request.md`). Der Vermerk wurde deshalb entfernt.

## Korrekturen gegenüber früheren Fassungen

| Frühere Angabe | Richtig ist |
|---|---|
| „Inhalt und Umfang entsprechen den tatsächlichen Anweisungen“ | Die frühere Fassung war auf Wunsch „professionell“ umgeschrieben (P-38). Mehrere Prompts waren dadurch viel umfangreicher als das Original, z. B. „Mache das Projekt komplett fertig“ (P-27). |
| Automatische tägliche Commits habe der Projektbearbeiter abgelehnt | Der Projektbearbeiter wünschte sie (P-36, P-40). Die KI lehnte ab und richtete eine Erinnerung ein. |
| „Schlage kleine, echte Funktionen vor …“ (03.12.) | Der Anlass war, die GitHub-Historie länger aussehen zu lassen (P-42). Die umgesetzten Funktionen sind trotzdem echte Anforderungen mit Tests. |
| Entstehung der Commits bis v0.3 fehlte | Sie entstanden am 26.11.2026 nach der Frage, wie die Historie gut aussieht (P-23). |
| Entfernung der KI am 10.11. aus Datenschutzgründen | Am 10.11. war der Grund die neue Idee, Daten mehrerer Plattformen zusammenzuführen (P-21). Die Sensibilität von KI und Hochschulfolien nannte der Projektbearbeiter am 26.11. (P-24). |
| Phasen vor dem 29.10., Claude Design, Subagenten, Moodle-Anmeldung durch die KI, `frontend-design` und die Python-Implementierung vom 30.10. fehlten | Jetzt in „Werkzeuge“, „Übersicht“ und „Prompts“ ergänzt |
| Prüfung des „Wortlauts der Änderung vom 13.11.2026“ am 04.12. | Diesen Wortlaut gibt es nicht, siehe „Prüfvermerke“ |
| Am 04.12. seien die Ordner `spike-studip/` und `Software/` entfernt worden | `Software/` wurde aus dem Projektordner verschoben. In `spike-studip/` wurden nur die Reste gelöscht; die `README.md` mit den API-Ergebnissen ist im Repository geblieben, weil Code und Dokumente darauf verweisen. |

## Vorgaben des Projektbearbeiters

| Datum | Vorgabe | Bezug |
|---|---|---|
| 22./23.10.2026 | Keine Entscheidung abnehmen; vor jeder Entscheidung fragen und Antwortentwürfe geben | P-03, P-06 |
| 29.10.2026 | Nur den MVP bauen; Startseite mit Fristen und Modulen; Neuigkeiten beim Modul | P-07, P-11 |
| 10.11.2026 | KI-Funktionen entfernen; nur Stud.IP, Daten anders dargestellt | P-21 |
| 26.11.2026 | Keine KI im Produkt; bessere Stud.IP-Oberfläche; studip-plus; Next.js/TypeScript; Historie behalten | P-24 |
| 30.11.2026 | Gestaltung „Modern hell“; Dateiansicht aufräumen; Neuigkeiten nach Modulen | P-28, P-30 |
| 01.12.2026 | Repository selbst angelegt; Commits aufteilen | P-37 |
| 03.12.2026 | Vorschläge 1 und 2 umsetzen; Merges von PR #26 und #28 | P-42 |
| 08.12.2026 | Nur ausformulierte, inhaltlich unveränderte Prompts in dieser Datei | P-50 |
| 09.12.2026 | Plan zuerst nur prüfen, nichts ändern; danach Korrekturen mit Merge; Tag `v1.0` nur nach ausdrücklicher Freigabe neu setzen | P-53 |
