# Datenbankschema (MVP)


> **Überholt (26.11.2026):** Stack-Wechsel auf Next.js/TypeScript (ADR-09). Inhaltlich noch gültig, Technik-Bezüge (Python-Pakete, Dateinamen) sind zu überarbeiten.
> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.

> Geändert am 10.11.2026: Die Tabelle `abschnitt_vektor` (Bedeutungssuche mit KI) ist entfallen. Alte Datenbanken löscht `Datenbank()` beim Öffnen automatisch. Die Suche arbeitet ohne Sprachmodell.

Dieses Dokument setzt das konzeptionelle Datenmodell aus [03-datenmodell.md](03-datenmodell.md) in Tabellen für SQLite um. Es umfasst nur den MVP aus [06-mvp.md](../requirements/06-mvp.md). Die vollständige DDL steht in [schema.sql](schema.sql).

Die Dateien selbst liegen im Dateisystem (ADR-03). Die Datenbank `tutor.db` enthält Metadaten, Lesestatus und den Suchindex. Das Passwort steht nicht darin (NFR-01).

## Tabellen

```mermaid
erDiagram
    SEMESTER ||--o{ KURS : "läuft in"
    MODUL ||--|{ KURS : umfasst
    KURS ||--o{ ORDNER : hat
    ORDNER |o--o{ ORDNER : enthaelt
    ORDNER ||--o{ DATEI : enthaelt
    KURS ||--o{ TERMIN : hat
    KURS ||--o{ ANKUENDIGUNG : hat
    KURS ||--o{ KURS_LEHRENDE : ""
    PERSON ||--o{ KURS_LEHRENDE : ""
    PERSON |o--o{ NACHRICHT : sendet
    MODUL |o--o{ ABSCHNITT : "gehört zu"
    DATEI |o--o{ ABSCHNITT : "geteilt in"
    ANKUENDIGUNG |o--o{ ABSCHNITT : "geteilt in"
    NACHRICHT |o--o{ ABSCHNITT : "geteilt in"

    SEMESTER {
        text id PK "Stud.IP-ID"
        text titel
        text beginn
        text ende
        int ist_aktuell "0 oder 1"
    }
    MODUL {
        text id PK "im MVP gleich der Kurs-ID"
        text name
    }
    KURS {
        text id PK "Stud.IP-ID"
        text modul_id FK
        text semester_id FK
        text nummer
        text titel
        int dateibereich_aktiv "0 oder 1"
    }
    PERSON {
        text id PK "Stud.IP-ID"
        text name "NULL, wenn Profil nicht sichtbar"
    }
    KURS_LEHRENDE {
        text kurs_id PK, FK
        text person_id PK, FK
        text rolle "dozent oder tutor"
    }
    ORDNER {
        text id PK "Stud.IP-ID"
        text kurs_id FK
        text eltern_id FK "NULL beim Wurzelordner"
        text name
        text typ
    }
    DATEI {
        text id PK "file-ref-ID"
        text ordner_id FK
        text datei_id "files-ID"
        text name
        text chdate
        int groesse
        text mime_typ
        text nutzungsbedingung
        text lokaler_pfad
        text markdown_pfad
        text inhalt_hash "SHA-256"
        text status "NEU, AKTUELL, GEAENDERT, ENTFERNT, NICHT_LESBAR, UEBERSPRUNGEN"
        text grund
        text synchronisiert_am
        text gelesen_am "nur lokal"
    }
    TERMIN {
        text id PK "Stud.IP-ID"
        text kurs_id FK
        text beginn
        text ende
        text titel
        text art
        text raum
        int faellt_aus "0 oder 1"
    }
    ANKUENDIGUNG {
        text id PK "Stud.IP-ID"
        text kurs_id FK
        text titel
        text inhalt
        text veroeffentlicht
        text gelesen_am "nur lokal"
    }
    NACHRICHT {
        text id PK "Stud.IP-ID"
        text absender_id FK "NULL bei Systemnachrichten"
        text betreff
        text inhalt
        text gesendet
        text gelesen_am "nur lokal"
    }
    ABSCHNITT {
        int id PK "rowid, Schlüssel im FTS5-Index"
        text modul_id FK "NULL nur bei allgemeinen Nachrichten"
        text datei_id FK "genau eine der drei Quellen"
        text ankuendigung_id FK
        text nachricht_id FK
        int seite "nur bei Dateien"
        int tokens "1 bis 400"
        text inhalt
    }
```

Dazu kommen die virtuelle Tabelle `abschnitt_fts` (Volltextindex), die Sicht `nachricht_modul` und die technischen Tabellen `sync_lauf` und `einstellung`.

| Tabelle | Inhalt | Primärschlüssel | Stories |
|---|---|---|---|
| `semester` | Semester aus Stud.IP, eines ist aktuell | Stud.IP-ID | US-04 |
| `modul` | Ein Modul je Kurs, später mehrere Kurse je Modul | eigene ID | US-08 AK1 |
| `kurs` | Kurse des aktuellen Semesters | Stud.IP-ID | US-04 |
| `person` | Lehrende und Absender von Nachrichten | Stud.IP-ID | US-16 |
| `kurs_lehrende` | Wer in welchem Kurs lehrt | `kurs_id` + `person_id` | US-16 AK2, AK3 |
| `ordner` | Ordnerbaum je Kurs, über `eltern_id` | Stud.IP-ID | US-04, US-17 |
| `datei` | Metadaten jeder Datei, Sync-Status, Lesestatus | file-ref-ID | US-04 bis US-07, US-11, US-17 |
| `termin` | Veranstaltungstermine | Stud.IP-ID | US-13 |
| `ankuendigung` | Ankündigungen der Kurse als Text | Stud.IP-ID | US-11 AK4, US-09 AK2 |
| `nachricht` | Posteingang seit Semesterbeginn als Text | Stud.IP-ID | US-16 |
| `abschnitt` | Textabschnitte für die Inhaltssuche, je mit genau einer Quelle | `id` (rowid) | US-09, ADR-06 |
| `abschnitt_fts` | FTS5-Index über `abschnitt.inhalt` | rowid wie `abschnitt.id` | US-09, ADR-06 |
| `nachricht_modul` (Sicht) | Zuordnung Nachricht → Modul über die Lehrenden | – | US-16 AK2, AK3, AK7 |
| `sync_lauf` | Protokoll jedes Syncs mit Zählern | `id` | US-05, US-11, NFR-06 |
| `einstellung` | Benutzername, angezeigter Name, Version der Aufbereitung; keine Geheimnisse | `schluessel` | US-01, US-07 |

## Integritätsregeln

- **Fremdschlüssel sind eingeschaltet** (`PRAGMA foreign_keys = ON`). Wird ein Kurs gelöscht, löscht SQLite seine Ordner, Dateien, Termine, Ankündigungen und deren Abschnitte mit (`ON DELETE CASCADE`).
- **Ein Abschnitt hat genau eine Quelle:** eine Datei, eine Ankündigung oder eine Nachricht. Eine `CHECK`-Regel zählt die gesetzten Spalten.
- **Nur Dateien haben Seiten.** `seite` ist bei Ankündigungen und Nachrichten leer.
- **Ohne Modul geht es nur bei Nachrichten.** Allgemeine Nachrichten haben `modul_id = NULL` und erscheinen nur bei der Suche über alle Module (US-09 AK7).
- **Ein Abschnitt hat höchstens 400 Token** (ADR-06, Regel 2).
- **Übersprungene und nicht lesbare Dateien brauchen einen Grund**, z. B. „größer als 50 MB“ (US-04 AK4).
- **Feste Wertelisten** für `datei.status`, `kurs_lehrende.rolle` und `sync_lauf.status` prüft je eine `CHECK`-Regel.
- **WAL-Modus** (`PRAGMA journal_mode = WAL`): Bricht ein Sync ab, bleibt der letzte bestätigte Stand erhalten (NFR-06).

## Normalisierung

Die Tabellen sind in dritter Normalform. Es gibt zwei bewusste Ausnahmen bzw. Entscheidungen:

| Stelle | Entscheidung | Begründung |
|---|---|---|
| `abschnitt.modul_id` | redundant gespeichert, obwohl es bei Dateien aus Ordner → Kurs → Modul folgt | Die Suche filtert ohne drei Joins nach Modul (ADR-06). Ändert sich die Zuordnung der Kurse (US-08, nach dem MVP), indiziert die App neu. |
| Nachricht → Modul | nicht gespeichert, sondern die Sicht `nachricht_modul` | Die Zuordnung folgt aus `kurs_lehrende` und ist damit immer aktuell. Nur die Abschnitte einer Nachricht tragen ihr Modul, damit die Suche schnell bleibt. |

Statt einer Spalte `quelle_typ` mit einer frei beschreibbaren `quelle_id` hat `abschnitt` drei Fremdschlüssel. So prüft die Datenbank, dass die Quelle existiert, und löscht Abschnitte mit ihrer Quelle.

## Suchindex

`abschnitt_fts` ist eine FTS5-Tabelle mit externem Inhalt (`content = 'abschnitt'`). Der Text liegt nur einmal in `abschnitt`. Drei Trigger halten den Index bei Einfügen, Ändern und Löschen aktuell, auch beim Löschen über `ON DELETE CASCADE`.

Der Tokenizer `unicode61 remove_diacritics 2` ignoriert Akzente und Umlaute. „prufungen“ findet also auch „Prüfungen“. Zusammengesetzte Wörter findet die Suche nur über eine Präfixsuche am Wortanfang, z. B. `normalform*` (siehe ADR-06, Konsequenzen).

## Lesestatus

Dateien, Ankündigungen und Nachrichten haben je eine Spalte `gelesen_am` (US-11 AK5, US-16 AK5). Sie gilt nur in der App, Stud.IP bleibt unverändert.

- **Erster Sync:** Nachrichten übernehmen `is-read` aus Stud.IP. Dateien bekommen den Status `AKTUELL`, und vorhandene Ankündigungen gelten als gelesen. So zeigt der erste Start keine hunderte „neuen“ Einträge.
- **Weitere Syncs:** Der Sync überschreibt `gelesen_am` nicht. Ändert sich eine Datei, setzt er `status = 'GEAENDERT'` und `gelesen_am = NULL`. Sie erscheint dann wieder als neu.

## Wichtige Abfragen

Die Abfragen sind mit Testdaten gegen [schema.sql](schema.sql) geprüft (SQLite 3.50).

**Inhaltssuche** (US-09 AK2, AK7, US-16, ADR-06): höchstens 20 Abschnitte, mit Modulfilter oder über alle Module, geordnet nach BM25. Abschnitte entfernter und nicht lesbarer Dateien sind ausgeschlossen.

```sql
SELECT coalesce(d.name, an.titel, n.betreff) AS quelle, a.seite, a.modul_id, a.inhalt
FROM abschnitt_fts f
JOIN abschnitt a ON a.id = f.rowid
LEFT JOIN datei d ON d.id = a.datei_id
LEFT JOIN ankuendigung an ON an.id = a.ankuendigung_id
LEFT JOIN nachricht n ON n.id = a.nachricht_id
WHERE abschnitt_fts MATCH :frage
  AND (:modul_id IS NULL OR a.modul_id = :modul_id)
  AND (:lokal = 1 OR a.nachricht_id IS NULL)
  AND (d.id IS NULL OR d.status <> 'ENTFERNT')
ORDER BY bm25(abschnitt_fts)
LIMIT 5;
```

**Ungelesenes je Modul** für Chatliste und Dashboard (US-11 AK1, US-16 AK4):

```sql
SELECT m.name,
  (SELECT count(*) FROM datei d JOIN ordner o ON o.id = d.ordner_id JOIN kurs k ON k.id = o.kurs_id
    WHERE k.modul_id = m.id AND d.status IN ('NEU', 'GEAENDERT') AND d.gelesen_am IS NULL)
+ (SELECT count(*) FROM ankuendigung an JOIN kurs k ON k.id = an.kurs_id
    WHERE k.modul_id = m.id AND an.gelesen_am IS NULL)
+ (SELECT count(*) FROM nachricht_modul nm JOIN nachricht n ON n.id = nm.nachricht_id
    WHERE nm.modul_id = m.id AND n.gelesen_am IS NULL) AS ungelesen
FROM modul m
ORDER BY m.name;
```

**Allgemeine Nachrichten** ohne Modul (US-16 AK7):

```sql
SELECT n.* FROM nachricht n
WHERE NOT EXISTS (SELECT 1 FROM nachricht_modul nm WHERE nm.nachricht_id = n.id)
ORDER BY n.gesendet DESC;
```

**Dateien eines Moduls** für die Ansicht „Dateien“ (US-17):

```sql
SELECT d.name, o.name AS ordner, d.chdate, d.groesse, d.status, d.grund
FROM datei d
JOIN ordner o ON o.id = d.ordner_id
JOIN kurs k ON k.id = o.kurs_id
WHERE k.modul_id = :modul_id AND d.status <> 'ENTFERNT'
ORDER BY d.chdate DESC;
```

Die Suche nach Dateinamen läuft in Python mit `str.casefold()`, weil `LIKE` in SQLite Groß- und Kleinschreibung nur bei ASCII-Zeichen ignoriert.

**Heutige Termine** (US-13). Die App rechnet Tagesbeginn und -ende vorher in UTC um:

```sql
SELECT t.beginn, t.ende, k.titel, t.art, t.raum, t.faellt_aus
FROM termin t JOIN kurs k ON k.id = t.kurs_id
WHERE t.beginn >= :tag_beginn AND t.beginn < :tag_ende
ORDER BY t.beginn;
```

**Als gelesen markieren** (US-11 AK5, US-16 AK5), entsprechend für `datei` und `ankuendigung`:

```sql
UPDATE nachricht SET gelesen_am = :jetzt WHERE id = :id AND gelesen_am IS NULL;
```

## Nach dem MVP

| Erweiterung | Änderung am Schema |
|---|---|
| Fristen (US-12, US-14) | neue Tabelle `frist` mit `modul_id`, `titel`, `faellig`, `herkunft`, `erledigt` |
| Arbeitsbereich (US-18) | neue Tabelle `eigene_datei` und vierte Quellspalte `abschnitt.eigene_datei_pfad`, die `CHECK`-Regel zählt dann vier Spalten |
| Kurse zusammenfassen (US-08 AK2) | keine neue Tabelle, `kurs.modul_id` zeigt dann auf ein gemeinsames Modul |
