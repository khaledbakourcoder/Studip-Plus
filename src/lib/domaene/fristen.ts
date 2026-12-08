/**
 * Fristen-Tracker: Fachklasse Frist und ihre Regeln (US-12, US-14, EP-08).
 *
 * Eine Frist stammt entweder aus Stud.IP (abgeleitet aus Kursterminen, siehe
 * `istAbgabetermin`) oder ist selbst eingetragen. Selbst eingetragene Fristen
 * liegen nur lokal und gehen nie an Stud.IP (US-14 AK7).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import type { Termin } from "./modelle";

export enum FristHerkunft {
/** Woher eine Frist stammt: aus Stud.IP oder selbst eingetragen (ADR-11). */
  STUDIP = "STUDIP",
  EIGEN = "EIGEN",
}

export interface Frist {
/** Abgabefrist eines Moduls (US-12, US-14). */
  id: string;
  modulId: string;
  titel: string;
  /** Fälligkeit als Zeitpunkt. Ohne Uhrzeit: 23:59 Ortszeit (US-14 AK2). */
  faellig: Date;
  mitUhrzeit: boolean;
  herkunft: FristHerkunft;
  erledigtAm: Date | null;
}

/** Ab so wenigen verbleibenden Tagen erscheint die Frist in der Signalfarbe (US-12 AK4). */
export const SIGNAL_TAGE = 4;

/** Herkunft in Worten der Oberfläche (US-12 AK2). */
export function herkunftText(herkunft: FristHerkunft): string {
  return herkunft === FristHerkunft.STUDIP ? "aus Stud.IP" : "selbst eingetragen";
}

function tagesbeginn(zeitpunkt: Date): Date {
  return new Date(zeitpunkt.getFullYear(), zeitpunkt.getMonth(), zeitpunkt.getDate());
}

/**
 * Verbleibende Kalendertage bis zur Fälligkeit, in Ortszeit (US-12 AK1).
 * Eine Frist am nächsten Tag hat 1 verbleibenden Tag, eine heute fällige 0.
 */
export function verbleibendeTage(faellig: Date, jetzt: Date): number {
  const ms = tagesbeginn(faellig).getTime() - tagesbeginn(jetzt).getTime();
  // Math.round gleicht Sommer-/Winterzeit (23 oder 25 Stunden) aus
  return Math.round(ms / 86_400_000);
}

/** Kurzform für Navigation und Listen, z. B. „T−4“ oder „heute“. */
export function tageKurz(tage: number): string {
  return tage <= 0 ? "heute" : `T−${tage}`;
}

/** Signalfarbe, wenn die Frist in höchstens 4 Tagen fällig ist (US-12 AK4). */
export function istDringend(frist: Frist, jetzt: Date): boolean {
  return verbleibendeTage(frist.faellig, jetzt) <= SIGNAL_TAGE;
}

/** Anstehend: nicht erledigt und noch nicht abgelaufen (US-12 AK5, AK6). */
export function istAnstehend(frist: Frist, jetzt: Date): boolean {
  return frist.erledigtAm === null && frist.faellig.getTime() >= jetzt.getTime();
}

/**
 * Wiederherstellbar: abgehakt, aber noch nicht abgelaufen (US-12 AK8).
 * Eine abgelaufene Frist würde nach dem Zurückholen ohnehin nicht mehr erscheinen (AK6).
 */
export function istWiederherstellbar(frist: Frist, jetzt: Date): boolean {
  return frist.erledigtAm !== null && frist.faellig.getTime() >= jetzt.getTime();
}

/** Aufsteigend nach Fälligkeit (US-12 AK2). */
export function nachFaelligkeit(a: Frist, b: Frist): number {
  return a.faellig.getTime() - b.faellig.getTime() || a.titel.localeCompare(b.titel, "de");
}

/** Nur selbst eingetragene Fristen dürfen geändert oder gelöscht werden (US-14 AK5, AK6). */
export function istAenderbar(frist: Frist): boolean {
  return frist.herkunft === FristHerkunft.EIGEN;
/** Eingabe des Formulars „Frist eintragen“ bzw. „Frist ändern“ (US-14). */
}

// --- Eingabe und Prüfung (US-14 AK1–AK4) -----------------------------------------

export interface FristEingabe {
  modulId: string;
  titel: string;
  /** Datum als "JJJJ-MM-TT" */
  datum: string;
/** Feld des Fristen-Formulars, an dem eine Fehlermeldung stehen kann. */
  /** Uhrzeit als "HH:MM", leer oder fehlend: Ende des Tages */
  uhrzeit?: string | null;
/** Ergebnis der Prüfung einer Fristeingabe: Fehler je Feld und berechnete Fälligkeit (US-14 AK2, AK3). */
}

export type FristFeld = "titel" | "datum" | "uhrzeit" | "modulId";

export interface PruefErgebnis {
  fehler: Partial<Record<FristFeld, string>>;
  faellig: Date | null;
  mitUhrzeit: boolean;
}

export const MELDUNG_PFLICHTFELD = "Pflichtfeld";
export const MELDUNG_VERGANGENHEIT = "Das Datum liegt in der Vergangenheit";
export const MELDUNG_UNGUELTIG = "Ungültige Angabe";

const DATUM = /^(\d{4})-(\d{2})-(\d{2})$/;
const UHRZEIT = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Prüft eine Eingabe und berechnet die Fälligkeit in Ortszeit.
 * Ohne Uhrzeit ist die Frist am Ende des Tages (23:59) fällig (US-14 AK2).
 */
export function fristPruefen(eingabe: FristEingabe, jetzt: Date): PruefErgebnis {
  const fehler: PruefErgebnis["fehler"] = {};
  const titel = (eingabe.titel ?? "").trim();
  const datum = (eingabe.datum ?? "").trim();
  const uhrzeit = (eingabe.uhrzeit ?? "").trim();
  if (!titel) fehler.titel = MELDUNG_PFLICHTFELD;
  if (!eingabe.modulId) fehler.modulId = MELDUNG_PFLICHTFELD;
  if (!datum) fehler.datum = MELDUNG_PFLICHTFELD;

  let faellig: Date | null = null;
  const d = DATUM.exec(datum);
  if (datum && !d) fehler.datum = MELDUNG_UNGUELTIG;
  const u = uhrzeit ? UHRZEIT.exec(uhrzeit) : null;
  if (uhrzeit && !u) fehler.uhrzeit = MELDUNG_UNGUELTIG;
  if (d && !fehler.uhrzeit) {
    const [jahr, monat, tag] = [Number(d[1]), Number(d[2]) - 1, Number(d[3])];
    const [stunde, minute] = u ? [Number(u[1]), Number(u[2])] : [23, 59];
    const kandidat = new Date(jahr, monat, tag, stunde, minute);
    if (kandidat.getFullYear() !== jahr || kandidat.getMonth() !== monat || kandidat.getDate() !== tag) {
      fehler.datum = MELDUNG_UNGUELTIG; // z. B. 31.02.
    } else if (kandidat.getTime() < jetzt.getTime()) {
      fehler.datum = MELDUNG_VERGANGENHEIT;
    } else {
      faellig = kandidat;
    }
  }
  return { fehler, faellig: Object.keys(fehler).length ? null : faellig, mitUhrzeit: Boolean(u) };
}

// --- Fristen aus Stud.IP (US-12) ---------------------------------------------------

const ABGABE_MUSTER = /\b(abgabe|abgabefrist|frist|deadline|einreichung)\b/i;

/**
 * Stud.IP liefert über die JSON:API keine eigenen Abgabefristen (Spike, offener Punkt
 * bei US-12). Als Quelle dienen Kurstermine, deren Titel oder Art eine Abgabe nennt,
 * z. B. „Abgabe Übungsblatt 5“.
 */
export function istAbgabetermin(termin: Termin): boolean {
  return !termin.faelltAus && ABGABE_MUSTER.test(`${termin.titel ?? ""} ${termin.art ?? ""}`);
}

/** Leitet aus einem Abgabetermin eine Frist mit Herkunft „aus Stud.IP“ ab. */
export function fristAusTermin(termin: Termin, modulId: string): Frist {
  return {
    id: `studip-${termin.id}`,
    modulId,
    titel: termin.titel ?? "Abgabe",
    faellig: termin.beginn,
    mitUhrzeit: true,
    herkunft: FristHerkunft.STUDIP,
    erledigtAm: null,
  };
}
