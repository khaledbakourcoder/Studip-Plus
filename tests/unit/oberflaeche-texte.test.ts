/**
 * Unit-Tests der Texte der Oberfläche (TC-U48, US-11 AK6).
 * Äquivalenzklassen: Einzahl/Mehrzahl, Bereich (alle Module, ein Modul, „Allgemein“), Filter nach Art.
 */

import { describe, expect, it } from "vitest";
import { gelesenRueckfrage } from "../../src/app/_komponenten/format";

describe("TC-U48 Rückfrage vor „Alle als gelesen markieren“ (US-11 AK6)", () => {
  it("Mehrzahl in einem Modul", () => {
    expect(gelesenRueckfrage(7, "Datenbanksysteme")).toBe(
      "7 ungelesene Einträge in „Datenbanksysteme“ als gelesen markieren? Das gilt nur in dieser App, in Stud.IP ändert sich nichts.",
    );
  });

  it("Einzahl (Grenzwert) über alle Module", () => {
    expect(gelesenRueckfrage(1, null)).toMatch(/^1 ungelesenen Eintrag in allen Modulen als gelesen markieren\?/);
  });

  it("Bereich „Allgemein“", () => expect(gelesenRueckfrage(2, "Allgemein")).toMatch(/^2 ungelesene Einträge in „Allgemein“/));

  it("Filter nach Art: Nachrichten, Ankündigungen, Dateien", () => {
    expect(gelesenRueckfrage(3, null, "NACHRICHT")).toMatch(/^3 ungelesene Nachrichten /);
    expect(gelesenRueckfrage(1, null, "ANKUENDIGUNG")).toMatch(/^1 ungelesene Ankündigung /);
    expect(gelesenRueckfrage(4, null, "DATEI")).toMatch(/^4 ungelesene Dateien /);
  });

  it("unbekannte Art fällt auf „Einträge“ zurück", () => expect(gelesenRueckfrage(5, null, "XYZ")).toMatch(/^5 ungelesene Einträge /));

  it("nennt, dass Stud.IP unverändert bleibt (US-11 AK5)", () => expect(gelesenRueckfrage(2, null)).toContain("in Stud.IP ändert sich nichts"));
});
