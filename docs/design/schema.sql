-- Datenbankschema des MVP für SQLite (ab 3.35), beschrieben in 07-datenbankschema.md.
-- Entwurf, erstellt mit KI-Unterstützung (Claude), siehe ki-nutzung.md.
-- Alle Zeitangaben sind ISO-8601-Text in UTC (siehe 03-datenmodell.md).

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

-- Stud.IP-Struktur ---------------------------------------------------------

CREATE TABLE semester (
    id          TEXT PRIMARY KEY,                       -- Stud.IP-ID
    titel       TEXT NOT NULL,                          -- z. B. "WiSe 2026/27"
    beginn      TEXT NOT NULL,
    ende        TEXT NOT NULL,
    ist_aktuell INTEGER NOT NULL DEFAULT 0 CHECK (ist_aktuell IN (0, 1)),
    CHECK (ende > beginn)
);

CREATE TABLE modul (
    id   TEXT PRIMARY KEY,                              -- im MVP gleich der Kurs-ID (US-08 AK1)
    name TEXT NOT NULL
);

CREATE TABLE kurs (
    id                 TEXT PRIMARY KEY,                -- Stud.IP-ID
    modul_id           TEXT NOT NULL REFERENCES modul(id),
    semester_id        TEXT NOT NULL REFERENCES semester(id),
    nummer             TEXT,                            -- Veranstaltungsnummer, z. B. "452520"
    titel              TEXT NOT NULL,
    dateibereich_aktiv INTEGER NOT NULL CHECK (dateibereich_aktiv IN (0, 1))
);
CREATE INDEX kurs_modul ON kurs(modul_id);

CREATE TABLE person (
    id   TEXT PRIMARY KEY,                              -- Stud.IP-ID
    name TEXT                                           -- NULL, wenn das Profil nicht sichtbar ist
);

CREATE TABLE kurs_lehrende (
    kurs_id   TEXT NOT NULL REFERENCES kurs(id) ON DELETE CASCADE,
    person_id TEXT NOT NULL REFERENCES person(id),
    rolle     TEXT NOT NULL CHECK (rolle IN ('dozent', 'tutor')),
    PRIMARY KEY (kurs_id, person_id)
);
CREATE INDEX kurs_lehrende_person ON kurs_lehrende(person_id);

CREATE TABLE ordner (
    id        TEXT PRIMARY KEY,                         -- Stud.IP-ID
    kurs_id   TEXT NOT NULL REFERENCES kurs(id) ON DELETE CASCADE,
    eltern_id TEXT REFERENCES ordner(id) ON DELETE CASCADE,  -- NULL beim Wurzelordner
    name      TEXT NOT NULL,
    typ       TEXT NOT NULL                             -- folder-type aus Stud.IP, z. B. StandardFolder
);
CREATE INDEX ordner_kurs ON ordner(kurs_id);
CREATE INDEX ordner_eltern ON ordner(eltern_id);

CREATE TABLE datei (
    id                TEXT PRIMARY KEY,                 -- file-ref-ID
    ordner_id         TEXT NOT NULL REFERENCES ordner(id) ON DELETE CASCADE,
    datei_id          TEXT NOT NULL,                    -- files-ID, Teil des Delta-Schlüssels (US-05 AK3)
    name              TEXT NOT NULL,
    chdate            TEXT NOT NULL,
    groesse           INTEGER NOT NULL CHECK (groesse >= 0),
    mime_typ          TEXT,
    nutzungsbedingung TEXT,                             -- terms-of-use, z. B. SELFMADE_NONPUB
    lokaler_pfad      TEXT,                             -- NULL, wenn übersprungen
    markdown_pfad     TEXT,                             -- NULL, wenn nicht umgewandelt
    inhalt_hash       TEXT,                             -- SHA-256, gleicher Inhalt wird nur einmal indiziert
    status            TEXT NOT NULL CHECK (status IN ('NEU', 'AKTUELL', 'GEAENDERT', 'ENTFERNT', 'NICHT_LESBAR', 'UEBERSPRUNGEN')),
    grund             TEXT,                             -- Grund bei UEBERSPRUNGEN oder NICHT_LESBAR (US-04 AK4)
    synchronisiert_am TEXT NOT NULL,
    gelesen_am        TEXT,                             -- nur lokal (US-11 AK5)
    CHECK (status NOT IN ('UEBERSPRUNGEN', 'NICHT_LESBAR') OR grund IS NOT NULL)
);
CREATE INDEX datei_ordner ON datei(ordner_id);
CREATE INDEX datei_hash ON datei(inhalt_hash);

CREATE TABLE termin (
    id         TEXT PRIMARY KEY,                        -- Stud.IP-ID
    kurs_id    TEXT NOT NULL REFERENCES kurs(id) ON DELETE CASCADE,
    beginn     TEXT NOT NULL,
    ende       TEXT,
    titel      TEXT,
    art        TEXT,                                    -- z. B. Vorlesung oder Labor
    raum       TEXT,
    faellt_aus INTEGER NOT NULL DEFAULT 0 CHECK (faellt_aus IN (0, 1)),
    CHECK (ende IS NULL OR ende >= beginn)
);
CREATE INDEX termin_beginn ON termin(beginn);
CREATE INDEX termin_kurs ON termin(kurs_id);

CREATE TABLE ankuendigung (
    id              TEXT PRIMARY KEY,                   -- Stud.IP-ID
    kurs_id         TEXT NOT NULL REFERENCES kurs(id) ON DELETE CASCADE,
    titel           TEXT NOT NULL,
    inhalt          TEXT NOT NULL DEFAULT '',           -- Text ohne HTML
    veroeffentlicht TEXT NOT NULL,
    gelesen_am      TEXT                                -- nur lokal (US-11 AK5)
);
CREATE INDEX ankuendigung_kurs ON ankuendigung(kurs_id);

CREATE TABLE nachricht (
    id          TEXT PRIMARY KEY,                       -- Stud.IP-ID
    absender_id TEXT REFERENCES person(id),             -- NULL bei Systemnachrichten
    betreff     TEXT NOT NULL,
    inhalt      TEXT NOT NULL DEFAULT '',               -- Text ohne HTML
    gesendet    TEXT NOT NULL,
    gelesen_am  TEXT                                    -- nur lokal (US-16 AK5)
);
CREATE INDEX nachricht_absender ON nachricht(absender_id);
CREATE INDEX nachricht_gesendet ON nachricht(gesendet);

-- Zuordnung Nachricht → Modul über die Lehrenden, nicht gespeichert (US-16 AK2, AK3)
CREATE VIEW nachricht_modul AS
SELECT DISTINCT n.id AS nachricht_id, k.modul_id
FROM nachricht n
JOIN kurs_lehrende kl ON kl.person_id = n.absender_id
JOIN kurs k ON k.id = kl.kurs_id;

-- Suchindex (ADR-06) ------------------------------------------------------------

CREATE TABLE abschnitt (
    id              INTEGER PRIMARY KEY,                -- rowid, zugleich Schlüssel im FTS5-Index
    modul_id        TEXT REFERENCES modul(id) ON DELETE CASCADE,  -- NULL bei allgemeinen Nachrichten
    datei_id        TEXT REFERENCES datei(id) ON DELETE CASCADE,
    ankuendigung_id TEXT REFERENCES ankuendigung(id) ON DELETE CASCADE,
    nachricht_id    TEXT REFERENCES nachricht(id) ON DELETE CASCADE,
    seite           INTEGER CHECK (seite >= 1),         -- Seite oder Folie, nur bei Dateien
    tokens          INTEGER NOT NULL CHECK (tokens BETWEEN 1 AND 400),
    inhalt          TEXT NOT NULL,
    -- genau eine Quelle
    CHECK ((datei_id IS NOT NULL) + (ankuendigung_id IS NOT NULL) + (nachricht_id IS NOT NULL) = 1),
    CHECK (seite IS NULL OR datei_id IS NOT NULL),
    CHECK (modul_id IS NOT NULL OR nachricht_id IS NOT NULL)
);
CREATE INDEX abschnitt_modul ON abschnitt(modul_id);
CREATE INDEX abschnitt_datei ON abschnitt(datei_id);
CREATE INDEX abschnitt_ankuendigung ON abschnitt(ankuendigung_id);
CREATE INDEX abschnitt_nachricht ON abschnitt(nachricht_id);

-- Volltextindex über abschnitt.inhalt ohne zweite Kopie des Textes (external content)
CREATE VIRTUAL TABLE abschnitt_fts USING fts5(
    inhalt,
    content = 'abschnitt',
    content_rowid = 'id',
    tokenize = 'unicode61 remove_diacritics 2'
);

CREATE TRIGGER abschnitt_ai AFTER INSERT ON abschnitt BEGIN
    INSERT INTO abschnitt_fts(rowid, inhalt) VALUES (new.id, new.inhalt);
END;
CREATE TRIGGER abschnitt_ad AFTER DELETE ON abschnitt BEGIN
    INSERT INTO abschnitt_fts(abschnitt_fts, rowid, inhalt) VALUES ('delete', old.id, old.inhalt);
END;
CREATE TRIGGER abschnitt_au AFTER UPDATE OF inhalt ON abschnitt BEGIN
    INSERT INTO abschnitt_fts(abschnitt_fts, rowid, inhalt) VALUES ('delete', old.id, old.inhalt);
    INSERT INTO abschnitt_fts(rowid, inhalt) VALUES (new.id, new.inhalt);
END;

-- Technische Tabellen ----------------------------------------------------------

CREATE TABLE sync_lauf (
    id            INTEGER PRIMARY KEY,
    beginn        TEXT NOT NULL,
    ende          TEXT,
    status        TEXT NOT NULL CHECK (status IN ('LAEUFT', 'FERTIG', 'ABGEBROCHEN')),
    neu           INTEGER NOT NULL DEFAULT 0 CHECK (neu >= 0),
    geaendert     INTEGER NOT NULL DEFAULT 0 CHECK (geaendert >= 0),
    entfernt      INTEGER NOT NULL DEFAULT 0 CHECK (entfernt >= 0),
    uebersprungen INTEGER NOT NULL DEFAULT 0 CHECK (uebersprungen >= 0)
);

CREATE TABLE einstellung (
    schluessel TEXT PRIMARY KEY,                        -- z. B. "benutzer"; keine Geheimnisse (NFR-01)
    wert       TEXT NOT NULL
);
