/**
 * Unit-Tests der Fristen-Regeln (US-12, US-14), TC-U20 bis TC-U27 und TC-U47.
 * Grenzwerte: 0/1 verbleibende Tage, 4/5 Tage Signalfarbe, Fälligkeit genau jetzt.
 */

import { describe, expect, it } from "vitest";
import {
  FristHerkunft,
  MELDUNG_PFLICHTFELD,
  MELDUNG_UNGUELTIG,
  MELDUNG_VERGANGENHEIT,
  fristAusTermin,
  fristPruefen,
  istAbgabetermin,
  istAenderbar,
  istAnstehend,
  istDringend,
  istWiederherstellbar,
  nachFaelligkeit,
  tageKurz,
  verbleibendeTage,
} from "@/lib/domaene/fristen";
import type { Frist } from "@/lib/domaene/fristen";
import type { Termin } from "@/lib/domaene/modelle";

const JETZT = new Date(2026, 10, 30, 15, 0); // Mo, 30.11.2026, 15:00

function frist(faellig: Date, teil: Partial<Frist> = {}): Frist {
  return { id: "f", modulId: "m", titel: "Abgabe", faellig, mitUhrzeit: true, herkunft: FristHerkunft.EIGEN, erledigtAm: null, ...teil };
}

describe("TC-U20 verbleibende Kalendertage (US-12 AK1)", () => {
  it.each([
    ["heute 23:59", new Date(2026, 10, 30, 23, 59), 0],
    ["morgen 00:01 (1 Tag, Grenzwert)", new Date(2026, 11, 1, 0, 1), 1],
    ["morgen 23:59", new Date(2026, 11, 1, 23, 59), 1],
    ["in 4 Tagen", new Date(2026, 11, 4, 8, 0), 4],
    ["über den Jahreswechsel", new Date(2027, 0, 1, 12, 0), 32],
  ])("%s", (_, faellig, tage) => expect(verbleibendeTage(faellig, JETZT)).toBe(tage));

  it("über die Zeitumstellung im März (23-Stunden-Tag)", () => {
    expect(verbleibendeTage(new Date(2027, 2, 29, 12), new Date(2027, 2, 27, 12))).toBe(2);
  });

  it("Kurzform", () => {
    expect(tageKurz(4)).toBe("T−4");
    expect(tageKurz(0)).toBe("heute");
  });
});

describe("TC-U21 Signalfarbe ab höchstens 4 Tagen (US-12 AK4)", () => {
  it("3 Tage: Signal (Grenznachbar)", () => expect(istDringend(frist(new Date(2026, 11, 3, 12)), JETZT)).toBe(true));
  it("4 Tage: Signal (Grenzwert)", () => expect(istDringend(frist(new Date(2026, 11, 4, 12)), JETZT)).toBe(true));
  it("5 Tage: kein Signal (Grenzwert)", () => expect(istDringend(frist(new Date(2026, 11, 5, 12)), JETZT)).toBe(false));
});

describe("TC-U22 anstehend (US-12 AK5, AK6)", () => {
  it("offen und in der Zukunft", () => expect(istAnstehend(frist(new Date(2026, 11, 1)), JETZT)).toBe(true));
  it("genau jetzt fällig (Grenzwert)", () => expect(istAnstehend(frist(JETZT), JETZT)).toBe(true));
  it("eine Minute abgelaufen", () => expect(istAnstehend(frist(new Date(2026, 10, 30, 14, 59)), JETZT)).toBe(false));
  it("abgehakt", () => expect(istAnstehend(frist(new Date(2026, 11, 1), { erledigtAm: JETZT }), JETZT)).toBe(false));
});

describe("TC-U23 Eingabe prüfen (US-14 AK1–AK4)", () => {
  const basis = { modulId: "m", titel: "Lerngruppe", datum: "2026-12-08" };

  it("gültig ohne Uhrzeit: fällig um 23:59 (AK2)", () => {
    const e = fristPruefen(basis, JETZT);
    expect(e.fehler).toEqual({});
    expect(e.faellig).toEqual(new Date(2026, 11, 8, 23, 59));
    expect(e.mitUhrzeit).toBe(false);
  });
  it("gültig mit Uhrzeit", () => {
    const e = fristPruefen({ ...basis, uhrzeit: "12:30" }, JETZT);
    expect(e.faellig).toEqual(new Date(2026, 11, 8, 12, 30));
    expect(e.mitUhrzeit).toBe(true);
  });
  it("Titel fehlt (AK3)", () => expect(fristPruefen({ ...basis, titel: "  " }, JETZT).fehler).toEqual({ titel: MELDUNG_PFLICHTFELD }));
  it("Datum fehlt (AK3)", () => expect(fristPruefen({ ...basis, datum: "" }, JETZT).fehler).toEqual({ datum: MELDUNG_PFLICHTFELD }));
  it("beides fehlt (AK3)", () => {
    expect(fristPruefen({ modulId: "m", titel: "", datum: "" }, JETZT).fehler).toEqual({ titel: MELDUNG_PFLICHTFELD, datum: MELDUNG_PFLICHTFELD });
  });
  it("gestern (AK4)", () => expect(fristPruefen({ ...basis, datum: "2026-11-29" }, JETZT).fehler.datum).toBe(MELDUNG_VERGANGENHEIT));
  it("heute ohne Uhrzeit ist noch gültig (Grenzwert)", () => expect(fristPruefen({ ...basis, datum: "2026-11-30" }, JETZT).fehler).toEqual({}));
  it("heute vor einer Minute (Grenzwert, AK4)", () => {
    expect(fristPruefen({ ...basis, datum: "2026-11-30", uhrzeit: "14:59" }, JETZT).fehler.datum).toBe(MELDUNG_VERGANGENHEIT);
  });
  it("31. Februar ist ungültig", () => expect(fristPruefen({ ...basis, datum: "2027-02-31" }, JETZT).fehler.datum).toBe(MELDUNG_UNGUELTIG));
  it("Uhrzeit 23:59 ist gültig (Grenzwert)", () => {
    const e = fristPruefen({ ...basis, uhrzeit: "23:59" }, JETZT);
    expect(e.fehler).toEqual({});
    expect(e.faellig).toEqual(new Date(2026, 11, 8, 23, 59));
  });
  it("Uhrzeit 00:00 ist gültig (Grenzwert)", () => expect(fristPruefen({ ...basis, uhrzeit: "00:00" }, JETZT).fehler).toEqual({}));
  it("heute genau jetzt ist noch gültig (Grenzwert, AK4)", () => {
    expect(fristPruefen({ ...basis, datum: "2026-11-30", uhrzeit: "15:00" }, JETZT).fehler).toEqual({});
  });
  it("Uhrzeit 24:00 ist ungültig", () => expect(fristPruefen({ ...basis, uhrzeit: "24:00" }, JETZT).fehler.uhrzeit).toBe(MELDUNG_UNGUELTIG));
});

describe("TC-U24 Abgaben aus Stud.IP-Terminen (US-12)", () => {
  const termin = (titel: string, teil: Partial<Termin> = {}): Termin => ({
    id: "t1", kursId: "k", beginn: new Date(2026, 11, 3, 12), ende: null, titel, art: null, raum: null, gruppe: null, faelltAus: false, ...teil,
  });
  it.each([
    ["Abgabe Übungsblatt 5", true],
    ["Deadline Projekt", true],
    ["Vorlesung", false],
    ["Abgabenordnung", false],
  ])("%s", (titel, erwartet) => expect(istAbgabetermin(termin(titel))).toBe(erwartet));
  it("Art „Abgabe“ genügt", () => expect(istAbgabetermin(termin("Blatt 5", { art: "Abgabe" }))).toBe(true));
  it("ausgefallener Termin ist keine Frist", () => expect(istAbgabetermin(termin("Abgabe", { faelltAus: true }))).toBe(false));
  it("abgeleitete Frist", () => {
    const f = fristAusTermin(termin("Abgabe Blatt 5"), "m");
    expect(f).toMatchObject({ id: "studip-t1", modulId: "m", herkunft: FristHerkunft.STUDIP, mitUhrzeit: true });
    expect(istAenderbar(f)).toBe(false);
  });
});

describe("TC-U25 Sortierung (US-12 AK2)", () => {
  it("aufsteigend nach Fälligkeit, bei Gleichstand nach Titel", () => {
    const a = frist(new Date(2026, 11, 5), { titel: "B" });
    const b = frist(new Date(2026, 11, 2), { titel: "Z" });
    const c = frist(new Date(2026, 11, 5), { titel: "A" });
    expect([a, b, c].sort(nachFaelligkeit).map((f) => f.titel)).toEqual(["Z", "A", "B"]);
  });
});

describe("TC-U47 wiederherstellbar (US-12 AK8)", () => {
  it("abgehakt und noch nicht fällig", () => expect(istWiederherstellbar(frist(new Date(2026, 11, 1), { erledigtAm: JETZT }), JETZT)).toBe(true));
  it("abgehakt und genau jetzt fällig (Grenzwert)", () => expect(istWiederherstellbar(frist(JETZT, { erledigtAm: JETZT }), JETZT)).toBe(true));
  it("abgehakt und eine Minute abgelaufen (Grenzwert)", () => {
    expect(istWiederherstellbar(frist(new Date(2026, 10, 30, 14, 59), { erledigtAm: JETZT }), JETZT)).toBe(false);
  });
  it("nicht abgehakt", () => expect(istWiederherstellbar(frist(new Date(2026, 11, 1)), JETZT)).toBe(false));
});
