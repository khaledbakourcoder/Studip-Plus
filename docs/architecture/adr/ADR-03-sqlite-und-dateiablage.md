# ADR-03 SQLite für Metadaten, Dateien im Dateisystem

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** akzeptiert · **Datum:** 29.10.2026 · **Bezug:** NFR-05, NFR-06, QS-03, QS-04

## Kontext

Der Delta-Sync vergleicht bei jedem Start die Metadaten aller Dateien mit dem lokalen Stand (US-05). Bricht ein Sync ab, muss der Bestand konsistent bleiben (NFR-06). Dazu kommen Fristen, Termine, Nachrichten und die Zuordnung von Kursen zu Modulen.

## Entscheidung

Metadaten, Sync-Zustand, Fristen, Termine, Nachrichten und der Suchindex liegen in einer SQLite-Datei. Originaldateien und ihre Markdown-Fassungen liegen im Dateisystem unter `<Kurs>/<Ordner>/<Datei>`. Eine Datei gilt erst als synchronisiert, wenn der Download fertig ist und der Datenbankeintrag in derselben Transaktion geschrieben wurde.

## Betrachtete Alternativen

- **JSON-Dateien:** einfach, aber keine Transaktionen und langsame Abfragen bei vielen Dateien.
- **Server-Datenbank (z. B. PostgreSQL):** leistungsfähig, aber ein weiterer Dienst, den Studierende installieren müssten.
- **Dateien als BLOB in SQLite:** alles in einer Datei, aber die Materialien wären für Studierende nicht mehr im Ordner sichtbar.

## Konsequenzen

- **Positiv:** Keine Installation, Transaktionen für NFR-06, schnelle Vergleiche für NFR-05. Der Materialordner bleibt für Studierende direkt nutzbar.
- **Negativ:** Ändert jemand Dateien im Ordner von Hand, weichen Datenbank und Ordner voneinander ab. Der Sync muss das erkennen.
