/**
 * Steuerungsschicht: gemeinsame Hilfen der Route Handlers unter `src/app/api/` (ADR-09).
 *
 * Wandelt Fachfehler in HTTP-Statuscodes und deutsche Meldungen um und schützt die
 * lokale API vor Anfragen fremder Webseiten (nur 127.0.0.1/localhost, ändernde Aufrufe
 * nur vom eigenen Ursprung).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import {
  AnmeldungFehlgeschlagen,
  EingabeUngueltig,
  NichtErlaubt,
  NichtGefunden,
  StudIPNichtErreichbar,
  SyncLaeuftBereits,
} from "../domaene/fehler";
import { QuellenTyp, ausschnitt, groesseLesbar, quelleBeschreiben } from "../domaene/modelle";
import type { Treffer } from "../domaene/modelle";
import type { DateiMitOrt } from "../domaene/schnittstellen";
import { textstatus } from "../anwendung/dateien";
import type { OrdnerKnoten } from "../anwendung/dateien";

const ERLAUBTE_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

/** Fehler mit HTTP-Status für die Antwort. */
export class HttpFehler extends Error {
  constructor(
    readonly status: number,
    meldung: string,
    readonly felder?: Record<string, string>,
  ) {
    super(meldung);
  }
}

function hostname(wert: string | null): string | null {
  if (!wert) return null;
  try {
    return new URL(wert.includes("://") ? wert : `http://${wert}`).hostname;
  } catch {
    return null;
  }
}

/**
 * Nur Anfragen an 127.0.0.1/localhost werden angenommen (Schutz vor DNS-Rebinding).
 * Ändernde Anfragen müssen vom selben Ursprung kommen (Schutz vor CSRF).
 */
export function anfragePruefen(anfrage: Request): void {
  const host = hostname(anfrage.headers.get("host"));
  if (host !== null && !ERLAUBTE_HOSTS.has(host)) throw new HttpFehler(403, "Nur lokal erreichbar");
  if (anfrage.method !== "GET" && anfrage.method !== "HEAD") {
    const ursprung = anfrage.headers.get("origin");
    if (ursprung !== null && hostname(ursprung) !== host) throw new HttpFehler(403, "Fremder Ursprung");
  }
}

/** Übersetzt Fachfehler in HTTP-Antworten. */
export function fehlerAntwort(fehler: unknown): Response {
  const json = (status: number, inhalt: object) => Response.json(inhalt, { status });
  if (fehler instanceof HttpFehler) return json(fehler.status, { fehler: fehler.message, felder: fehler.felder });
  if (fehler instanceof AnmeldungFehlgeschlagen) return json(401, { fehler: "Benutzername oder Passwort falsch" });
  if (fehler instanceof StudIPNichtErreichbar) return json(503, { fehler: "Stud.IP nicht erreichbar" });
  if (fehler instanceof SyncLaeuftBereits) return json(409, { fehler: fehler.message });
  if (fehler instanceof EingabeUngueltig) return json(422, { fehler: fehler.message, felder: fehler.felder });
  if (fehler instanceof NichtGefunden) return json(404, { fehler: fehler.message });
  if (fehler instanceof NichtErlaubt) return json(403, { fehler: fehler.message });
  console.error(fehler);
  return json(500, { fehler: "Interner Fehler" });
}

/** Führt einen Handler mit Prüfung und Fehlerbehandlung aus. */
export async function behandeln(anfrage: Request, handler: () => unknown | Promise<unknown>): Promise<Response> {
  try {
    anfragePruefen(anfrage);
    const ergebnis = await handler();
    if (ergebnis instanceof Response) return ergebnis;
    return Response.json(ergebnis ?? { ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (fehler) {
    return fehlerAntwort(fehler);
  }
}

/** JSON-Körper lesen; bei Fehlern ein leeres Objekt. */
export async function koerper<T extends object>(anfrage: Request): Promise<Partial<T>> {
  try {
    const wert = (await anfrage.json()) as unknown;
    return wert && typeof wert === "object" ? (wert as Partial<T>) : {};
  } catch {
    return {};
  }
}

/** Prüft einen Wert aus der Anfrage und gibt den passenden Quellentyp oder `null` zurück. */
export function quellenTyp(wert: unknown): QuellenTyp | null {
  return Object.values(QuellenTyp).includes(wert as QuellenTyp) ? (wert as QuellenTyp) : null;
}

// --- Darstellung für die Oberfläche ------------------------------------------------

/** Treffer mit fertiger Quellenangabe und Ausschnitt (US-09 AK3, NFR-04). */
export function trefferDarstellen(t: Treffer) {
  return {
    quelleTyp: t.quelleTyp,
    quelleId: t.quelleId,
    titel: t.titel,
    seite: t.seite,
    datum: t.datum,
    modulId: t.modulId,
    modulName: t.modulName,
    quelle: quelleBeschreiben(t),
    ausschnitt: ausschnitt(t.inhalt),
  };
}

/** Wandelt eine Datei mit Ort in die JSON-Form der API. */
export function dateiDarstellen(e: DateiMitOrt) {
  return {
    id: e.datei.id,
    name: e.datei.name,
    ordner: e.ordner,
    modulId: e.modulId,
    modulName: e.modulName,
    status: e.datei.status,
    textstatus: textstatus(e.datei),
    groesse: e.datei.groesse,
    groesseText: groesseLesbar(e.datei.groesse),
    chdate: e.datei.chdate,
    lokal: e.datei.lokalerPfad !== null,
  };
}

/** JSON-Form einer Datei in der API. */
export type DateiDarstellung = ReturnType<typeof dateiDarstellen>;

/** JSON-Form eines Ordners im Ordnerbaum der API. */
export interface OrdnerDarstellung {
  id: string;
  name: string;
  anzahl: number;
  dateien: DateiDarstellung[];
  unterordner: OrdnerDarstellung[];
}

/** Wandelt den Ordnerbaum in die JSON-Form der API. */
export function baumDarstellen(knoten: OrdnerKnoten[]): OrdnerDarstellung[] {
  return knoten.map((k) => ({
    id: k.id,
    name: k.name,
    anzahl: k.anzahl,
    dateien: k.dateien.map(dateiDarstellen),
    unterordner: baumDarstellen(k.unterordner),
  }));
}
