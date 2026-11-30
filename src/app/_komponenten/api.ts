/**
 * Zugriff der Oberfläche auf die lokale HTTP-API (Präsentationsschicht → Steuerung).
 * Die Oberfläche spricht nie direkt mit Diensten, Datenbank oder Stud.IP.
 */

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

export async function holen<T>(pfad: string): Promise<T> {
  return auswerten<T>(await fetch(pfad, { cache: "no-store" }));
}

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

export function allesAktualisieren(): void {
  window.dispatchEvent(new Event(AKTUALISIEREN));
}

// --- Datentypen der API (Datumswerte kommen als ISO-Text) ---------------------------

export type QuellenTyp = "DATEI" | "ANKUENDIGUNG" | "NACHRICHT";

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

export interface Treffer {
  quelleTyp: QuellenTyp;
  quelleId: string;
  titel: string;
  quelle: string;
  ausschnitt: string;
  modulId: string | null;
}

export interface DateiInfo {
  id: string;
  name: string;
  ordner: string;
  modulId: string;
  modulName: string;
  status: string;
  textstatus: string;
  groesse: number;
  chdate: string;
  lokal: boolean;
}

export interface OrdnerInfo {
  id: string;
  name: string;
  anzahl: number;
  dateien: DateiInfo[];
  unterordner: OrdnerInfo[];
}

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

export interface Status {
  angemeldet: boolean;
  name: string | null;
  demo: boolean;
  letzterSync: string | null;
  sync: SyncFortschritt;
}

export interface ModulKurz {
  id: string;
  name: string;
}
