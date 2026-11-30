/**
 * Unit-Tests der Spaltenberechnung der Zeitleiste (TC-U45, US-13, BUG-09).
 * Äquivalenzklassen: keine Überschneidung, Überschneidung, Berührung an der Grenze,
 * Kette über drei Termine, Termin ohne Ende.
 */

import { describe, expect, it } from "vitest";
import { spalten } from "../../src/app/_komponenten/zeitleiste-spalten";
import type { ZeitraumMitId } from "../../src/app/_komponenten/zeitleiste-spalten";

/** Termin am 30.11.2026 in Ortszeit, Uhrzeiten als "HH:MM". */
function termin(id: string, von: string, bis: string | null): ZeitraumMitId {
  const iso = (hm: string) => new Date(`2026-11-30T${hm}:00`).toISOString();
  return { id, beginn: iso(von), ende: bis ? iso(bis) : null };
}

describe("TC-U45 Spalten der Zeitleiste (US-13 AK1, BUG-09)", () => {
  it("ohne Überschneidung: jeder Termin hat die volle Breite", () => {
    const lage = spalten([termin("a", "08:00", "09:30"), termin("b", "10:00", "11:30")]);
    expect(lage.get("a")).toEqual({ spalte: 0, anzahl: 1 });
    expect(lage.get("b")).toEqual({ spalte: 0, anzahl: 1 });
  });

  it("mit Überschneidung: die Termine stehen nebeneinander", () => {
    const lage = spalten([termin("labor", "08:15", "11:30"), termin("vorlesung", "08:30", "11:45")]);
    expect(lage.get("labor")).toEqual({ spalte: 0, anzahl: 2 });
    expect(lage.get("vorlesung")).toEqual({ spalte: 1, anzahl: 2 });
  });

  it("Grenzwert: endet einer, wenn der nächste beginnt, überschneiden sie sich nicht", () => {
    const lage = spalten([termin("a", "08:00", "10:00"), termin("b", "10:00", "12:00")]);
    expect(lage.get("a")).toEqual({ spalte: 0, anzahl: 1 });
    expect(lage.get("b")).toEqual({ spalte: 0, anzahl: 1 });
  });

  it("Kette: eine frei gewordene Spalte wird wiederverwendet, die Gruppe behält zwei Spalten", () => {
    const lage = spalten([termin("a", "08:00", "10:00"), termin("b", "09:00", "12:00"), termin("c", "10:30", "11:30")]);
    expect(lage.get("a")).toEqual({ spalte: 0, anzahl: 2 });
    expect(lage.get("b")).toEqual({ spalte: 1, anzahl: 2 });
    expect(lage.get("c")).toEqual({ spalte: 0, anzahl: 2 });
  });

  it("ohne Ende gilt eine Stunde ab Beginn", () => {
    const lage = spalten([termin("a", "08:00", null), termin("b", "08:30", "09:00"), termin("c", "09:00", "10:00")]);
    expect(lage.get("a")).toEqual({ spalte: 0, anzahl: 2 });
    expect(lage.get("b")).toEqual({ spalte: 1, anzahl: 2 });
    expect(lage.get("c")).toEqual({ spalte: 0, anzahl: 1 });
  });

  it("Reihenfolge der Eingabe spielt keine Rolle", () => {
    const lage = spalten([termin("spaet", "08:30", "11:45"), termin("frueh", "08:15", "11:30")]);
    expect(lage.get("frueh")?.spalte).toBe(0);
    expect(lage.get("spaet")?.spalte).toBe(1);
  });
});
