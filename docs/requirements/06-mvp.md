# MVP-Schnitt

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: Der Chatbot ist durch eine Volltextsuche ersetzt. Alle KI-Funktionen sind entfallen.
>
> Geändert am 26.11.2026: Projekt umbenannt zu studip-plus. US-12 und US-14 (Fristen-Tracker) gehören jetzt zum MVP.

## Ziel

Der MVP ist eine bessere Stud.IP-Oberfläche mit drei Kernfunktionen: einem Dashboard („Mein Tag“), einer Volltextsuche über Dateien, Ankündigungen und Nachrichten der Lehrenden, und einem Fristen-Tracker. Die App zeigt Stud.IP-Inhalte an und ergänzt eigene Fristen. Änderbar ist nur, Einträge als gelesen zu markieren und eigene Fristen zu verwalten (US-14) — an Stud.IP selbst wird nichts geändert.

## Grundregeln

- **Stud.IP wird nur gelesen.** Die App sendet nur GET-Anfragen. „Gelesen“ gilt nur in der App (US-11 AK5, US-16 AK5).
- **Eigene Daten nur lokal.** Fristen, die Nutzende selbst eintragen (US-14), und ihr Gelesen-Status liegen nur in der App. Eine Zuordnung von Kursen zu Modulen gibt es im MVP nicht.
- **Alles lokal.** Suche und Anzeige laufen auf dem eigenen Rechner. Kursinhalte und Nachrichten gehen an keinen anderen Host (NFR-03).
- **Keine KI.** Die Suche ist eine Volltextsuche mit Rangfolge nach BM25 ([ADR-06](../architecture/adr/ADR-06-volltextsuche.md)).

## Umfang

| Story | Kurztitel | Im MVP | Begründung |
|---|---|---|---|
| US-01 | Anmelden | ja | Voraussetzung für jeden Zugriff. |
| US-02 | Zugangsdaten sicher speichern | ja | Voraussetzung für den Sync beim Start. |
| US-03 | Abmelden | nein (umgesetzt) | Für den Kernnutzen nicht nötig. Mit wenig Aufwand trotzdem umgesetzt (Knopf „Abmelden“ in der Navigation, AT-04). |
| US-04 | Erstsynchronisation | ja | Datengrundlage der Suche. |
| US-05 | Nur Änderungen nachladen | ja | Ohne Delta dauert jeder Start zu lange (NFR-05). |
| US-06 | Gelöschte und umbenannte Dateien nachziehen | nein (umgesetzt) | Nicht im MVP verlangt, aber umgesetzt: gelöschte Dateien werden als „entfernt“ markiert und nicht mehr gefunden (TC-I10), umbenannte lokal umbenannt ohne neuen Download (TC-I13). |
| US-07 | Dateien in Markdown umwandeln | ja | Ohne Text findet die Suche nichts. |
| US-08 | Kurse zu Modulen zusammenfassen | nur AK1 | Jeder Kurs ist ein Modul. Kurse zuordnen wäre Bearbeiten. |
| US-09 | Inhalte durchsuchen | ja | Kernnutzen, einschließlich AK7 (Suche über alle Module unter „Mein Tag“). |
| US-10 | Cloud-Sprachmodell nutzen | entfallen | KI-Funktion entfällt (10.11.2026). |
| US-11 | Änderungen seit dem letzten Sync anzeigen | ja | Anzeige von neuen Dateien und Ankündigungen, als gelesen markieren. |
| US-12 | Anstehende Fristen sehen | ja | Kernfunktion Fristen-Tracker. Quelle in Stud.IP sind Abgabetermine der Kurse (ADR-11), dazu die eigenen Fristen aus US-14. |
| US-13 | Heutige Veranstaltungen sehen | ja | Reine Anzeige, die Daten liefert Stud.IP. |
| US-14 | Frist selbst eintragen | ja | Kernfunktion Fristen-Tracker, ggf. einzige Fristenquelle. |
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

### Stand der Abnahme bei Release v1.0

Die Kriterien oben sind nicht vollständig erfüllt. Offene Punkte sind als Issues erfasst ([issues.md](../testing/issues.md)).

| Kriterium | Stand | Nachweis bzw. offen |
|---|---|---|
| Stories mit „ja“ | abgenommen, mit Einschränkung bei US-13 | automatisierte Akzeptanztests AT-01 bis AT-27 bestanden; manuell AT-M04 nur teilweise und AT-M10 offen, die Logik prüfen TC-U07, AT-22 und TC-I23 |
| NFR-01 | erfüllt, mit Einschränkung | AT-N01, TC-I30; der echte Schlüsselbund ist nicht automatisiert getestet (OFF-02, #16) |
| NFR-02 | erfüllt | Architekturtests TC-A01 bis TC-A06; AT-N02 zählt Aufrufe von `fetch` statt eines Netzwerkmitschnitts |
| NFR-03 | nicht vollständig nachgewiesen | AT-N02, TC-I24; Netzwerkmitschnitt eines Syncs gegen das echte Stud.IP fehlt (OFF-04, #18) |
| NFR-04 | erfüllt, mit Einschränkung | TC-U05, TC-U42, AT-N03; DOCX und XLSX haben keine Seitenangabe (OFF-06, #20) |
| Netzwerkmitschnitt, nur GET-Anfragen | offen | Der Stud.IP-Client sendet nur GET-Anfragen (TC-I24); ein Mitschnitt fehlt (OFF-04, #18) |
