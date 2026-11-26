# MVP-Schnitt

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.
>
> Geändert am 10.11.2026: Der Chatbot ist durch eine Volltextsuche ersetzt. Alle KI-Funktionen sind entfallen.

## Ziel

Der MVP ist eine lokale Web-App, die die Inhalte aller Module des aktuellen Semesters durchsuchbar macht: Dateien, Ankündigungen und Nachrichten der Lehrenden. Die App zeigt diese Inhalte an. Man kann nichts anlegen oder ändern. Erlaubt ist nur, Einträge als gelesen zu markieren.

## Grundregeln

- **Stud.IP wird nur gelesen.** Die App sendet nur GET-Anfragen. „Gelesen“ gilt nur in der App (US-11 AK5, US-16 AK5).
- **Nichts bearbeiten.** Es gibt keine eigenen Fristen und keine Zuordnung von Kursen zu Modulen.
- **Alles lokal.** Suche und Anzeige laufen auf dem eigenen Rechner. Kursinhalte und Nachrichten gehen an keinen anderen Host (NFR-03).
- **Keine KI.** Die Suche ist eine Volltextsuche mit Rangfolge nach BM25 ([ADR-06](../architecture/adr/ADR-06-volltextsuche.md)).

## Umfang

| Story | Kurztitel | Im MVP | Begründung |
|---|---|---|---|
| US-01 | Anmelden | ja | Voraussetzung für jeden Zugriff. |
| US-02 | Zugangsdaten sicher speichern | ja | Voraussetzung für den Sync beim Start. |
| US-03 | Abmelden | nein | Für den Kernnutzen nicht nötig. |
| US-04 | Erstsynchronisation | ja | Datengrundlage der Suche. |
| US-05 | Nur Änderungen nachladen | ja | Ohne Delta dauert jeder Start zu lange (NFR-05). |
| US-06 | Gelöschte und umbenannte Dateien nachziehen | nein | Risiko: Die Suche kann eine in Stud.IP gelöschte Datei noch finden. |
| US-07 | Dateien in Markdown umwandeln | ja | Ohne Text findet die Suche nichts. |
| US-08 | Kurse zu Modulen zusammenfassen | nur AK1 | Jeder Kurs ist ein Modul. Kurse zuordnen wäre Bearbeiten. |
| US-09 | Inhalte durchsuchen | ja | Kernnutzen, einschließlich AK7 (Suche über alle Module unter „Mein Tag“). |
| US-10 | Cloud-Sprachmodell nutzen | entfallen | KI-Funktion entfällt (10.11.2026). |
| US-11 | Änderungen seit dem letzten Sync anzeigen | ja | Anzeige von neuen Dateien und Ankündigungen, als gelesen markieren. |
| US-12 | Anstehende Fristen sehen | nein | Die Datenquelle in Stud.IP ist ungeklärt (siehe offener Punkt bei US-12). |
| US-13 | Heutige Veranstaltungen sehen | ja | Reine Anzeige, die Daten liefert Stud.IP. |
| US-14 | Frist selbst eintragen | nein | Bearbeiten. |
| US-15 | Tagesbriefing lesen | entfallen | Brauchte ein Sprachmodell (10.11.2026). |
| US-16 | Stud.IP-Nachrichten beim Modul sehen | ja | Anzeige beim Modul, als gelesen markieren. Die Suche findet die Nachrichten mit. |
| US-17 | Dateien als Ordnerstruktur durchsuchen | ja | Reine Anzeige und Filter nach Namen. |
| US-18 | Eigene Dateien im Arbeitsbereich ablegen | entfallen | Der Arbeitsbereich diente dem Tutor (10.11.2026). |
| US-19 | Eigenen Agenten anlegen | entfallen | KI-Funktion entfällt (10.11.2026). |

## Was die Suche durchsucht

| Quelle | Story | Suche im Modul | Suche unter „Mein Tag“ |
|---|---|---|---|
| Dateien der Kurse, als Markdown | US-07 | ja, nur dieses Modul | ja, alle Module |
| Ankündigungen der Kurse | US-11 AK4 | ja, nur dieses Modul | ja, alle Module |
| Nachrichten der Lehrenden | US-16 | ja, nur dieses Modul | ja, alle Module |
| Nachrichten ohne Modul („Allgemein“) | US-16 AK7 | nein | ja |

Videos, Archive, Dateien über 50 MB und nicht unterstützte Dateitypen sind nicht durchsuchbar (US-04 AK4).

## Abnahme

- Alle Stories mit „ja“ sind abgenommen. Von US-08 gilt nur AK1.
- NFR-01 bis NFR-04 sind erfüllt.
- Ein Netzwerkmitschnitt während Sync und Nutzung zeigt an Stud.IP nur GET-Anfragen.
