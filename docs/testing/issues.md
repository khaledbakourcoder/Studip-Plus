# Gefundene Fehler und bekannte Einschränkungen

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.
>
> Stand 30.11.2026. Das Repository hat noch kein GitHub-Remote. Sobald es angelegt ist, wird jeder Eintrag als GitHub-Issue angelegt (Label `bug` bzw. `known-limitation`) und hier mit der Issue-Nummer verlinkt.

## Gefunden und behoben (beim Umsetzen und Testen am 30.11.2026)

| ID | Befund | Gefunden durch | Ursache | Behoben in |
|---|---|---|---|---|
| BUG-01 | `officeparser` liefert keine Seiten- und Foliengrenzen; Treffer hätten keine Seite genannt (NFR-04) | Prüfung beim Aufsetzen, Risiko aus ADR-09 | Bibliothek gibt einen einzigen Text zurück | ADR-10, `converter.ts` (unpdf, jszip), Test TC-U42 |
| BUG-02 | Ordner „Übungsblätter“ stand im Dateibaum hinter „Vorlesungsfolien“ | Akzeptanztest AT-25 | SQLite sortiert Umlaute nach Bytewert | `DateienService.baum()` sortiert mit `localeCompare("de")` |
| BUG-03 | „Nächster Termin“ eines Moduls zeigte eine Abgabe statt der nächsten Vorlesung | manueller Test im Browser | Abgabetermine sind auch Kurstermine | `UebersichtService` überspringt Abgabetermine (`istAbgabetermin`) |
| BUG-04 | Modulnamen in der Navigation nach wenigen Zeichen abgeschnitten („Compute…“) | manueller Test im Browser | Kurzinfos nahmen die Zeilenbreite | Name zweizeilig, Kurzinfos untereinander (`rahmen.tsx`, `globals.css`) |
| BUG-05 | Fälligkeit wurde als „Do., 03.12. 2026“ angezeigt | manueller Test im Browser | Datum aus zwei Formaten zusammengesetzt | `tagDatum()` in `format.ts` |
| BUG-06 | Jetzt-Linie der Zeitleiste ohne Uhrzeit (Problem 10 aus dem Persona-Walkthrough) | Review gegen den Walkthrough | – | Uhrzeit an der Linie (`zeitleiste.tsx`) |
| BUG-07 | Eine in Stud.IP umbenannte Datei behielt lokal den alten Namen | Review gegen US-06 AK2 | Sync verglich nur Delta-Schlüssel ohne Namen | `SyncService` verschiebt Datei und Markdown (`IFileStore.verschieben`), Test TC-I13 |
| BUG-08 | Produktionsbuild warnte, dass der ganze Projektordner in die Ausgabe kopiert wird | `next build` | `spawn` mit variablem Pfad wird von Turbopack verfolgt | `turbopackIgnore`-Kommentar in `dateiablage.ts` |
| BUG-09 | Termine, die sich überschneiden, lagen in der Zeitleiste übereinander und waren unlesbar (z. B. Labor 08:15–11:30 und Vorlesung 08:30–11:45) | manueller Test im Browser mit echten Kursdaten (30.11.2026) | Jeder Termin nahm die volle Breite | Spaltenberechnung `spalten()` in `zeitleiste-spalten.ts`, Test TC-U45 |
| BUG-10 | „Neuigkeiten“ nach Modul: Ein Modulblock klappte zu, sobald sein letzter ungelesener Eintrag geöffnet oder „Alle als gelesen markieren“ geklickt wurde; der gerade geöffnete Text verschwand | exploratives Testen im Demo-Modus (30.11.2026) | `open` des Blocks wurde bei jedem Neuladen aus „hat Ungelesenes“ berechnet | Komponente `ModulBlock` merkt den Zustand beim ersten Anzeigen (`neuigkeiten/page.tsx`) |
| BUG-11 | Suchfeld mit ✕ geleert, alte Treffer blieben stehen | exploratives Testen im Demo-Modus | Treffer wurden nur beim Absenden zurückgesetzt | Leeres Feld blendet Treffer aus (`suche.tsx`) |
| BUG-12 | Neuigkeiten nach Modul auf dem Handy: Modulname im Kopf auf null Breite gedrückt | exploratives Testen, 375 px | Zusatztext „n Einträge, zuletzt …“ nahm die Zeile | Zusatztext unter 760 px ausgeblendet (`globals.css`) |
| BUG-13 | Formular „Frist ändern“ mit leerem Abstand und doppelter Trennlinie über dem Titel | exploratives Testen | Formular-Stil für „Frist eintragen“ auch beim Ändern | eigener Stil für das Formular in der Liste (`globals.css`) |
| BUG-14 | „Neuigkeiten“ über alle Module: Mails „[Software Engineering] …“ von Prof. Petersen erschienen beim Modul „Einführung in die künstliche Intelligenz“ | Test mit echten Kursdaten in Chrome (01.12.2026) | Der Absender lehrt in mehreren Modulen (US-16 AK3); die Gesamtliste zeigt jede Mail nur einmal und nahm das alphabetisch erste Modul | Fachregel `modulFuerNachricht()` (Modulname im Betreff gewinnt) in `modelle.ts`, genutzt in `repository.ts`; Test TC-U46; gegen die echte Datenbank nur lesend geprüft |

## Offen (bekannte Einschränkungen)

| ID | Einschränkung | Auswirkung | Umgehung / Plan |
|---|---|---|---|
| OFF-01 | Sync gegen das **echte Stud.IP** der HS Flensburg mit dem neuen TypeScript-Client nicht getestet | Feldnamen für Termine (Raum, Gruppe, „fällt aus“) und Abgabetermine könnten abweichen | vor v1.0 einmal mit eigenem Konto synchronisieren und prüfen; Client nimmt bereits mehrere mögliche Feldnamen |
| OFF-02 | `KeyringStore` (echter Schlüsselbund) nicht automatisiert getestet | Fehler beim Speichern fielen erst bei echter Anmeldung auf | manueller Test mit echtem Konto (siehe OFF-01); Unter Linux ohne Secret Service keine Speicherung |
| OFF-03 | NFR-07: Test mit 3 Personen ohne Vorkenntnisse steht aus | Bedienbarkeit nur durch eigenen Test und simulierten Walkthrough belegt | vor der Abgabe mit 3 Kommilitoninnen/Kommilitonen durchführen (AT-M11) |
| OFF-04 | NFR-03: Netzwerkmitschnitt eines vollständigen Syncs gegen das echte Stud.IP fehlt | nur Suche automatisiert geprüft (AT-N02), Client nur gegen simulierten Server (TC-I24) | Mitschnitt mit Wireshark oder Windows-Ressourcenmonitor beim Test zu OFF-01 |
| OFF-05 | Im Entwicklungsmodus (`npm run dev`) behalten die Dienste nach einer Codeänderung die alte Version, bis der Server neu startet | nur Entwicklung betroffen | Server neu starten; im Produktionsmodus tritt es nicht auf |
| OFF-06 | DOCX und XLSX ohne Seitenangabe; gescannte PDFs ohne Text (keine OCR) | Treffer nennen bei DOCX/XLSX nur den Dateinamen | in Vision als Abgrenzung festgehalten |
| OFF-07 | US-08 AK2 (mehrere Kurse zu einem Modul) nicht umgesetzt | Vorlesung und Labor erscheinen als getrennte Module | nach v1.0 |
