/**
 * Unit-Tests der Fachregeln (docs/testing/02-testfaelle.md, TC-U01 bis TC-U12).
 * Testfälle nach Äquivalenzklassen und Grenzwerten.
 */

import { describe, expect, it } from "vitest";
import {
  BYTES_PRO_KB,
  BYTES_PRO_MB,
  DateiStatus,
  MAX_DATEIGROESSE,
  QuellenTyp,
  aktuellesSemester,
  ausschlussgrund,
  ausschnitt,
  dateiHatSichGeaendert,
  endung,
  groesseLesbar,
  kursLiegtIn,
  modulFuerNachricht,
  modulIdVon,
  quelleBeschreiben,
  terminLaeuft,
  tokensSchaetzen,
} from "@/lib/domaene/modelle";
import type { Datei, Kurs, Semester, Termin, Treffer } from "@/lib/domaene/modelle";

function datei(teil: Partial<Datei> = {}): Datei {
  return {
    id: "f1", ordnerId: "o1", dateiId: "x1", name: "Blatt.pdf", chdate: new Date("2026-11-01T10:00:00Z"), groesse: 1000,
    mimeTyp: "application/pdf", nutzungsbedingung: null, herunterladbar: true, status: DateiStatus.NEU, grund: null,
    lokalerPfad: null, markdownPfad: null, inhaltHash: null, gelesenAm: null, ...teil,
  };
}

const sose: Semester = { id: "s1", titel: "SoSe", beginn: new Date("2026-04-01"), ende: new Date("2026-09-30"), istAktuell: false };
const wise: Semester = { id: "s2", titel: "WiSe", beginn: new Date("2026-10-01"), ende: new Date("2027-03-31"), istAktuell: false };
const alle = new Map([sose, wise].map((s) => [s.id, s]));

describe("TC-U01 ausschlussgrund (US-04 AK4)", () => {
  it.each([
    ["unterstützte PDF", datei(), null],
    ["50 MB − 1 Byte (Grenznachbar)", datei({ groesse: MAX_DATEIGROESSE - 1 }), null],
    ["genau 50 MB (Grenzwert)", datei({ groesse: MAX_DATEIGROESSE }), null],
    ["50 MB + 1 Byte (Grenzwert)", datei({ groesse: MAX_DATEIGROESSE + 1 }), "größer als 50 MB"],
    ["nicht herunterladbar", datei({ herunterladbar: false }), "nicht herunterladbar"],
    ["Video", datei({ name: "Aufzeichnung.mp4", mimeTyp: "video/mp4" }), "Dateityp nicht unterstützt"],
    ["Endung groß geschrieben", datei({ name: "FOLIEN.PPTX", mimeTyp: null }), null],
    ["unbekannte Endung, bekannter MIME-Typ", datei({ name: "export", mimeTyp: "text/csv" }), null],
  ])("%s", (_, d, erwartet) => {
    expect(ausschlussgrund(d)).toBe(erwartet);
  });
});

describe("TC-U02 Delta-Regel (US-05 AK3)", () => {
  const alt = datei();
  it("unverändert", () => expect(dateiHatSichGeaendert(datei(), alt)).toBe(false));
  it("Änderungsdatum", () => expect(dateiHatSichGeaendert(datei({ chdate: new Date("2026-11-02T10:00:00Z") }), alt)).toBe(true));
  it("Größe", () => expect(dateiHatSichGeaendert(datei({ groesse: 1001 }), alt)).toBe(true));
  it("zugrunde liegende Datei", () => expect(dateiHatSichGeaendert(datei({ dateiId: "x2" }), alt)).toBe(true));
  it("nur der Name geändert zählt nicht", () => expect(dateiHatSichGeaendert(datei({ name: "Neu.pdf" }), alt)).toBe(false));
});

describe("TC-U03 Kurse des aktuellen Semesters (US-04 AK1)", () => {
  const kurs = (start: string | null, ende: string | null): Kurs => ({
    id: "k", titel: "K", nummer: null, dateibereichAktiv: true, startSemesterId: start, endSemesterId: ende,
  });
  it("Kurs nur im aktuellen Semester", () => expect(kursLiegtIn(kurs("s2", "s2"), wise, alle)).toBe(true));
  it("unbegrenzter Kurs seit dem Vorsemester", () => expect(kursLiegtIn(kurs("s1", null), wise, alle)).toBe(true));
  it("Kurs nur im Vorsemester", () => expect(kursLiegtIn(kurs("s1", "s1"), wise, alle)).toBe(false));
  it("unbekanntes Startsemester", () => expect(kursLiegtIn(kurs(null, null), wise, alle)).toBe(false));
});

describe("TC-U04 aktuelles Semester", () => {
  it("Markierung aus Stud.IP hat Vorrang", () => {
    expect(aktuellesSemester([sose, { ...wise, istAktuell: false }, { ...sose, id: "s3", istAktuell: true }], new Date("2026-11-30"))?.id).toBe("s3");
  });
  it("sonst das Semester, in dem heute liegt", () => expect(aktuellesSemester([sose, wise], new Date("2026-11-30"))?.id).toBe("s2"));
  it("kein Semester", () => expect(aktuellesSemester([sose], new Date("2026-11-30"))).toBeNull());
});

describe("TC-U05 Quellenangabe (NFR-04, US-09 AK3)", () => {
  const t = (teil: Partial<Treffer>): Treffer => ({
    quelleTyp: QuellenTyp.DATEI, quelleId: "f", titel: "Blatt 5.pdf", inhalt: "", seite: 2, datum: null, modulId: "m", modulName: "Datenbanken", ...teil,
  });
  it("PDF mit Seite", () => expect(quelleBeschreiben(t({}))).toBe("Datenbanken · Blatt 5.pdf, Seite 2"));
  it("PPTX mit Folie", () => expect(quelleBeschreiben(t({ titel: "DB-03.pptx", seite: 3 }))).toBe("Datenbanken · DB-03.pptx, Folie 3"));
  it("Datei ohne Seiten", () => expect(quelleBeschreiben(t({ titel: "Regeln.txt", seite: null }))).toBe("Datenbanken · Regeln.txt"));
  it("Nachricht mit Datum", () => {
    expect(quelleBeschreiben(t({ quelleTyp: QuellenTyp.NACHRICHT, titel: "Hinweis", seite: null, datum: new Date(2026, 10, 29, 9) }))).toBe(
      "Datenbanken · E-Mail „Hinweis“, 29.11.2026",
    );
  });
  it("Ankündigung ohne Modul", () => {
    expect(quelleBeschreiben(t({ quelleTyp: QuellenTyp.ANKUENDIGUNG, titel: "Raum", seite: null, modulName: null, datum: new Date(2026, 0, 5) }))).toBe(
      "Ankündigung „Raum“, 05.01.2026",
    );
  });
});

describe("TC-U06 Ausschnitt höchstens 300 Zeichen (US-09 AK3)", () => {
  it("kurzer Text bleibt, Zeilenumbrüche werden Leerzeichen", () => expect(ausschnitt("a\n\nb   c")).toBe("a b c"));
  it("299 Zeichen bleiben unverändert (Grenznachbar)", () => expect(ausschnitt("x".repeat(299))).toBe("x".repeat(299)));
  it("genau 300 Zeichen (Grenzwert)", () => expect(ausschnitt("x".repeat(300))).toHaveLength(300));
  it("301 Zeichen werden gekürzt", () => {
    const a = ausschnitt("x".repeat(301));
    expect(a).toHaveLength(300);
    expect(a.endsWith("…")).toBe(true);
  });
});

describe("TC-U07 weitere Regeln", () => {
  it("Token-Schätzung", () => {
    expect(tokensSchaetzen("")).toBe(1);
    expect(tokensSchaetzen("abc")).toBe(1);
    expect(tokensSchaetzen("abcd")).toBe(2);
  });
  it("Endung", () => {
    expect(endung("a.b.PDF")).toBe(".pdf");
    expect(endung("ohne")).toBe("");
    expect(endung(".versteckt")).toBe("");
  });
  it("Termin läuft (US-13 AK3)", () => {
    const termin: Termin = { id: "t", kursId: "k", beginn: new Date(2026, 0, 1, 10), ende: new Date(2026, 0, 1, 11, 30), titel: null, art: null, raum: null, gruppe: null, faelltAus: false };
    expect(terminLaeuft(termin, new Date(2026, 0, 1, 9, 59))).toBe(false);
    expect(terminLaeuft(termin, new Date(2026, 0, 1, 10))).toBe(true);
    expect(terminLaeuft(termin, new Date(2026, 0, 1, 11, 30))).toBe(true);
    expect(terminLaeuft(termin, new Date(2026, 0, 1, 11, 31))).toBe(false);
  });
});

describe("TC-U46 Modul einer Nachricht in der Gesamtliste (US-16 AK3, BUG-14)", () => {
  const ki = { id: "ki", name: "Einführung in die künstliche Intelligenz" };
  const se = { id: "se", name: "Software Engineering" };

  it("Modulname im Betreff gewinnt, auch wenn ein anderes Modul alphabetisch vorne liegt", () => {
    expect(modulFuerNachricht("[Software Engineering] - Änderungsanforderungen", [ki, se])).toBe(se);
  });

  it("Groß-/Kleinschreibung spielt keine Rolle", () => {
    expect(modulFuerNachricht("frage zu software engineering", [ki, se])).toBe(se);
  });

  it("ohne Modulnamen im Betreff: erster Kandidat", () => {
    expect(modulFuerNachricht("Sprechstunde fällt aus", [ki, se])).toBe(ki);
  });

  it("mehrere Namen im Betreff: der längste", () => {
    const db = { id: "db", name: "Datenbanksysteme" };
    const db2 = { id: "db2", name: "Datenbanksysteme 2" };
    expect(modulFuerNachricht("[Datenbanksysteme 2] Blatt 3", [db, db2])).toBe(db2);
  });

  it("ohne Kandidaten (Absender lehrt in keinem Modul): kein Modul (US-16 AK7)", () => {
    expect(modulFuerNachricht("Prüfungsanmeldung", [])).toBeNull();
  });
});

describe("TC-U49 groesseLesbar (US-11, US-17 AK3)", () => {
  it.each([
    ["0 Byte: leer", 0, ""],
    ["1 Byte", 1, "1 B"],
    ["1 KB − 1 (Grenzwert)", BYTES_PRO_KB - 1, "1023 B"],
    ["genau 1 KB (Grenzwert)", BYTES_PRO_KB, "1 KB"],
    ["1 MB − 1 (Grenzwert)", BYTES_PRO_MB - 1, "1024 KB"],
    ["genau 1 MB (Grenzwert)", BYTES_PRO_MB, "1,0 MB"],
    ["1,4 MB mit Komma", Math.round(1.4 * BYTES_PRO_MB), "1,4 MB"],
  ])("%s", (_name, bytes, erwartet) => {
    expect(groesseLesbar(bytes)).toBe(erwartet);
  });
});

describe("TC-U50 modulIdVon (US-08 AK1)", () => {
  it("ohne Zuordnung ist der Kurs sein eigenes Modul", () => {
    expect(modulIdVon({ id: "k1", modulId: null })).toBe("k1");
  });
  it("eine vorhandene Zuordnung bleibt erhalten", () => {
    expect(modulIdVon({ id: "k1", modulId: "m9" })).toBe("m9");
  });
});
