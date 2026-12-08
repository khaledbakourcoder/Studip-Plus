/**
 * Zugriff der Oberfläche auf die lokale HTTP-API (Präsentationsschicht → Steuerung).
 * Die Oberfläche spricht nie direkt mit Diensten, Datenbank oder Stud.IP.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

/** Fehlerantwort der lokalen API mit HTTP-Status und deutscher Meldung. */
export class ApiFehler extends Error {
  constructor(
    readonly status: number,
    meldung: string,
    readonly felder: Record<string, string> = {},
  ) {
    super(meldung);
  }
}

async function auswerten<T>(antwort: Response): Promise<T> {
  const inhalt = (await antwort.json().catch(() => ({}))) as { fehler?: string; felder?: Record<string, string> };
  if (!antwort.ok) throw new ApiFehler(antwort.status, inhalt.fehler ?? `HTTP ${antwort.status}`, inhalt.felder ?? {});
  return inhalt as T;
}

/** Liest JSON von der lokalen API, ohne Browser-Cache. */
export async function holen<T>(pfad: string): Promise<T> {
  return auswerten<T>(await fetch(pfad, { cache: "no-store" }));
}

/** Schickt eine ändernde Anfrage (Standard POST) mit JSON-Körper an die lokale API. */
export async function senden<T = unknown>(pfad: string, koerper?: object, methode = "POST"): Promise<T> {
  return auswerten<T>(
    await fetch(pfad, {
      method: methode,
      headers: { "Content-Type": "application/json" },
      body: koerper ? JSON.stringify(koerper) : undefined,
    }),
  );
}

/** Ereignis, nach dem Navigation und Ansichten ihre Daten neu laden (z. B. nach „gelesen“). */
export const AKTUALISIEREN = "studip-plus:aktualisieren";

/** Meldet allen Ansichten, dass sich Daten geändert haben; sie laden dann neu. */
export function allesAktualisieren(): void {
  window.dispatchEvent(new Event(AKTUALISIEREN));
}

// --- Datentypen der API (Datumswerte kommen als ISO-Text) ---------------------------

/** Art eines Eintrags in Neuigkeiten und Suche, wie ihn die API liefert. */
export type QuellenTyp = "DATEI" | "ANKUENDIGUNG" | "NACHRICHT";

/** Eintrag der Neuigkeiten-Liste, wie ihn die API liefert (US-11, US-16). */
export interface Neuigkeit {
  typ: QuellenTyp;
  id: string;
  titel: string;
  unterzeile: string;
  datum: string;
  gelesen: boolean;
  modulId: string | null;
  modulName: string | null;
  text: string;
}

/** Frist mit Modul und verbleibenden Tagen, wie sie die API liefert (US-12). */
export interface Frist {
  id: string;
  modulId: string;
  modulName: string;
  titel: string;
  faellig: string;
  mitUhrzeit: boolean;
  herkunft: "STUDIP" | "EIGEN";
  erledigtAm: string | null;
  verbleibendeTage: number;
}

/** Veranstaltungstermin für Zeitleiste und Modulansicht (US-13). */
export interface Termin {
  id: string;
  beginn: string;
  ende: string | null;
  titel: string | null;
  art: string | null;
  raum: string | null;
  gruppe: string | null;
  faelltAus: boolean;
}

/** Suchtreffer mit Quelle und Ausschnitt (US-09, NFR-04). */
export interface Treffer {
  quelleTyp: QuellenTyp;
  quelleId: string;
  titel: string;
  quelle: string;
  ausschnitt: string;
  modulId: string | null;
}

/** Datei im Ordnerbaum mit Status und Größe (US-17). */
export interface DateiInfo {
  id: string;
  name: string;
  ordner: string;
  modulId: string;
  modulName: string;
  status: string;
  textstatus: string;
  groesse: number;
  /** Größe für die Anzeige, vom Server formatiert */
  groesseText: string;
  chdate: string;
  lokal: boolean;
}

/** Ordner im Ordnerbaum mit Anzahl der Dateien und Unterordnern (US-17). */
export interface OrdnerInfo {
  id: string;
  name: string;
  anzahl: number;
  dateien: DateiInfo[];
  unterordner: OrdnerInfo[];
}

/** Fortschritt des laufenden oder letzten Syncs (US-04). */
export interface SyncFortschritt {
  laeuft: boolean;
  phase: string;
  kurs: string | null;
  kursNr: number;
  kurseGesamt: number;
  dateienGeladen: number;
  fehler: string | null;
  ergebnis: { neu: number; geaendert: number; entfernt: number; uebersprungen: number; nichtLesbar: number; hinweise: string[] } | null;
}

/** Anmeldestatus, Modus und Sync-Stand der App (US-02 AK3). */
export interface Status {
  angemeldet: boolean;
  name: string | null;
  demo: boolean;
  letzterSync: string | null;
  sync: SyncFortschritt;
}

/** Modul mit Kennung und Namen, z. B. für Auswahllisten. */
export interface ModulKurz {
  id: string;
  name: string;
}
