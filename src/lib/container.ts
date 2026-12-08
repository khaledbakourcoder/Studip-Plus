/**
 * Composition Root: erzeugt alle Adapter und Dienste genau einmal je Serverprozess.
 *
 * Nur hier werden konkrete Klassen ausgewählt (docs/design/04-entwurfsprinzipien.md).
 * Gesteuert über Umgebungsvariablen, die `scripts/start.mjs` setzt:
 * - `STUDIP_PLUS_DEMO=1`: erfundenes Stud.IP und Zugangsdaten nur im Arbeitsspeicher
 * - `STUDIP_PLUS_DATEN`: Datenordner (Standard: %LOCALAPPDATA%\studip-plus bzw. ./demo-daten)
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import os from "node:os";
import path from "node:path";
import fs from "node:fs";
import { AnmeldeService } from "./anwendung/anmeldung";
import { AufbereitungService } from "./anwendung/aufbereitung";
import { DateienService } from "./anwendung/dateien";
import { FristenService } from "./anwendung/fristen";
import { InhaltsSucheService } from "./anwendung/inhaltssuche";
import { NachrichtenService } from "./anwendung/nachrichten";
import { SyncService } from "./anwendung/sync";
import type { Uhr } from "./anwendung/sync";
import { UebersichtService } from "./anwendung/uebersicht";
import { DemoWelt, demoFabrik } from "./demo/studip";
import type { ICredentials, IFileStore, StudIPFabrik } from "./domaene/schnittstellen";
import { DateiConverter } from "./infrastruktur/converter";
import { KeyringStore, SpeicherCredentials } from "./infrastruktur/credentials";
import { LokaleDateiablage } from "./infrastruktur/dateiablage";
import type { Oeffner } from "./infrastruktur/dateiablage";
import { Datenbank } from "./infrastruktur/datenbank";
import { SqliteRepository } from "./infrastruktur/repository";
import { studipFabrik } from "./infrastruktur/studip-client";
import { Fts5Suchindex } from "./infrastruktur/suchindex";

/** Alle Dienste der App, fertig verdrahtet (Composition Root). */
export interface Dienste {
  demo: boolean;
  datenordner: string;
  anmeldung: AnmeldeService;
  sync: SyncService;
  inhaltssuche: InhaltsSucheService;
  nachrichten: NachrichtenService;
  dateien: DateienService;
  fristen: FristenService;
  uebersicht: UebersichtService;
  db: Datenbank;
}

/** Einstellungen zum Bau der Dienste; Tests ersetzen hier Adapter. */
export interface DiensteOptionen {
  datenordner: string;
  demo: boolean;
  /** Ersetzt die Stud.IP-Fabrik, z. B. für Tests mit einem simulierten Server. */
  fabrik?: StudIPFabrik;
  credentials?: ICredentials;
  oeffner?: Oeffner;
  uhr?: Uhr;
  welt?: DemoWelt;
}

/** Ordner für Datenbank und Dateien: Umgebungsvariable, Demo-Ordner oder Benutzerprofil. */
export function standardDatenordner(demo: boolean): string {
  if (process.env.STUDIP_PLUS_DATEN) return path.resolve(process.env.STUDIP_PLUS_DATEN);
  if (demo) return path.resolve("demo-daten");
  const basis = process.env.LOCALAPPDATA;
  return basis ? path.join(basis, "studip-plus") : path.join(os.homedir(), ".studip-plus");
}

/** Baut alle Dienste. Tests rufen das mit eigenem Datenordner und eigenen Adaptern auf. */
export function diensteErstellen(optionen: DiensteOptionen): Dienste {
  const uhr = optionen.uhr ?? (() => new Date());
  fs.mkdirSync(optionen.datenordner, { recursive: true });
  const db = new Datenbank(path.join(optionen.datenordner, "studip-plus.db"));
  const repo = new SqliteRepository(db);
  const index = new Fts5Suchindex(db);
  const ablage: IFileStore = new LokaleDateiablage(path.join(optionen.datenordner, "Kurse"), optionen.oeffner);
  const fabrik = optionen.fabrik ?? (optionen.demo ? demoFabrik(optionen.welt ?? new DemoWelt(uhr)) : studipFabrik());
  const credentials = optionen.credentials ?? (optionen.demo ? new SpeicherCredentials() : new KeyringStore());

  const aufbereitung = new AufbereitungService(new DateiConverter(), index, ablage, repo);
  const nachrichten = new NachrichtenService(repo, uhr);
  const fristen = new FristenService(repo, uhr);
  return {
    demo: optionen.demo,
    datenordner: optionen.datenordner,
    anmeldung: new AnmeldeService(fabrik, credentials, repo),
    sync: new SyncService(repo, ablage, aufbereitung, uhr),
    inhaltssuche: new InhaltsSucheService(index),
    nachrichten,
    dateien: new DateienService(repo, ablage),
    fristen,
    uebersicht: new UebersichtService(repo, nachrichten, fristen, uhr),
    db,
  };
}

const globalFuerDienste = globalThis as unknown as { studipPlusDienste?: Dienste };

/** Die Dienste des laufenden Servers; beim ersten Aufruf erzeugt (auch über Hot Reload hinweg). */
export function dienste(): Dienste {
  if (!globalFuerDienste.studipPlusDienste) {
    const demo = process.env.STUDIP_PLUS_DEMO === "1";
    globalFuerDienste.studipPlusDienste = diensteErstellen({ demo, datenordner: standardDatenordner(demo) });
  }
  return globalFuerDienste.studipPlusDienste;
}

/** Nur für Tests: setzt die Dienste des Servers. */
export function diensteSetzen(neu: Dienste | undefined): void {
  globalFuerDienste.studipPlusDienste = neu;
}
