# Testfälle (Unit, Integration, Architektur)

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Stand 30.11.2026. Jede Zeile entspricht einem `describe`- oder `it`-Block; die ID steht im Testnamen. Akzeptanztests stehen in [03-akzeptanztests.md](03-akzeptanztests.md).

## Unit-Tests (`tests/unit/`)

| ID | Datei | Prüft | Verfahren | Anforderung |
|---|---|---|---|---|
| TC-U01 | `domaene.test.ts` | Ausschlussgrund: PDF, genau 50 MB, 50 MB + 1 Byte, nicht ladbar, Video, Endung groß, nur MIME-Typ | Äquivalenzklassen, Grenzwert | US-04 AK4 |
| TC-U02 | `domaene.test.ts` | Delta-Regel: unverändert, chdate, Größe, Datei-ID, nur Name | Entscheidungstabelle | US-05 AK3 |
| TC-U03 | `domaene.test.ts` | Kurs gehört zum aktuellen Semester (begrenzt, unbegrenzt, alt, unbekannt) | Äquivalenzklassen | US-04 AK1 |
| TC-U04 | `domaene.test.ts` | aktuelles Semester: Markierung, Zeitraum, keins | Äquivalenzklassen | US-04 |
| TC-U05 | `domaene.test.ts` | Quellenangabe für PDF (Seite), PPTX (Folie), TXT, Nachricht, Ankündigung | Äquivalenzklassen | NFR-04, US-09 AK3 |
| TC-U06 | `domaene.test.ts` | Ausschnitt ≤ 300 Zeichen (300, 301) | Grenzwert | US-09 AK3 |
| TC-U07 | `domaene.test.ts` | Token-Schätzung, Endung, „Termin läuft“ an den Grenzen | Grenzwert | ADR-06, US-13 AK3 |
| TC-U20 | `fristen.test.ts` | verbleibende Kalendertage: heute, morgen 00:01, Jahreswechsel, Zeitumstellung | Grenzwert | US-12 AK1 |
| TC-U21 | `fristen.test.ts` | Signalfarbe bei 4, nicht bei 5 Tagen | Grenzwert | US-12 AK4 |
| TC-U22 | `fristen.test.ts` | anstehend: Zukunft, genau jetzt, 1 Minute vorbei, abgehakt | Grenzwert | US-12 AK5, AK6 |
| TC-U23 | `fristen.test.ts` | Eingabeprüfung: ohne/mit Uhrzeit, Pflichtfelder, Vergangenheit, heute, 31.02., 24:00 | Äquivalenzklassen, Grenzwert | US-14 AK1–AK4 |
| TC-U24 | `fristen.test.ts` | Abgabe-Erkennung aus Terminen, ausgefallene Termine, abgeleitete Frist | Äquivalenzklassen | US-12, ADR-11 |
| TC-U25 | `fristen.test.ts` | Sortierung nach Fälligkeit, dann Titel | – | US-12 AK2 |
| TC-U30 | `suche-und-aufbereitung.test.ts` | Suchanfrage: Stoppwörter, Präfix, kurze Begriffe exakt, Operatoren entschärft | Äquivalenzklassen | US-09, ADR-06 |
| TC-U31 | `suche-und-aufbereitung.test.ts` | Markdown mit Seitenmarken | – | US-07 AK2 |
| TC-U32 | `suche-und-aufbereitung.test.ts` | Abschnitte ≤ 400 Token, kein Text geht verloren, hartes Teilen | Grenzwert | ADR-06 |
| TC-U33–U36 | `suche-und-aufbereitung.test.ts` | FTS5: Wortstamm, Seite, Modulfilter, entfernte/nicht lesbare Dateien, höchstens 20 Treffer, allgemeine Nachrichten | – | US-09 AK2/AK3/AK7, US-06 AK1 |
| TC-U40 | `infrastruktur.test.ts` | bereinigter Dateiname unter Windows (Sonderzeichen, CON, LPT1, „..“, 150 Zeichen) | Äquivalenzklassen | US-04 AK5 |
| TC-U41 | `infrastruktur.test.ts` | Dateiablage: Struktur, keine `.teil`-Reste, Markdown, Schutz vor Pfaden außerhalb | – | US-04 AK1, NFR-06 |
| TC-U42 | `infrastruktur.test.ts` | Converter: PDF je Seite mit Umlauten, Scan ohne Text, PPTX mit 11 Folien in Reihenfolge, DOCX, XLSX, TXT | Äquivalenzklassen | US-07 AK2, AK4, ADR-10 |
| TC-U43 | `infrastruktur.test.ts` | HTML aus Stud.IP zu Text | – | US-11 AK4, US-16 |
| TC-U44 | `infrastruktur.test.ts` | Begrenzer: höchstens 4 gleichzeitig | Grenzwert | NFR-08 |
| TC-U45 | `zeitleiste.test.ts` | Überschneidende Termine stehen in der Zeitleiste nebeneinander; Berührung an der Grenze ist keine Überschneidung; frei gewordene Spalten werden wiederverwendet | Äquivalenzklassen, Grenzwert | US-13 AK1, BUG-09 |
| TC-U46 | `domaene.test.ts` | Modul einer Mail in der Gesamtliste: Modulname im Betreff gewinnt (unabhängig von Groß-/Kleinschreibung, bei mehreren der längste), sonst erster Kandidat, ohne Kandidaten kein Modul | Äquivalenzklassen | US-16 AK3, AK7, BUG-14 |
| TC-U47 | `fristen.test.ts` | Frist wiederherstellbar: abgehakt und noch nicht abgelaufen; genau jetzt fällig noch ja, eine Minute danach nein; nicht abgehakt nein | Äquivalenzklassen, Grenzwert | US-12 AK8 |
| TC-U48 | `oberflaeche-texte.test.ts` | Text der Rückfrage vor „Alle als gelesen markieren“: Einzahl/Mehrzahl, Bereich (alle Module, Modul, „Allgemein“), Art-Filter, Rückfall auf „Einträge“, Hinweis auf Stud.IP | Äquivalenzklassen, Grenzwert | US-11 AK6 |
| TC-U49 | `domaene.test.ts` | Dateigröße für die Anzeige: 0, 1 B, 1 KB − 1, 1 KB, 1 MB − 1, 1 MB, 1,4 MB | Grenzwerte | US-11, US-17 AK3 |
| TC-U50 | `domaene.test.ts` | Modul eines Kurses: ohne Zuordnung der Kurs selbst, sonst die Zuordnung | Äquivalenzklassen | US-08 AK1 |

## Integrationstests (`tests/integration/`)

| ID | Datei | Prüft | Anforderung |
|---|---|---|---|
| TC-I01 | `sync.test.ts` | Ablage als `<Kurs>/<Ordner>/<Datei>` | US-04 AK1 |
| TC-I02 | `sync.test.ts` | Abgabeordner, Kurs ohne Dateibereich, altes Semester übersprungen | US-04 AK1–AK3 |
| TC-I03 | `sync.test.ts` | Video > 50 MB und ZIP mit Grund übersprungen | US-04 AK4 |
| TC-I04 | `sync.test.ts` | Markdown mit Folienmarken | US-07 AK1, AK2 |
| TC-I05 | `sync.test.ts` | Scan „nicht lesbar“, Rest läuft weiter | US-07 AK4 |
| TC-I06 | `sync.test.ts` | Nachrichten über Lehrende zugeordnet, „Allgemein“, Lesestatus aus Stud.IP | US-16 AK1–AK3, AK7 |
| TC-I07 | `sync.test.ts` | Fristen aus Abgabeterminen, abgelaufene fehlen | US-12, ADR-11 |
| TC-I08 | `sync.test.ts` | Delta: genau neue und geänderte Dateien, danach keine | US-05 AK1–AK3 |
| TC-I09 | `sync.test.ts` | Neuigkeiten erst nach dem 2. Sync, „Geänderte Datei in …“ | US-11 AK2–AK4 |
| TC-I10 | `sync.test.ts` | gelöschte Datei nicht mehr gefunden | US-06 AK1 |
| TC-I11 | `sync.test.ts` | zweiter gleichzeitiger Sync abgelehnt | – |
| TC-I12 | `sync.test.ts` | Abbruch nach 5 Downloads, keine `.teil`-Dateien, nächster Sync lädt genau den Rest | NFR-06 |
| TC-I13 | `sync.test.ts` | umbenannte Datei lokal umbenannt ohne Download | US-06 AK2 |
| TC-I20 | `studip-client.test.ts` | Anmeldung gültig/ungültig gegen HTTP-Server | US-01 AK1, AK2 |
| TC-I21 | `studip-client.test.ts` | Server nicht erreichbar | US-01 AK3 |
| TC-I22 | `studip-client.test.ts` | Paginierung über `links.next` (Pfad ab Wurzel) | – |
| TC-I23 | `studip-client.test.ts` | JSON:API → Fachobjekte, 403 bei Ankündigungen | US-13, US-16 |
| TC-I24 | `studip-client.test.ts` | nur GET-Anfragen | MVP-Grundregel, NFR-03 |
| TC-I25 | `studip-client.test.ts` | höchstens 4 gleichzeitige Anfragen bei 12 parallelen Aufrufen | NFR-08 |
| TC-I30–I33 | `api.test.ts` | Anmelden über die API: 401, 422 Pflichtfeld, Erfolg mit Auto-Sync, 202/409/401 beim Sync | US-01, US-02, NFR-07 |
| TC-I34 | `api.test.ts` | Mein Tag, Navigation, Modulansicht, 404 | US-12 AK1, US-13 AK7, US-16 AK4 |
| TC-I35 | `api.test.ts` | Suche im Modul und über alle Module mit Dateinamen | US-09 AK2, AK7 |
| TC-I36 | `api.test.ts` | Fristen eintragen, ändern, Stud.IP-Frist nicht löschbar (403), abhaken, löschen | US-12 AK5, US-14 |
| TC-I37 | `api.test.ts` | Datei öffnen (und 404 ohne Kopie), gelesen markieren, Baum filtern | US-11 AK5, US-17 |
| TC-I38 | `api.test.ts` | fremder Host und fremder Ursprung abgewiesen | ADR-12, NFR-03 |
| TC-I39 | `api.test.ts` | Abhaken zurücknehmen: abgehakte Frist erscheint unter `GET /api/fristen?erledigt=1` mit Modul und Tagen, nach `erledigt: false` wieder unter den anstehenden | US-12 AK8 |

## Architekturtests (`tests/architektur/abhaengigkeiten.test.ts`)

| ID | Regel | Anforderung |
|---|---|---|
| TC-A01 | Domäne importiert keine andere Schicht und kein Paket | ADR-01 |
| TC-A02 | Anwendung importiert nur Domäne und Anwendung | ADR-01 |
| TC-A03 | Infrastruktur importiert nur Domäne und Infrastruktur | ADR-01 |
| TC-A04 | Oberfläche importiert keinen Servercode | ADR-01, ADR-09 |
| TC-A05 | Route Handlers nutzen Container, Steuerung, Domäne | ADR-01 |
| TC-A06 | Inhaltssuche ohne Stud.IP-Client, Schlüsselbund, NachrichtenService, Netz | NFR-02 |
