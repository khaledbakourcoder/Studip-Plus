/**
 * Anzeigeformate der Oberfläche in deutscher Schreibweise und Ortszeit (US-11, US-12, US-13).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import type { CSSProperties } from "react";

/** Anzeigeformate der Oberfläche (deutsche Schreibweise, Ortszeit). */

export function datum(iso: string | Date): string {
  return new Date(iso).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/** Uhrzeit in Ortszeit, z. B. „14:15“. */
export function uhrzeit(iso: string | Date): string {
  return new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
}

/** Datum und Uhrzeit, z. B. „Mo, 30.11., 14:15“. */
export function datumZeit(iso: string | Date): string {
  return `${datum(iso)}, ${uhrzeit(iso)}`;
}

/** Wochentag und Datum, z. B. „Mo, 30.11.“ */
export function tagKurz(iso: string | Date): string {
  return new Date(iso).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit" });
}

/** Wochentag mit Datum, z. B. „Do., 03.12.2026“ */
export function tagDatum(iso: string | Date): string {
  return new Date(iso).toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" });
}

/** „vor 5 Min.“, „vor 3 Std.“, sonst Datum */
export function relativ(iso: string | Date): string {
  const minuten = Math.round((Date.now() - new Date(iso).getTime()) / 60_000);
  if (minuten < 1) return "gerade eben";
  if (minuten < 60) return `vor ${minuten} Min.`;
  if (minuten < 24 * 60) return `vor ${Math.round(minuten / 60)} Std.`;
  return datum(iso);
}

/** „T−4“ bzw. „heute“ für verbleibende Kalendertage (US-12 AK1). */
export function tageKurz(tage: number): string {
  return tage <= 0 ? "heute" : `T−${tage}`;
}

/** Kürzel eines Moduls aus den Anfangsbuchstaben, z. B. „Software Engineering“ → „SE“. */
export function kuerzel(name: string): string {
  const woerter = name.split(/[\s/-]+/).filter((w) => /^[A-Za-zÄÖÜäöü0-9]/.test(w));
  const k = woerter.length > 1 ? woerter.map((w) => w[0]).join("") : name.slice(0, 3);
  return k.slice(0, 4).toUpperCase();
}

/** Millisekunden eines Tages; die Oberfläche darf die Domäne nicht importieren (TC-A04). */
const MS_PRO_TAG = 86_400_000;

/** Gruppe für „Neuigkeiten“: Heute, Gestern, Diese Woche, Älter. */
export function zeitgruppe(iso: string): string {
  const d = new Date(iso);
  const heute = new Date();
  const beginn = new Date(heute.getFullYear(), heute.getMonth(), heute.getDate()).getTime();
  if (d.getTime() >= beginn) return "Heute";
  if (d.getTime() >= beginn - MS_PRO_TAG) return "Gestern";
  if (d.getTime() >= beginn - 6 * MS_PRO_TAG) return "Diese Woche";
  return "Älter";
}

/** Feste Farben für Module; jedes Modul bekommt anhand seines Namens immer dieselbe. */
const MODULFARBEN = ["#2563eb", "#0d9488", "#7c3aed", "#db2777", "#ea580c", "#16a34a", "#0891b2", "#9333ea", "#475569"];

/** Farbe eines Moduls als CSS-Variable `--m`, z. B. für Kürzel-Kachel und Termine. */
export function modulFarbe(name: string): CSSProperties {
  let h = 0;
  for (const z of name) h = (h * 31 + z.charCodeAt(0)) >>> 0;
  return { "--m": MODULFARBEN[h % MODULFARBEN.length] } as CSSProperties;
}

const ART_TEXT: Record<string, [einzahl: string, mehrzahl: string, adjektivEinzahl: string]> = {
  "": ["Eintrag", "Einträge", "ungelesenen"],
  NACHRICHT: ["Nachricht", "Nachrichten", "ungelesene"],
  ANKUENDIGUNG: ["Ankündigung", "Ankündigungen", "ungelesene"],
  DATEI: ["Datei", "Dateien", "ungelesene"],
};

/**
 * Rückfrage vor „Alle als gelesen markieren“ mit Zahl und Bereich (US-11 AK6),
 * z. B. „7 ungelesene Einträge in „Datenbanksysteme“ als gelesen markieren?“
 * `bereich` ist ein Modulname, „Allgemein“ oder null für alle Module; `art` ein Filter der Neuigkeiten.
 */
export function gelesenRueckfrage(anzahl: number, bereich: string | null, art = ""): string {
  const [einzahl, mehrzahl, adjektiv] = ART_TEXT[art] ?? ART_TEXT[""];
  const was = anzahl === 1 ? `1 ${adjektiv} ${einzahl}` : `${anzahl} ungelesene ${mehrzahl}`;
  const wo = bereich === null ? "in allen Modulen" : `in „${bereich}“`;
  return `${was} ${wo} als gelesen markieren? Das gilt nur in dieser App, in Stud.IP ändert sich nichts.`;
}
