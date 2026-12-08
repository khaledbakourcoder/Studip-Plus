/**
 * Fachklassen, Aufzählungen und Fachregeln (docs/design/01-klassendiagramm.md).
 *
 * Die Domäne hängt von keiner anderen Schicht ab (Architekturtest
 * tests/architektur/abhaengigkeiten.test.ts). Zeitpunkte sind `Date`-Objekte,
 * gespeichert werden sie als ISO-8601-Text in UTC.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

/** Bytes in einem Kilobyte (Binärpräfix, wie Stud.IP und Dateimanager anzeigen). */
export const BYTES_PRO_KB = 1024;
/** Bytes in einem Megabyte. */
export const BYTES_PRO_MB = BYTES_PRO_KB * BYTES_PRO_KB;
/** Millisekunden eines Tages mit 24 Stunden. */
export const MS_PRO_TAG = 86_400_000;
/** US-04 AK4: größere Dateien werden übersprungen. */
export const MAX_DATEIGROESSE = 50 * BYTES_PRO_MB;
/** ADR-06: so groß ist ein Abschnitt im Suchindex höchstens (geschätzte Token). */
export const MAX_TOKENS_ABSCHNITT = 400;
/** Faustwert für deutschen Text: knapp 3 Zeichen je Token. */
export const ZEICHEN_PRO_TOKEN = 3;

/** Unterstützte Dateitypen (US-04, US-07): Endung → MIME-Typ. */
export const UNTERSTUETZTE_ENDUNGEN: Readonly<Record<string, string>> = {
  ".pdf": "application/pdf",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".csv": "text/csv",
  ".txt": "text/plain",
};
const UNTERSTUETZTE_MIME = new Set(Object.values(UNTERSTUETZTE_ENDUNGEN));

/** Status einer Datei nach dem Sync (US-05, US-11, US-17 AK3). */
export enum DateiStatus {
  NEU = "NEU",
  AKTUELL = "AKTUELL",
  GEAENDERT = "GEAENDERT",
  ENTFERNT = "ENTFERNT",
  NICHT_LESBAR = "NICHT_LESBAR",
  UEBERSPRUNGEN = "UEBERSPRUNGEN",
}

/** Art einer Quelle in Suche und Neuigkeiten. */
export enum QuellenTyp {
  DATEI = "DATEI",
  ANKUENDIGUNG = "ANKUENDIGUNG",
  NACHRICHT = "NACHRICHT",
}

/** Schätzt Token als Zeichenzahl geteilt durch ZEICHEN_PRO_TOKEN (ADR-06, Regel 2). */
export function tokensSchaetzen(text: string): number {
  return Math.max(1, Math.ceil(text.length / ZEICHEN_PRO_TOKEN));
}

/** Dateiendung in Kleinbuchstaben mit Punkt, z. B. ".pdf"; leer ohne Endung. */
export function endung(name: string): string {
  const punkt = name.lastIndexOf(".");
  return punkt > 0 ? name.slice(punkt).toLowerCase() : "";
}

/** Semester aus Stud.IP mit Beginn und Ende. */
export interface Semester {
  id: string;
  titel: string;
  beginn: Date;
  ende: Date;
  istAktuell: boolean;
}

/** Modul, zu dem ein oder mehrere Kurse gehören (US-08). */
export interface Modul {
  id: string;
  name: string;
}

/** Veranstaltung aus Stud.IP. */
export interface Kurs {
  id: string;
  titel: string;
  nummer: string | null;
  dateibereichAktiv: boolean;
  startSemesterId: string | null;
  /** null: unbegrenzter Kurs */
  endSemesterId: string | null;
  semesterId?: string | null;
  modulId?: string | null;
}

/** Person aus Stud.IP, z. B. Lehrende oder Absender einer Nachricht. */
export interface Person {
  id: string;
  name: string | null;
}

/** Rolle einer lehrenden Person im Kurs. */
export type Lehrrolle = "dozent" | "tutor";

/** Person mit ihrer Rolle in einem Kurs. */
export interface Lehrende {
  personId: string;
  rolle: Lehrrolle;
}

/** Ordner im Dateibereich eines Kurses. */
export interface Ordner {
  id: string;
  kursId: string;
  name: string;
  typ: string;
  elternId: string | null;
  lesbar: boolean;
  dateiAnzahl: number | null;
}

/** Datei aus Stud.IP mit lokalem Speicherort und Status (US-04 bis US-07). */
export interface Datei {
  /** file-ref-ID aus Stud.IP */
  id: string;
  ordnerId: string;
  /** files-ID, Teil des Delta-Schlüssels (US-05 AK3) */
  dateiId: string;
  name: string;
  chdate: Date;
  groesse: number;
  mimeTyp: string | null;
  nutzungsbedingung: string | null;
  herunterladbar: boolean;
  status: DateiStatus;
  grund: string | null;
  lokalerPfad: string | null;
  markdownPfad: string | null;
  inhaltHash: string | null;
  gelesenAm: Date | null;
}

/** Veranstaltungstermin eines Kurses (US-13). */
export interface Termin {
  id: string;
  kursId: string;
  beginn: Date;
  ende: Date | null;
  titel: string | null;
  art: string | null;
  raum: string | null;
  gruppe: string | null;
  faelltAus: boolean;
}

/** Ankündigung eines Kurses (US-11). */
export interface Ankuendigung {
  id: string;
  kursId: string;
  titel: string;
  inhalt: string;
  veroeffentlicht: Date;
  gelesenAm: Date | null;
}

/** Stud.IP-Nachricht an die angemeldete Person (US-16). */
export interface Nachricht {
  id: string;
  betreff: string;
  inhalt: string;
  gesendet: Date;
  absenderId: string | null;
  absenderName: string | null;
  inStudipGelesen: boolean;
  gelesenAm: Date | null;
}

/** Ein Textabschnitt für den Suchindex, höchstens 400 Token geschätzt (ADR-06). */
export interface Abschnitt {
  inhalt: string;
  seite: number | null;
}

/** Text einer Datei je Seite bzw. Folie; `nummer` ist null, wenn es keine Seiten gibt. */
export interface Seite {
  nummer: number | null;
  text: string;
}

/** Ein Treffer der Inhaltssuche mit Quelle (US-09 AK3, NFR-04). */
export interface Treffer {
  quelleTyp: QuellenTyp;
  quelleId: string;
  titel: string;
  inhalt: string;
  seite: number | null;
  datum: Date | null;
  modulId: string | null;
  modulName: string | null;
}

/** Ein Eintrag für „Neuigkeiten“: neue Datei, Ankündigung oder Nachricht (US-11, US-16). */
export interface Neuigkeit {
  typ: QuellenTyp;
  id: string;
  titel: string;
  unterzeile: string;
  datum: Date;
  gelesen: boolean;
  modulId: string | null;
  modulName: string | null;
  text: string;
}

/** Zähler und Hinweise eines Sync-Laufs (US-04, US-05). */
export interface SyncErgebnis {
  neu: number;
  geaendert: number;
  entfernt: number;
  uebersprungen: number;
  nichtLesbar: number;
  kurse: number;
  nachrichten: number;
  hinweise: string[];
}

/** Neues Sync-Ergebnis mit allen Zählern auf null. */
export function leeresSyncErgebnis(): SyncErgebnis {
  return { neu: 0, geaendert: 0, entfernt: 0, uebersprungen: 0, nichtLesbar: 0, kurse: 0, nachrichten: 0, hinweise: [] };
}

// --- Fachregeln -------------------------------------------------------------------

/** Liegt der Zeitpunkt im Semester (Grenzen eingeschlossen)? */
export function semesterEnthaelt(semester: Semester, zeitpunkt: Date): boolean {
  return semester.beginn.getTime() <= zeitpunkt.getTime() && zeitpunkt.getTime() <= semester.ende.getTime();
}

/** Das als aktuell markierte Semester, sonst das, in dem `jetzt` liegt. */
export function aktuellesSemester(semester: Semester[], jetzt: Date): Semester | null {
  return semester.find((s) => s.istAktuell) ?? semester.find((s) => semesterEnthaelt(s, jetzt)) ?? null;
}

/** Ein Kurs gehört zum aktuellen Semester, wenn dieses in seinem Zeitraum liegt (US-04 AK1). */
export function kursLiegtIn(kurs: Kurs, aktuell: Semester, alle: Map<string, Semester>): boolean {
  const start = alle.get(kurs.startSemesterId ?? "");
  if (!start || start.beginn.getTime() > aktuell.beginn.getTime()) return false;
  if (kurs.endSemesterId === null) return true;
  const ende = alle.get(kurs.endSemesterId);
  return ende !== undefined && ende.ende.getTime() >= aktuell.ende.getTime();
}

/** US-04 AK2: Abgabeordner werden übersprungen. */
export function istAbgabeordner(ordner: Ordner): boolean {
  return ordner.typ === "HomeworkFolder";
}

/** Delta-Regel (US-05 AK3): Änderungsdatum, Größe oder zugrunde liegende Datei. */
export function dateiHatSichGeaendert(neu: Datei, alt: Datei): boolean {
  return (
    neu.chdate.getTime() !== alt.chdate.getTime() || neu.groesse !== alt.groesse || neu.dateiId !== alt.dateiId
  );
}

/** Ob die Datei durchsuchbar gemacht werden kann, nach Endung oder MIME-Typ (US-07). */
export function dateiIstUnterstuetzt(datei: Pick<Datei, "name" | "mimeTyp">): boolean {
  return endung(datei.name) in UNTERSTUETZTE_ENDUNGEN || UNTERSTUETZTE_MIME.has(datei.mimeTyp ?? "");
}

/** Grund, warum die Datei nicht übernommen wird (US-04 AK4), sonst null. */
export function ausschlussgrund(datei: Pick<Datei, "name" | "mimeTyp" | "herunterladbar" | "groesse">): string | null {
  if (!datei.herunterladbar) return "nicht herunterladbar";
  if (datei.groesse > MAX_DATEIGROESSE) return "größer als 50 MB";
  if (!dateiIstUnterstuetzt(datei)) return "Dateityp nicht unterstützt";
  return null;
}

/** Ob eine Datei seit dem letzten Lesen neu oder geändert ist (US-11). */
export function istNeuOderGeaendert(datei: Pick<Datei, "status">): boolean {
  return datei.status === DateiStatus.NEU || datei.status === DateiStatus.GEAENDERT;
}

/** Läuft der Termin gerade (US-13 AK3)? */
export function terminLaeuft(termin: Termin, jetzt: Date): boolean {
  const ende = termin.ende ?? termin.beginn;
  return termin.beginn.getTime() <= jetzt.getTime() && jetzt.getTime() <= ende.getTime();
}

function datumDE(datum: Date): string {
  const t = String(datum.getDate()).padStart(2, "0");
  const m = String(datum.getMonth() + 1).padStart(2, "0");
  return `${t}.${m}.${datum.getFullYear()}`;
}

/** Quellenangabe nach NFR-04: Datei mit Seite bzw. Folie, sonst Titel mit Datum. */
export function quelleBeschreiben(treffer: Treffer): string {
  const teile: string[] = [];
  if (treffer.modulName) teile.push(treffer.modulName);
  if (treffer.quelleTyp === QuellenTyp.DATEI) {
    const einheit = treffer.titel.toLowerCase().endsWith(".pptx") ? "Folie" : "Seite";
    teile.push(treffer.seite ? `${treffer.titel}, ${einheit} ${treffer.seite}` : treffer.titel);
  } else {
    const art = treffer.quelleTyp === QuellenTyp.NACHRICHT ? "E-Mail" : "Ankündigung";
    const datum = treffer.datum ? `, ${datumDE(treffer.datum)}` : "";
    teile.push(`${art} „${treffer.titel}“${datum}`);
  }
  return teile.join(" · ");
}

/** Anfang des Abschnitts auf einer Zeile, höchstens `laenge` Zeichen (US-09 AK3). */
export function ausschnitt(inhalt: string, laenge = 300): string {
  const text = inhalt.split(/\s+/).filter(Boolean).join(" ");
  return text.length <= laenge ? text : text.slice(0, laenge - 1).trimEnd() + "…";
}

/**
 * Ein Modul für eine Nachricht, deren Absender in mehreren Modulen lehrt (US-16 AK3, BUG-14).
 * In Listen über alle Module erscheint die Nachricht nur einmal: bei dem Modul, dessen Name im
 * Betreff steht (z. B. „[Software Engineering] …“), sonst beim ersten Kandidaten.
 */
export function modulFuerNachricht<T extends { name: string }>(betreff: string, kandidaten: T[]): T | null {
  const klein = betreff.toLocaleLowerCase("de");
  const passend = kandidaten.filter((m) => klein.includes(m.name.toLocaleLowerCase("de")));
  // Bei mehreren Treffern der längste Name, damit „Datenbanksysteme 2“ vor „Datenbanksysteme“ gewinnt
  passend.sort((a, b) => b.name.length - a.name.length);
  return passend[0] ?? kandidaten[0] ?? null;
}

/** Dateigröße für die Anzeige, z. B. „512 B“, „34 KB“ oder „1,4 MB“; 0 ergibt einen leeren Text (US-11, US-17). */
export function groesseLesbar(bytes: number): string {
  if (!bytes) return "";
  if (bytes < BYTES_PRO_KB) return `${bytes} B`;
  if (bytes < BYTES_PRO_MB) return `${Math.round(bytes / BYTES_PRO_KB)} KB`;
  return `${(bytes / BYTES_PRO_MB).toFixed(1).replace(".", ",")} MB`;
}

/** Modul eines Kurses; im MVP ist jeder Kurs sein eigenes Modul (US-08 AK1). */
export function modulIdVon(kurs: Pick<Kurs, "id" | "modulId">): string {
  return kurs.modulId ?? kurs.id;
}
