/**
 * Gemeinsame Testhilfen: Dienste mit erfundenem Stud.IP, eigenem Datenordner und fester Uhr.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { diensteErstellen } from "@/lib/container";
import type { Dienste } from "@/lib/container";
import { DemoStudIP, DemoWelt } from "@/lib/demo/studip";
import { AnmeldungFehlgeschlagen } from "@/lib/domaene/fehler";
import type { IStudIP, StudIPFabrik } from "@/lib/domaene/schnittstellen";
import { SpeicherCredentials } from "@/lib/infrastruktur/credentials";

/** Montag, 30.11.2026, 15:00 Uhr Ortszeit (Europe/Berlin, siehe vitest.config.ts). */
export const JETZT = new Date(2026, 10, 30, 15, 0);

export class Uhr {
  constructor(public zeit: Date = new Date(JETZT)) {}
  readonly lesen = () => new Date(this.zeit);
  vorstellen(minuten: number): void {
    this.zeit = new Date(this.zeit.getTime() + minuten * 60_000);
  }
}

export function tempOrdner(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "studip-plus-test-"));
}

export interface TestUmgebung {
  d: Dienste;
  welt: DemoWelt;
  uhr: Uhr;
  ordner: string;
  geoeffnet: string[];
  credentials: SpeicherCredentials;
  /** Clients, die die Fabrik erzeugt hat (zum Zählen der Downloads) */
  clients: DemoStudIP[];
}

/**
 * Baut die Dienste wie die Composition Root, aber mit Demo-Welt, Speicher-Schlüsselbund,
 * fester Uhr und einem Öffner, der nur mitschreibt.
 */
export function umgebung(optionen: { passwort?: string; studip?: (welt: DemoWelt) => IStudIP } = {}): TestUmgebung {
  const uhr = new Uhr();
  const welt = new DemoWelt(uhr.lesen);
  const ordner = tempOrdner();
  const geoeffnet: string[] = [];
  const credentials = new SpeicherCredentials();
  const clients: DemoStudIP[] = [];
  const passwort = optionen.passwort ?? "demo";
  const fabrik: StudIPFabrik = (benutzer, pw) => {
    if (!benutzer || pw !== passwort) throw new AnmeldungFehlgeschlagen();
    if (optionen.studip) return optionen.studip(welt);
    const client = new DemoStudIP(welt);
    clients.push(client);
    return client;
  };
  const d = diensteErstellen({ demo: true, datenordner: ordner, fabrik, credentials, oeffner: (p) => geoeffnet.push(p), uhr: uhr.lesen, welt });
  return { d, welt, uhr, ordner, geoeffnet, credentials, clients };
}

/** Meldet an und führt einen Sync aus. */
export async function angemeldetUndSynchronisiert(u: TestUmgebung, passwort = "demo"): Promise<void> {
  await u.d.anmeldung.anmelden("demo", passwort);
  await u.d.sync.synchronisieren(u.d.anmeldung.client()!);
}

/** Alle Dateien unterhalb eines Ordners, rekursiv. */
export function alleDateien(ordner: string): string[] {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const voll = path.join(ordner, e.name);
    return e.isDirectory() ? alleDateien(voll) : [voll];
  });
}

export function aufraeumen(u: TestUmgebung): void {
  u.d.db.schliessen();
  fs.rmSync(u.ordner, { recursive: true, force: true });
}
