#!/usr/bin/env node
/**
 * Startbefehl für studip-plus (ADR-09): startet den Next.js-Server nur auf 127.0.0.1 und öffnet
 * die Oberfläche im Standardbrowser.
 *
 *   npm start               echtes Stud.IP der HS Flensburg (baut beim ersten Mal)
 *   npm run start:demo      erfundene Demo-Daten, Anmeldung demo / demo
 *   npm run dev[:demo]      Entwicklungsserver mit Hot Reload
 *
 * Optionen (nach `--`): --neu (Demo-Daten leeren), --port <n>, --daten <ordner>, --kein-browser
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HOST = "127.0.0.1"; // nur auf dem eigenen Rechner erreichbar
const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const hat = (name) => args.includes(name);
const wert = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);

const demo = hat("--demo");
const dev = hat("--dev");
const port = Number(wert("--port") ?? (demo ? 8766 : 8765));
const daten = path.resolve(wert("--daten") ?? (demo ? path.join(wurzel, "demo-daten") : process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "studip-plus") : path.join(process.env.HOME ?? ".", ".studip-plus")));

function portFrei(p) {
  return new Promise((ok) => {
    const probe = net.createServer().once("error", () => ok(false)).once("listening", () => probe.close(() => ok(true)));
    probe.listen(p, HOST);
  });
}

function browserOeffnen(url) {
  const [befehl, argumente] =
    process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : process.platform === "darwin" ? ["open", [url]] : ["xdg-open", [url]];
  spawn(befehl, argumente, { detached: true, stdio: "ignore" }).unref();
}

if (!(await portFrei(port))) {
  console.error(`Port ${port} ist schon belegt. Läuft studip-plus bereits? Beende das andere Fenster oder starte mit -- --port ${port + 10}.`);
  process.exit(1);
}

if (demo && hat("--neu") && fs.existsSync(daten)) {
  // erst umbenennen, dann löschen: schlägt fehl, solange ein anderer Server die Datenbank offen hat
  const alt = `${daten}.alt`;
  fs.rmSync(alt, { recursive: true, force: true });
  try {
    fs.renameSync(daten, alt);
  } catch {
    console.error(`${daten} wird noch benutzt. Beende die laufende Demo und versuche es erneut.`);
    process.exit(1);
  }
  fs.rmSync(alt, { recursive: true, force: true });
}

const next = path.join(wurzel, "node_modules", "next", "dist", "bin", "next");
if (!dev && !fs.existsSync(path.join(wurzel, ".next", "BUILD_ID"))) {
  console.info("Erster Start: baue die Oberfläche (dauert etwa eine Minute) …");
  const bau = spawnSync(process.execPath, [next, "build"], { cwd: wurzel, stdio: "inherit" });
  if (bau.status !== 0) process.exit(bau.status ?? 1);
}

const umgebung = { ...process.env, STUDIP_PLUS_DATEN: daten, STUDIP_PLUS_DEMO: demo ? "1" : "0", NEXT_TELEMETRY_DISABLED: "1" };
const server = spawn(process.execPath, [next, dev ? "dev" : "start", "-H", HOST, "-p", String(port)], { cwd: wurzel, env: umgebung, stdio: "inherit" });

const url = `http://${HOST}:${port}/`;
console.info(`studip-plus läuft unter ${url} · ${demo ? "Demo-Modus (Anmeldung: demo / demo)" : "Stud.IP der HS Flensburg"} · Daten in ${daten}`);
console.info("Beenden mit Strg+C.");
if (!hat("--kein-browser")) setTimeout(() => browserOeffnen(url), dev ? 4000 : 1500);

for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => server.kill(signal));
server.on("exit", (code) => process.exit(code ?? 0));
