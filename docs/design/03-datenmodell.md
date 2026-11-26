# Datenmodell


> **Überholt (26.11.2026):** Stack-Wechsel auf Next.js/TypeScript (ADR-09). Inhaltlich noch gültig, Technik-Bezüge (Python-Pakete, Dateinamen) sind zu überarbeiten.
> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.

> Geändert am 10.11.2026: `EIGENE_DATEI`, der Arbeitsbereich, die Agenten und das Sprachmodell sind entfallen. Passwörter stehen weiter nur im Schlüsselbund.

Alle Daten liegen in einer SQLite-Datei `tutor.db` (ADR-03). Die Dateien selbst liegen im Materialordner, die Datenbank speichert nur ihren Pfad. Das Passwort steht **nicht** in der Datenbank, sondern im Schlüsselbund (NFR-01, ADR-04).

Dieses Dokument ist das konzeptionelle Modell, einschließlich der Teile nach dem MVP. Die Tabellen des MVP mit Datentypen, Schlüsseln und Integritätsregeln stehen in [07-datenbankschema.md](07-datenbankschema.md).

## ER-Diagramm

```mermaid
erDiagram
    MODUL ||--|{ KURS : umfasst
    KURS ||--o{ ORDNER : hat
    ORDNER ||--o{ ORDNER : enthaelt
    ORDNER ||--o{ DATEI : enthaelt
    DATEI ||--o{ ABSCHNITT : "geteilt in"
    MODUL ||--o{ FRIST : hat
    KURS ||--o{ TERMIN : hat
    KURS ||--o{ ANKUENDIGUNG : hat
    ANKUENDIGUNG ||--o{ ABSCHNITT : "geteilt in"
    KURS ||--o{ KURS_LEHRENDE : ""
    PERSON ||--o{ KURS_LEHRENDE : ""
    PERSON ||--o{ NACHRICHT : sendet
    NACHRICHT ||--o{ ABSCHNITT : "geteilt in"

    MODUL {
        text id PK
        text name
    }
    KURS {
        text id PK "Stud.IP-ID"
        text modul_id FK
        text titel
        text semester_id
        int dateibereich_aktiv
    }
    ORDNER {
        text id PK "Stud.IP-ID"
        text kurs_id FK
        text eltern_id FK "leer beim Wurzelordner"
        text name
        text typ
    }
    DATEI {
        text id PK "file-ref-ID"
        text ordner_id FK
        text datei_id "files-ID, Teil des Delta-Schlüssels"
        text name
        text chdate
        int groesse
        text mime_typ
        text nutzungsbedingung
        text lokaler_pfad
        text markdown_pfad
        text inhalt_hash "SHA-256, gleicher Inhalt nur einmal indiziert"
        text status "NEU, AKTUELL, GEAENDERT, ENTFERNT, NICHT_LESBAR, UEBERSPRUNGEN"
        text grund "bei UEBERSPRUNGEN oder NICHT_LESBAR"
        text synchronisiert_am
        text gelesen_am "nur lokal, US-11 AK5"
    }
    ABSCHNITT {
        int id PK "Schlüssel im FTS5-Index"
        text datei_id FK "genau eine Quelle gesetzt"
        text ankuendigung_id FK
        text nachricht_id FK
        text modul_id "leer bei allgemeinen Nachrichten"
        int seite "nur bei Dateien"
        int tokens "geschätzt, höchstens 400 (ADR-06)"
        text text "FTS5-indiziert"
    }
    FRIST {
        text id PK
        text modul_id FK
        text titel
        text faellig
        text herkunft "STUDIP oder EIGEN"
        int erledigt
    }
    TERMIN {
        text id PK
        text kurs_id FK
        text beginn
        text ende
        text titel
        text art
        text raum
        int faellt_aus
    }
    ANKUENDIGUNG {
        text id PK "Stud.IP-ID"
        text kurs_id FK
        text titel
        text inhalt
        text veroeffentlicht
        text gelesen_am "nur lokal, US-11 AK5"
    }
    PERSON {
        text id PK "Stud.IP-ID"
        text name
    }
    KURS_LEHRENDE {
        text kurs_id FK
        text person_id FK
    }
    NACHRICHT {
        text id PK "Stud.IP-ID"
        text absender_id FK
        text betreff
        text inhalt
        text gesendet
        text gelesen_am "nur lokal, US-16 AK5"
    }
```

Dazu kommen zwei Tabellen ohne fachliche Beziehungen:

| Tabelle | Spalten | Zweck |
|---|---|---|
| `SYNC_LAUF` | `id`, `beginn`, `ende`, `status`, `neu`, `geaendert`, `entfernt`, `uebersprungen` | Protokoll der Syncs, Grundlage für „Neuigkeiten“ (US-11) |
| `EINSTELLUNG` | `schluessel`, `wert` | Benutzername, angezeigter Name, Version der Aufbereitung; keine Geheimnisse |

## Entscheidungen im Datenmodell

| Entscheidung | Begründung |
|---|---|
| Stud.IP-IDs als Primärschlüssel für Kurs, Ordner, Datei, Ankündigung, Person, Nachricht | Der Delta-Sync vergleicht direkt über diese IDs (US-05, US-06). |
| `ABSCHNITT` als FTS5-Tabelle mit `modul_id` | Die Suche filtert direkt nach Modul, ohne Join (ADR-06, US-09 AK2). Ohne Modulfilter durchsucht sie alle Module (US-09 AK7). |
| Ein Suchindex für alle Quellen, je Quelle ein eigener Fremdschlüssel in `ABSCHNITT` | Dateien, Ankündigungen und Nachrichten werden in einem Schritt durchsucht. Die Datenbank prüft, dass genau eine Quelle gesetzt ist. |
| Abschnitte einer Nachricht je Modul | Die Zuordnung Nachricht → Modul wird beim Indizieren berechnet. Lehrt der Absender in zwei Modulen, gibt es die Abschnitte zweimal. Ändert sich die Zuordnung der Kurse (US-08), werden die Nachrichten neu indiziert. |
| `tokens` und `inhalt_hash` | Halten die Abschnitte klein (höchstens 400 Token geschätzt) und vermeiden doppelte Abschnitte (ADR-06, Regeln 2 und 3). |
| Zuordnung Nachricht → Modul wird nicht gespeichert | Sie folgt aus `KURS_LEHRENDE` und bleibt richtig, wenn Kurse neu zugeordnet werden (US-08, US-16). |
| Zeitangaben als ISO-8601-Text in UTC | Einheitliche Zeitzone, damit SQLite Zeitpunkte korrekt als Text vergleicht. Die Oberfläche rechnet in Ortszeit um. |
| Lesestatus als Spalte `gelesen_am`, nur lokal | Der Sync aktualisiert Dateien, Ankündigungen und Nachrichten, lässt `gelesen_am` aber stehen. Nur eine geänderte Datei wird wieder ungelesen. Die App schreibt nichts nach Stud.IP zurück (US-11 AK5, US-16 AK5). |
