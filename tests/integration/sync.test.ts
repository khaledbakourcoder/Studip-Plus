/**
 * Integrationstests: SyncService mit Demo-Stud.IP, echter SQLite-Datenbank, Dateiablage und
 * Converter (TC-I01 bis TC-I09). Deckt US-04, US-05, US-07, US-12 (Quelle Stud.IP), US-16 und NFR-06 ab.
 */

import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DemoStudIP } from "@/lib/demo/studip";
import { StudIPNichtErreichbar, SyncLaeuftBereits } from "@/lib/domaene/fehler";
import { DateiStatus, QuellenTyp } from "@/lib/domaene/modelle";
import type { IStudIP } from "@/lib/domaene/schnittstellen";
import { alleDateien, angemeldetUndSynchronisiert, aufraeumen, umgebung } from "../hilfen";
import type { TestUmgebung } from "../hilfen";

let u: TestUmgebung;
afterEach(() => aufraeumen(u));

function status(dateiId: string): DateiStatus | undefined {
  return u.d.dateien.dateien("k-db").concat(u.d.dateien.dateien("k-cn"), u.d.dateien.dateien("k-wm")).find((e) => e.datei.id === dateiId)?.datei.status;
}

describe("Erstsynchronisation (US-04, US-07)", () => {
  beforeEach(async () => {
    u = umgebung();
    await angemeldetUndSynchronisiert(u);
  });

  it("TC-I01 legt Dateien als <Kurs>/<Ordner>/<Datei> ab (US-04 AK1)", () => {
    const kurse = path.join(u.ordner, "Kurse");
    expect(fs.existsSync(path.join(kurse, "Datenbanken", "Übungsblätter", "Blatt 5 – Normalformen.pdf"))).toBe(true);
    expect(fs.existsSync(path.join(kurse, "Software Engineering", "Projekt", "Projektregeln.txt"))).toBe(true);
  });

  it("TC-I02 überspringt Abgabeordner, Kurse ohne Dateibereich und alte Semester (US-04 AK1–AK3)", () => {
    const namen = alleDateien(path.join(u.ordner, "Kurse")).map((p) => path.basename(p));
    expect(namen).not.toContain("Abgabe Blatt 4.pdf");
    expect(u.d.uebersicht.module().map((z) => z.modul.name)).toEqual([
      "Computernetze", "Datenbanken", "Mathematik 2", "Software Engineering", "Studiengangsinfo Wirtschaftsinformatik", "Web-/Mobile-Technologien",
    ]);
    expect(u.d.sync.fortschritt()).toMatchObject({ phase: "fertig", ergebnis: { kurse: 6, hinweise: [] } });
  });

  it("TC-I03 überspringt Videos, Archive und Dateien über 50 MB mit Grund (US-04 AK4)", () => {
    const video = u.d.dateien.dateien("k-cn").find((e) => e.datei.name.endsWith(".mp4"))!.datei;
    expect(video).toMatchObject({ status: DateiStatus.UEBERSPRUNGEN, grund: "größer als 50 MB", lokalerPfad: null });
    const zip = u.d.dateien.dateien("k-wm").find((e) => e.datei.name.endsWith(".zip"))!.datei;
    expect(zip.grund).toBe("Dateityp nicht unterstützt");
  });

  it("TC-I04 erzeugt Markdown mit Seiten- und Folienmarken (US-07 AK1, AK2)", () => {
    const folien = u.d.dateien.dateien("k-db").find((e) => e.datei.name.endsWith(".pptx"))!.datei;
    const md = fs.readFileSync(folien.markdownPfad!, "utf-8");
    expect(md).toContain("<!-- Seite 3 -->");
    expect(md).toContain("BCNF");
  });

  it("TC-I05 markiert Scans als nicht lesbar, die übrigen laufen weiter (US-07 AK4)", () => {
    expect(status("f-scan")).toBe(DateiStatus.NICHT_LESBAR);
    expect(status("f-lab3")).toBe(DateiStatus.AKTUELL);
  });

  it("TC-I06 ordnet Nachrichten über die Lehrenden zu (US-16 AK1–AK3, AK7)", () => {
    expect(u.d.nachrichten.nachrichtenDesModuls("k-db").map((n) => n.id)).toEqual(["m-blatt5", "m-folien"]);
    expect(u.d.nachrichten.allgemeineNachrichten().map((n) => n.id)).toEqual(["m-pruefung", "m-wartung"]); // ohne m-alt aus dem Vorsemester
    expect(u.d.nachrichten.nachrichtenDesModuls("k-db").find((n) => n.id === "m-folien")?.gelesen).toBe(true); // Lesestatus aus Stud.IP
  });

  it("TC-I07 leitet Fristen aus Abgabeterminen ab (US-12)", () => {
    const fristen = u.d.fristen.anstehende();
    expect(fristen.map((f) => [f.titel, f.herkunft, f.verbleibendeTage])).toEqual([
      ["Abgabe Übungsblatt 5", "STUDIP", 3],
      ["Abgabe Projekt-Meilenstein v0.9", "STUDIP", 9],
    ]); // die abgelaufene Abgabe 4 fehlt (US-12 AK6)
  });
});

describe("Delta-Sync (US-05, US-11)", () => {
  beforeEach(async () => {
    u = umgebung();
    await angemeldetUndSynchronisiert(u);
  });

  it("TC-I08 lädt ohne Änderungen nichts und genau die neuen/geänderten Dateien (US-05 AK1–AK3)", async () => {
    // zweiter Sync mit Änderungen in der Demo-Welt: Blatt 6 neu, CN-06 geändert
    await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    const zweiter = u.clients.at(-1)!;
    expect(zweiter.heruntergeladen.sort()).toEqual(["f-b6", "f-cn06"]);
    expect(u.d.sync.fortschritt().ergebnis).toMatchObject({ neu: 1, geaendert: 1, entfernt: 0 });
    expect(status("f-b6")).toBe(DateiStatus.NEU);
    expect(status("f-cn06")).toBe(DateiStatus.GEAENDERT);
    // dritter Sync: keine weiteren Änderungen
    await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    expect(u.clients.at(-1)!.heruntergeladen).toEqual([]);
    expect(u.welt.zweiteRunde).toBe(true);
  });

  it("TC-I09 zeigt Neues nach dem zweiten Sync, nicht nach dem ersten (US-11 AK2–AK4)", async () => {
    expect(u.d.nachrichten.neuigkeiten({ typ: QuellenTyp.DATEI })).toEqual([]);
    await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    const neu = u.d.nachrichten.neuigkeiten({ nurUngelesen: true });
    expect(neu.map((e) => e.titel)).toEqual(
      expect.arrayContaining(["Blatt 6 – Transaktionen.pdf", "CN-06 Routing.pdf", "Zusatztutorium Analysis", "Labor 4 verschoben"]),
    );
    expect(neu.find((e) => e.titel === "CN-06 Routing.pdf")?.unterzeile).toBe("Geänderte Datei in Vorlesungsfolien");
    expect(u.d.fristen.anstehende("k-db").map((f) => f.titel)).toContain("Abgabe Übungsblatt 6");
  });

  it("TC-I10 entfernt in Stud.IP gelöschte Dateien aus der Suche (US-06 AK1)", async () => {
    expect(u.d.inhaltssuche.suchen("Wireshark", "k-cn").length).toBeGreaterThan(0);
    u.welt.entfernt.add("f-wire");
    await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    expect(u.d.inhaltssuche.suchen("Wireshark", "k-cn")).toEqual([]);
    expect(u.d.sync.fortschritt().ergebnis?.entfernt).toBe(1);
  });

  it("TC-I13 zieht eine in Stud.IP umbenannte Datei lokal nach, ohne sie neu zu laden (US-06 AK2)", async () => {
    u.welt.runde = -10;
    u.welt.umbenannt.set("f-wire", "Labor 3 – Wireshark (neu).pdf");
    await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    expect(u.clients.at(-1)!.heruntergeladen).toEqual([]);
    const datei = u.d.dateien.dateien("k-cn").find((e) => e.datei.id === "f-wire")!.datei;
    expect(datei.name).toBe("Labor 3 – Wireshark (neu).pdf");
    expect(path.basename(datei.lokalerPfad!)).toBe("Labor 3 – Wireshark (neu).pdf");
    expect(fs.existsSync(datei.lokalerPfad!)).toBe(true);
    expect(fs.existsSync(datei.markdownPfad!)).toBe(true);
    expect(u.d.inhaltssuche.suchen("Wireshark", "k-cn")[0].titel).toBe("Labor 3 – Wireshark (neu).pdf");
  });

  it("TC-I11 lehnt einen zweiten gleichzeitigen Sync ab", async () => {
    const erster = u.d.sync.synchronisieren(u.d.anmeldung.client()!);
    await expect(u.d.sync.synchronisieren(u.d.anmeldung.client()!)).rejects.toBeInstanceOf(SyncLaeuftBereits);
    await erster;
  });
});

/** Demo-Stud.IP, das nach `n` Downloads die Verbindung verliert. */
class AbbrechendesStudIP extends DemoStudIP {
  static nochErlaubt = Infinity;
  override async herunterladen(id: string): Promise<Uint8Array> {
    if (AbbrechendesStudIP.nochErlaubt <= 0) throw new StudIPNichtErreichbar("Verbindung verloren");
    AbbrechendesStudIP.nochErlaubt -= 1;
    return super.herunterladen(id);
  }
}

describe("Abbruch und Fortsetzung (NFR-06)", () => {
  it("TC-I12 nach einem Abbruch lädt der nächste Sync genau die fehlenden Dateien", async () => {
    u = umgebung({ studip: (welt): IStudIP => new AbbrechendesStudIP(welt) });
    u.welt.runde = -10; // Demo-Welt ohne Änderungen zwischen den Läufen
    await u.d.anmeldung.anmelden("demo", "demo");
    AbbrechendesStudIP.nochErlaubt = 5;
    const erster = u.d.anmeldung.client() as AbbrechendesStudIP;
    await expect(u.d.sync.synchronisieren(erster)).rejects.toBeInstanceOf(StudIPNichtErreichbar);
    expect(u.d.sync.fortschritt().phase).toBe("abgebrochen");
    const ersteDownloads = [...erster.heruntergeladen];
    expect(ersteDownloads).toHaveLength(5);
    // keine halben Dateien (.teil) auf der Platte
    expect(alleDateien(path.join(u.ordner, "Kurse")).filter((p) => p.endsWith(".teil"))).toEqual([]);

    AbbrechendesStudIP.nochErlaubt = Infinity;
    const zweiter = u.d.anmeldung.client() as AbbrechendesStudIP;
    await u.d.sync.synchronisieren(zweiter);
    const zweiteDownloads = zweiter.heruntergeladen;
    expect(zweiteDownloads.filter((id) => ersteDownloads.includes(id))).toEqual([]);
    expect(ersteDownloads.length + zweiteDownloads.length).toBe(18); // alle lesbaren, unterstützten Dateien genau einmal
  });
});
