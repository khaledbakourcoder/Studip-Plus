/**
 * Repository für Fachobjekte und Sync-Zustand (Entwurfsmuster Repository, ADR-03).
 *
 * Dienste kennen nur `IRepository`. SQL steht ausschließlich hier und im Suchindex.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import type { Frist, FristHerkunft } from "../domaene/fristen";
import { QuellenTyp, endung, groesseLesbar, modulFuerNachricht, modulIdVon } from "../domaene/modelle";
import type { DateiStatus } from "../domaene/modelle";
import type {
  Ankuendigung,
  Datei,
  Kurs,
  Lehrende,
  Modul,
  Nachricht,
  Neuigkeit,
  Ordner,
  Person,
  Semester,
  SyncErgebnis,
  Termin,
} from "../domaene/modelle";
import type {
  DateiMitOrt,
  IRepository,
  ModulDetails,
  OrdnerEintrag,
  TerminMitModul,
} from "../domaene/schnittstellen";
import { ausText, zuText } from "./datenbank";
import type { Datenbank } from "./datenbank";

type Zeile = Record<string, unknown>;

function text(wert: unknown): string | null {
  return wert === null || wert === undefined ? null : String(wert);
}

function zuDatei(z: Zeile): Datei {
  return {
    id: String(z.id),
    ordnerId: String(z.ordner_id),
    dateiId: String(z.datei_id),
    name: String(z.name),
    chdate: ausText(text(z.chdate)) as Date,
    groesse: Number(z.groesse),
    mimeTyp: text(z.mime_typ),
    nutzungsbedingung: text(z.nutzungsbedingung),
    herunterladbar: true,
    status: z.status as DateiStatus,
    grund: text(z.grund),
    lokalerPfad: text(z.lokaler_pfad),
    markdownPfad: text(z.markdown_pfad),
    inhaltHash: text(z.inhalt_hash),
    gelesenAm: ausText(text(z.gelesen_am)),
  };
}

function zuTermin(z: Zeile): Termin {
  return {
    id: String(z.id),
    kursId: String(z.kurs_id),
    beginn: ausText(text(z.beginn)) as Date,
    ende: ausText(text(z.ende)),
    titel: text(z.titel),
    art: text(z.art),
    raum: text(z.raum),
    gruppe: text(z.gruppe),
    faelltAus: Boolean(z.faellt_aus),
  };
}

function zuFrist(z: Zeile): Frist {
  return {
    id: String(z.id),
    modulId: String(z.modul_id),
    titel: String(z.titel),
    faellig: ausText(text(z.faellig)) as Date,
    mitUhrzeit: Boolean(z.mit_uhrzeit),
    herkunft: z.herkunft as FristHerkunft,
    erledigtAm: ausText(text(z.erledigt_am)),
  };
}

const TABELLE_FUER_TYP: Record<QuellenTyp, string> = {
  [QuellenTyp.DATEI]: "datei",
  [QuellenTyp.ANKUENDIGUNG]: "ankuendigung",
  [QuellenTyp.NACHRICHT]: "nachricht",
};

/** Adapter für `IRepository`: speichert alle Fachobjekte in SQLite (ADR-03). Bekannter Code-Smell „Large Class“, siehe Coding-Standard §8. */
export class SqliteRepository implements IRepository {
  constructor(private readonly db: Datenbank) {}

  transaktion<T>(arbeit: () => T): T {
    return this.db.transaktion(arbeit);
  }

  // --- Einstellungen und Sync-Protokoll ------------------------------------------

  einstellungLesen(schluessel: string): string | null {
    return this.db.eine<{ wert: string }>("SELECT wert FROM einstellung WHERE schluessel = ?", schluessel)?.wert ?? null;
  }

  einstellungSchreiben(schluessel: string, wert: string): void {
    this.db.ausfuehren(
      "INSERT INTO einstellung (schluessel, wert) VALUES (?, ?) ON CONFLICT(schluessel) DO UPDATE SET wert = excluded.wert",
      schluessel,
      wert,
    );
  }

  einstellungLoeschen(schluessel: string): void {
    this.db.ausfuehren("DELETE FROM einstellung WHERE schluessel = ?", schluessel);
  }

  istErsterSync(): boolean {
    return !this.db.eine("SELECT 1 FROM sync_lauf WHERE status = 'FERTIG' LIMIT 1");
  }

  syncBeginnen(jetzt: Date): number {
    return Number(this.db.ausfuehren("INSERT INTO sync_lauf (beginn, status) VALUES (?, 'LAEUFT')", zuText(jetzt)).lastInsertRowid);
  }

  syncBeenden(laufId: number, e: SyncErgebnis, status: "FERTIG" | "ABGEBROCHEN", jetzt: Date): void {
    this.db.ausfuehren(
      "UPDATE sync_lauf SET ende = ?, status = ?, neu = ?, geaendert = ?, entfernt = ?, uebersprungen = ? WHERE id = ?",
      zuText(jetzt),
      status,
      e.neu,
      e.geaendert,
      e.entfernt,
      e.uebersprungen,
      laufId,
    );
  }

  letzterSync(): Date | null {
    return ausText(this.db.eine<{ ende: string | null }>("SELECT max(ende) AS ende FROM sync_lauf WHERE status = 'FERTIG'")?.ende);
  }

  // --- Stud.IP-Struktur ------------------------------------------------------------

  semesterSpeichern(s: Semester): void {
    this.transaktion(() => {
      if (s.istAktuell) this.db.ausfuehren("UPDATE semester SET ist_aktuell = 0");
      this.db.ausfuehren(
        `INSERT INTO semester (id, titel, beginn, ende, ist_aktuell) VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET titel = excluded.titel, beginn = excluded.beginn,
         ende = excluded.ende, ist_aktuell = excluded.ist_aktuell`,
        s.id,
        s.titel,
        zuText(s.beginn),
        zuText(s.ende),
        s.istAktuell ? 1 : 0,
      );
    });
  }

  /** Speichert den Kurs und legt im MVP ein gleichnamiges Modul an (US-08 AK1). */
  kursSpeichern(kurs: Kurs): void {
    const modulId = modulIdVon(kurs);
    this.transaktion(() => {
      this.db.ausfuehren(
        "INSERT INTO modul (id, name) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET name = excluded.name",
        modulId,
        kurs.titel,
      );
      this.db.ausfuehren(
        `INSERT INTO kurs (id, modul_id, semester_id, nummer, titel, dateibereich_aktiv) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET modul_id = excluded.modul_id, semester_id = excluded.semester_id,
         nummer = excluded.nummer, titel = excluded.titel, dateibereich_aktiv = excluded.dateibereich_aktiv`,
        kurs.id,
        modulId,
        kurs.semesterId ?? null,
        kurs.nummer,
        kurs.titel,
        kurs.dateibereichAktiv ? 1 : 0,
      );
    });
  }

  personSpeichern(p: Person): void {
    this.db.ausfuehren(
      "INSERT INTO person (id, name) VALUES (?, ?) ON CONFLICT(id) DO UPDATE SET name = coalesce(excluded.name, person.name)",
      p.id,
      p.name,
    );
  }

  personenOhneNamen(ids: string[]): string[] {
    if (ids.length === 0) return [];
    const platzhalter = ids.map(() => "?").join(",");
    const bekannt = new Set(
      this.db
        .alle<{ id: string }>(`SELECT id FROM person WHERE name IS NOT NULL AND id IN (${platzhalter})`, ...ids)
        .map((z) => z.id),
    );
    return ids.filter((id) => !bekannt.has(id));
  }

  lehrendeSetzen(kursId: string, lehrende: Lehrende[]): void {
    this.transaktion(() => {
      this.db.ausfuehren("DELETE FROM kurs_lehrende WHERE kurs_id = ?", kursId);
      for (const l of lehrende) {
        this.db.ausfuehren("INSERT INTO person (id) VALUES (?) ON CONFLICT(id) DO NOTHING", l.personId);
        this.db.ausfuehren(
          "INSERT INTO kurs_lehrende (kurs_id, person_id, rolle) VALUES (?, ?, ?) ON CONFLICT DO NOTHING",
          kursId,
          l.personId,
          l.rolle,
        );
      }
    });
  }

  ordnerSpeichern(o: Ordner): void {
    this.db.ausfuehren(
      `INSERT INTO ordner (id, kurs_id, eltern_id, name, typ) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET kurs_id = excluded.kurs_id, eltern_id = excluded.eltern_id,
       name = excluded.name, typ = excluded.typ`,
      o.id,
      o.kursId,
      o.elternId,
      o.name,
      o.typ,
    );
  }

  // --- Dateien ---------------------------------------------------------------------

  dateienDesKurses(kursId: string): Map<string, Datei> {
    const zeilen = this.db.alle<Zeile>(
      "SELECT d.* FROM datei d JOIN ordner o ON o.id = d.ordner_id WHERE o.kurs_id = ?",
      kursId,
    );
    return new Map(zeilen.map((z) => [String(z.id), zuDatei(z)]));
  }

  /** Upsert; `gelesen_am` bleibt erhalten, außer die Datei hat sich geändert. */
  dateiSpeichern(d: Datei, gelesenZuruecksetzen = false): void {
    this.db.ausfuehren(
      `INSERT INTO datei (id, ordner_id, datei_id, name, chdate, groesse, mime_typ, nutzungsbedingung,
                          lokaler_pfad, markdown_pfad, inhalt_hash, status, grund, synchronisiert_am, gelesen_am)
       VALUES (@id, @ordner_id, @datei_id, @name, @chdate, @groesse, @mime_typ, @nutzungsbedingung,
               @lokaler_pfad, @markdown_pfad, @inhalt_hash, @status, @grund, @jetzt, @gelesen_am)
       ON CONFLICT(id) DO UPDATE SET
           ordner_id = excluded.ordner_id, datei_id = excluded.datei_id, name = excluded.name,
           chdate = excluded.chdate, groesse = excluded.groesse, mime_typ = excluded.mime_typ,
           nutzungsbedingung = excluded.nutzungsbedingung, lokaler_pfad = excluded.lokaler_pfad,
           markdown_pfad = excluded.markdown_pfad, inhalt_hash = excluded.inhalt_hash,
           status = excluded.status, grund = excluded.grund, synchronisiert_am = excluded.synchronisiert_am,
           gelesen_am = CASE WHEN @zuruecksetzen THEN NULL ELSE datei.gelesen_am END`,
      {
        id: d.id,
        ordner_id: d.ordnerId,
        datei_id: d.dateiId,
        name: d.name,
        chdate: zuText(d.chdate),
        groesse: d.groesse,
        mime_typ: d.mimeTyp,
        nutzungsbedingung: d.nutzungsbedingung,
        lokaler_pfad: d.lokalerPfad,
        markdown_pfad: d.markdownPfad,
        inhalt_hash: d.inhaltHash,
        status: d.status,
        grund: d.grund,
        jetzt: zuText(new Date()),
        gelesen_am: zuText(d.gelesenAm),
        zuruecksetzen: gelesenZuruecksetzen ? 1 : 0,
      },
    );
  }

  dateiStatusSetzen(dateiId: string, status: DateiStatus, grund: string | null = null): void {
    this.db.ausfuehren("UPDATE datei SET status = ?, grund = ? WHERE id = ?", status, grund, dateiId);
  }

  markdownPfadSetzen(dateiId: string, pfad: string): void {
    this.db.ausfuehren("UPDATE datei SET markdown_pfad = ? WHERE id = ?", pfad, dateiId);
  }

  datei(dateiId: string): Datei | null {
    const z = this.db.eine<Zeile>("SELECT * FROM datei WHERE id = ?", dateiId);
    return z ? zuDatei(z) : null;
  }

  /** ADR-06, Regel 6: inhaltsgleiche Dateien im selben Modul nur einmal indizieren. */
  gleicherInhaltIndiziert(inhaltHash: string, modulId: string, ausserDateiId: string): boolean {
    return Boolean(
      this.db.eine(
        `SELECT 1 FROM abschnitt a JOIN datei d ON d.id = a.datei_id
         WHERE d.inhalt_hash = ? AND a.modul_id = ? AND d.id <> ? LIMIT 1`,
        inhaltHash,
        modulId,
        ausserDateiId,
      ),
    );
  }

  // --- Termine, Ankündigungen, Nachrichten -----------------------------------------

  termineErsetzen(kursId: string, termine: Termin[]): void {
    this.transaktion(() => {
      this.db.ausfuehren("DELETE FROM termin WHERE kurs_id = ?", kursId);
      for (const t of termine) {
        this.db.ausfuehren(
          `INSERT OR REPLACE INTO termin (id, kurs_id, beginn, ende, titel, art, raum, gruppe, faellt_aus)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          t.id,
          kursId,
          zuText(t.beginn),
          zuText(t.ende),
          t.titel,
          t.art,
          t.raum,
          t.gruppe,
          t.faelltAus ? 1 : 0,
        );
      }
    });
  }

  /** Termine im Zeitraum mit Modul (US-13). */
  termineZwischen(von: Date, bis: Date): TerminMitModul[] {
    return this.db
      .alle<Zeile>(
        `SELECT t.*, k.modul_id, m.name AS modul_name FROM termin t JOIN kurs k ON k.id = t.kurs_id
         JOIN modul m ON m.id = k.modul_id WHERE t.beginn >= ? AND t.beginn < ? ORDER BY t.beginn`,
        zuText(von),
        zuText(bis),
      )
      .map((z) => ({ termin: zuTermin(z), modulId: String(z.modul_id), modulName: String(z.modul_name) }));
  }

  kommendeTermine(modulId: string, ab: Date, anzahl: number): Termin[] {
    return this.db
      .alle<Zeile>(
        `SELECT t.* FROM termin t JOIN kurs k ON k.id = t.kurs_id
         WHERE k.modul_id = ? AND coalesce(t.ende, t.beginn) >= ? AND t.faellt_aus = 0 ORDER BY t.beginn LIMIT ?`,
        modulId,
        zuText(ab),
        anzahl,
      )
      .map(zuTermin);
  }

  /** Liefert true, wenn die Ankündigung neu ist oder sich ihr Text geändert hat. */
  ankuendigungSpeichern(a: Ankuendigung, alsGelesen: boolean): boolean {
    return this.transaktion(() => {
      const alt = this.db.eine<{ titel: string; inhalt: string }>("SELECT titel, inhalt FROM ankuendigung WHERE id = ?", a.id);
      if (alt && alt.titel === a.titel && alt.inhalt === a.inhalt) return false;
      this.db.ausfuehren(
        `INSERT INTO ankuendigung (id, kurs_id, titel, inhalt, veroeffentlicht, gelesen_am) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET titel = excluded.titel, inhalt = excluded.inhalt, veroeffentlicht = excluded.veroeffentlicht`,
        a.id,
        a.kursId,
        a.titel,
        a.inhalt,
        zuText(a.veroeffentlicht),
        alsGelesen ? zuText(new Date()) : null,
      );
      return true;
    });
  }

  /** Liefert true, wenn die Nachricht neu ist. `gelesen_am` bleibt erhalten. */
  nachrichtSpeichern(n: Nachricht): boolean {
    return this.transaktion(() => {
      if (n.absenderId) this.personSpeichern({ id: n.absenderId, name: n.absenderName });
      const vorhanden = this.db.eine("SELECT 1 FROM nachricht WHERE id = ?", n.id);
      this.db.ausfuehren(
        `INSERT INTO nachricht (id, absender_id, betreff, inhalt, gesendet, gelesen_am) VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET betreff = excluded.betreff, inhalt = excluded.inhalt,
         gelesen_am = coalesce(nachricht.gelesen_am, excluded.gelesen_am)`,
        n.id,
        n.absenderId,
        n.betreff,
        n.inhalt,
        zuText(n.gesendet),
        zuText(n.gelesenAm),
      );
      return !vorhanden;
    });
  }

  moduleFuerPerson(personId: string | null): string[] {
    if (!personId) return [];
    return this.db
      .alle<{ modul_id: string }>(
        `SELECT DISTINCT k.modul_id FROM kurs_lehrende kl JOIN kurs k ON k.id = kl.kurs_id
         WHERE kl.person_id = ? ORDER BY k.modul_id`,
        personId,
      )
      .map((z) => z.modul_id);
  }

  /** Markiert einen Eintrag nur lokal als gelesen (US-11 AK5, US-16 AK5). */
  alsGelesen(typ: QuellenTyp, objektId: string, jetzt: Date): boolean {
    const tabelle = TABELLE_FUER_TYP[typ];
    return (
      this.db.ausfuehren(`UPDATE ${tabelle} SET gelesen_am = ? WHERE id = ? AND gelesen_am IS NULL`, zuText(jetzt), objektId)
        .changes > 0
    );
  }

  // --- Abfragen für die Oberfläche --------------------------------------------------

  module(): Modul[] {
    return this.db.alle<Modul>("SELECT id, name FROM modul ORDER BY name");
  }

  modul(modulId: string): Modul | null {
    return this.db.eine<Modul>("SELECT id, name FROM modul WHERE id = ?", modulId) ?? null;
  }

  modulDetails(modulId: string): ModulDetails {
    const kurse = this.db.alle<{ nummer: string | null; semester: string }>(
      "SELECT k.nummer, s.titel AS semester FROM kurs k JOIN semester s ON s.id = k.semester_id WHERE k.modul_id = ?",
      modulId,
    );
    const lehrende = this.db.alle<{ name: string; rolle: string }>(
      `SELECT DISTINCT p.name, kl.rolle FROM kurs_lehrende kl JOIN kurs k ON k.id = kl.kurs_id
       JOIN person p ON p.id = kl.person_id WHERE k.modul_id = ? AND p.name IS NOT NULL ORDER BY kl.rolle, p.name`,
      modulId,
    );
    const anzahl = this.db.eine<{ n: number }>(
      `SELECT count(*) AS n FROM datei d JOIN ordner o ON o.id = d.ordner_id JOIN kurs k ON k.id = o.kurs_id
       WHERE k.modul_id = ? AND d.status <> 'ENTFERNT'`,
      modulId,
    );
    return {
      nummern: kurse.map((k) => k.nummer).filter((n): n is string => Boolean(n)),
      semester: kurse[0]?.semester ?? null,
      lehrende: lehrende.filter((z) => z.rolle === "dozent").map((z) => z.name),
      tutoren: lehrende.filter((z) => z.rolle === "tutor").map((z) => z.name),
      dateien: anzahl?.n ?? 0,
    };
  }

  /**
   * Neue oder geänderte Dateien, Ankündigungen und Nachrichten, neueste zuerst.
   * Ohne `modulId` kommen alle Einträge, auch Nachrichten ohne Modul („Allgemein“).
   */
  neuigkeiten(modulId: string | null = null): Neuigkeit[] {
    // Je Quellentyp eine Hilfsmethode (TD-02, Long Method)
    return [...this.neueDateien(modulId), ...this.ankuendigungenAlsNeuigkeit(modulId), ...this.nachrichtenAlsNeuigkeit(modulId)].sort(
      (a, b) => b.datum.getTime() - a.datum.getTime(),
    );
  }

  /** Neue und geänderte Dateien als Neuigkeit, optional nur eines Moduls. */
  private neueDateien(modulId: string | null): Neuigkeit[] {
    const filter = modulId === null ? "" : "AND k.modul_id = @modul";
    const eintraege: Neuigkeit[] = [];
    for (const z of this.db.alle<Zeile>(
      `SELECT d.id, d.name, d.status, d.chdate, d.groesse, d.gelesen_am, o.name AS ordner, k.modul_id, m.name AS modul_name
       FROM datei d JOIN ordner o ON o.id = d.ordner_id JOIN kurs k ON k.id = o.kurs_id JOIN modul m ON m.id = k.modul_id
       WHERE d.status IN ('NEU', 'GEAENDERT') ${filter}`,
      { modul: modulId },
    )) {
      const art = z.status === "NEU" ? "Neue" : "Geänderte";
      const typ = endung(String(z.name)).replace(".", "").toUpperCase() || "Datei";
      eintraege.push({
        typ: QuellenTyp.DATEI,
        id: String(z.id),
        titel: String(z.name),
        unterzeile: `${art} Datei in ${z.ordner}`,
        datum: ausText(text(z.chdate)) as Date,
        gelesen: z.gelesen_am !== null,
        modulId: String(z.modul_id),
        modulName: String(z.modul_name),
        text: `${typ} · ${groesseLesbar(Number(z.groesse))} · Ordner ${z.ordner}`,
      });
    }
    return eintraege;
  }

  /** Ankündigungen als Neuigkeit, optional nur eines Moduls. */
  private ankuendigungenAlsNeuigkeit(modulId: string | null): Neuigkeit[] {
    const filter = modulId === null ? "" : "AND k.modul_id = @modul";
    const eintraege: Neuigkeit[] = [];
    for (const z of this.db.alle<Zeile>(
      `SELECT a.id, a.titel, a.inhalt, a.veroeffentlicht, a.gelesen_am, k.modul_id, m.name AS modul_name, k.titel AS kurs
       FROM ankuendigung a JOIN kurs k ON k.id = a.kurs_id JOIN modul m ON m.id = k.modul_id
       WHERE 1 = 1 ${filter}`,
      { modul: modulId },
    )) {
      eintraege.push({
        typ: QuellenTyp.ANKUENDIGUNG,
        id: String(z.id),
        titel: String(z.titel),
        unterzeile: `Ankündigung im Kurs ${z.kurs}`,
        datum: ausText(text(z.veroeffentlicht)) as Date,
        gelesen: z.gelesen_am !== null,
        modulId: String(z.modul_id),
        modulName: String(z.modul_name),
        text: String(z.inhalt),
      });
    }
    return eintraege;
  }

  /** Nachrichten als Neuigkeit, jede nur einmal beim passendsten Modul; ohne `modulId` auch „Allgemein“. */
  private nachrichtenAlsNeuigkeit(modulId: string | null): Neuigkeit[] {
    const eintraege: Neuigkeit[] = [];
    const filterNachricht = modulId === null ? "" : "WHERE nm.modul_id = @modul";
    // Eine Nachricht kann über mehrere Module laufen (US-16 AK3); hier nur einmal, beim passendsten Modul (BUG-14)
    const nachrichten = new Map<string, { zeile: Zeile; module: { id: string; name: string }[] }>();
    for (const z of this.db.alle<Zeile>(
      `SELECT n.id, n.betreff, n.inhalt, n.gesendet, n.gelesen_am, p.name AS absender, nm.modul_id, m.name AS modul_name
       FROM nachricht n
       LEFT JOIN person p ON p.id = n.absender_id
       LEFT JOIN nachricht_modul nm ON nm.nachricht_id = n.id
       LEFT JOIN modul m ON m.id = nm.modul_id
       ${filterNachricht}
       ORDER BY m.name`,
      { modul: modulId },
    )) {
      const id = String(z.id);
      if (!nachrichten.has(id)) nachrichten.set(id, { zeile: z, module: [] });
      const modulIdText = text(z.modul_id);
      if (modulIdText) nachrichten.get(id)!.module.push({ id: modulIdText, name: String(z.modul_name) });
    }
    for (const [id, { zeile: z, module }] of nachrichten) {
      const modul = modulFuerNachricht(String(z.betreff), module);
      eintraege.push({
        typ: QuellenTyp.NACHRICHT,
        id,
        titel: String(z.betreff),
        unterzeile: text(z.absender) ?? "Stud.IP",
        datum: ausText(text(z.gesendet)) as Date,
        gelesen: z.gelesen_am !== null,
        modulId: modul?.id ?? null,
        modulName: modul?.name ?? null,
        text: String(z.inhalt),
      });
    }
    return eintraege;
  }

  dateienDesModuls(modulId: string): DateiMitOrt[] {
    return this.db
      .alle<Zeile>(
        `SELECT d.*, o.name AS ordner, k.modul_id, m.name AS modul_name FROM datei d
         JOIN ordner o ON o.id = d.ordner_id JOIN kurs k ON k.id = o.kurs_id JOIN modul m ON m.id = k.modul_id
         WHERE k.modul_id = ? AND d.status <> 'ENTFERNT' ORDER BY d.chdate DESC, d.name`,
        modulId,
      )
      .map(zuDateiMitOrt);
  }

  ordnerDesModuls(modulId: string): OrdnerEintrag[] {
    return this.db
      .alle<Zeile>(
        `SELECT o.id, o.name, o.eltern_id, k.titel AS kurs_titel FROM ordner o JOIN kurs k ON k.id = o.kurs_id
         WHERE k.modul_id = ? ORDER BY o.name`,
        modulId,
      )
      .map((z) => ({ id: String(z.id), name: String(z.name), elternId: text(z.eltern_id), kursTitel: String(z.kurs_titel) }));
  }

  alleDateien(): DateiMitOrt[] {
    return this.db
      .alle<Zeile>(
        `SELECT d.*, o.name AS ordner, k.modul_id, m.name AS modul_name FROM datei d JOIN ordner o ON o.id = d.ordner_id
         JOIN kurs k ON k.id = o.kurs_id JOIN modul m ON m.id = k.modul_id WHERE d.status <> 'ENTFERNT' ORDER BY d.chdate DESC`,
      )
      .map(zuDateiMitOrt);
  }

  // --- Fristen (US-12, US-14) ----------------------------------------------------------

  /** Ersetzt die Fristen aus Stud.IP eines Moduls; der Erledigt-Status bleibt erhalten. */
  fristenStudipErsetzen(modulId: string, fristen: Frist[]): void {
    this.transaktion(() => {
      const ids = fristen.map((f) => f.id);
      const platzhalter = ids.map(() => "?").join(",");
      this.db.ausfuehren(
        `DELETE FROM frist WHERE modul_id = ? AND herkunft = 'STUDIP' ${ids.length ? `AND id NOT IN (${platzhalter})` : ""}`,
        modulId,
        ...ids,
      );
      for (const f of fristen) {
        this.db.ausfuehren(
          `INSERT INTO frist (id, modul_id, titel, faellig, mit_uhrzeit, herkunft, erledigt_am) VALUES (?, ?, ?, ?, ?, 'STUDIP', NULL)
           ON CONFLICT(id) DO UPDATE SET modul_id = excluded.modul_id, titel = excluded.titel,
           faellig = excluded.faellig, mit_uhrzeit = excluded.mit_uhrzeit`,
          f.id,
          modulId,
          f.titel,
          zuText(f.faellig),
          f.mitUhrzeit ? 1 : 0,
        );
      }
    });
  }

  fristSpeichern(f: Frist): void {
    this.db.ausfuehren(
      `INSERT INTO frist (id, modul_id, titel, faellig, mit_uhrzeit, herkunft, erledigt_am) VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET modul_id = excluded.modul_id, titel = excluded.titel, faellig = excluded.faellig,
       mit_uhrzeit = excluded.mit_uhrzeit, erledigt_am = excluded.erledigt_am`,
      f.id,
      f.modulId,
      f.titel,
      zuText(f.faellig),
      f.mitUhrzeit ? 1 : 0,
      f.herkunft,
      zuText(f.erledigtAm),
    );
  }

  frist(fristId: string): Frist | null {
    const z = this.db.eine<Zeile>("SELECT * FROM frist WHERE id = ?", fristId);
    return z ? zuFrist(z) : null;
  }

  fristLoeschen(fristId: string): void {
    this.db.ausfuehren("DELETE FROM frist WHERE id = ?", fristId);
  }

  fristen(modulId: string | null = null): Frist[] {
    const zeilen =
      modulId === null
        ? this.db.alle<Zeile>("SELECT * FROM frist ORDER BY faellig")
        : this.db.alle<Zeile>("SELECT * FROM frist WHERE modul_id = ? ORDER BY faellig", modulId);
    return zeilen.map(zuFrist);
  }
}

function zuDateiMitOrt(z: Zeile): DateiMitOrt {
  return {
    datei: zuDatei(z),
    ordner: String(z.ordner),
    ordnerId: String(z.ordner_id),
    modulId: String(z.modul_id),
    modulName: String(z.modul_name),
  };
}

