/**
 * Datenbankschema für SQLite (ab 3.35), beschrieben in docs/design/07-datenbankschema.md.
 * Alle Zeitangaben sind ISO-8601-Text in UTC (docs/design/03-datenmodell.md).
 *
 * Als TypeScript-Konstante statt als .sql-Datei, damit Next.js das Schema mitbündelt.
 * Eine Kopie für die Dokumentation liegt in docs/design/schema.sql.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
export const SCHEMA = `
PRAGMA foreign_keys = ON;

-- Stud.IP-Struktur ---------------------------------------------------------

CREATE TABLE IF NOT EXISTS semester (
    id          TEXT PRIMARY KEY,
    titel       TEXT NOT NULL,
    beginn      TEXT NOT NULL,
    ende        TEXT NOT NULL,
    ist_aktuell INTEGER NOT NULL DEFAULT 0 CHECK (ist_aktuell IN (0, 1)),
    CHECK (ende > beginn)
);

CREATE TABLE IF NOT EXISTS modul (
    id   TEXT PRIMARY KEY,
    name TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS kurs (
    id                 TEXT PRIMARY KEY,
    modul_id           TEXT NOT NULL REFERENCES modul(id),
    semester_id        TEXT NOT NULL REFERENCES semester(id),
    nummer             TEXT,
    titel              TEXT NOT NULL,
    dateibereich_aktiv INTEGER NOT NULL CHECK (dateibereich_aktiv IN (0, 1))
);
CREATE INDEX IF NOT EXISTS kurs_modul ON kurs(modul_id);

CREATE TABLE IF NOT EXISTS person (
    id   TEXT PRIMARY KEY,
    name TEXT
);

CREATE TABLE IF NOT EXISTS kurs_lehrende (
    kurs_id   TEXT NOT NULL REFERENCES kurs(id) ON DELETE CASCADE,
    person_id TEXT NOT NULL REFERENCES person(id),
    rolle     TEXT NOT NULL CHECK (rolle IN ('dozent', 'tutor')),
    PRIMARY KEY (kurs_id, person_id)
);
CREATE INDEX IF NOT EXISTS kurs_lehrende_person ON kurs_lehrende(person_id);

CREATE TABLE IF NOT EXISTS ordner (
    id        TEXT PRIMARY KEY,
    kurs_id   TEXT NOT NULL REFERENCES kurs(id) ON DELETE CASCADE,
    eltern_id TEXT,
    name      TEXT NOT NULL,
    typ       TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS ordner_kurs ON ordner(kurs_id);

CREATE TABLE IF NOT EXISTS datei (
    id                TEXT PRIMARY KEY,
    ordner_id         TEXT NOT NULL REFERENCES ordner(id) ON DELETE CASCADE,
    datei_id          TEXT NOT NULL,
    name              TEXT NOT NULL,
    chdate            TEXT NOT NULL,
    groesse           INTEGER NOT NULL CHECK (groesse >= 0),
    mime_typ          TEXT,
    nutzungsbedingung TEXT,
    lokaler_pfad      TEXT,
    markdown_pfad     TEXT,
    inhalt_hash       TEXT,
    status            TEXT NOT NULL CHECK (status IN ('NEU', 'AKTUELL', 'GEAENDERT', 'ENTFERNT', 'NICHT_LESBAR', 'UEBERSPRUNGEN')),
    grund             TEXT,
    synchronisiert_am TEXT NOT NULL,
    gelesen_am        TEXT,
    CHECK (status NOT IN ('UEBERSPRUNGEN', 'NICHT_LESBAR') OR grund IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS datei_ordner ON datei(ordner_id);
CREATE INDEX IF NOT EXISTS datei_hash ON datei(inhalt_hash);

CREATE TABLE IF NOT EXISTS termin (
    id         TEXT PRIMARY KEY,
    kurs_id    TEXT NOT NULL REFERENCES kurs(id) ON DELETE CASCADE,
    beginn     TEXT NOT NULL,
    ende       TEXT,
    titel      TEXT,
    art        TEXT,
    raum       TEXT,
    gruppe     TEXT,
    faellt_aus INTEGER NOT NULL DEFAULT 0 CHECK (faellt_aus IN (0, 1)),
    CHECK (ende IS NULL OR ende >= beginn)
);
CREATE INDEX IF NOT EXISTS termin_beginn ON termin(beginn);
CREATE INDEX IF NOT EXISTS termin_kurs ON termin(kurs_id);

CREATE TABLE IF NOT EXISTS ankuendigung (
    id              TEXT PRIMARY KEY,
    kurs_id         TEXT NOT NULL REFERENCES kurs(id) ON DELETE CASCADE,
    titel           TEXT NOT NULL,
    inhalt          TEXT NOT NULL DEFAULT '',
    veroeffentlicht TEXT NOT NULL,
    gelesen_am      TEXT
);
CREATE INDEX IF NOT EXISTS ankuendigung_kurs ON ankuendigung(kurs_id);

CREATE TABLE IF NOT EXISTS nachricht (
    id          TEXT PRIMARY KEY,
    absender_id TEXT REFERENCES person(id),
    betreff     TEXT NOT NULL,
    inhalt      TEXT NOT NULL DEFAULT '',
    gesendet    TEXT NOT NULL,
    gelesen_am  TEXT
);
CREATE INDEX IF NOT EXISTS nachricht_absender ON nachricht(absender_id);

-- Zuordnung Nachricht → Modul über die Lehrenden, nicht gespeichert (US-16 AK2, AK3)
CREATE VIEW IF NOT EXISTS nachricht_modul AS
SELECT DISTINCT n.id AS nachricht_id, k.modul_id
FROM nachricht n
JOIN kurs_lehrende kl ON kl.person_id = n.absender_id
JOIN kurs k ON k.id = kl.kurs_id;

-- Fristen-Tracker (US-12, US-14) ------------------------------------------------

CREATE TABLE IF NOT EXISTS frist (
    id          TEXT PRIMARY KEY,
    modul_id    TEXT NOT NULL REFERENCES modul(id) ON DELETE CASCADE,
    titel       TEXT NOT NULL CHECK (length(trim(titel)) > 0),
    faellig     TEXT NOT NULL,
    mit_uhrzeit INTEGER NOT NULL CHECK (mit_uhrzeit IN (0, 1)),
    herkunft    TEXT NOT NULL CHECK (herkunft IN ('STUDIP', 'EIGEN')),
    erledigt_am TEXT
);
CREATE INDEX IF NOT EXISTS frist_modul ON frist(modul_id);
CREATE INDEX IF NOT EXISTS frist_faellig ON frist(faellig);

-- Suchindex (ADR-06) ------------------------------------------------------------

CREATE TABLE IF NOT EXISTS abschnitt (
    id              INTEGER PRIMARY KEY,
    modul_id        TEXT REFERENCES modul(id) ON DELETE CASCADE,
    datei_id        TEXT REFERENCES datei(id) ON DELETE CASCADE,
    ankuendigung_id TEXT REFERENCES ankuendigung(id) ON DELETE CASCADE,
    nachricht_id    TEXT REFERENCES nachricht(id) ON DELETE CASCADE,
    seite           INTEGER CHECK (seite >= 1),
    tokens          INTEGER NOT NULL CHECK (tokens BETWEEN 1 AND 400),
    inhalt          TEXT NOT NULL,
    CHECK ((datei_id IS NOT NULL) + (ankuendigung_id IS NOT NULL) + (nachricht_id IS NOT NULL) = 1),
    CHECK (seite IS NULL OR datei_id IS NOT NULL),
    CHECK (modul_id IS NOT NULL OR nachricht_id IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS abschnitt_modul ON abschnitt(modul_id);
CREATE INDEX IF NOT EXISTS abschnitt_datei ON abschnitt(datei_id);
CREATE INDEX IF NOT EXISTS abschnitt_ankuendigung ON abschnitt(ankuendigung_id);
CREATE INDEX IF NOT EXISTS abschnitt_nachricht ON abschnitt(nachricht_id);

CREATE VIRTUAL TABLE IF NOT EXISTS abschnitt_fts USING fts5(
    inhalt,
    content = 'abschnitt',
    content_rowid = 'id',
    tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS abschnitt_ai AFTER INSERT ON abschnitt BEGIN
    INSERT INTO abschnitt_fts(rowid, inhalt) VALUES (new.id, new.inhalt);
END;
CREATE TRIGGER IF NOT EXISTS abschnitt_ad AFTER DELETE ON abschnitt BEGIN
    INSERT INTO abschnitt_fts(abschnitt_fts, rowid, inhalt) VALUES ('delete', old.id, old.inhalt);
END;
CREATE TRIGGER IF NOT EXISTS abschnitt_au AFTER UPDATE OF inhalt ON abschnitt BEGIN
    INSERT INTO abschnitt_fts(abschnitt_fts, rowid, inhalt) VALUES ('delete', old.id, old.inhalt);
    INSERT INTO abschnitt_fts(rowid, inhalt) VALUES (new.id, new.inhalt);
END;

-- Technische Tabellen ----------------------------------------------------------

CREATE TABLE IF NOT EXISTS sync_lauf (
    id            INTEGER PRIMARY KEY,
    beginn        TEXT NOT NULL,
    ende          TEXT,
    status        TEXT NOT NULL CHECK (status IN ('LAEUFT', 'FERTIG', 'ABGEBROCHEN')),
    neu           INTEGER NOT NULL DEFAULT 0 CHECK (neu >= 0),
    geaendert     INTEGER NOT NULL DEFAULT 0 CHECK (geaendert >= 0),
    entfernt      INTEGER NOT NULL DEFAULT 0 CHECK (entfernt >= 0),
    uebersprungen INTEGER NOT NULL DEFAULT 0 CHECK (uebersprungen >= 0)
);

CREATE TABLE IF NOT EXISTS einstellung (
    schluessel TEXT PRIMARY KEY,
    wert       TEXT NOT NULL
);
`;
