# User Stories

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: Alle KI-Funktionen sind entfallen. US-09 beschreibt jetzt die Volltextsuche. US-10, US-15, US-18 und US-19 sind entfallen. In den übrigen Stories sind Verweise auf Tutor, Sprachmodell und Arbeitsbereich angepasst.
>
> Geändert am 26.11.2026: Projekt umbenannt zu studip-plus. US-12 und US-14 (Fristen-Tracker) gehören jetzt zum MVP (vorher nein), siehe [06-mvp.md](06-mvp.md).

User Stories verfeinern die Epics aus [03-epics.md](03-epics.md). Sie folgen der Vorlage des Kursbuchs:

> Als ROLLE möchte ich FUNKTION, um RATIONALE.

Akzeptanzkriterien (AK) sind im Format *Gegeben – Wenn – Dann* formuliert und dienen als Grundlage für die Akzeptanztests in `docs/testing/`.

**Unterstützte Dateitypen** (gilt für US-04 und US-07): PDF, PPTX, DOCX, XLSX, CSV, TXT.

**Begriffe der Oberfläche** (Design „Arbeitsplatz hell“, siehe [05-oberflaeche.md](../design/05-oberflaeche.md)). Die Akzeptanzkriterien verwenden teils noch die Begriffe des früheren Entwurfs „Chat-Futuristisch“. Sie gelten sinngemäß:
- **Chatliste:** heute die Navigation links mit „Mein Tag“, „Dateien“, „Neuigkeiten“ und einem Eintrag pro Modul.
- **Chat „Mein Tag“:** heute die Startansicht „Mein Tag“. Im MVP eine Übersicht mit Suchfeld, Kennzahlen, „Heute“, „Allgemeine Nachrichten“ und „Neu in deinen Modulen“. Das Suchfeld durchsucht Dateinamen und Inhalte über alle Module.
- **Modul-Chat:** heute die Modulansicht mit einem Suchfeld für dieses Modul.
- **Rechte Seitenleiste:** in der Modulansicht die Seitenleiste mit den Reitern „Aktuell“ (Neuigkeiten, Ankündigungen, Nachrichten) und „Dateien“; bei „Mein Tag“ die Karten der Übersicht. Bereiche wie „Fristen“ kommen nach dem MVP als weiterer Reiter hinzu.
- **Eingabefeld:** das Suchfeld der Modulansicht bzw. von „Mein Tag“.

## Übersicht

Die Spalte „MVP“ zeigt, welche Stories zum MVP gehören (siehe [06-mvp.md](06-mvp.md)).

| ID | Kurztitel | Epic | Priorität | MVP |
|---|---|---|---|---|
| US-01 | Anmelden | EP-01 | Must | ja |
| US-02 | Zugangsdaten sicher speichern | EP-01 | Must | ja |
| US-03 | Abmelden | EP-01 | Should | nein |
| US-04 | Erstsynchronisation | EP-02 | Must | ja |
| US-05 | Nur Änderungen nachladen | EP-02 | Must | ja |
| US-06 | Gelöschte und umbenannte Dateien nachziehen | EP-02 | Should | nein |
| US-07 | Dateien in Markdown umwandeln | EP-03 | Must | ja |
| US-08 | Kurse zu Modulen zusammenfassen | EP-04 | Should | nur AK1 |
| US-09 | Inhalte durchsuchen | EP-04 | Must | ja |
| US-10 | Cloud-Sprachmodell nutzen | EP-04 | entfallen | – |
| US-11 | Änderungen seit dem letzten Sync anzeigen | EP-05 | Should | ja |
| US-12 | Anstehende Fristen sehen | EP-08 | Must | ja |
| US-13 | Heutige Veranstaltungen sehen | EP-09 | Should | ja |
| US-14 | Frist selbst eintragen | EP-08 | Must | ja |
| US-15 | Tagesbriefing im Chat „Mein Tag“ lesen | EP-09 | entfallen | – |
| US-16 | Stud.IP-Nachrichten beim Modul sehen | EP-10 | Should | ja |
| US-17 | Dateien als Ordnerstruktur durchsuchen | EP-11 | Should | ja |
| US-18 | Eigene Dateien im Arbeitsbereich ablegen | EP-11 | entfallen | – |
| US-19 | Eigenen Agenten anlegen | EP-11 | entfallen | – |

---

## EP-01 Sichere Anmeldung

### US-01 Anmelden

Als Studierende:r möchte ich mich mit meinem Stud.IP-Benutzernamen und Passwort anmelden, um die App mit meinen Kursen zu verbinden.

**Priorität:** Must. **Begründung:** Voraussetzung für jeden Zugriff auf Stud.IP.

**Akzeptanzkriterien:**
- **AK1:** Gegeben gültige Zugangsdaten, wenn ich mich anmelde, dann zeigt die App meinen Namen aus Stud.IP an.
- **AK2:** Gegeben ungültige Zugangsdaten, wenn ich mich anmelde, dann zeigt die App die Meldung „Benutzername oder Passwort falsch“ und speichert nichts.
- **AK3:** Gegeben Stud.IP ist nicht erreichbar, wenn ich mich anmelde, dann zeigt die App die Meldung „Stud.IP nicht erreichbar“ und speichert nichts.

### US-02 Zugangsdaten sicher speichern

Als Studierende:r möchte ich, dass meine Zugangsdaten sicher gespeichert werden, um mich nicht bei jedem Start neu anmelden zu müssen.

**Priorität:** Must. **Begründung:** Ohne gespeicherte Zugangsdaten ist der automatische Sync beim Start (US-05) nicht möglich.

**Akzeptanzkriterien:**
- **AK1:** Gegeben eine erfolgreiche Anmeldung, dann liegt das Passwort im Schlüsselbund des Betriebssystems (unter Windows: Anmeldeinformationsverwaltung).
- **AK2:** Gegeben eine erfolgreiche Anmeldung, dann steht das Passwort in keiner Datei, Datenbank oder Logdatei der App (siehe NFR-01).
- **AK3:** Gegeben gespeicherte Zugangsdaten, wenn ich die App neu starte, dann bin ich ohne erneute Eingabe angemeldet.

### US-03 Abmelden

Als Studierende:r möchte ich mich abmelden können, um meine gespeicherten Zugangsdaten vom Gerät zu entfernen.

**Priorität:** Should. **Begründung:** Wichtig auf geteilten Rechnern, für den Kernnutzen aber nicht nötig.

**Akzeptanzkriterien:**
- **AK1:** Gegeben ich bin angemeldet, wenn ich mich abmelde, dann ist der Eintrag im Schlüsselbund gelöscht.
- **AK2:** Gegeben ich habe mich abgemeldet, wenn ich die App neu starte, dann verlangt sie eine Anmeldung.
- **AK3:** Gegeben ich habe mich abgemeldet, dann bleiben die lokal gespeicherten Materialien erhalten.

---

## EP-02 Material-Synchronisation

### US-04 Erstsynchronisation

Als Studierende:r möchte ich beim ersten Start die Dateien aller Kurse des aktuellen Semesters herunterladen, um ohne Stud.IP lernen zu können.

**Priorität:** Must. **Begründung:** Erfüllt G-01.1 und schafft die Datengrundlage für EP-03 und die Suche in EP-04.

**Akzeptanzkriterien:**
- **AK1:** Gegeben eine gültige Anmeldung, wenn ich den ersten Sync starte, dann liegen alle lesbaren Dateien der unterstützten Typen aus allen Kursen des aktuellen Semesters lokal in der Struktur `<Kurs>/<Ordner>/<Datei>`.
- **AK2:** Gegeben ein Kurs enthält einen Abgabeordner (Ordnertyp `HomeworkFolder`), dann wird dieser Ordner übersprungen.
- **AK3:** Gegeben ein Kurs hat keinen Dateibereich, dann wird der Kurs ohne Fehlermeldung übersprungen.
- **AK4:** Gegeben eine Datei ist nicht herunterladbar oder größer als 50 MB, dann wird sie übersprungen und im Sync-Protokoll mit Grund aufgeführt.
- **AK5:** Gegeben ein Dateiname enthält Zeichen, die unter Windows unzulässig sind, dann wird die Datei unter einem bereinigten Namen gespeichert.

### US-05 Nur Änderungen nachladen

Als Studierende:r möchte ich, dass bei weiteren Starts nur neue oder geänderte Dateien geladen werden, um Zeit und Datenvolumen zu sparen.

**Priorität:** Must. **Begründung:** Erfüllt G-01.2. Ein vollständiger Download bei jedem Start wäre zu langsam (siehe NFR-05).

**Akzeptanzkriterien:**
- **AK1:** Gegeben auf Stud.IP hat sich seit dem letzten Sync nichts geändert, wenn ich die App starte, dann wird keine Datei heruntergeladen.
- **AK2:** Gegeben eine Datei ist seit dem letzten Sync neu hinzugekommen, wenn ich die App starte, dann wird genau diese Datei heruntergeladen.
- **AK3:** Gegeben bei einer Datei haben sich Änderungsdatum, Dateigröße oder die zugrunde liegende Datei geändert, wenn ich die App starte, dann wird genau diese Datei erneut heruntergeladen.

### US-06 Gelöschte und umbenannte Dateien nachziehen

Als Studierende:r möchte ich, dass in Stud.IP gelöschte oder umbenannte Dateien auch lokal nachgezogen werden, um nicht mit einem veralteten Stand zu lernen.

**Priorität:** Should. **Begründung:** Erhöht die Aktualität. Der Kernnutzen funktioniert aber auch, wenn veraltete Dateien vorerst liegen bleiben.

**Akzeptanzkriterien:**
- **AK1:** Gegeben eine Datei wurde in Stud.IP gelöscht, wenn der Sync läuft, dann wird sie lokal als „entfernt“ markiert und von der Suche nicht mehr gefunden.
- **AK2:** Gegeben eine Datei wurde in Stud.IP umbenannt, wenn der Sync läuft, dann wird sie lokal umbenannt, ohne sie erneut herunterzuladen.

---

## EP-03 Aufbereitung als Markdown

### US-07 Dateien in Markdown umwandeln

Als Studierende:r möchte ich, dass heruntergeladene Dateien automatisch in Markdown umgewandelt werden, damit die Suche ihren Inhalt finden kann.

**Priorität:** Must. **Begründung:** Erfüllt G-03.1. Ohne Textfassung kann die Suche keine Inhalte finden.

**Akzeptanzkriterien:**
- **AK1:** Gegeben eine neue oder geänderte Datei eines unterstützten Typs, wenn der Sync abgeschlossen ist, dann existiert dazu eine Markdown-Datei.
- **AK2:** Gegeben eine PDF- oder PPTX-Datei, dann enthält die Markdown-Datei Markierungen für Seiten- bzw. Foliengrenzen.
- **AK3:** Gegeben eine Datei hat sich seit der letzten Umwandlung nicht geändert, dann wird sie nicht erneut umgewandelt.
- **AK4:** Gegeben eine Datei enthält keinen auslesbaren Text (z. B. ein gescanntes PDF), dann wird sie als „nicht umwandelbar“ markiert, und die Umwandlung der übrigen Dateien läuft weiter.

---

## EP-04 Inhaltssuche

### US-08 Kurse zu Modulen zusammenfassen

Als Studierende:r möchte ich mehrere Kurse einem Modul zuordnen, damit Vorlesung und Labor eines Moduls gemeinsam durchsucht werden.

**Priorität:** Should. **Begründung:** In Stud.IP sind Vorlesung und Labor oft getrennte Kurse. Ohne Zuordnung funktioniert die Suche trotzdem, dann aber nur pro Kurs.

**Akzeptanzkriterien:**
- **AK1:** Gegeben keine Zuordnung, dann bildet jeder Kurs ein eigenes Modul.
- **AK2:** Gegeben ich ordne einem Modul mehrere Kurse zu, wenn ich in diesem Modul suche, dann werden die Materialien aller zugeordneten Kurse berücksichtigt.

### US-09 Inhalte durchsuchen

Als Studierende:r möchte ich die Inhalte meiner Materialien, Ankündigungen und Nachrichten nach Begriffen durchsuchen, um eine Stelle im Stoff oder in einer Übungsaufgabe schnell zu finden.

**Priorität:** Must. **Begründung:** Kernnutzen der App. Erfüllt G-03.2 und G-02.3, weil die Suche lokal läuft.

*Früher „Frage an den Modul-Tutor stellen“ mit einem Sprachmodell. Die KI ist am 10.11.2026 entfallen. Die Stelle der Antwort nimmt eine Trefferliste ein.*

**Akzeptanzkriterien:**
- **AK1:** Gegeben die Standardeinstellung, wenn ich einen Suchbegriff eingebe, dann durchsucht die App den lokalen Suchindex (Volltextsuche, ADR-06). Es gibt keine Verbindung zu einem anderen Dienst.
- **AK2:** Gegeben ich suche in der Modulansicht, dann durchsucht die App nur dieses Modul: seine Materialien, die Ankündigungen seiner Kurse (US-11 AK4) und die Nachrichten seiner Lehrenden (US-16). Es werden höchstens 20 Treffer angezeigt, der beste zuerst.
- **AK3:** Gegeben es gibt Treffer, dann nennt jeder Treffer seine Quelle: bei Dateien Dateiname und Seite bzw. Folie, bei Ankündigungen und Nachrichten Titel bzw. Betreff und Datum. Dazu zeigt er einen Ausschnitt von höchstens 300 Zeichen. Ein Klick auf eine Datei öffnet die lokale Kopie.
- **AK4:** Gegeben es gibt keine Treffer, dann zeigt die App „Keine Treffer in Dateien, Ankündigungen und Nachrichten“.
- **AK5:** Gegeben ich öffne die App, dann ist „Mein Tag“ geöffnet, und das Suchfeld steht oben.
- **AK6:** Gegeben ich bin in einer Modulansicht, dann sucht das Suchfeld in diesem Modul. Unter „Mein Tag“ sucht es in allen Modulen.
- **AK7:** Gegeben ich suche unter „Mein Tag“, dann durchsucht die App alle Module und die allgemeinen Nachrichten (US-16 AK7), und jede Quelle nennt ihr Modul. Zusätzlich erscheinen Dateien, deren Name den Suchbegriff enthält.

### US-10 Cloud-Sprachmodell nutzen

**Status:** entfallen (10.11.2026). Die App enthält keine KI-Funktionen mehr. Die Story ist nicht mehr gültig und nicht umgesetzt. Ihre Akzeptanzkriterien entfallen.

---

## EP-05 Neuigkeiten-Übersicht

### US-11 Änderungen seit dem letzten Sync anzeigen

Als Studierende:r möchte ich nach jedem Sync sehen, welche Dateien neu, geändert oder entfernt sind, um keine neuen Materialien zu verpassen.

**Priorität:** Should. **Begründung:** Erfüllt das optionale Ziel G-01.3 mit geringem Aufwand, da die Daten beim Sync ohnehin entstehen.

**Akzeptanzkriterien:**
- **AK1:** Gegeben der Sync hat in einem Modul Änderungen gefunden, dann zeigt die Chatliste bei diesem Modul ihre Anzahl (z. B. „2 NEU“).
- **AK2:** Gegeben ich öffne den Modul-Chat, dann listet der Bereich „Neuigkeiten“ in der rechten Seitenleiste jede Änderung mit Dateiname, Ordner, Änderungsdatum und Art der Änderung (neu, geändert, entfernt), die neueste zuerst.
- **AK3:** Gegeben der Sync hat in einem Modul keine Änderungen gefunden, dann zeigt der Bereich „Neuigkeiten“ „Nichts Neues“.
- **AK4:** Gegeben ein Kurs des Moduls hat seit dem letzten Sync eine neue Ankündigung, dann erscheint sie im Bereich „Neuigkeiten“ mit Titel und Datum und zählt in der Chatliste mit. Ihr Text lässt sich aufklappen.
- **AK5:** Gegeben ich markiere einen Eintrag in „Neuigkeiten“ als gelesen oder wähle „Alle als gelesen markieren“, dann ist er nicht mehr hervorgehoben und zählt nicht mehr in der Chatliste. In Stud.IP ändert sich dadurch nichts.
- **AK6:** Gegeben ich wähle „Alle als gelesen markieren“, dann fragt die App vorher nach und nennt die Zahl der betroffenen ungelesenen Einträge und den Bereich (alle Module, ein Modul oder „Allgemein“). Bei „Abbrechen“ ändert sich nichts. Gibt es keine ungelesenen Einträge, ist der Knopf deaktiviert. _(ergänzt am 03.12.2026, Issue #27)_

---

## EP-08 Fristenübersicht

### US-12 Anstehende Fristen sehen

Als Studierende:r möchte ich die anstehenden Abgabefristen meiner Module sehen, um keine Abgabe zu verpassen.

**Priorität:** Must (seit 26.11.2026; vorher Should). **Begründung:** Der Fristen-Tracker ist eine der drei namensgebenden Zusatzfunktionen von studip-plus. Als Quelle in Stud.IP dienen Abgabetermine der Kurse (siehe offener Punkt, ADR-11); alle übrigen Fristen trägt US-14.

**Akzeptanzkriterien:**
- **AK1:** Gegeben ein Modul hat anstehende Fristen, dann zeigt die Chatliste bei diesem Modul die verbleibenden Kalendertage bis zur nächsten Frist (z. B. „T−4“). Eine Frist am nächsten Tag hat 1 verbleibenden Tag.
- **AK2:** Gegeben ich öffne den Modul-Chat, dann listet der Bereich „Fristen“ in der rechten Seitenleiste alle anstehenden Fristen des Moduls mit Titel, Fälligkeitsdatum (mit Uhrzeit, falls bekannt), Herkunft („aus Stud.IP“ oder „selbst eingetragen“) und verbleibenden Kalendertagen, aufsteigend nach Fälligkeit sortiert.
- **AK3:** Gegeben ich öffne „Mein Tag“, dann zeigt die Übersicht die anstehenden Fristen aller Module, jeweils mit verbleibenden Tagen und einem Kästchen zum Abhaken.
- **AK4:** Gegeben eine Frist ist in höchstens 4 Tagen fällig, dann werden ihre verbleibenden Tage in der Signalfarbe dargestellt.
- **AK5:** Gegeben ich hake eine Frist als erledigt ab, dann erscheint sie nicht mehr in Navigation, Seitenleiste und Übersicht.
- **AK6:** Gegeben eine Frist ist abgelaufen, dann erscheint sie dort ebenfalls nicht mehr.
- **AK7:** Gegeben ein Modul hat keine anstehenden Fristen, dann zeigt der Bereich „Fristen“ „Keine anstehenden Fristen“.
- **AK8:** Gegeben ich habe eine Frist abgehakt, dann kann ich das direkt danach mit „Rückgängig“ zurücknehmen. Auf der Seite „Fristen“ kann ich die erledigten Fristen einblenden, die noch nicht abgelaufen sind, und jede mit „Wiederherstellen“ zurückholen; sie erscheint dann wieder als anstehend. _(ergänzt am 03.12.2026, Issue #25)_

**Offener Punkt (entschieden am 30.11.2026):** Die Stud.IP-JSON:API liefert keine eigenen Abgabefristen. Als Quelle „aus Stud.IP“ dienen Kurstermine, deren Titel oder Art eine Abgabe nennt, z. B. „Abgabe Übungsblatt 5“ ([ADR-11](../architecture/adr/ADR-11-fristenquelle.md)). Alle übrigen Abgaben tragen Studierende selbst ein (US-14). Ob Lehrende der HS Flensburg Abgaben so eintragen, ist mit echten Kursen noch zu prüfen.

### US-14 Frist selbst eintragen

Als Studierende:r möchte ich eigene Fristen eintragen, bearbeiten und löschen, um auch Abgaben im Blick zu behalten, die nicht in Stud.IP stehen.

**Priorität:** Must (seit 26.11.2026; vorher Should). **Begründung:** Erfüllt zusammen mit US-12 das Ziel G-04.1 und ist Teil des Fristen-Trackers. Liefert Stud.IP keine Abgabefristen über die API, ist diese Story die einzige Quelle für die Fristenübersicht.

**Akzeptanzkriterien:**
- **AK1:** Gegeben ich wähle im Bereich „Fristen“ eines Modul-Chats „Frist eintragen“ und gebe Titel und Datum ein, wenn ich „Frist speichern“ wähle, dann erscheint die Frist bei diesem Modul mit der Herkunft „selbst eingetragen“.
- **AK2:** Gegeben ich gebe keine Uhrzeit ein, dann ist die Frist am Ende des Tages (23:59) fällig und wird ohne Uhrzeit angezeigt.
- **AK3:** Gegeben Titel oder Datum fehlen, wenn ich speichere, dann zeigt die App am betroffenen Feld „Pflichtfeld“ und speichert nicht.
- **AK4:** Gegeben das Datum liegt in der Vergangenheit, wenn ich speichere, dann zeigt die App „Das Datum liegt in der Vergangenheit“ und speichert nicht.
- **AK5:** Gegeben eine selbst eingetragene Frist, dann kann ich Titel, Modul, Datum und Uhrzeit ändern und die Frist löschen.
- **AK6:** Gegeben eine Frist stammt aus Stud.IP, dann kann ich sie nur abhaken, nicht ändern oder löschen.
- **AK7:** Gegeben ich habe eigene Fristen eingetragen, wenn ich die App neu starte, dann sind sie weiterhin vorhanden. Sie werden nur lokal gespeichert und nicht an Stud.IP übertragen.

---

## EP-09 Tagesübersicht

### US-13 Heutige Veranstaltungen sehen

Als Studierende:r möchte ich beim Öffnen der App sehen, welche Veranstaltungen ich heute habe, um meinen Tag ohne Umweg über Stud.IP planen zu können.

**Priorität:** Should. **Begründung:** Erfüllt G-04.2 (Teil des optionalen Ziels G-04). Die Daten stellt Stud.IP über die API bereit, der Aufwand ist daher gering. Der Kernnutzen funktioniert aber auch ohne.

**Akzeptanzkriterien:**
- **AK1:** Gegeben ich habe heute Veranstaltungen in Kursen des aktuellen Semesters, wenn ich den Chat „Mein Tag“ öffne, dann zeigt der Bereich „Heute“ in der rechten Seitenleiste sie auf einer Zeitleiste nach Uhrzeit. Die Zeitleiste reicht mindestens von 08:00 bis 18:00 und wächst mit, wenn Termine außerhalb liegen.
- **AK2:** Gegeben eine Veranstaltung, dann zeigt die App Beginn und Ende, Veranstaltungsname, Art (z. B. Vorlesung oder Labor), Gruppe und Raum. Gruppe und Raum erscheinen nur, wenn sie in Stud.IP hinterlegt sind.
- **AK3:** Gegeben eine Veranstaltung läuft gerade, dann ist sie mit „läuft“ markiert, und eine Linie auf der Zeitleiste zeigt die aktuelle Uhrzeit.
- **AK4:** Gegeben eine Veranstaltung ist heute schon vorbei, dann wird sie abgeschwächt dargestellt.
- **AK5:** Gegeben ein Termin ist in Stud.IP als ausgefallen markiert, dann zeigt die App ihn mit dem Hinweis „fällt aus“.
- **AK6:** Gegeben ich habe heute keine Veranstaltungen, dann zeigt der Bereich „Heute“ „Heute keine Veranstaltungen“.
- **AK7:** Gegeben ich habe heute Veranstaltungen, dann zeigt die Chatliste beim Chat „Mein Tag“ ihre Anzahl (z. B. „3 TERMINE“).

**Offener Punkt:** Der Stud.IP-Client liest `GET /courses/{id}/events` und nimmt für Beginn, Ende, Art, Raum, Gruppe und „fällt aus“ jeweils das erste vorhandene von mehreren möglichen Feldern (z. B. `start`/`begin`, `location`/`room`, `is-cancelled`/`cancelled`). Gegen das echte Stud.IP der HS Flensburg ist das noch nicht geprüft (Testbericht, offene Punkte).

### US-15 Tagesbriefing im Chat „Mein Tag“ lesen

**Status:** entfallen (10.11.2026). Das Briefing brauchte ein Sprachmodell, und die App enthält keine KI-Funktionen mehr. Die Daten, die es zusammenfassen sollte, zeigt „Mein Tag“ weiterhin einzeln (US-13, US-11, US-12).

---

## EP-10 Nachrichten beim Modul

### US-16 Stud.IP-Nachrichten beim Modul sehen

Als Studierende:r möchte ich die Stud.IP-Nachrichten meiner Lehrenden beim passenden Modul sehen, um Hinweise zu einem Modul nicht im Posteingang zu übersehen.

**Priorität:** Should. **Begründung:** Erfüllt das optionale Ziel G-05. Lehrende schicken modulbezogene Hinweise fast immer als Stud.IP-Nachricht. Der Kernnutzen funktioniert aber auch ohne.

**Akzeptanzkriterien:**
- **AK1:** Gegeben ein Sync ist abgeschlossen, dann hat die App die Nachrichten des aktuellen Semesters aus dem Stud.IP-Posteingang geladen.
- **AK2:** Gegeben der Absender einer Nachricht ist Lehrende:r in einem Kurs eines Moduls, dann erscheint die Nachricht im Modul-Chat im Bereich „E-Mail“ der rechten Seitenleiste, die neueste zuerst.
- **AK3:** Gegeben der Absender lehrt in mehreren Modulen, dann erscheint die Nachricht bei jedem dieser Module.
- **AK4:** Gegeben eine Nachricht ist ungelesen, dann ist sie markiert, und die Chatliste zeigt die Zahl der ungelesenen Nachrichten pro Modul (z. B. „1 MAIL“).
- **AK5:** Gegeben ich öffne eine Nachricht, dann ist sie in der App als gelesen markiert. In Stud.IP ändert sich dadurch nichts.
- **AK6:** Gegeben eine Nachricht, dann verlässt ihr Text das Gerät nicht (siehe NFR-03). Die lokale Suche durchsucht den Nachrichtentext mit (US-09 AK2).
- **AK7:** Gegeben der Absender lehrt in keinem Modul (z. B. die Studiengangskoordination), dann erscheint die Nachricht im Chat „Mein Tag“ im Bereich „Allgemein“ der rechten Seitenleiste, und die Chatliste zeigt bei „Mein Tag“ die Zahl ihrer ungelesenen Nachrichten.

---

## EP-11 Dateien im Modul

### US-17 Dateien als Ordnerstruktur durchsuchen

Als Studierende:r möchte ich die Dateien eines Moduls in ihrer Ordnerstruktur sehen und durchsuchen, um eine bestimmte Unterlage schnell zu finden.

**Priorität:** Should. **Begründung:** Erfüllt G-06 teilweise. Die Daten liegen nach dem Sync ohnehin vor, der Aufwand ist gering.

**Akzeptanzkriterien:**
- **AK1:** Gegeben ich öffne den Modul-Chat, dann zeigt der Bereich „Dateien“ die Ordner der Kurse des Moduls wie in Stud.IP als aufklappbaren Baum, mit der Anzahl der Dateien je Ordner.
- **AK2:** Gegeben eine Datei im Baum, dann zeigt sie ihren Status: als Text aufbereitet, neu oder nicht lesbar.
- **AK3:** Gegeben ich gebe einen Suchbegriff ein, dann zeigt der Baum nur noch Dateien, deren Name den Begriff enthält, ohne Unterscheidung von Groß- und Kleinschreibung, zusammen mit ihren Ordnern.
- **AK4:** Gegeben ich wähle eine Datei, dann öffnet sich ihre lokale Kopie mit dem Standardprogramm des Betriebssystems.
- **AK5:** Gegeben ich wähle „Ordner öffnen“, dann öffnet sich der lokale Ordner des Moduls im Dateimanager.

### US-18 Eigene Dateien im Arbeitsbereich ablegen

**Status:** entfallen (10.11.2026). Der Arbeitsbereich diente dazu, dass der Tutor eigene Dateien mitliest. Ohne Tutor entfällt der Zweck. Der Code für den Arbeitsbereich war im MVP nicht enthalten.

### US-19 Eigenen Agenten anlegen

**Status:** entfallen (10.11.2026). Agenten sind eine KI-Funktion und gehören nicht mehr zur App (siehe ADR-07).
