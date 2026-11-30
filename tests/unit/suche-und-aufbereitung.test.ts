/**
 * Unit-Tests: Suchanfrage, Abschnitte, Suchindex, Inhaltssuche (US-07, US-09, ADR-06), TC-U30 bis TC-U36.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { abschnitteBilden, seitenZuMarkdown } from "@/lib/anwendung/aufbereitung";
import { InhaltsSucheService, MAX_TREFFER } from "@/lib/anwendung/inhaltssuche";
import { DateiStatus, QuellenTyp, tokensSchaetzen } from "@/lib/domaene/modelle";
import type { Datei } from "@/lib/domaene/modelle";
import { Datenbank } from "@/lib/infrastruktur/datenbank";
import { SqliteRepository } from "@/lib/infrastruktur/repository";
import { Fts5Suchindex, stamm, suchanfrage } from "@/lib/infrastruktur/suchindex";

describe("TC-U30 Suchanfrage", () => {
  it("Stoppwörter fallen weg, Wörter ab 4 Zeichen mit Präfix", () => {
    expect(suchanfrage("Was ist die dritte Normalform?")).toBe('"dritt"* OR "normalform"*');
  });
  it("kurze Fachbegriffe exakt", () => expect(suchanfrage("3NF und SQL")).toBe('"3nf" OR "sql"'));
  it("nur Stoppwörter ergibt keine Anfrage", () => expect(suchanfrage("und die der")).toBeNull());
  it("Sonderzeichen und Operatoren werden zu Suchwörtern in Anführungszeichen", () => expect(suchanfrage('a" OR *')).toBe('"or"'));
  it("Wortstamm", () => {
    expect(stamm("normalformen")).toBe("normalform");
    expect(stamm("sql")).toBe("sql");
  });
});

describe("TC-U31 Markdown mit Seitenmarken (US-07 AK2)", () => {
  it("Seiten und Folien sind markiert", () => {
    expect(seitenZuMarkdown([{ nummer: 1, text: "Eins" }, { nummer: 2, text: " Zwei " }])).toBe("<!-- Seite 1 -->\n\nEins\n\n<!-- Seite 2 -->\n\nZwei\n");
  });
  it("ohne Seiten keine Marke", () => expect(seitenZuMarkdown([{ nummer: null, text: "Text" }])).toBe("Text\n"));
});

describe("TC-U32 Abschnitte höchstens 400 Token (ADR-06)", () => {
  it("kurze Seite bleibt ein Abschnitt mit Seitenzahl", () => {
    expect(abschnitteBilden([{ nummer: 3, text: "Kurz.\n\nNoch kurz." }])).toEqual([{ inhalt: "Kurz.\n\nNoch kurz.", seite: 3 }]);
  });
  it("lange Seite wird geteilt, kein Abschnitt zu groß, kein Text verloren", () => {
    const satz = "Dies ist ein Satz über Datenbanken und Normalformen. ";
    const text = Array.from({ length: 12 }, () => satz.repeat(10)).join("\n\n");
    const abschnitte = abschnitteBilden([{ nummer: 1, text }]);
    expect(abschnitte.length).toBeGreaterThan(1);
    for (const a of abschnitte) {
      expect(tokensSchaetzen(a.inhalt)).toBeLessThanOrEqual(400);
      expect(a.seite).toBe(1);
    }
    expect(abschnitte.map((a) => a.inhalt).join(" ").replace(/\s+/g, "")).toBe(text.replace(/\s+/g, ""));
  });
  it("ein Wort ohne Satzende länger als 400 Token wird hart geteilt", () => {
    const abschnitte = abschnitteBilden([{ nummer: null, text: "x".repeat(2500) }]);
    expect(abschnitte.every((a) => tokensSchaetzen(a.inhalt) <= 400)).toBe(true);
  });
});

describe("Suchindex mit SQLite FTS5", () => {
  let db: Datenbank;
  let repo: SqliteRepository;
  let index: Fts5Suchindex;

  function dateiAnlegen(id: string, modul: string, status = DateiStatus.AKTUELL): void {
    repo.dateiSpeichern({
      id, ordnerId: `o-${modul}`, dateiId: id, name: `${id}.pdf`, chdate: new Date(), groesse: 1, mimeTyp: null, nutzungsbedingung: null,
      herunterladbar: true, status, grund: status === DateiStatus.NICHT_LESBAR ? "Scan" : null, lokalerPfad: null, markdownPfad: null,
      inhaltHash: null, gelesenAm: null,
    } as Datei);
  }

  beforeEach(() => {
    db = new Datenbank(":memory:");
    repo = new SqliteRepository(db);
    index = new Fts5Suchindex(db);
    repo.semesterSpeichern({ id: "s", titel: "WiSe", beginn: new Date(2026, 9, 1), ende: new Date(2027, 2, 31), istAktuell: true });
    for (const m of ["db", "cn"]) {
      repo.kursSpeichern({ id: m, titel: m.toUpperCase(), nummer: null, dateibereichAktiv: true, startSemesterId: "s", endSemesterId: null, semesterId: "s" });
      repo.ordnerSpeichern({ id: `o-${m}`, kursId: m, name: "Ordner", typ: "StandardFolder", elternId: null, lesbar: true, dateiAnzahl: null });
    }
    dateiAnlegen("normal", "db");
    index.dateiIndizieren("normal", "db", [
      { inhalt: "Die dritte Normalform verbietet transitive Abhängigkeiten.", seite: 2 },
      { inhalt: "Einleitung ohne Bezug.", seite: 1 },
    ]);
    dateiAnlegen("routing", "cn");
    index.dateiIndizieren("routing", "cn", [{ inhalt: "Routing mit OSPF. Normalform kommt hier einmal vor.", seite: 1 }]);
  });

  afterEach(() => db.schliessen());

  it("TC-U33 findet mit Wortstamm und nennt Seite (US-09 AK3)", () => {
    const t = index.suchen("Normalformen", "db", 20);
    expect(t).toHaveLength(1);
    expect(t[0]).toMatchObject({ quelleTyp: QuellenTyp.DATEI, quelleId: "normal", seite: 2, modulId: "db", modulName: "DB" });
  });

  it("TC-U34 Modulfilter (US-09 AK2) und alle Module (AK7)", () => {
    expect(index.suchen("Normalform", "cn", 20).map((t) => t.quelleId)).toEqual(["routing"]);
    expect(index.suchen("Normalform", null, 20)).toHaveLength(2);
  });

  it("TC-U35 entfernte und nicht lesbare Dateien werden nicht gefunden (US-06 AK1)", () => {
    repo.dateiStatusSetzen("normal", DateiStatus.ENTFERNT);
    expect(index.suchen("transitive", null, 20)).toEqual([]);
    index.entfernen(QuellenTyp.DATEI, "routing");
    expect(index.suchen("OSPF", null, 20)).toEqual([]);
  });

  it("TC-U36 InhaltsSucheService: leere Anfrage, höchstens 20 Treffer (US-09 AK2)", () => {
    const suche = new InhaltsSucheService(index);
    expect(suche.suchen("   ")).toEqual([]);
    dateiAnlegen("viel", "db");
    index.dateiIndizieren("viel", "db", Array.from({ length: 30 }, (_, i) => ({ inhalt: `Transaktion Nummer ${i}`, seite: i + 1 })));
    expect(suche.suchen("Transaktion", "db", 50)).toHaveLength(MAX_TREFFER);
  });

  it("Nachricht ohne Modul nur in der Suche über alle Module (US-16 AK7, US-09 AK7)", () => {
    repo.nachrichtSpeichern({ id: "n1", betreff: "Prüfungsanmeldung", inhalt: "Bis Freitag", gesendet: new Date(), absenderId: null, absenderName: null, inStudipGelesen: false, gelesenAm: null });
    index.textIndizieren(QuellenTyp.NACHRICHT, "n1", [null], [{ inhalt: "Prüfungsanmeldung bis Freitag", seite: null }]);
    expect(index.suchen("Prüfungsanmeldung", "db", 20)).toEqual([]);
    expect(index.suchen("Prüfungsanmeldung", null, 20)[0]).toMatchObject({ quelleTyp: QuellenTyp.NACHRICHT, titel: "Prüfungsanmeldung", modulId: null });
  });
});
