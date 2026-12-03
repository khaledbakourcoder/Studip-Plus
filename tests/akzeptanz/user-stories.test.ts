/**
 * Automatisierte Akzeptanztests, abgeleitet aus den Akzeptanzkriterien der User Stories
 * (docs/testing/03-akzeptanztests.md). Jeder Test folgt Gegeben – Wenn – Dann und trägt die ID
 * des Akzeptanztests (AT-…) und des Kriteriums (US-xx AKy). Rein visuelle Kriterien
 * (Farben, Zeitleiste) stehen dort als manuelle Tests.
 */

import fs from "node:fs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { diensteErstellen } from "@/lib/container";
import type { EingabeUngueltig} from "@/lib/domaene/fehler";
import { AnmeldungFehlgeschlagen, NichtErlaubt } from "@/lib/domaene/fehler";
import { FristHerkunft, MELDUNG_PFLICHTFELD, MELDUNG_VERGANGENHEIT } from "@/lib/domaene/fristen";
import { QuellenTyp } from "@/lib/domaene/modelle";
import { angemeldetUndSynchronisiert, aufraeumen, umgebung } from "../hilfen";
import type { TestUmgebung } from "../hilfen";

let u: TestUmgebung;
afterEach(() => aufraeumen(u));

describe("US-01/US-02 Anmelden und Zugangsdaten sichern", () => {
  beforeEach(() => {
    u = umgebung();
  });

  it("AT-01 (US-01 AK1) gültige Zugangsdaten → Name aus Stud.IP", async () => {
    expect((await u.d.anmeldung.anmelden("demo", "demo")).name).toBe("Alex Beispiel");
    expect(u.d.anmeldung.status()).toEqual({ angemeldet: true, name: "Alex Beispiel" });
  });

  it("AT-02 (US-01 AK2) ungültige Zugangsdaten → Fehler, nichts gespeichert", async () => {
    await expect(u.d.anmeldung.anmelden("demo", "falsch")).rejects.toBeInstanceOf(AnmeldungFehlgeschlagen);
    expect(u.credentials.lesen("demo")).toBeNull();
    expect(u.d.anmeldung.status().angemeldet).toBe(false);
  });

  it("AT-03 (US-02 AK1, AK3) nach der Anmeldung liegt das Passwort im Schlüsselbund, der nächste Start braucht keine Eingabe", async () => {
    await u.d.anmeldung.anmelden("demo", "demo");
    expect(u.credentials.lesen("demo")).toBe("demo");
    expect(u.d.anmeldung.client()).not.toBeNull(); // Client aus gespeicherten Zugangsdaten
  });

  it("AT-04 (US-03) Abmelden löscht den Schlüsselbund-Eintrag, lokale Daten bleiben", async () => {
    await angemeldetUndSynchronisiert(u);
    u.d.anmeldung.abmelden();
    expect(u.credentials.lesen("demo")).toBeNull();
    expect(u.d.anmeldung.client()).toBeNull();
    expect(u.d.uebersicht.module().length).toBeGreaterThan(0);
  });
});

describe("Nach dem ersten Sync", () => {
  beforeEach(async () => {
    u = umgebung();
    await angemeldetUndSynchronisiert(u);
  });

  it("AT-05 (US-07 AK3) eine unveränderte Datei wird nicht erneut umgewandelt", async () => {
    const datei = u.d.dateien.dateien("k-db").find((e) => e.datei.name === "DB-01 Einführung.pdf")!.datei;
    const vorher = fs.statSync(datei.markdownPfad!).mtimeMs;
    u.welt.runde = -10;
    await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    expect(fs.statSync(datei.markdownPfad!).mtimeMs).toBe(vorher);
  });

  it("AT-06 (US-08 AK1) jeder Kurs bildet ein eigenes Modul", () => {
    for (const z of u.d.uebersicht.module()) expect(z.details.nummern.length).toBeLessThanOrEqual(1);
  });

  it("AT-07 (US-09 AK2, AK3) Suche im Modul: nur dieses Modul, Quelle mit Seite bzw. Folie", () => {
    const treffer = u.d.inhaltssuche.suchen("Normalformen", "k-db");
    expect(treffer.every((t) => t.modulId === "k-db")).toBe(true);
    expect(treffer.find((t) => t.titel.endsWith(".pptx"))?.seite).toBe(3);
  });

  it("AT-08 (US-09 AK4) ohne Treffer → leere Liste (Oberfläche: „Keine Treffer …“)", () => {
    expect(u.d.inhaltssuche.suchen("Quantenchromodynamik", "k-db")).toEqual([]);
  });

  it("AT-09 (US-09 AK7) Suche unter „Mein Tag“: alle Module, allgemeine Nachrichten, Dateinamen", () => {
    expect(u.d.inhaltssuche.suchen("Prüfungsanmeldung", null)[0]).toMatchObject({ quelleTyp: QuellenTyp.NACHRICHT, modulId: null });
    expect(new Set(u.d.inhaltssuche.suchen("Routing Normalform", null).map((t) => t.modulId))).toEqual(new Set(["k-db", "k-cn"]));
    expect(u.d.dateien.suchen("blatt").map((e) => e.datei.name)).toEqual(expect.arrayContaining(["Blatt 4 – ER-Modell.pdf", "Blatt 5 – Normalformen.pdf"]));
  });

  it("AT-10 (US-11 AK3) ohne Änderungen: nichts Neues bei Dateien", () => {
    expect(u.d.nachrichten.neuigkeiten({ modulId: "k-m2", nurUngelesen: true })).toEqual([]);
  });

  it("AT-11 (US-11 AK1, AK5) „Alle als gelesen“ setzt die Zähler auf 0, nur lokal", () => {
    expect(u.d.nachrichten.ungelesenJeModul().get("k-db")).toBe(1);
    expect(u.d.nachrichten.alleAlsGelesenMarkieren({ modulId: "k-db" })).toBe(1);
    expect(u.d.nachrichten.ungelesenJeModul().get("k-db")).toBe(0);
  });

  it("AT-12 (US-12 AK1–AK3) Fristen je Modul und auf „Mein Tag“, mit Tagen und Herkunft, aufsteigend", () => {
    expect(u.d.fristen.naechsteJeModul().get("k-db")).toBe(3);
    const tag = u.d.uebersicht.meinTag();
    expect(tag.fristen.map((f) => [f.modulName, f.verbleibendeTage, f.herkunft])).toEqual([
      ["Datenbanken", 3, FristHerkunft.STUDIP],
      ["Software Engineering", 9, FristHerkunft.STUDIP],
    ]);
  });

  it("AT-13 (US-12 AK5) abgehakte Frist verschwindet aus Navigation, Seitenleiste und Übersicht", () => {
    u.d.fristen.abhaken("studip-k-db-abgabe5");
    expect(u.d.fristen.anstehende("k-db")).toEqual([]);
    expect(u.d.fristen.naechsteJeModul().has("k-db")).toBe(false);
    expect(u.d.uebersicht.meinTag().kennzahlen.fristen).toBe(1);
  });

  it("AT-14 (US-12 AK6) abgelaufene Frist verschwindet", () => {
    u.uhr.vorstellen(4 * 24 * 60); // vier Tage später: Abgabe 5 ist vorbei
    expect(u.d.fristen.anstehende("k-db")).toEqual([]);
  });

  it("AT-15 (US-12 AK7) Modul ohne Fristen → leere Liste („Keine anstehenden Fristen“)", () => {
    expect(u.d.fristen.anstehende("k-m2")).toEqual([]);
  });

  it("AT-27 (US-12 AK8) abgehakte Frist lässt sich wiederherstellen; abgelaufene erscheint nicht unter „Erledigt“", () => {
    u.d.fristen.abhaken("studip-k-db-abgabe5");
    expect(u.d.fristen.erledigte().map((f) => f.titel)).toEqual(["Abgabe Übungsblatt 5"]);
    u.d.fristen.abhaken("studip-k-db-abgabe5", false);
    expect(u.d.fristen.anstehende("k-db").map((f) => f.id)).toEqual(["studip-k-db-abgabe5"]);
    expect(u.d.fristen.naechsteJeModul().get("k-db")).toBe(3);
    u.d.fristen.abhaken("studip-k-db-abgabe5");
    u.uhr.vorstellen(4 * 24 * 60); // vier Tage später: abgelaufen
    expect(u.d.fristen.erledigte()).toEqual([]);
  });

  it("AT-16 (US-12) erledigte Stud.IP-Frist bleibt nach dem nächsten Sync erledigt", async () => {
    u.d.fristen.abhaken("studip-k-db-abgabe5");
    await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    expect(u.d.fristen.anstehende("k-db").map((f) => f.id)).not.toContain("studip-k-db-abgabe5");
  });

  it("AT-17 (US-14 AK1, AK2) Frist ohne Uhrzeit eintragen: selbst eingetragen, fällig 23:59", () => {
    const f = u.d.fristen.eintragen({ modulId: "k-m2", titel: "Lerngruppe Analysis", datum: "2026-12-04" });
    expect(f).toMatchObject({ herkunft: FristHerkunft.EIGEN, mitUhrzeit: false, faellig: new Date(2026, 11, 4, 23, 59) });
    expect(u.d.fristen.anstehende("k-m2").map((x) => x.titel)).toEqual(["Lerngruppe Analysis"]);
  });

  it("AT-18 (US-14 AK3, AK4) Pflichtfelder und Datum in der Vergangenheit werden abgelehnt", () => {
    const fehler = (eingabe: { titel: string; datum: string }) => {
      try {
        u.d.fristen.eintragen({ modulId: "k-m2", ...eingabe });
      } catch (e) {
        return (e as EingabeUngueltig).felder;
      }
      return null;
    };
    expect(fehler({ titel: "", datum: "2026-12-04" })).toEqual({ titel: MELDUNG_PFLICHTFELD });
    expect(fehler({ titel: "X", datum: "" })).toEqual({ datum: MELDUNG_PFLICHTFELD });
    expect(fehler({ titel: "X", datum: "2026-11-01" })).toEqual({ datum: MELDUNG_VERGANGENHEIT });
    expect(u.d.fristen.anstehende("k-m2")).toEqual([]);
  });

  it("AT-19 (US-14 AK5) eigene Frist ändern (Titel, Modul, Datum, Uhrzeit) und löschen", () => {
    const f = u.d.fristen.eintragen({ modulId: "k-m2", titel: "A", datum: "2026-12-04" });
    u.d.fristen.aendern(f.id, { modulId: "k-se", titel: "B", datum: "2026-12-05", uhrzeit: "09:30" });
    expect(u.d.fristen.anstehende("k-se").find((x) => x.id === f.id)).toMatchObject({ titel: "B", mitUhrzeit: true, faellig: new Date(2026, 11, 5, 9, 30) });
    u.d.fristen.loeschen(f.id);
    expect(u.d.fristen.anstehende().map((x) => x.id)).not.toContain(f.id);
  });

  it("AT-20 (US-14 AK6) Frist aus Stud.IP lässt sich nur abhaken", () => {
    expect(() => u.d.fristen.loeschen("studip-k-db-abgabe5")).toThrow(NichtErlaubt);
    expect(() => u.d.fristen.aendern("studip-k-db-abgabe5", { modulId: "k-db", titel: "X", datum: "2026-12-10" })).toThrow(NichtErlaubt);
    expect(u.d.fristen.abhaken("studip-k-db-abgabe5").erledigtAm).not.toBeNull();
  });

  it("AT-21 (US-14 AK7) eigene Fristen überstehen einen Neustart", () => {
    const f = u.d.fristen.eintragen({ modulId: "k-m2", titel: "Bleibt", datum: "2026-12-04" });
    // „Neustart“: neue Dienste auf derselben Datenbank
    const neu = diensteErstellen({ demo: true, datenordner: u.ordner, uhr: u.uhr.lesen });
    expect(neu.fristen.anstehende("k-m2").map((x) => x.id)).toEqual([f.id]);
    neu.db.schliessen();
  });

  it("AT-22 (US-13 AK1, AK2, AK5, AK7) heutige Veranstaltungen mit Uhrzeit, Art, Gruppe, Raum; „fällt aus“", () => {
    const tag = u.d.uebersicht.meinTag();
    expect(tag.termine.map((t) => [t.modulName, t.termin.beginn.getHours(), t.termin.art, t.termin.raum])).toEqual([
      ["Mathematik 2", 8, "Vorlesung", "H 1"],
      ["Datenbanken", 10, "Vorlesung", "A 2.03"],
      ["Computernetze", 14, "Labor", "D311"],
    ]);
    expect(tag.termine[2].termin.gruppe).toBe("Gruppe B");
    expect(tag.kennzahlen.termine).toBe(3);
  });

  it("AT-23 (US-16 AK4, AK5) ungelesene Nachricht zählt je Modul, Öffnen markiert nur lokal", () => {
    expect(u.d.nachrichten.ungeleseneMailsJeModul().get("k-db")).toBe(1);
    u.d.nachrichten.alsGelesenMarkieren(QuellenTyp.NACHRICHT, "m-blatt5");
    expect(u.d.nachrichten.ungeleseneMailsJeModul().get("k-db")).toBe(0);
  });

  it("AT-24 (US-16 AK7) Nachricht ohne Modul erscheint unter „Allgemein“ und zählt bei „Mein Tag“", () => {
    expect(u.d.uebersicht.meinTag().ungelesenAllgemein).toBe(1);
    expect(u.d.nachrichten.allgemeineNachrichten().map((n) => n.titel)).toContain("Prüfungsanmeldung läuft");
  });

  it("AT-25 (US-17 AK1–AK3) Ordnerbaum mit Dateianzahl, Status und Filter ohne Groß-/Kleinschreibung", () => {
    const [wurzel] = u.d.dateien.baum("k-db");
    expect(wurzel.unterordner.map((o) => [o.name, o.anzahl])).toEqual([
      ["Labor", 2],
      ["Übungsblätter", 2],
      ["Vorlesungsfolien", 3],
    ]);
    const gefiltert = u.d.dateien.baum("k-db", "sql");
    expect(gefiltert[0].unterordner.map((o) => o.name)).toEqual(["Labor"]);
    expect(gefiltert[0].unterordner[0].dateien.map((e) => e.datei.name)).toEqual(["Labor 3 – SQL-Abfragen.pdf"]);
  });

  it("AT-26 (US-17 AK4, AK5) Datei und Modulordner öffnen mit dem Standardprogramm", () => {
    u.d.dateien.oeffnen("f-b5");
    u.d.dateien.ordnerOeffnen("k-db");
    expect(u.geoeffnet[0]).toMatch(/Blatt 5 – Normalformen\.pdf$/);
    expect(u.geoeffnet[1]).toMatch(/Kurse[\\/]Datenbanken$/);
  });
});
