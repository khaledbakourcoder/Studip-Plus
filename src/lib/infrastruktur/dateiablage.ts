/**
 * Lokale Ablage der Originaldateien und ihrer Markdown-Fassungen (ADR-03, Adapter für IFileStore).
 * Struktur: `<Wurzel>/<Kurs>/<Ordner>/<Datei>` (US-04 AK1).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import type { IFileStore } from "../domaene/schnittstellen";

// Unter Windows unzulässige Zeichen und reservierte Namen (US-04 AK5)
const UNZULAESSIG = /[<>:"/\\|?*\u0000-\u001f]/g;
const RESERVIERT = new Set([
  "CON",
  "PRN",
  "AUX",
  "NUL",
  ...Array.from({ length: 9 }, (_, i) => `COM${i + 1}`),
  ...Array.from({ length: 9 }, (_, i) => `LPT${i + 1}`),
]);

/** Macht aus einem Stud.IP-Namen einen gültigen Datei- oder Ordnernamen unter Windows. */
export function bereinigterName(name: string): string {
  let sauber = name.replace(UNZULAESSIG, "_").trim().replace(/[. ]+$/, "");
  if (!sauber || sauber === "." || sauber === "..") sauber = "_";
  if (RESERVIERT.has(sauber.split(".")[0].toUpperCase())) sauber = "_" + sauber;
  return sauber.slice(0, 150);
}

/** Öffnet einen Pfad mit dem Standardprogramm; in Tests ersetzbar. */
export type Oeffner = (pfad: string) => void;

/** Öffnet Datei oder Ordner mit dem Standardprogramm des Betriebssystems (US-17 AK4, AK5). */
export function mitStandardprogrammOeffnen(pfad: string): void {
  const [befehl, argumente] =
    process.platform === "win32"
      ? ["explorer.exe", [pfad]]
      : process.platform === "darwin"
        ? ["open", [pfad]]
        : ["xdg-open", [pfad]];
  // Kein Dateizugriff zur Bauzeit: der Befehl öffnet nur den übergebenen Pfad
  spawn(/*turbopackIgnore: true*/ befehl, argumente, { detached: true, stdio: "ignore" }).unref();
}

/** Adapter für `IFileStore`: speichert Kursdateien unter dem Datenordner, nie außerhalb (ADR-03). */
export class LokaleDateiablage implements IFileStore {
  readonly wurzel: string;

  constructor(
    wurzel: string,
    private readonly oeffner: Oeffner = mitStandardprogrammOeffnen,
  ) {
    this.wurzel = path.resolve(wurzel);
    fs.mkdirSync(this.wurzel, { recursive: true });
  }

  /** Schützt vor Pfaden außerhalb der Ablage, z. B. durch „..“ in Namen. */
  private innerhalb(pfad: string): string {
    const voll = path.resolve(pfad);
    const relativ = path.relative(this.wurzel, voll);
    if (relativ.startsWith("..") || path.isAbsolute(relativ)) throw new Error("Pfad liegt außerhalb der Ablage");
    return voll;
  }

  kursordner(kurs: string): string {
    return this.innerhalb(path.join(this.wurzel, bereinigterName(kurs)));
  }

  dateiSpeichern(kurs: string, ordner: string[], name: string, inhalt: Uint8Array): string {
    const ziel = this.innerhalb(path.join(this.kursordner(kurs), ...ordner.map(bereinigterName), bereinigterName(name)));
    fs.mkdirSync(path.dirname(ziel), { recursive: true });
    const zwischen = `${ziel}.teil`;
    fs.writeFileSync(zwischen, inhalt);
    fs.renameSync(zwischen, ziel); // erst vollständig, dann sichtbar (NFR-06)
    return ziel;
  }

  verschieben(alt: string, kurs: string, ordner: string[], name: string): string {
    const von = this.innerhalb(alt);
    const ziel = this.innerhalb(path.join(this.kursordner(kurs), ...ordner.map(bereinigterName), bereinigterName(name)));
    if (von === ziel) return ziel;
    fs.mkdirSync(path.dirname(ziel), { recursive: true });
    fs.renameSync(von, ziel);
    if (fs.existsSync(`${von}.md`)) fs.renameSync(`${von}.md`, `${ziel}.md`);
    return ziel;
  }

  markdownSpeichern(original: string, text: string): string {
    const ziel = this.innerhalb(`${original}.md`);
    fs.writeFileSync(ziel, text, "utf-8");
    return ziel;
  }

  existiert(pfad: string): boolean {
    return fs.existsSync(pfad);
  }

  oeffnen(pfad: string): void {
    this.oeffner(this.innerhalb(pfad));
  }
}
