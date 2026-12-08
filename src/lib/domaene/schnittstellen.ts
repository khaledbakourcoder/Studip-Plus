/**
 * Schnittstellen zwischen Anwendung und Infrastruktur (docs/architecture/02-komponenten.md).
 *
 * Die Dienste der Anwendungsschicht kennen nur diese Schnittstellen. Die Adapter in
 * `lib/infrastruktur/` setzen sie um; welcher Adapter genutzt wird, entscheidet allein
 * die Composition Root `lib/container.ts` (Dependency Inversion).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import type { Frist } from "./fristen";
import type {
  Abschnitt,
  Ankuendigung,
  Datei,
  DateiStatus,
  Kurs,
  Lehrende,
  Modul,
  Nachricht,
  Neuigkeit,
  Ordner,
  Person,
  QuellenTyp,
  Semester,
  Seite,
  SyncErgebnis,
  Termin,
  Treffer,
} from "./modelle";

/** Lesender Zugriff auf Stud.IP (nur GET, Adapter `StudIPClient`). */
export interface IStudIP {
  nutzer(): Promise<Person>;
  semester(): Promise<Semester[]>;
  kurse(nutzerId: string): Promise<Kurs[]>;
  ordner(kursId: string): Promise<Ordner[]>;
  dateien(ordnerId: string): Promise<Datei[]>;
  herunterladen(dateiRefId: string): Promise<Uint8Array>;
  termine(kursId: string): Promise<Termin[]>;
  ankuendigungen(kursId: string): Promise<Ankuendigung[]>;
  nachrichten(nutzerId: string, seit: Date): Promise<Nachricht[]>;
  lehrende(kursId: string): Promise<Lehrende[]>;
  person(personId: string): Promise<Person | null>;
}

/** Erzeugt einen Stud.IP-Zugang für Benutzername und Passwort. */
export type StudIPFabrik = (benutzer: string, passwort: string) => IStudIP;

/** Schlüsselbund des Betriebssystems (ADR-04, NFR-01). */
export interface ICredentials {
  lesen(konto: string): string | null;
  speichern(konto: string, geheimnis: string): void;
  loeschen(konto: string): void;
}

/** Lokale Ablage der Originaldateien und Markdown-Fassungen (ADR-03). */
export interface IFileStore {
  dateiSpeichern(kurs: string, ordner: string[], name: string, inhalt: Uint8Array): string;
  markdownSpeichern(original: string, text: string): string;
  /** Verschiebt eine Datei samt Markdown-Fassung an einen neuen Namen oder Ordner (US-06 AK2). */
  verschieben(alt: string, kurs: string, ordner: string[], name: string): string;
  kursordner(kurs: string): string;
  existiert(pfad: string): boolean;
  oeffnen(pfad: string): void;
}

/** Umwandlung einer Datei in Text je Seite bzw. Folie (US-07). */
export interface IConverter {
  zuSeiten(pfad: string): Promise<Seite[]>;
}

/** Volltextindex mit BM25-Rangfolge (ADR-06). */
export interface ISearchIndex {
  dateiIndizieren(dateiId: string, modulId: string, abschnitte: Abschnitt[]): void;
  textIndizieren(typ: QuellenTyp, objektId: string, modulIds: (string | null)[], abschnitte: Abschnitt[]): void;
  entfernen(typ: QuellenTyp, objektId: string): void;
  suchen(anfrage: string, modulId: string | null, anzahl: number): Treffer[];
}

/** Datei mit Ordner- und Modulname, für Listen. */
export interface DateiMitOrt {
  datei: Datei;
  ordner: string;
  ordnerId: string;
  modulId: string;
  modulName: string;
}

/** Termin mit dem Modul, zu dem er gehört (US-13). */
export interface TerminMitModul {
  termin: Termin;
  modulId: string;
  modulName: string;
}

/** Kopfdaten eines Moduls: Nummern, Semester, Lehrende. */
export interface ModulDetails {
  nummern: string[];
  semester: string | null;
  lehrende: string[];
  tutoren: string[];
  dateien: number;
}

/** Ordner eines Moduls mit Pfad, für den Dateibaum (US-17 AK1). */
export interface OrdnerEintrag {
  id: string;
  name: string;
  elternId: string | null;
  kursTitel: string;
}

/** Lesen und Schreiben der Fachobjekte und des Sync-Zustands (Adapter `SqliteRepository`). */
export interface IRepository {
  transaktion<T>(arbeit: () => T): T;
  einstellungLesen(schluessel: string): string | null;
  einstellungSchreiben(schluessel: string, wert: string): void;
  einstellungLoeschen(schluessel: string): void;

  istErsterSync(): boolean;
  syncBeginnen(jetzt: Date): number;
  syncBeenden(laufId: number, ergebnis: SyncErgebnis, status: "FERTIG" | "ABGEBROCHEN", jetzt: Date): void;
  letzterSync(): Date | null;

  semesterSpeichern(semester: Semester): void;
  kursSpeichern(kurs: Kurs): void;
  personSpeichern(person: Person): void;
  personenOhneNamen(ids: string[]): string[];
  lehrendeSetzen(kursId: string, lehrende: Lehrende[]): void;
  ordnerSpeichern(ordner: Ordner): void;

  dateienDesKurses(kursId: string): Map<string, Datei>;
  dateiSpeichern(datei: Datei, gelesenZuruecksetzen?: boolean): void;
  dateiStatusSetzen(dateiId: string, status: DateiStatus, grund?: string | null): void;
  markdownPfadSetzen(dateiId: string, pfad: string): void;
  datei(dateiId: string): Datei | null;
  gleicherInhaltIndiziert(inhaltHash: string, modulId: string, ausserDateiId: string): boolean;

  termineErsetzen(kursId: string, termine: Termin[]): void;
  termineZwischen(von: Date, bis: Date): TerminMitModul[];
  termineDesKurses(kursId: string): Termin[];
  /** Kommende, nicht ausfallende Termine eines Moduls ab `ab`, der früheste zuerst. */
  kommendeTermine(modulId: string, ab: Date, anzahl: number): Termin[];

  ankuendigungSpeichern(ankuendigung: Ankuendigung, alsGelesen: boolean): boolean;
  nachrichtSpeichern(nachricht: Nachricht): boolean;
  moduleFuerPerson(personId: string | null): string[];
  alsGelesen(typ: QuellenTyp, objektId: string, jetzt: Date): boolean;

  module(): Modul[];
  modul(modulId: string): Modul | null;
  modulDetails(modulId: string): ModulDetails;
  neuigkeiten(modulId?: string | null): Neuigkeit[];
  dateienDesModuls(modulId: string): DateiMitOrt[];
  ordnerDesModuls(modulId: string): OrdnerEintrag[];
  alleDateien(): DateiMitOrt[];

  fristenStudipErsetzen(modulId: string, fristen: Frist[]): void;
  fristSpeichern(frist: Frist): void;
  frist(fristId: string): Frist | null;
  fristLoeschen(fristId: string): void;
  fristen(modulId?: string | null): Frist[];
}
