# Oberfläche


> **Überholt (26.11.2026):** Stack-Wechsel auf Next.js/TypeScript (ADR-09). Inhaltlich noch gültig, Technik-Bezüge (Python-Pakete, Dateinamen) sind zu überarbeiten.
> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.

> Geändert am 10.11.2026: Der Tutor-Chat ist durch eine Suche im Modul ersetzt. Alle Hinweise auf Sprachmodell, Ollama, Tagesbriefing, Arbeitsbereich und Agenten sind entfernt. Maßgeblich ist die Umsetzung in `src/studip_tutor/praesentation/`.

## Entscheidung

Umgesetzt wird die Variante **„Arbeitsplatz hell“**. Links steht die Navigation, rechts der Inhalt. Die Startansicht „Mein Tag“ ist eine Übersicht. Jedes Modul hat eine eigene Ansicht mit einer Suche in den Inhalten des Moduls. Die Oberfläche ist Desktop-first. Ab 1100 px Fensterbreite zeigt die Modulansicht zusätzlich eine Seitenleiste.

Der Stand dieser Beschreibung ist die Umsetzung in `src/studip_tutor/praesentation/` (MVP, siehe [06-mvp.md](../requirements/06-mvp.md)). Bildschirmfotos der Ansichten gehören nach `docs/design/bilder/`. Sie fehlen noch.

## Aufbau

| Bereich | Inhalt | Anforderungen |
|---|---|---|
| Navigation (links, 264 px) | „Mein Tag“, „Dateien“, „Neuigkeiten“ mit Zahl der ungelesenen Einträge; darunter „Module“ mit Kürzel und Kurzinfo je Modul („1 neu“ oder „nichts Neues“); Fortschritt des Syncs; unten Stand des letzten Syncs und Knopf „Jetzt synchronisieren“ | US-04, US-05, US-11, US-16 |
| „Mein Tag“ (Startansicht) | Suchfeld über alle Module: findet Dateien nach Namen und zeigt Treffer aus den Inhalten mit Quelle; vier Kennzahlen „Termine heute“, „Neue Dateien“, „Ankündigungen“, „Nachrichten“, jede führt gefiltert zu „Neuigkeiten“; Karte „Heute“ als Zeitleiste mit Markierung „läuft“; Karte „Allgemeine Nachrichten“ für Nachrichten ohne Modul; Karte „Neu in deinen Modulen“; Karte „Module“ mit nächstem Termin und „Modul öffnen“ | US-09 AK7, US-11, US-13, US-16 AK7, US-17 |
| Modulansicht | Kopf mit Kürzel, Veranstaltungsnummern, Lehrenden und Semester; Suchfeld oben; darunter die Trefferliste: je Treffer die Quelle (Datei mit Seite bzw. Folie, Ankündigung oder Nachricht mit Datum, Datei per Klick zu öffnen) und ein Ausschnitt von höchstens 300 Zeichen; ohne Treffer der Hinweis „Keine Treffer in Dateien, Ankündigungen und Nachrichten“ | US-09 |
| Seitenleiste in der Modulansicht (rechts, 340 px) | Zwei Reiter: „Aktuell“ mit Nachrichten, Ankündigungen und neuen Dateien des Moduls, ungelesene zuerst, und „Alle als gelesen“; „Dateien“ mit den ersten 15 Dateien und Link zu allen Dateien des Moduls. Unter 1100 px ausgeblendet. | US-11, US-16, US-17 |
| „Dateien“ | Reiter je Modul; links die Ordner, rechts die Dateien als Tabelle; Suche nach Dateinamen im Modul, Schalter für neue Dateien, Zähler; im Kopf, wie viele Dateien durchsuchbar sind | US-07, US-17 |
| „Neuigkeiten“ | Filter „Alle“, „Nachrichten“, „Ankündigungen“, „Dateien“ mit Zahl der ungelesenen Einträge; Auswahl des Moduls einschließlich „Allgemein (ohne Modul)“; Schalter „Nur ungelesene“; „Alle als gelesen markieren“; Einträge gruppiert nach „Heute“, „Gestern“, „Diese Woche“, „Älter“ | US-11, US-16 |
| Anmeldung (erster Start) | Karte mit Benutzername und Passwort, Hinweis auf den Schlüsselbund, Fehlermeldung unter den Feldern; im Demo-Modus Hinweis auf den Demo-Zugang | US-01, US-02 |

„Gelesen“ gilt nur in der App. Die Ansichten „Mein Tag“ und „Neuigkeiten“ sagen das ausdrücklich (US-11 AK5, US-16 AK5).

Unter 1100 px Fensterbreite stehen die Karten auf „Mein Tag“ untereinander und die Kennzahlen in zwei Spalten.

## Gestaltung

| Element | Festlegung |
|---|---|
| Grund | hellgrau `#ECEFF3`, Navigation, Inhalt und Karten weiß `#FFFFFF` mit Rand `#D8DDE4` |
| Text | `#14171C`, Nebentext `#5A6270` (Kontrast auf Weiß etwa 6:1) |
| Akzent | Blau `#2E3FD9` für die aktive Ansicht, Zahlen zu Ungelesenem, Quellenangaben, Links und Hauptknöpfe |
| Warnung und Fehler | `#C2410C` für Hinweise, `#B42318` für Fehlermeldungen |
| Schrift | Systemschrift (Segoe UI, system-ui) für Text, Cascadia Mono oder Consolas für Uhrzeiten und Modulkürzel. Die App lädt keine Schriften aus dem Internet (NFR-03). |
| Formen | Karten mit 10 px Rundung, keine Verläufe, keine Chat-Blasen: Treffer stehen als Liste, getrennt durch Linien |
| Bedienbarkeit | Einträge der Navigation mindestens 44 px hoch, übrige Knöpfe 40 px; sichtbarer Fokusrahmen; echte Buttons, Links und beschriftete Formularfelder; Sync-Fortschritt und Suchergebnisse werden über `aria-live` angesagt; Reiter mit `role="tab"` |

## Später (nach dem MVP)

| Erweiterung | Ort in der Oberfläche | Anforderungen |
|---|---|---|
| Fristen | Kurzinfo in der Navigation (z. B. `T−4`), Karte auf „Mein Tag“, Reiter in der Seitenleiste mit „Frist eintragen“ | US-12, US-14 |
| Einstellungen | Zahnrad im Fuß der Navigation: Abmelden, Sync-Optionen | US-03 |

## Verworfene Alternativen

| Variante | Warum verworfen |
|---|---|
| „Chat-Futuristisch“ (dunkel, drei Spalten, „Mein Tag“ als Chat) | „Mein Tag“ als Chat brauchte das Tagesbriefing (US-15) als erste Nachricht. Das Briefing ist entfallen, der Chat wäre beim Start leer. Die rechte Seitenleiste mit bis zu sieben Bereichen war zu voll. Der Persona-Walkthrough ([06-persona-walkthrough.md](06-persona-walkthrough.md)) lief bereits mit dem hellen Entwurf. |
| Reiner Chat (alles nur über Fragen) | Der MVP besteht zum großen Teil aus Anzeigen (US-11, US-13, US-16, US-17). Jede Frist und jede neue Datei erst erfragen zu müssen wäre langsam. Der Chat selbst ist mit der KI entfallen. |
| Seiten-Variante mit der Suche als eigener Seite | Die Suche wäre nur eine von vielen Seiten. In „Arbeitsplatz hell“ steht jedes Modul ständig in der Navigation, und das Suchfeld auf „Mein Tag“ durchsucht alle Module direkt. |
| Mobile Ansicht | Desktop-first: Die App läuft lokal auf dem Rechner der Studierenden. |
| Personalisiertes Dashboard nach Onboarding (EP-07) | Won't in v1.0, siehe [03-epics.md](../requirements/03-epics.md). |
