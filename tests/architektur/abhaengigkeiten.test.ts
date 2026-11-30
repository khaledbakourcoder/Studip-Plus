/**
 * Architekturtest (NFR-02, docs/architecture/02-komponenten.md): prüft die Schichtenregeln
 * anhand der import-Anweisungen im Quelltext (TC-A01 bis TC-A06).
 */

import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const SRC = path.resolve(__dirname, "../../src");

function dateien(ordner: string): string[] {
  return fs.readdirSync(ordner, { withFileTypes: true }).flatMap((e) => {
    const voll = path.join(ordner, e.name);
    if (e.isDirectory()) return dateien(voll);
    return /\.(ts|tsx)$/.test(e.name) ? [voll] : [];
  });
}

/** Alle Importziele einer Datei als Pfad relativ zu src/ (Pakete als Name). */
function importe(datei: string): string[] {
  const text = fs.readFileSync(datei, "utf-8");
  return Array.from(text.matchAll(/(?:import|export)\s[^;]*?from\s+"([^"]+)"|import\("([^"]+)"\)/g), (m) => m[1] ?? m[2]).map((ziel) => {
    if (ziel.startsWith("@/")) return ziel.slice(2);
    if (ziel.startsWith(".")) return path.relative(SRC, path.resolve(path.dirname(datei), ziel)).replace(/\\/g, "/");
    return ziel;
  });
}

function schicht(relativ: string): string {
  if (relativ.startsWith("lib/domaene")) return "domaene";
  if (relativ.startsWith("lib/anwendung")) return "anwendung";
  if (relativ.startsWith("lib/infrastruktur")) return "infrastruktur";
  if (relativ.startsWith("lib/steuerung")) return "steuerung";
  if (relativ.startsWith("lib/demo")) return "demo";
  if (relativ === "lib/container") return "container";
  if (relativ.startsWith("app/api")) return "routen";
  if (relativ.startsWith("app")) return "oberflaeche";
  return "paket";
}

const alle = dateien(SRC).map((d) => {
  const relativ = path.relative(SRC, d).replace(/\\/g, "/").replace(/\.(ts|tsx)$/, "");
  return { relativ, schicht: schicht(relativ), importe: importe(d) };
});

function verletzungen(von: string, erlaubt: string[]): string[] {
  return alle
    .filter((d) => d.schicht === von)
    .flatMap((d) => d.importe.filter((i) => schicht(i) !== "paket" && !erlaubt.includes(schicht(i))).map((i) => `${d.relativ} → ${i}`));
}

describe("Schichtenregeln", () => {
  it("findet den Quelltext", () => expect(alle.length).toBeGreaterThan(30));

  it("TC-A01 Domäne hängt von keiner anderen Schicht ab", () => {
    expect(verletzungen("domaene", ["domaene"])).toEqual([]);
    const pakete = alle.filter((d) => d.schicht === "domaene").flatMap((d) => d.importe.filter((i) => schicht(i) === "paket"));
    expect(pakete).toEqual([]);
  });

  it("TC-A02 Anwendung nutzt nur Domäne und Anwendung, nie Infrastruktur", () => {
    expect(verletzungen("anwendung", ["domaene", "anwendung"])).toEqual([]);
  });

  it("TC-A03 Infrastruktur kennt keine höhere Schicht", () => {
    expect(verletzungen("infrastruktur", ["domaene", "infrastruktur"])).toEqual([]);
  });

  it("TC-A04 Oberfläche spricht nur über HTTP mit dem Server (keine Dienste, keine Datenbank)", () => {
    expect(verletzungen("oberflaeche", ["oberflaeche"])).toEqual([]);
  });

  it("TC-A05 Route Handlers nutzen Container, Steuerung und Domäne, nie Infrastruktur direkt", () => {
    expect(verletzungen("routen", ["container", "steuerung", "domaene", "routen"])).toEqual([]);
  });

  it("TC-A06 Inhaltssuche ist isoliert: kein Stud.IP-Client, kein Schlüsselbund, kein NachrichtenService (NFR-02)", () => {
    const suche = alle.find((d) => d.relativ === "lib/anwendung/inhaltssuche")!;
    const verboten = /studip|credentials|keyring|nachrichten|sync|fetch|node:http|node:net/i;
    expect(suche.importe.filter((i) => verboten.test(i))).toEqual([]);
    const text = fs.readFileSync(path.join(SRC, "lib/anwendung/inhaltssuche.ts"), "utf-8").replace(/\/\*[\s\S]*?\*\//g, "");
    expect(text).not.toMatch(/\bfetch\(|IStudIP|ICredentials/);
  });
});
