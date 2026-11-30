/**
 * Akzeptanztests der nichtfunktionalen Anforderungen NFR-01, NFR-03, NFR-04, NFR-05 (Anteil Demo)
 * (docs/testing/03-akzeptanztests.md, AT-N01 bis AT-N05).
 */

import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { QuellenTyp, quelleBeschreiben } from "@/lib/domaene/modelle";
import { alleDateien, angemeldetUndSynchronisiert, aufraeumen, umgebung } from "../hilfen";
import type { TestUmgebung } from "../hilfen";

/** Fester Satz von 20 Suchanfragen zu den Demo-Modulen (NFR-04). */
export const SUCHANFRAGEN: [string, string | null][] = [
  ["Normalform", "k-db"],
  ["dritte Normalform 3NF", "k-db"],
  ["transitive Abhängigkeit", "k-db"],
  ["Kardinalitäten", "k-db"],
  ["schwache Entität", "k-db"],
  ["LEFT OUTER JOIN", "k-db"],
  ["ANSI/SPARC Drei-Ebenen-Architektur", "k-db"],
  ["Primärschlüssel", "k-db"],
  ["Raum B 1.12", "k-db"],
  ["Subnetzmaske", "k-cn"],
  ["OSPF Routingtabelle", "k-cn"],
  ["Wireshark SYN", "k-cn"],
  ["Kettenregel", "k-m2"],
  ["Grenzwert Folge", "k-m2"],
  ["Architecture Decision Records", "k-se"],
  ["lose Kopplung", "k-se"],
  ["Projektteams", "k-se"],
  ["useState Hooks", "k-wm"],
  ["Prüfungsanmeldung", null],
  ["Wartung Stud.IP", null],
];

let u: TestUmgebung;
const PASSWORT = "Test-Passwort-7731!xyz";

beforeEach(async () => {
  u = umgebung({ passwort: PASSWORT });
  await angemeldetUndSynchronisiert(u, PASSWORT);
});
afterEach(() => {
  vi.unstubAllGlobals();
  aufraeumen(u);
});

describe("NFR-01 Zugangsdaten nur im Schlüsselbund", () => {
  it("AT-N01 das Passwort steht in keiner Datei des Datenordners, nur im Schlüsselbund", () => {
    u.d.db.verbindung.pragma("wal_checkpoint(TRUNCATE)");
    const treffer = alleDateien(u.ordner).filter((p) => fs.readFileSync(p).includes(Buffer.from(PASSWORT, "utf-8")));
    expect(treffer).toEqual([]);
    expect(u.credentials.lesen("demo")).toBe(PASSWORT);
    expect(u.d.db.verbindung.prepare("SELECT schluessel, wert FROM einstellung").all()).not.toContainEqual(expect.objectContaining({ wert: PASSWORT }));
  });
});

describe("NFR-03 Kursinhalte bleiben lokal, NFR-02 Suche ohne Netz", () => {
  it("AT-N02 20 Suchanfragen bauen keine einzige Netzverbindung auf", () => {
    const netz = vi.fn(() => {
      throw new Error("Netzzugriff während der Suche");
    });
    vi.stubGlobal("fetch", netz);
    for (const [anfrage, modul] of SUCHANFRAGEN) u.d.inhaltssuche.suchen(anfrage, modul);
    expect(netz).not.toHaveBeenCalled();
  });
});

describe("NFR-04 Quellenangabe bei Suchtreffern", () => {
  it("AT-N03 jede der 20 Anfragen trifft, jeder Treffer nennt eine Quelle, die genannte Stelle existiert", () => {
    let anzahl = 0;
    for (const [anfrage, modul] of SUCHANFRAGEN) {
      const treffer = u.d.inhaltssuche.suchen(anfrage, modul);
      expect(treffer.length, anfrage).toBeGreaterThan(0);
      for (const t of treffer) {
        anzahl += 1;
        expect(quelleBeschreiben(t)).not.toBe("");
        if (modul) expect(t.modulId).toBe(modul);
        if (t.quelleTyp === QuellenTyp.DATEI) {
          // Seite bzw. Folie existiert in der Markdown-Fassung und enthält den Abschnitt
          const datei = u.d.dateien.dateien(t.modulId!).find((e) => e.datei.id === t.quelleId)!.datei;
          const md = fs.readFileSync(datei.markdownPfad!, "utf-8");
          const seite = t.seite === null ? md : md.split(/<!-- Seite \d+ -->/)[t.seite];
          expect(seite.replace(/\s+/g, " "), `${anfrage}: ${quelleBeschreiben(t)}`).toContain(t.inhalt.replace(/\s+/g, " ").slice(0, 60));
        } else {
          expect(t.datum).not.toBeNull();
          expect(t.titel.length).toBeGreaterThan(0);
        }
      }
    }
    expect(anzahl).toBeGreaterThanOrEqual(20);
  });
});

describe("NFR-05 Delta-Sync ohne Änderungen", () => {
  it("AT-N04 ein Sync ohne Änderungen lädt keine Datei und ist schnell (Demo, 6 Kurse)", async () => {
    u.welt.runde = -10; // keine Änderungen in der Demo-Welt
    const beginn = performance.now();
    await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    const dauer = performance.now() - beginn;
    expect(u.clients.at(-1)!.heruntergeladen).toEqual([]);
    expect(dauer).toBeLessThan(30_000);
  });
});

describe("Datenhaltung", () => {
  it("AT-N05 alle Daten liegen im Datenordner: Datenbank und Kursdateien", () => {
    expect(fs.existsSync(path.join(u.ordner, "studip-plus.db"))).toBe(true);
    expect(fs.existsSync(path.join(u.ordner, "Kurse", "Datenbanken"))).toBe(true);
  });
});
