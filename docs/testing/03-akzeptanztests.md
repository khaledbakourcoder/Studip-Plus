# Akzeptanztests

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Stand 09.12.2026 (Version 1.0.0); die manuellen Tests stammen vom 30.11. und 03.12.2026; für v1.0 wurde nur AT-M04 wiederholt (09.12.2026, [Testbericht](testbericht-2026-12-09.md)). Abgeleitet aus den Akzeptanzkriterien in [04-user-stories.md](../requirements/04-user-stories.md) und den Messungen in [05-nfr.md](../requirements/05-nfr.md). Automatisierte Tests: `tests/akzeptanz/user-stories.test.ts` (AT-01 bis AT-27) und `tests/akzeptanz/nfr.test.ts` (AT-N01 bis AT-N05). Manuelle Tests (AT-M…) laufen im Demo-Modus.

Testdaten: Demo-Stud.IP (siehe [Testkonzept](01-testkonzept.md), Abschnitt 4), Anmeldung `demo` / `demo`, Uhrzeit in automatisierten Tests Mo 30.11.2026, 15:00.

## Automatisiert (User Stories)

| ID | Kriterium | Gegeben | Wenn | Dann (erwartet) | Ergebnis 30.11. |
|---|---|---|---|---|---|
| AT-01 | US-01 AK1 | gültige Zugangsdaten | anmelden | Name „Alex Beispiel“, Status angemeldet | bestanden |
| AT-02 | US-01 AK2 | Passwort „falsch“ | anmelden | Fehler `AnmeldungFehlgeschlagen`, Schlüsselbund leer | bestanden |
| AT-03 | US-02 AK1, AK3 | erfolgreiche Anmeldung | App „neu starten“ (Client aus gespeicherten Daten) | Passwort im Schlüsselbund, Client ohne Eingabe | bestanden |
| AT-04 | US-03 | angemeldet und synchronisiert | abmelden | Schlüsselbund leer, kein Client, Module bleiben | bestanden |
| AT-05 | US-07 AK3 | Datei unverändert | zweiter Sync | Markdown nicht neu geschrieben (Zeitstempel gleich) | bestanden |
| AT-06 | US-08 AK1 | keine Zuordnung | Module ansehen | je Kurs ein Modul | bestanden |
| AT-07 | US-09 AK2, AK3 | Modul Datenbanken | „Normalformen“ suchen | nur Treffer aus Datenbanken, PPTX mit Folie 3 | bestanden |
| AT-08 | US-09 AK4 | Index gefüllt | „Quantenchromodynamik“ suchen | keine Treffer | bestanden |
| AT-09 | US-09 AK7 | „Mein Tag“ | „Prüfungsanmeldung“, „Routing Normalform“, „blatt“ | allgemeine Nachricht ohne Modul; Treffer aus 2 Modulen; Dateinamen | bestanden |
| AT-10 | US-11 AK3 | erster Sync | Neuigkeiten Mathematik 2 | leer („Nichts Neues“) | bestanden |
| AT-11 | US-11 AK1, AK5 | 1 Ungelesenes in Datenbanken | „Alle als gelesen“ | Zähler 1 → 0 | bestanden |
| AT-12 | US-12 AK1–AK3 | 2 Abgaben in Stud.IP | Mein Tag | Datenbanken T−3, SE T−9, aufsteigend, „aus Stud.IP“ | bestanden |
| AT-13 | US-12 AK5 | Frist Blatt 5 | abhaken | weg aus Modul, Navigation, Kennzahl 2 → 1 | bestanden |
| AT-14 | US-12 AK6 | Frist Blatt 5 | 4 Tage später | nicht mehr anstehend | bestanden |
| AT-15 | US-12 AK7 | Mathematik 2 ohne Fristen | Fristen ansehen | leer („Keine anstehenden Fristen“) | bestanden |
| AT-16 | ADR-11 | Stud.IP-Frist abgehakt | nächster Sync | bleibt abgehakt | bestanden |
| AT-17 | US-14 AK1, AK2 | Modul Mathematik 2 | „Lerngruppe Analysis“, 04.12.2026, ohne Uhrzeit | „selbst eingetragen“, fällig 04.12. 23:59 | bestanden |
| AT-18 | US-14 AK3, AK4 | Formular | leerer Titel / leeres Datum / 01.11.2026 | „Pflichtfeld“ bzw. „Das Datum liegt in der Vergangenheit“, nichts gespeichert | bestanden |
| AT-19 | US-14 AK5 | eigene Frist | Titel, Modul, Datum, Uhrzeit ändern; löschen | Änderung sichtbar; danach weg | bestanden |
| AT-20 | US-14 AK6 | Frist aus Stud.IP | ändern / löschen / abhaken | `NichtErlaubt` / `NichtErlaubt` / erledigt | bestanden |
| AT-21 | US-14 AK7 | eigene Frist | neue Dienste auf derselben Datenbank | Frist vorhanden | bestanden |
| AT-22 | US-13 AK1, AK2, AK7 | 3 Termine heute | Mein Tag | M2 08:15, DB 10:00, CN 14:00 mit Art, Raum, Gruppe; Kennzahl 3 | bestanden |
| AT-23 | US-16 AK4, AK5 | 1 ungelesene Mail in Datenbanken | Nachricht öffnen | Zähler 1 → 0 | bestanden |
| AT-24 | US-16 AK7 | Nachricht der Studiengangskoordination | Mein Tag | unter „Allgemein“, 1 ungelesen | bestanden |
| AT-25 | US-17 AK1–AK3 | Modul Datenbanken | Baum, Filter „sql“ | Labor (2), Übungsblätter (2), Vorlesungsfolien (3); gefiltert nur Labor 3 | bestanden |
| AT-26 | US-17 AK4, AK5 | Datei Blatt 5 | öffnen; „Ordner öffnen“ | Standardprogramm mit Datei bzw. `Kurse/Datenbanken` | bestanden |
| AT-27 | US-12 AK8 | Frist Blatt 5 abgehakt | wiederherstellen; erneut abhaken und vier Tage vorstellen | erscheint wieder als anstehend mit T−3; abgelaufen nicht mehr unter „Erledigt“ | bestanden (03.12.) |

## Automatisiert (nichtfunktional)

| ID | NFR | Eingabe | Erwartet | Ergebnis 30.11. |
|---|---|---|---|---|
| AT-N01 | NFR-01 | Anmeldung mit Testpasswort `Test-Passwort-7731!xyz`, voller Sync | 0 Dateien im Datenordner enthalten das Passwort (nach WAL-Checkpoint); nur Schlüsselbund | bestanden |
| AT-N02 | NFR-02, NFR-03 | 20 Suchanfragen (Liste in `nfr.test.ts`), `fetch` ersetzt durch eine Falle | 0 Netzaufrufe | bestanden |
| AT-N03 | NFR-04 | dieselben 20 Anfragen | jede liefert Treffer; jeder Treffer hat eine Quelle; bei Dateien steht der Abschnitt auf der genannten Seite der Markdown-Fassung; bei Texten Titel und Datum | bestanden |
| AT-N04 | NFR-05 (Anteil Demo) | Sync ohne Änderungen, 6 Kurse | 0 Downloads, Dauer < 30 s (im Testlauf unter 1 s) | bestanden |
| AT-N05 | ADR-03 | Sync | Datenbank und Kursordner im Datenordner | bestanden |

NFR-06 und NFR-08 sind als Integrationstests TC-I12 und TC-I25 geprüft.

## Manuell (Oberfläche, Demo-Modus)

Vorbereitung: `npm run dev:demo -- --neu`, Browser auf `http://127.0.0.1:8766`, Anmeldung `demo` / `demo`.

| ID | Kriterium | Schritte | Erwartet | Ergebnis 30.11. |
|---|---|---|---|---|
| AT-M01 | US-01 AK2 | falsches Passwort, „Anmelden“ | rote Meldung „Benutzername oder Passwort falsch“ unter den Feldern | bestanden |
| AT-M02 | NFR-07 | App öffnen → Zugangsdaten → „Anmelden“ | Sync startet ohne weiteren Klick, Fortschritt unten links; danach „Mein Tag“ mit Daten (3 Schritte) | bestanden |
| AT-M03 | US-09 AK5 | App öffnen | „Mein Tag“ offen, Suchfeld oben | bestanden |
| AT-M04 | US-13 AK1, AK3, AK4 | „Mein Tag“ → „Heute“ | Zeitleiste 08:00–18:00, rote Linie mit Uhrzeit, vergangene Termine blasser, laufender Termin grün mit „läuft“ | bestanden (09.12.2026, 10:14: Linie mit Uhrzeit, Mathematik 2 blasser, Datenbanken grün mit „läuft“); am 30.11. nur teilweise, weil zur Testzeit kein Termin lief |
| AT-M05 | US-12 AK1, AK4 | Navigation | „T−3“ bei Datenbanken in Signalfarbe, „T−9“ bei SE grau | bestanden |
| AT-M06 | US-14 AK3, AK4 | Modul Datenbanken → „Fristen“ → „+ Frist eintragen“ → leer speichern; dann Datum 20.11.2026 | „Pflichtfeld“ an Titel und Datum; „Das Datum liegt in der Vergangenheit“ | bestanden |
| AT-M07 | US-14 AK1 | Titel „Lerngruppe Klausur“, 08.12.2026, speichern | Frist mit „selbst eingetragen“, T−8, Links „ändern“/„löschen“; Zähler „Fristen“ 2 → 3 | bestanden |
| AT-M08 | US-11 AK1, AK2 | „Jetzt synchronisieren“, dann „Neuigkeiten“ | „7 NEU“; CN-06 als Datei, Zusatztutorium, Labor 4 verschoben, Blatt 6 unter „Heute“ | bestanden |
| AT-M09 | US-17 AK1, AK2 | „Dateien“ → Datenbanken | Baum mit Anzahl je Ordner; Scan „nicht lesbar (kein Text)“ in Signalfarbe | bestanden |
| AT-M10 | US-13 AK5 | Woche mit ausgefallenem CN-Labor (Demo: nächste Woche) | Termin durchgestrichen mit „fällt aus“ | offen (Demo-Termin liegt nicht auf „heute“; Logik durch AT-22/TC-I23 abgedeckt) |
| AT-M11 | NFR-07 | Test mit 3 Personen ohne Vorkenntnisse | alle starten den ersten Sync ohne Hilfe in ≤ 3 Schritten | offen |
| AT-M12 | US-12 AK8 | Seite „Fristen“: Frist abhaken, „Rückgängig“; erneut abhaken, „Erledigte anzeigen“, „Wiederherstellen“ | Frist ist nach beiden Wegen wieder anstehend, Zähler in der Navigation stimmt | bestanden (03.12., Demo-Modus, Produktionsbuild) |
| AT-M13 | US-11 AK6 | „Neuigkeiten“ nach dem zweiten Sync: „Alle als gelesen markieren“, abbrechen; Filter „Nachrichten“, bestätigen; Filter „Alle“, bestätigen | Rückfrage nennt Zahl und Art („7 ungelesene Einträge“, „4 ungelesene Nachrichten“); Abbrechen ändert nichts; danach Knopf deaktiviert | bestanden (03.12., Demo-Modus, Produktionsbuild) |
