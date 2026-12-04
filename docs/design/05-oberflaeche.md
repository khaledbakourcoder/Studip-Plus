# Oberfläche

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: Der Tutor-Chat ist durch eine Suche im Modul ersetzt. Alle Hinweise auf Sprachmodell, Ollama, Tagesbriefing, Arbeitsbereich und Agenten sind entfernt.
>
> Geändert am 30.11.2026: Gestaltung „Modern hell“ (Modulfarben, Symbole, weiche Flächen) ersetzt die Farben von „Arbeitsplatz hell“; Aufbau unverändert.
>
> Geändert am 30.11.2026: Umgesetzt in Next.js/React (`src/app/`). Der Fristen-Tracker ist jetzt Teil des MVP: Kurzinfo „T−n“ in der Navigation, Karte auf „Mein Tag“, Reiter „Fristen“ in der Modulansicht und eine eigene Seite „Fristen“. Maßgeblich ist die Umsetzung unter `src/app/`.

## Entscheidung

Umgesetzt ist die Variante **„Arbeitsplatz hell“**. Links steht die Navigation, rechts der Inhalt. Die Startansicht „Mein Tag“ ist eine Übersicht. Jedes Modul hat eine eigene Ansicht mit einer Suche in den Inhalten des Moduls und einer Seitenleiste. Die Oberfläche ist Desktop-first; unter 1100 px Breite rutscht die Seitenleiste unter die Suche und die Karten stehen untereinander.

## Aufbau

| Bereich | Datei | Inhalt | Anforderungen |
|---|---|---|---|
| Navigation (links, 264 px) | `_komponenten/rahmen.tsx` | „Mein Tag“ mit Zahl der heutigen Termine („3 TERMINE“) und ungelesenen allgemeinen Nachrichten („1 MAIL“); „Fristen“ mit Zahl der anstehenden Fristen; „Neuigkeiten“ mit Zahl der ungelesenen Einträge („3 NEU“); „Dateien“; darunter „Module“ mit Kürzel und je Modul den Kurzinfos „T−n“ (Tage bis zur nächsten Frist, ab 4 Tagen in Signalfarbe), „n MAIL“ und „n NEU“. Unten Stand des letzten Syncs, Fortschritt, „Jetzt synchronisieren“ und „Abmelden“. | US-04, US-05, US-11 AK1, US-12 AK1/AK4, US-13 AK7, US-16 AK4/AK7, US-03 |
| „Mein Tag“ (Startansicht `/`) | `page.tsx` | Suchfeld über alle Module (Dateinamen und Inhalte); fünf Kennzahlen „Termine heute“, „Anstehende Fristen“, „Neue Dateien“, „Ankündigungen“, „Nachrichten“, jede führt gefiltert weiter; Karte „Heute“ als Zeitleiste; Karte „Fristen“ mit Kästchen zum Abhaken und „+ Frist eintragen“; Karte „Neu in deinen Modulen“; Karte „Allgemeine Nachrichten“; Karte „Module“ mit nächstem Termin, nächster Frist und Zahl der neuen Einträge | US-09 AK5/AK7, US-11, US-12 AK3, US-13, US-16 AK7 |
| Modulansicht (`/modul/[id]`) | `modul/[id]/page.tsx` | Kopf mit Veranstaltungsnummer, Lehrenden, Tutorium, Semester, Zahl der Dateien und nächstem Termin; Suchfeld nur für dieses Modul mit Trefferliste (Quelle und Ausschnitt ≤ 300 Zeichen; Datei per Klick öffnen; ohne Treffer „Keine Treffer in Dateien, Ankündigungen und Nachrichten“) | US-09 AK2–AK4, AK6 |
| Seitenleiste der Modulansicht (360 px) | `modul/[id]/page.tsx` | Reiter **Aktuell** (Nachrichten, Ankündigungen, neue Dateien, ungelesene zuerst, „Alle als gelesen markieren“ (mit Rückfrage, die Zahl und Bereich nennt; ohne Ungelesenes deaktiviert), Texte aufklappbar), **Fristen** (aufsteigend, mit Herkunft, Tagen, Abhaken; eigene Fristen ändern/löschen; „+ Frist eintragen“), **Dateien** (Ordnerbaum mit Filter, Status je Datei, „Ordner öffnen“) | US-11 AK2–AK5, US-12 AK2/AK7, US-14, US-16 AK2/AK5, US-17 |
| „Fristen“ (`/fristen`) | `fristen/page.tsx` | alle anstehenden Fristen aller Module, Formular mit Modulauswahl; darunter „Erledigte anzeigen (n)“ mit den abgehakten, noch nicht abgelaufenen Fristen und je „Wiederherstellen“. In jeder Fristenliste erscheint nach dem Abhaken „„Titel“ abgehakt · Rückgängig“, bis die nächste Frist abgehakt wird oder 10 Sekunden vergehen. | US-12 AK3, AK8, US-14 |
| „Neuigkeiten“ (`/neuigkeiten`) | `neuigkeiten/page.tsx` | Filter „Alle“, „Nachrichten“, „Ankündigungen“, „Dateien“ als Umschalter; Auswahl des Moduls einschließlich „Allgemein (ohne Modul)“; „Nur ungelesene“; „Alle als gelesen markieren“ (mit Rückfrage, die Zahl und Bereich nennt; ohne Ungelesenes deaktiviert); Umschalter „Nach Modul“ (Standard) / „Nach Zeit“. Nach Modul: je Modul ein aufklappbarer Block mit Kürzel-Kachel, Zahl der neuen Einträge, Gesamtzahl und Datum des jüngsten Eintrags; Module mit dem jüngsten Eintrag zuerst, „Allgemein“ am Ende; offen sind nur Module mit Ungelesenem. Nach Zeit: Zwischenüberschriften „Heute“, „Gestern“, „Diese Woche“, „Älter“. Jeder Eintrag: Symbol der Art in der Modulfarbe, Titel (aufklappbar), darunter nur was der Titel nicht sagt (E-Mail: Absender; Datei: Größe und Ordner; dazu das Modul), rechts das Datum kurz („26.11.“, heute die Uhrzeit) und „gelesen“. | US-11, US-16 |
| „Dateien“ (`/dateien`) | `dateien/page.tsx` | links die Module als Liste mit Kürzel-Kachel (unter 1100 px eine Auswahlliste), rechts der Ordnerbaum des gewählten Moduls. Jede Datei zeigt eine Typ-Kachel (PDF, PPTX …), Größe und Datum; ein Status erscheint nur, wenn er etwas sagt („neu“, „geändert“, „kein Text“, „nicht übernommen“, voller Grund im Tooltip). In der schmalen Seitenleiste der Modulansicht entfallen Größe und Datum. | US-07, US-17 |
| Anmeldung (erster Start) | `_komponenten/anmeldung.tsx` | Karte mit Benutzername und Passwort, Hinweis auf den Schlüsselbund, Fehlermeldung „Benutzername oder Passwort falsch“ bzw. „Stud.IP nicht erreichbar“, „Pflichtfeld“ am leeren Feld; im Demo-Modus Hinweis auf den Demo-Zugang. Nach der Anmeldung startet der erste Sync von selbst. | US-01, US-02, NFR-07 |

„Gelesen“ und „erledigt“ gelten nur in der App. „Mein Tag“, „Neuigkeiten“ und „Fristen“ sagen das ausdrücklich (US-11 AK5, US-14 AK7, US-16 AK5).

## Gemeinsame Komponenten

| Komponente | Datei | Zweck |
|---|---|---|
| `Rahmen`, `useApi`, `useModule` | `_komponenten/rahmen.tsx` | Anmeldestatus, Navigation, Sync-Fortschritt; lädt Daten neu, sobald eine Aktion `allesAktualisieren()` meldet |
| `Suche` | `_komponenten/suche.tsx` | Suchfeld und Trefferliste, hebt Suchbegriffe hervor |
| `NeuigkeitenListe` | `_komponenten/neuigkeiten-liste.tsx` | Einträge mit Ungelesen-Punkt, Aufklappen markiert als gelesen |
| `FristenListe`, `FristFormular` | `_komponenten/fristen.tsx` | Fristen mit Abhaken, Ändern, Löschen; Formular mit Fehlermeldungen am Feld |
| `DateiBaum` | `_komponenten/datei-baum.tsx` | aufklappbarer Ordnerbaum mit Filter und Status |
| `Zeitleiste` | `_komponenten/zeitleiste.tsx` | Termine des Tages 08:00 bis 18:00 (wächst mit), Linie für die aktuelle Uhrzeit, „läuft“, „fällt aus“, vergangene abgeschwächt |

## Gestaltung

| Element | Festlegung |
|---|---|
| Leitidee | „Modern hell“: helle Flächen, weiche Rundungen, Symbole in der Navigation; jedes Modul hat eine feste Farbe (aus dem Namen berechnet), die an der Kürzel-Kachel und an seinen Terminen in der Zeitleiste erscheint |
| Grund | `#F4F6F8`, Navigation, Inhalt und Karten weiß `#FFFFFF` mit Rand `#E3E8EC`, 14 px Rundung und leichtem Schatten |
| Text | `#111827`, Nebentext `#5B6472` (Kontrast auf Weiß etwa 6:1) |
| Akzent | Petrol `#0F6B78` für die aktive Ansicht, Links, Ungelesen-Punkt, Hauptknöpfe und Sync-Fortschritt |
| Signal | gelbe Pille `#FDE68A` mit Schrift `#713F12` für Fristen in höchstens 4 Tagen (US-12 AK4) und „fällt aus“; Rot `#E11D48` für die Jetzt-Linie; `#B42318` für Fehlermeldungen |
| Schrift | Segoe UI Variable (Display für Überschriften und Zahlen, Text für Fließtext), Ziffern in Tabellenbreite. Die App lädt keine Schriften aus dem Internet (NFR-03). |
| „Mein Tag“ | Datum als Überschrift; die fünf Kennzahlen als eine Leiste, Werte 0 abgeschwächt; sich überschneidende Termine stehen in der Zeitleiste nebeneinander |
| Bedienbarkeit | Einträge der Navigation mindestens 44 px hoch, übrige Knöpfe 40 px; sichtbarer Fokusrahmen; echte Buttons, Links und beschriftete Formularfelder; Sync-Fortschritt und Suchergebnisse werden über `aria-live` angesagt; Reiter mit `role="tab"`; Fehlermeldungen am Feld mit `aria-invalid` |

## Später (nach v1.0)

| Erweiterung | Ort in der Oberfläche | Anforderungen |
|---|---|---|
| Kurse zu Modulen zusammenfassen | Einstellungen je Modul | US-08 AK2 |
| Dunkles Farbschema | Umschalter im Fuß der Navigation | – |

## Verworfene Alternativen

| Variante | Warum verworfen |
|---|---|
| „Chat-Futuristisch“ (dunkel, drei Spalten, „Mein Tag“ als Chat) | „Mein Tag“ als Chat brauchte das Tagesbriefing (US-15) als erste Nachricht. Das Briefing ist entfallen, der Chat wäre beim Start leer. Die rechte Seitenleiste mit bis zu sieben Bereichen war zu voll. |
| Reiner Chat (alles nur über Fragen) | Der MVP besteht zum großen Teil aus Anzeigen (US-11, US-12, US-13, US-16, US-17). Jede Frist und jede neue Datei erst erfragen zu müssen wäre langsam. Der Chat selbst ist mit der KI entfallen. |
| Suche als eigene Seite | Die Suche wäre nur eine von vielen Seiten. In „Arbeitsplatz hell“ steht das Suchfeld oben auf „Mein Tag“ und in jedem Modul. |
| Mobile Ansicht | Desktop-first: Die App läuft lokal auf dem Rechner der Studierenden. |
| Personalisiertes Dashboard nach Onboarding (EP-07) | Won't in v1.0, siehe [03-epics.md](../requirements/03-epics.md). |
