# Gefundene Fehler und bekannte Einschränkungen

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Stand 01.12.2026. Jeder Eintrag ist als GitHub-Issue angelegt und hier verlinkt: Fehler mit Label `bug` (geschlossen, mit dem behebenden Commit), Einschränkungen mit Label `known-limitation`. Übersicht im Board [studip-plus](https://github.com/users/khaledbakourcoder/projects/3).

## Schwere

Die Schwere wurde am 08.12.2026 nachträglich für alle Einträge vergeben, nach der Auswirkung auf die Nutzerin bzw. den Nutzer:

| Schwere | Bedeutung |
|---|---|
| hoch | falsche oder fehlende Inhalte (Datei, Quelle, Modulzuordnung) oder eine Must-Anforderung ist nicht nachgewiesen |
| mittel | Inhalte richtig, aber Anzeige irreführend oder ein Teil der Oberfläche schwer benutzbar; Nachweis nur teilweise |
| niedrig | kosmetisch, oder nur Entwicklung und Build betroffen |

## Gefunden und behoben (beim Umsetzen und Testen am 30.11.2026)

| ID | Schwere | Befund | Gefunden durch | Ursache | Behoben in |
|---|---|---|---|---|---|
| BUG-01 ([#1](https://github.com/khaledbakourcoder/Studip-Plus/issues/1)) | hoch | `officeparser` liefert keine Seiten- und Foliengrenzen; Treffer hätten keine Seite genannt (NFR-04) | Prüfung beim Aufsetzen, Risiko aus ADR-09 | Bibliothek gibt einen einzigen Text zurück | ADR-10, `converter.ts` (unpdf, jszip), Test TC-U42 |
| BUG-02 ([#2](https://github.com/khaledbakourcoder/Studip-Plus/issues/2)) | niedrig | Ordner „Übungsblätter“ stand im Dateibaum hinter „Vorlesungsfolien“ | Akzeptanztest AT-25 | SQLite sortiert Umlaute nach Bytewert | `DateienService.baum()` sortiert mit `localeCompare("de")` |
| BUG-03 ([#3](https://github.com/khaledbakourcoder/Studip-Plus/issues/3)) | mittel | „Nächster Termin“ eines Moduls zeigte eine Abgabe statt der nächsten Vorlesung | manueller Test im Browser | Abgabetermine sind auch Kurstermine | `UebersichtService` überspringt Abgabetermine (`istAbgabetermin`) |
| BUG-04 ([#4](https://github.com/khaledbakourcoder/Studip-Plus/issues/4)) | mittel | Modulnamen in der Navigation nach wenigen Zeichen abgeschnitten („Compute…“) | manueller Test im Browser | Kurzinfos nahmen die Zeilenbreite | Name zweizeilig, Kurzinfos untereinander (`rahmen.tsx`, `globals.css`) |
| BUG-05 ([#5](https://github.com/khaledbakourcoder/Studip-Plus/issues/5)) | niedrig | Fälligkeit wurde als „Do., 03.12. 2026“ angezeigt | manueller Test im Browser | Datum aus zwei Formaten zusammengesetzt | `tagDatum()` in `format.ts` |
| BUG-06 ([#6](https://github.com/khaledbakourcoder/Studip-Plus/issues/6)) | niedrig | Jetzt-Linie der Zeitleiste ohne Uhrzeit (Problem 10 aus dem Persona-Walkthrough) | Review gegen den Walkthrough | – | Uhrzeit an der Linie (`zeitleiste.tsx`) |
| BUG-07 ([#7](https://github.com/khaledbakourcoder/Studip-Plus/issues/7)) | hoch | Eine in Stud.IP umbenannte Datei behielt lokal den alten Namen | Review gegen US-06 AK2 | Sync verglich nur Delta-Schlüssel ohne Namen | `SyncService` verschiebt Datei und Markdown (`IFileStore.verschieben`), Test TC-I13 |
| BUG-08 ([#8](https://github.com/khaledbakourcoder/Studip-Plus/issues/8)) | niedrig | Produktionsbuild warnte, dass der ganze Projektordner in die Ausgabe kopiert wird | `next build` | `spawn` mit variablem Pfad wird von Turbopack verfolgt | `turbopackIgnore`-Kommentar in `dateiablage.ts` |
| BUG-09 ([#9](https://github.com/khaledbakourcoder/Studip-Plus/issues/9)) | mittel | Termine, die sich überschneiden, lagen in der Zeitleiste übereinander und waren unlesbar (z. B. Labor 08:15–11:30 und Vorlesung 08:30–11:45) | manueller Test im Browser mit echten Kursdaten (30.11.2026) | Jeder Termin nahm die volle Breite | Spaltenberechnung `spalten()` in `zeitleiste-spalten.ts`, Test TC-U45 |
| BUG-10 ([#10](https://github.com/khaledbakourcoder/Studip-Plus/issues/10)) | mittel | „Neuigkeiten“ nach Modul: Ein Modulblock klappte zu, sobald sein letzter ungelesener Eintrag geöffnet oder „Alle als gelesen markieren“ geklickt wurde; der gerade geöffnete Text verschwand | exploratives Testen im Demo-Modus (30.11.2026) | `open` des Blocks wurde bei jedem Neuladen aus „hat Ungelesenes“ berechnet | Komponente `ModulBlock` merkt den Zustand beim ersten Anzeigen (`neuigkeiten/page.tsx`) |
| BUG-11 ([#11](https://github.com/khaledbakourcoder/Studip-Plus/issues/11)) | niedrig | Suchfeld mit ✕ geleert, alte Treffer blieben stehen | exploratives Testen im Demo-Modus | Treffer wurden nur beim Absenden zurückgesetzt | Leeres Feld blendet Treffer aus (`suche.tsx`) |
| BUG-12 ([#12](https://github.com/khaledbakourcoder/Studip-Plus/issues/12)) | mittel | Neuigkeiten nach Modul auf dem Handy: Modulname im Kopf auf null Breite gedrückt | exploratives Testen, 375 px | Zusatztext „n Einträge, zuletzt …“ nahm die Zeile | Zusatztext unter 760 px ausgeblendet (`globals.css`) |
| BUG-13 ([#13](https://github.com/khaledbakourcoder/Studip-Plus/issues/13)) | niedrig | Formular „Frist ändern“ mit leerem Abstand und doppelter Trennlinie über dem Titel | exploratives Testen | Formular-Stil für „Frist eintragen“ auch beim Ändern | eigener Stil für das Formular in der Liste (`globals.css`) |
| BUG-14 ([#14](https://github.com/khaledbakourcoder/Studip-Plus/issues/14)) | hoch | „Neuigkeiten“ über alle Module: Mails „[Software Engineering] …“ von Prof. Petersen erschienen beim Modul „Einführung in die künstliche Intelligenz“ | Test mit echten Kursdaten in Chrome (01.12.2026) | Der Absender lehrt in mehreren Modulen (US-16 AK3); die Gesamtliste zeigt jede Mail nur einmal und nahm das alphabetisch erste Modul | Fachregel `modulFuerNachricht()` (Modulname im Betreff gewinnt) in `modelle.ts`, genutzt in `repository.ts`; Test TC-U46; gegen die echte Datenbank nur lesend geprüft |

## Offen (bekannte Einschränkungen)

| ID | Schwere | Einschränkung | Auswirkung | Umgehung / Plan |
|---|---|---|---|---|
| OFF-01 ([#15](https://github.com/khaledbakourcoder/Studip-Plus/issues/15)) | hoch | Sync gegen das **echte Stud.IP** der HS Flensburg mit dem neuen TypeScript-Client nicht getestet | Feldnamen für Termine (Raum, Gruppe, „fällt aus“) und Abgabetermine könnten abweichen | **erledigt 01.12.2026:** Sync mit eigenem Konto ohne Fehler (14 Kurse, 26 Nachrichten), siehe Testbericht; Issue geschlossen |
| OFF-02 ([#16](https://github.com/khaledbakourcoder/Studip-Plus/issues/16)) | mittel | `KeyringStore` (echter Schlüsselbund) nicht automatisiert getestet | Fehler beim Speichern fielen erst bei echter Anmeldung auf | manueller Test mit echtem Konto (siehe OFF-01); Unter Linux ohne Secret Service keine Speicherung |
| OFF-03 ([#17](https://github.com/khaledbakourcoder/Studip-Plus/issues/17)) | hoch | NFR-07: Test mit 3 Personen ohne Vorkenntnisse steht aus | Bedienbarkeit nur durch eigenen Test und simulierten Walkthrough belegt | vor der Abgabe mit 3 Kommilitoninnen/Kommilitonen durchführen (AT-M11) |
| OFF-04 ([#18](https://github.com/khaledbakourcoder/Studip-Plus/issues/18)) | mittel | NFR-03: Netzwerkmitschnitt eines vollständigen Syncs gegen das echte Stud.IP fehlt | nur Suche automatisiert geprüft (AT-N02), Client nur gegen simulierten Server (TC-I24) | Mitschnitt mit Wireshark oder Windows-Ressourcenmonitor beim Test zu OFF-01 |
| OFF-05 ([#19](https://github.com/khaledbakourcoder/Studip-Plus/issues/19)) | niedrig | Im Entwicklungsmodus (`npm run dev`) behalten die Dienste nach einer Codeänderung die alte Version, bis der Server neu startet | nur Entwicklung betroffen | Server neu starten; im Produktionsmodus tritt es nicht auf |
| OFF-06 ([#20](https://github.com/khaledbakourcoder/Studip-Plus/issues/20)) | niedrig | DOCX und XLSX ohne Seitenangabe; gescannte PDFs ohne Text (keine OCR) | Treffer nennen bei DOCX/XLSX nur den Dateinamen | in Vision als Abgrenzung festgehalten |
| OFF-07 ([#21](https://github.com/khaledbakourcoder/Studip-Plus/issues/21)) | mittel | US-08 AK2 (mehrere Kurse zu einem Modul) nicht umgesetzt | Vorlesung und Labor erscheinen als getrennte Module | nach v1.0 |
