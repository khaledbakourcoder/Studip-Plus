/**
 * SQLite-Verbindung (ADR-03) mit better-sqlite3 (ADR-09).
 *
 * better-sqlite3 arbeitet synchron. Da Node.js nur einen Thread für JavaScript hat,
 * braucht es keine Sperre wie früher in Python; Transaktionen lassen sich schachteln.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import BetterSqlite3 from "better-sqlite3";
import type { Database } from "better-sqlite3";
import { SCHEMA } from "./schema";

/** Zeitpunkt als ISO-8601-Text in UTC ohne Millisekunden (docs/design/03-datenmodell.md). */
export function zuText(zeitpunkt: Date | null | undefined): string | null {
  if (!zeitpunkt) return null;
  return zeitpunkt.toISOString().replace(/\.\d{3}Z$/, "Z");
}

/** Wandelt einen gespeicherten ISO-Text in ein Datum, leer in `null`. */
export function ausText(text: string | null | undefined): Date | null {
  return text ? new Date(text) : null;
}

/** Verbindung zur SQLite-Datenbank mit WAL-Modus, Schema und verschachtelbaren Transaktionen (ADR-03). */
export class Datenbank {
  readonly verbindung: Database;
  private tiefe = 0;

  /** Öffnet die Datenbank und legt fehlende Tabellen an. `":memory:"` für Tests. */
  constructor(pfad: string) {
    this.verbindung = new BetterSqlite3(pfad);
    this.verbindung.pragma("journal_mode = WAL");
    this.verbindung.pragma("foreign_keys = ON");
    this.verbindung.exec(SCHEMA);
  }

  /** Alles in `arbeit` wird gemeinsam gespeichert oder verworfen (NFR-06). */
  transaktion<T>(arbeit: () => T): T {
    const aussen = this.tiefe === 0;
    if (aussen) this.verbindung.exec("BEGIN");
    this.tiefe += 1;
    try {
      const ergebnis = arbeit();
      this.tiefe -= 1;
      if (aussen) this.verbindung.exec("COMMIT");
      return ergebnis;
    } catch (fehler) {
      this.tiefe -= 1;
      if (aussen) this.verbindung.exec("ROLLBACK");
      throw fehler;
    }
  }

  alle<T = Record<string, unknown>>(sql: string, ...parameter: unknown[]): T[] {
    return this.verbindung.prepare(sql).all(...parameter) as T[];
  }

  eine<T = Record<string, unknown>>(sql: string, ...parameter: unknown[]): T | undefined {
    return this.verbindung.prepare(sql).get(...parameter) as T | undefined;
  }

  ausfuehren(sql: string, ...parameter: unknown[]): { changes: number; lastInsertRowid: number | bigint } {
    return this.verbindung.prepare(sql).run(...parameter);
  }

  schliessen(): void {
    this.verbindung.close();
  }
}
