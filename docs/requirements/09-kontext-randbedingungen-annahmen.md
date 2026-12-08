# Kontext, Randbedingungen und Annahmen

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Angelegt am 08.12.2026 (#36).
>
> Kursbuch 2.2.3 (Constraints), 2.4 (Kontextfacetten) und 2.6 (Abschnitt „Constraints and Assumptions“ im Anforderungsdokument).

## 1. Kontextfacetten

| Facette | Inhalt für studip-plus | Anforderungsquellen |
|---|---|---|
| Gegenstand | Kurse, Module, Semester, Dateien und Ordner, Termine, Abgabefristen, Nachrichten und Ankündigungen aus Stud.IP | Stud.IP-JSON:API (Postman-Analyse am 29.10.2026, Spike in `spike-studip/` bis 26.11.2026), eigene Kursdaten |
| Nutzung | Studierende öffnen die App vor oder zwischen Veranstaltungen. Sie wollen Fristen, den Tagesplan, neue Dateien und Nachrichten sehen und in Unterlagen suchen. | Projektbearbeiter als Studierender und direkter Nutzer (SH-01), Persona-Walkthrough, Test mit dem eigenen Konto am 01.12.2026 |
| IT-System | Stud.IP der HS Flensburg (nur lesend über die JSON:API), Schlüsselbund des Betriebssystems, lokales Dateisystem, Browser | API-Antworten der HS Flensburg, Dokumentation der Stud.IP-JSON:API, Hochschul-IT (SH-05) |
| Entwicklung | Einzelprojekt im Kurs Software Engineering WS 2026/27, Artefakte nach Kursbuch, Git und GitHub mit Issues, Pull Requests und Tags, KI-Unterstützung offengelegt | Projektaufgabe, Folien und Kursbuch (SH-03) |

## 2. Randbedingungen

| ID | Randbedingung | Herkunft | Auswirkung |
|---|---|---|---|
| RB-01 | Abgabe des Projekts am 18.12.2026, bewertet wird der Tag `v1.0`. | Projektaufgabe | MVP-Schnitt ([06-mvp.md](06-mvp.md)), Won't für EP-06 und EP-07 |
| RB-02 | Einzelprojekt, eine Person entwickelt und testet. | Projektaufgabe | Keine Rollenteilung, Reviews mit KI-Unterstützung |
| RB-03 | Zugriff auf Stud.IP nur lesend über die JSON:API der HS Flensburg mit Benutzername und Passwort (Basic Auth). | Stud.IP der HS Flensburg | Kein Schreibzugriff, Fristen werden nur lokal gespeichert (ADR-11) |
| RB-04 | Kursinhalte und Nachrichten dürfen das Gerät nicht verlassen; keine KI-Verarbeitung im Produkt. | Datenschutz, Entscheidung vom 26.11.2026 (SH-06) | NFR-03, lokale Volltextsuche statt Sprachmodell (CR-01) |
| RB-05 | Lokale Web-App, Start mit `npm run start` bzw. `npm run start:demo`, ohne Server im Netz. | Entscheidung zum Projektzuschnitt | ADR-09, Verteilungssicht |
| RB-06 | TypeScript mit Next.js, Node.js ab Version 20. | ADR-09 (26.11.2026) | Gesamter Code und alle Tests |
| RB-07 | Datenhaltung in SQLite und im lokalen Dateisystem. | ADR-03 | Schema in [07-datenbankschema.md](../design/07-datenbankschema.md) |
| RB-08 | Zugangsdaten nur im Schlüsselbund des Betriebssystems. | Sicherheit (SH-05) | NFR-01, ADR-04 |

## 3. Annahmen

| ID | Annahme | Prüfung / Stand | Risiko, falls falsch |
|---|---|---|---|
| A-01 | Die JSON:API der HS Flensburg akzeptiert Basic Auth mit den normalen Zugangsdaten. | Bestätigt: Postman (29.10.2026), echter Sync (01.12.2026) | Kein Zugriff, App unbrauchbar |
| A-02 | Abgabefristen stehen als Kurstermine mit Wörtern wie „Abgabe“ oder „Frist“ im Titel. | Teilweise: Regel in ADR-11; Kurse ohne solche Termine liefern keine Fristen | Fristen fehlen und müssen selbst eingetragen werden (US-14) |
| A-03 | Ein Kurs entspricht in einem Semester einem Modul. | Für die eigenen Kurse zutreffend | Mehrere Kurse eines Moduls erscheinen getrennt (OFF-07, #21) |
| A-04 | Lehrmaterial liegt als PDF, DOCX, XLSX oder PPTX mit Textschicht vor. | Für die eigenen Kurse überwiegend zutreffend | Gescannte PDFs sind nicht durchsuchbar (OFF-06, #20) |
| A-05 | Pro Rechner nutzt eine Person die App mit einem Stud.IP-Konto. | Annahme, nicht geprüft | Daten mehrerer Personen würden sich mischen |
| A-06 | Die Struktur der Stud.IP-API bleibt bis zur Abgabe stabil. | Feldnamen am 01.12.2026 bestätigt | Sync bricht ab, Anpassung im `StudIPClient` nötig |
| A-07 | Ein Sync belastet Stud.IP nicht stärker als normales Arbeiten im Browser. | Begrenzung der parallelen Anfragen (NFR-08); Netzwerkmitschnitt steht aus (OFF-04, #18) | Last auf dem Hochschulserver |
