# Use Cases

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Angelegt am 30.11.2026. Die Use Cases fassen die User Stories aus [04-user-stories.md](04-user-stories.md) zu Anwendungsfällen zusammen (Kursbuch Kapitel 2.6, Use-Case-Diagramm und Vorlage). Die Sequenzdiagramme in [02-sequenzdiagramme.md](../design/02-sequenzdiagramme.md) verfeinern UC-02, UC-03 und UC-04.

## Use-Case-Diagramm

```mermaid
flowchart LR
    S(["«Akteur» Studierende:r"])
    ST(["«System» Stud.IP"])
    KC(["«System» Schlüsselbund"])

    subgraph SYS["System studip-plus"]
        UC01(["UC-01 Anmelden"])
        UC02(["UC-02 Synchronisieren"])
        UC03(["UC-03 Inhalte durchsuchen"])
        UC04(["UC-04 Frist eintragen"])
        UC05(["UC-05 Fristen verfolgen und abhaken"])
        UC06(["UC-06 Tag überblicken"])
        UC07(["UC-07 Neuigkeiten lesen"])
        UC08(["UC-08 Dateien durchsuchen und öffnen"])
        UC09(["UC-09 Abmelden"])
    end

    S --- UC01 & UC02 & UC03 & UC04 & UC05 & UC06 & UC07 & UC08 & UC09
    UC01 --- ST
    UC01 --- KC
    UC02 --- ST
    UC09 --- KC
    UC01 -. "«include»" .-> UC02
    UC06 -. "«include»" .-> UC05
    UC06 -. "«extend» Suchfeld" .-> UC03
```

Lesart: Linien verbinden Akteure mit Use Cases. „«include»“: UC-01 schließt den ersten Sync ein (NFR-07). „«extend»“: die Suche erweitert „Tag überblicken“ über das Suchfeld oben.

## Übersicht

| ID | Use Case | Akteure | User Stories | Priorität |
|---|---|---|---|---|
| UC-01 | Anmelden | Studierende:r, Stud.IP, Schlüsselbund | US-01, US-02 | Must |
| UC-02 | Synchronisieren | Studierende:r, Stud.IP | US-04, US-05, US-06, US-07, US-16 AK1 | Must |
| UC-03 | Inhalte durchsuchen | Studierende:r | US-08 AK1, US-09 | Must |
| UC-04 | Frist eintragen | Studierende:r | US-14 | Must |
| UC-05 | Fristen verfolgen und abhaken | Studierende:r | US-12, US-14 AK5/AK6 | Must |
| UC-06 | Tag überblicken („Mein Tag“) | Studierende:r | US-13, US-12 AK3, US-16 AK7 | Should |
| UC-07 | Neuigkeiten lesen | Studierende:r | US-11, US-16 | Should |
| UC-08 | Dateien durchsuchen und öffnen | Studierende:r | US-17 | Should |
| UC-09 | Abmelden | Studierende:r, Schlüsselbund | US-03 | Should |

## Vorlagen

### UC-01 Anmelden

| Feld | Inhalt |
|---|---|
| **Ziel** | Die App mit dem eigenen Stud.IP-Konto verbinden. |
| **Akteure** | Studierende:r (primär), Stud.IP, Schlüsselbund |
| **Vorbedingung** | Die App ist gestartet; es sind keine Zugangsdaten gespeichert. |
| **Auslöser** | Erster Start der App. |
| **Hauptszenario** | 1. Die App zeigt die Anmeldung. 2. Studierende:r gibt Benutzername und Passwort ein und wählt „Anmelden“. 3. Die App fragt bei Stud.IP das Konto ab. 4. Die App speichert das Passwort im Schlüsselbund und den Benutzernamen in der Datenbank. 5. Die App zeigt „Mein Tag“ mit dem Namen und startet UC-02. |
| **Alternativen** | 3a. Stud.IP lehnt ab: „Benutzername oder Passwort falsch“, nichts wird gespeichert (US-01 AK2). 3b. Stud.IP nicht erreichbar: „Stud.IP nicht erreichbar“, nichts wird gespeichert (AK3). 2a. Feld leer: „Pflichtfeld“ am Feld. |
| **Nachbedingung** | Passwort nur im Schlüsselbund (NFR-01); beim nächsten Start keine Eingabe nötig (US-02 AK3). |
| **Nichtfunktional** | NFR-01, NFR-07 (höchstens 3 Schritte bis zum ersten Sync) |

### UC-02 Synchronisieren

| Feld | Inhalt |
|---|---|
| **Ziel** | Lokalen Stand mit Stud.IP abgleichen. |
| **Akteure** | Studierende:r (primär), Stud.IP |
| **Vorbedingung** | Angemeldet (UC-01). |
| **Auslöser** | Ende von UC-01 oder „Jetzt synchronisieren“. |
| **Hauptszenario** | 1. Die App ermittelt das aktuelle Semester und dessen Kurse. 2. Je Kurs lädt sie Lehrende, Ordner (ohne Abgabeordner), Dateien, Termine und Ankündigungen. 3. Neue oder geänderte Dateien lädt sie herunter, wandelt sie in Markdown mit Seitenmarken um und indiziert sie. 4. Aus Abgabeterminen leitet sie Fristen ab. 5. Sie lädt die Nachrichten des Semesters und ordnet sie über die Lehrenden den Modulen zu. 6. Navigation und Ansichten zeigen die Änderungen. |
| **Alternativen** | 3a. Datei zu groß, nicht unterstützt oder nicht ladbar: übersprungen mit Grund (US-04 AK4). 3b. Kein Text (Scan): „nicht lesbar“ (US-07 AK4). 3c. Unverändert: kein Download (US-05 AK1). 3d. Umbenannt: lokal umbenannt (US-06 AK2). 2a. Bereich nicht lesbar (HTTP 403): Hinweis, die übrigen laufen weiter. *. Verbindung bricht ab: Sync „abgebrochen“, Geladenes bleibt (NFR-06). |
| **Nachbedingung** | Lokaler Stand konsistent; Sync-Lauf protokolliert. |
| **Nichtfunktional** | NFR-05, NFR-06, NFR-08 |

### UC-03 Inhalte durchsuchen

| Feld | Inhalt |
|---|---|
| **Ziel** | Eine Stelle im Material, in einer Ankündigung oder Nachricht finden. |
| **Akteure** | Studierende:r |
| **Vorbedingung** | Mindestens ein Sync ist gelaufen. |
| **Auslöser** | Suchbegriff im Suchfeld von „Mein Tag“ oder einer Modulansicht. |
| **Hauptszenario** | 1. Studierende:r gibt Begriffe ein und bestätigt. 2. Die App durchsucht den lokalen Index (im Modul nur dieses Modul, unter „Mein Tag“ alle Module und allgemeine Nachrichten). 3. Sie zeigt höchstens 20 Treffer, den besten zuerst, je mit Quelle und Ausschnitt; unter „Mein Tag“ zusätzlich Dateien mit passendem Namen. 4. Ein Klick auf eine Datei öffnet die lokale Kopie. |
| **Alternativen** | 3a. Keine Treffer: „Keine Treffer in Dateien, Ankündigungen und Nachrichten“. |
| **Nachbedingung** | Keine Verbindung zu anderen Hosts (NFR-02, NFR-03). |
| **Nichtfunktional** | NFR-02, NFR-03, NFR-04 |

### UC-04 Frist eintragen

| Feld | Inhalt |
|---|---|
| **Ziel** | Eine Abgabe festhalten, die nicht in Stud.IP steht. |
| **Akteure** | Studierende:r |
| **Vorbedingung** | Es gibt mindestens ein Modul. |
| **Auslöser** | „+ Frist eintragen“ im Reiter „Fristen“, auf „Mein Tag“ oder der Seite „Fristen“. |
| **Hauptszenario** | 1. Die App zeigt ein Formular mit Titel, Modul (außer im Modul selbst), Datum und optional Uhrzeit. 2. Studierende:r füllt es aus und wählt „Frist speichern“. 3. Die App prüft die Eingaben und speichert die Frist lokal mit Herkunft „selbst eingetragen“. 4. Die Frist erscheint im Modul, auf „Mein Tag“ und als „T−n“ in der Navigation. |
| **Alternativen** | 3a. Titel oder Datum fehlt: „Pflichtfeld“ am Feld, nichts gespeichert (US-14 AK3). 3b. Datum in der Vergangenheit: „Das Datum liegt in der Vergangenheit“ (AK4). 2a. Keine Uhrzeit: fällig 23:59 (AK2). |
| **Nachbedingung** | Frist bleibt nach Neustart erhalten und geht nicht an Stud.IP (AK7). |

### UC-05 Fristen verfolgen und abhaken

| Feld | Inhalt |
|---|---|
| **Ziel** | Keine Abgabe verpassen. |
| **Akteure** | Studierende:r |
| **Hauptszenario** | 1. Die App zeigt anstehende Fristen aufsteigend nach Fälligkeit mit Titel, Datum, Herkunft und verbleibenden Kalendertagen; höchstens 4 Tage in Signalfarbe. 2. Studierende:r hakt eine Frist ab. 3. Sie verschwindet aus Navigation, Seitenleiste und Übersicht. |
| **Alternativen** | 2a. Eigene Frist: ändern (Titel, Modul, Datum, Uhrzeit) oder löschen (US-14 AK5). 2b. Frist aus Stud.IP: nur abhaken (AK6). 1a. Keine Fristen: „Keine anstehenden Fristen“. 1b. Abgelaufene Fristen erscheinen nicht (US-12 AK6). |

### UC-06 bis UC-09 (Kurzform)

| UC | Hauptszenario | Alternativen |
|---|---|---|
| UC-06 Tag überblicken | „Mein Tag“ zeigt Kennzahlen, die Zeitleiste „Heute“ (läuft, fällt aus, vorbei), Fristen, Neues, allgemeine Nachrichten und Module. | keine Termine: „Heute keine Veranstaltungen“ (US-13 AK6) |
| UC-07 Neuigkeiten lesen | Liste nach „Heute“, „Gestern“, „Diese Woche“, „Älter“; Filter nach Typ, Modul, „Allgemein“, ungelesen; Öffnen markiert als gelesen. | „Alle als gelesen markieren“; nichts da: „Nichts Neues“ |
| UC-08 Dateien durchsuchen | Ordnerbaum je Modul mit Anzahl und Status; Filter nach Namen; Datei öffnen; „Ordner öffnen“. | keine lokale Kopie: Meldung statt Öffnen |
| UC-09 Abmelden | Eintrag im Schlüsselbund wird gelöscht; lokale Daten bleiben; nächster Start verlangt Anmeldung. | – |
