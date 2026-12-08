# Testfälle (Unit, Integration, Architektur)

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Stand 30.11.2026, ergänzt am 08.12.2026 um die Spalten „Stufe“ und „Erwartet“ und die Grenznachbarn. Jede Zeile entspricht einem `describe`- oder `it`-Block; die ID steht im Testnamen. Akzeptanztests stehen in [03-akzeptanztests.md](03-akzeptanztests.md).

## Unit-Tests (`tests/unit/`)

| ID | Datei | Stufe | Prüft | Erwartet | Verfahren | Anforderung |
|---|---|---|---|---|---|---|
| TC-U01 | `domaene.test.ts` | Unit | Ausschlussgrund: PDF, genau 50 MB, 50 MB + 1 Byte, nicht ladbar, Video, Endung groß, nur MIME-Typ | PDF, 50 MB − 1, genau 50 MB, PPTX in Großbuchstaben, CSV über MIME: kein Grund; 50 MB + 1: „größer als 50 MB“; nicht ladbar: „nicht herunterladbar“; MP4: „Dateityp nicht unterstützt“ | Äquivalenzklassen, Grenzwert | US-04 AK4 |
| TC-U02 | `domaene.test.ts` | Unit | Delta-Regel: unverändert, chdate, Größe, Datei-ID, nur Name | unverändert und nur Name geändert: keine Änderung; Änderungsdatum, Größe oder Datei-ID anders: Änderung | Entscheidungstabelle | US-05 AK3 |
| TC-U03 | `domaene.test.ts` | Unit | Kurs gehört zum aktuellen Semester (begrenzt, unbegrenzt, alt, unbekannt) | nur aktuelles Semester und unbegrenzt seit Vorsemester: dabei; nur Vorsemester und unbekannt: nicht dabei | Äquivalenzklassen | US-04 AK1 |
| TC-U04 | `domaene.test.ts` | Unit | aktuelles Semester: Markierung, Zeitraum, keins | Stud.IP-Markierung gewinnt; sonst Semester mit heutigem Datum; ohne Semester: keins | Äquivalenzklassen | US-04 |
| TC-U05 | `domaene.test.ts` | Unit | Quellenangabe für PDF (Seite), PPTX (Folie), TXT, Nachricht, Ankündigung | „Modul · Datei, Seite n“ bzw. „…, Folie n“; ohne Seiten nur Modul und Dateiname; „E-Mail „Titel“, Datum“; Ankündigung ohne Modul ohne Modulnamen | Äquivalenzklassen | NFR-04, US-09 AK3 |
| TC-U06 | `domaene.test.ts` | Unit | Ausschnitt ≤ 300 Zeichen (300, 301) | ≤ 300 Zeichen unverändert (Umbrüche zu Leerzeichen); 301 Zeichen: Länge 300, endet auf „…“ | Grenzwert | US-09 AK3 |
| TC-U07 | `domaene.test.ts` | Unit | Token-Schätzung, Endung, „Termin läuft“ an den Grenzen | Token: „“ und „abc“ = 1, „abcd“ = 2; Endung klein, ohne Punkt leer; Termin 10:00–11:30 läuft von 10:00 bis 11:30, nicht 09:59 und 11:31 | Grenzwert | ADR-06, US-13 AK3 |
| TC-U20 | `fristen.test.ts` | Unit | verbleibende Kalendertage: heute, morgen 00:01, Jahreswechsel, Zeitumstellung | heute 23:59 = 0, morgen 00:01 = 1, in 4 Tagen = 4, 01.01.2027 = 32; über die Zeitumstellung 2 Tage; Kurzform „T−4“ bzw. „heute“ | Grenzwert | US-12 AK1 |
| TC-U21 | `fristen.test.ts` | Unit | Signalfarbe bei 4, nicht bei 5 Tagen | 3 und 4 Tage: Signal; 5 Tage: kein Signal | Grenzwert | US-12 AK4 |
| TC-U22 | `fristen.test.ts` | Unit | anstehend: Zukunft, genau jetzt, 1 Minute vorbei, abgehakt | Zukunft und genau jetzt: anstehend; eine Minute vorbei und abgehakt: nicht anstehend | Grenzwert | US-12 AK5, AK6 |
| TC-U23 | `fristen.test.ts` | Unit | Eingabeprüfung: ohne/mit Uhrzeit, Pflichtfelder, Vergangenheit, heute, 31.02., 24:00 | gültig: Fälligkeit gesetzt (ohne Uhrzeit 23:59); sonst Meldung am betroffenen Feld, siehe Testkonzept 3.3 | Äquivalenzklassen, Grenzwert | US-14 AK1–AK4 |
| TC-U24 | `fristen.test.ts` | Unit | Abgabe-Erkennung aus Terminen, ausgefallene Termine, abgeleitete Frist | „Abgabe …“, „Deadline …“ und Art „Abgabe“: Frist; „Vorlesung“, „Abgabenordnung“ und ausgefallene Termine: keine | Äquivalenzklassen | US-12, ADR-11 |
| TC-U25 | `fristen.test.ts` | Unit | Sortierung nach Fälligkeit, dann Titel | aufsteigend nach Fälligkeit, bei Gleichstand nach Titel | – | US-12 AK2 |
| TC-U30 | `suche-und-aufbereitung.test.ts` | Unit | Suchanfrage: Stoppwörter, Präfix, kurze Begriffe exakt, Operatoren entschärft | Stoppwörter entfernt, Wörter ab 4 Zeichen als Präfix, kurze Begriffe exakt, nur Stoppwörter: keine Anfrage, Operatoren in Anführungszeichen | Äquivalenzklassen | US-09, ADR-06 |
| TC-U31 | `suche-und-aufbereitung.test.ts` | Unit | Markdown mit Seitenmarken | jede Seite bzw. Folie mit Marke; ohne Seiten keine Marke | – | US-07 AK2 |
| TC-U32 | `suche-und-aufbereitung.test.ts` | Unit | Abschnitte ≤ 400 Token, kein Text geht verloren, hartes Teilen | kein Abschnitt über 400 Token, zusammengesetzt wieder der ganze Text | Grenzwert | ADR-06 |
| TC-U33–U36 | `suche-und-aufbereitung.test.ts` | Komponente | FTS5: Wortstamm, Seite, Modulfilter, entfernte/nicht lesbare Dateien, höchstens 20 Treffer, allgemeine Nachrichten | Treffer mit Seite; nur Modul bzw. alle Module; entfernte/nicht lesbare nicht gefunden; leere Anfrage leer, bei 30 Treffern genau 20 | – | US-09 AK2/AK3/AK7, US-06 AK1 |
| TC-U40 | `infrastruktur.test.ts` | Unit | bereinigter Dateiname unter Windows (Sonderzeichen, CON, LPT1, „..“, 150 Zeichen) | verbotene Zeichen zu „_“, reservierte Namen mit „_“ davor, „..“ und leer zu „_“, höchstens 150 Zeichen | Äquivalenzklassen | US-04 AK5 |
| TC-U41 | `infrastruktur.test.ts` | Komponente | Dateiablage: Struktur, keine `.teil`-Reste, Markdown, Schutz vor Pfaden außerhalb | Datei unter Kurs/Ordner/Datei mit Markdown daneben, keine `.teil`-Datei; Pfad außerhalb wird abgelehnt | – | US-04 AK1, NFR-06 |
| TC-U42 | `infrastruktur.test.ts` | Komponente | Converter: PDF je Seite mit Umlauten, Scan ohne Text, PPTX mit 11 Folien in Reihenfolge, DOCX, XLSX, TXT | eine Seite je PDF-Seite bzw. Folie in Reihenfolge, Umlaute erhalten; Scan ergibt leere Seiten; DOCX/XLSX/TXT als Text; unbekannte Endung ergibt nichts | Äquivalenzklassen | US-07 AK2, AK4, ADR-10 |
| TC-U43 | `infrastruktur.test.ts` | Unit | HTML aus Stud.IP zu Text | Absätze und Listen als Zeilen, Entitäten aufgelöst, Skripte entfernt; leer bleibt leer | – | US-11 AK4, US-16 |
| TC-U44 | `infrastruktur.test.ts` | Unit | Begrenzer: höchstens 4 gleichzeitig | nie mehr als 4 Aufgaben gleichzeitig aktiv | Grenzwert | NFR-08 |
| TC-U45 | `zeitleiste.test.ts` | Unit | Überschneidende Termine stehen in der Zeitleiste nebeneinander; Berührung an der Grenze ist keine Überschneidung; frei gewordene Spalten werden wiederverwendet | ohne Überschneidung volle Breite; mit Überschneidung nebeneinander; Berührung keine Überschneidung; Spalte wird wiederverwendet; Ergebnis unabhängig von der Reihenfolge | Äquivalenzklassen, Grenzwert | US-13 AK1, BUG-09 |
| TC-U46 | `domaene.test.ts` | Unit | Modul einer Mail in der Gesamtliste: Modulname im Betreff gewinnt (unabhängig von Groß-/Kleinschreibung, bei mehreren der längste), sonst erster Kandidat, ohne Kandidaten kein Modul | Modul aus dem Betreff (längster Name, Schreibweise egal), sonst erster Kandidat, ohne Kandidaten kein Modul | Äquivalenzklassen | US-16 AK3, AK7, BUG-14 |
| TC-U47 | `fristen.test.ts` | Unit | Frist wiederherstellbar: abgehakt und noch nicht abgelaufen; genau jetzt fällig noch ja, eine Minute danach nein; nicht abgehakt nein | abgehakt und noch nicht oder genau jetzt fällig: wiederherstellbar; eine Minute vorbei oder nicht abgehakt: nicht | Äquivalenzklassen, Grenzwert | US-12 AK8 |
| TC-U48 | `oberflaeche-texte.test.ts` | Unit | Text der Rückfrage vor „Alle als gelesen markieren“: Einzahl/Mehrzahl, Bereich (alle Module, Modul, „Allgemein“), Art-Filter, Rückfall auf „Einträge“, Hinweis auf Stud.IP | Text nennt Anzahl in Ein- oder Mehrzahl, Bereich und Art („Einträge“ bei unbekannter Art) und dass Stud.IP unverändert bleibt | Äquivalenzklassen, Grenzwert | US-11 AK6 |
| TC-U49 | `domaene.test.ts` | Unit | Dateigröße für die Anzeige: 0, 1 B, 1 KB − 1, 1 KB, 1 MB − 1, 1 MB, 1,4 MB | 0: „“, 1: „1 B“, 1023: „1023 B“, 1024: „1 KB“, 1 MB − 1: „1024 KB“, 1 MB: „1,0 MB“, 1,4 MB: „1,4 MB“ | Grenzwerte | US-11, US-17 AK3 |
| TC-U50 | `domaene.test.ts` | Unit | Modul eines Kurses: ohne Zuordnung der Kurs selbst, sonst die Zuordnung | ohne Zuordnung die Kurs-ID, sonst die Modul-ID | Äquivalenzklassen | US-08 AK1 |

## Integrationstests (`tests/integration/`)

| ID | Datei | Prüft | Erwartet | Anforderung |
|---|---|---|---|---|
| TC-I01 | `sync.test.ts` | Ablage als `<Kurs>/<Ordner>/<Datei>` | Datei liegt unter `<Kurs>/<Ordner>/<Datei>` | US-04 AK1 |
| TC-I02 | `sync.test.ts` | Abgabeordner, Kurs ohne Dateibereich, altes Semester übersprungen | Abgabeordner, Kurs ohne Dateibereich und Vorsemester nicht geladen | US-04 AK1–AK3 |
| TC-I03 | `sync.test.ts` | Video > 50 MB und ZIP mit Grund übersprungen | Video und ZIP nicht geladen, Grund gespeichert | US-04 AK4 |
| TC-I04 | `sync.test.ts` | Markdown mit Folienmarken | Markdown neben der Datei, Folienmarken vorhanden | US-07 AK1, AK2 |
| TC-I05 | `sync.test.ts` | Scan „nicht lesbar“, Rest läuft weiter | Scan mit Status „nicht lesbar“, übrige Dateien aktuell | US-07 AK4 |
| TC-I06 | `sync.test.ts` | Nachrichten über Lehrende zugeordnet, „Allgemein“, Lesestatus aus Stud.IP | Nachricht beim Modul des Lehrenden, sonst „Allgemein“; Lesestatus wie in Stud.IP | US-16 AK1–AK3, AK7 |
| TC-I07 | `sync.test.ts` | Fristen aus Abgabeterminen, abgelaufene fehlen | Frist je zukünftigem Abgabetermin, abgelaufene nicht angelegt | US-12, ADR-11 |
| TC-I08 | `sync.test.ts` | Delta: genau neue und geänderte Dateien, danach keine | 2. Sync ohne Änderung: 0 Downloads; mit Änderung: genau die neue und die geänderte Datei | US-05 AK1–AK3 |
| TC-I09 | `sync.test.ts` | Neuigkeiten erst nach dem 2. Sync, „Geänderte Datei in …“ | nach dem 1. Sync keine Neuigkeiten, nach dem 2. die neue und die geänderte Datei | US-11 AK2–AK4 |
| TC-I10 | `sync.test.ts` | gelöschte Datei nicht mehr gefunden | gelöschte Datei als entfernt markiert, Suche findet sie nicht | US-06 AK1 |
| TC-I11 | `sync.test.ts` | zweiter gleichzeitiger Sync abgelehnt | zweiter Aufruf scheitert mit `SyncLaeuftBereits`, der erste endet normal | – |
| TC-I12 | `sync.test.ts` | Abbruch nach 5 Downloads, keine `.teil`-Dateien, nächster Sync lädt genau den Rest | keine `.teil`-Datei, 2. Sync lädt genau die restlichen Dateien | NFR-06 |
| TC-I13 | `sync.test.ts` | umbenannte Datei lokal umbenannt ohne Download | Datei lokal umbenannt, kein erneuter Download | US-06 AK2 |
| TC-I20 | `studip-client.test.ts` | Anmeldung gültig/ungültig gegen HTTP-Server | gültig: Name des Nutzers; ungültig: Anmeldefehler | US-01 AK1, AK2 |
| TC-I21 | `studip-client.test.ts` | Server nicht erreichbar | Fehler „nicht erreichbar“ | US-01 AK3 |
| TC-I22 | `studip-client.test.ts` | Paginierung über `links.next` (Pfad ab Wurzel) | Einträge aller Seiten geliefert | – |
| TC-I23 | `studip-client.test.ts` | JSON:API → Fachobjekte, 403 bei Ankündigungen | Fachobjekte mit richtigen Feldern; 403 bei Ankündigungen ergibt leere Liste statt Abbruch | US-13, US-16 |
| TC-I24 | `studip-client.test.ts` | nur GET-Anfragen | Server sieht ausschließlich GET | MVP-Grundregel, NFR-03 |
| TC-I25 | `studip-client.test.ts` | höchstens 4 gleichzeitige Anfragen bei 12 parallelen Aufrufen | nie mehr als 4 offene Anfragen | NFR-08 |
| TC-I30–I33 | `api.test.ts` | Anmelden über die API: 401, 422 Pflichtfeld, Erfolg mit Auto-Sync, 202/409/401 beim Sync | falsches Passwort: 401, nichts gespeichert; leere Felder: 422 je Feld; richtig: Name, Passwort im Schlüsselbund, Sync startet (202); Sync ohne Anmeldung: 401 | US-01, US-02, NFR-07 |
| TC-I34 | `api.test.ts` | Mein Tag, Navigation, Modulansicht, 404 | Mein Tag: 3 Termine, 2 Fristen, allgemeine Mail; Navigation mit Zählern je Modul; Modul mit Lehrenden und Fristen; unbekanntes Modul: 404 | US-12 AK1, US-13 AK7, US-16 AK4 |
| TC-I35 | `api.test.ts` | Suche im Modul und über alle Module mit Dateinamen | im Modul Treffer mit Quelle „Datenbanken · …“; über alle Module zusätzlich der passende Dateiname; unbekannter Begriff: leere Listen | US-09 AK2, AK7 |
| TC-I36 | `api.test.ts` | Fristen eintragen, ändern, Stud.IP-Frist nicht löschbar (403), abhaken, löschen | leere Felder: 422; Anlegen: 201; Ändern übernimmt Modul, Titel, Uhrzeit; Stud.IP-Frist löschen: 403, abhaken möglich; danach nur noch die übrige Frist offen | US-12 AK5, US-14 |
| TC-I37 | `api.test.ts` | Datei öffnen (und 404 ohne Kopie), gelesen markieren, Baum filtern | Öffnen: 200 und richtige Datei, ohne lokale Kopie 404; Nachricht als gelesen markiert; Filter „BLATT“ liefert 2 Dateien unter „Übungsblätter“ | US-11 AK5, US-17 |
| TC-I38 | `api.test.ts` | fremder Host und fremder Ursprung abgewiesen | fremder Host und fremder Origin: 403, keine Zugangsdaten gespeichert | ADR-12, NFR-03 |
| TC-I39 | `api.test.ts` | Abhaken zurücknehmen: abgehakte Frist erscheint unter `GET /api/fristen?erledigt=1` mit Modul und Tagen, nach `erledigt: false` wieder unter den anstehenden | abgehakte Frist unter `?erledigt=1`, nach `erledigt: false` wieder anstehend | US-12 AK8 |

## Architekturtests (`tests/architektur/abhaengigkeiten.test.ts`)

| ID | Regel | Erwartet | Anforderung |
|---|---|---|---|
| TC-A01 | Domäne importiert keine andere Schicht und kein Paket | Liste der Verstöße ist leer | ADR-01 |
| TC-A02 | Anwendung importiert nur Domäne und Anwendung | Liste der Verstöße ist leer | ADR-01 |
| TC-A03 | Infrastruktur importiert nur Domäne und Infrastruktur | Liste der Verstöße ist leer | ADR-01 |
| TC-A04 | Oberfläche importiert keinen Servercode | Liste der Verstöße ist leer | ADR-01, ADR-09 |
| TC-A05 | Route Handlers nutzen Container, Steuerung, Domäne | Liste der Verstöße ist leer | ADR-01 |
| TC-A06 | Inhaltssuche ohne Stud.IP-Client, Schlüsselbund, NachrichtenService, Netz | Liste der Verstöße ist leer | NFR-02 |
