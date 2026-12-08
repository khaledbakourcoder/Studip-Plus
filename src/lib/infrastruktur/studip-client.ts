/**
 * Adapter für die Stud.IP-JSON:API der HS Flensburg (Entwurfsmuster Adapter, Spike in spike-studip/).
 *
 * Verbirgt Basic Auth, Paginierung über `links.next` und das JSON:API-Format; nach außen
 * gibt es nur Fachobjekte. Der Client sendet nur GET-Anfragen (Stud.IP wird nie geändert)
 * und höchstens 4 gleichzeitig (NFR-08).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { AnmeldungFehlgeschlagen, StudIPFehler, StudIPNichtErreichbar } from "../domaene/fehler";
import { DateiStatus } from "../domaene/modelle";
import type { Ankuendigung, Datei, Kurs, Lehrende, Lehrrolle, Nachricht, Ordner, Person, Semester, Termin } from "../domaene/modelle";
import type { IStudIP, StudIPFabrik } from "../domaene/schnittstellen";

export const BASIS_URL = "https://elearning.hs-flensburg.de/jsonapi.php/v1/";
/** NFR-08: höchstens so viele Anfragen gleichzeitig an Stud.IP. */
export const MAX_PARALLEL = 4;

type Json = Record<string, unknown>;
type Ressource = { id: string; type?: string; attributes?: Json; relationships?: Record<string, { data?: unknown; meta?: Json }> };
type Antwort = { data?: Ressource | Ressource[]; included?: Ressource[]; links?: { next?: string } };

const ENTITAETEN: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

/** Macht aus Stud.IP-HTML lesbaren Text. Bilder, Skripte und Links fallen weg. */
export function htmlZuText(wert: unknown): string {
  if (!wert) return "";
  let text = String(wert)
    .replace(/<(script|style)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|h[1-6]|tr|ul|ol)>/gi, "\n")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<[^>]+>/g, "");
  text = text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (ganz, e: string) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTITAETEN[e.toLowerCase()] ?? ganz;
  });
  return text
    .replace(/ /g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function zeit(wert: unknown): Date | null {
  if (wert === null || wert === undefined || wert === "") return null;
  const d = new Date(String(wert));
  return Number.isNaN(d.getTime()) ? null : d;
}

function relId(r: Ressource, name: string): string | null {
  const daten = r.relationships?.[name]?.data;
  return daten && typeof daten === "object" && "id" in daten ? String((daten as { id: unknown }).id) : null;
}

function erstes(a: Json | undefined, ...schluessel: string[]): unknown {
  for (const s of schluessel) {
    const w = a?.[s];
    if (w !== null && w !== undefined && w !== "") return w;
  }
  return null;
}

function textOderNull(w: unknown): string | null {
  if (w === null || w === undefined || w === "") return null;
  return Array.isArray(w) ? w.map(String).join(", ") : String(w);
}

/** Begrenzt gleichzeitige Aufgaben (Semaphore, NFR-08). */
export class Begrenzer {
  private laufend = 0;
  private readonly wartend: (() => void)[] = [];

  constructor(private readonly maximum: number) {}

  async ausfuehren<T>(aufgabe: () => Promise<T>): Promise<T> {
    if (this.laufend >= this.maximum) await new Promise<void>((weiter) => this.wartend.push(weiter));
    this.laufend += 1;
    try {
      return await aufgabe();
    } finally {
      this.laufend -= 1;
      this.wartend.shift()?.();
    }
  }
}

/** Einstellungen des Stud.IP-Clients; Tests setzen eigene Adresse und `fetch`. */
export interface StudIPClientOptionen {
  basisUrl?: string;
  fetch?: typeof fetch;
  maxParallel?: number;
}

/** Lese-Client für die Stud.IP-JSON:API mit Basic Auth. */
export class StudIPClient implements IStudIP {
  private readonly basisUrl: string;
  private readonly abrufen: typeof fetch;
  private readonly kopf: Record<string, string>;
  private readonly begrenzer: Begrenzer;
  anfragen = 0;

  constructor(benutzer: string, passwort: string, optionen: StudIPClientOptionen = {}) {
    this.basisUrl = optionen.basisUrl ?? BASIS_URL;
    this.abrufen = optionen.fetch ?? fetch;
    this.begrenzer = new Begrenzer(optionen.maxParallel ?? MAX_PARALLEL);
    this.kopf = {
      Accept: "application/vnd.api+json",
      Authorization: `Basic ${Buffer.from(`${benutzer}:${passwort}`, "utf-8").toString("base64")}`,
    };
  }

  /** Einzige Stelle, die Stud.IP anspricht: immer GET. */
  private async get(pfad: string, parameter?: Record<string, string | number>): Promise<Response> {
    // Stud.IP liefert links.next als Pfad ab der Wurzel ("/jsonapi.php/v1/..."), new URL löst beides auf
    const url = new URL(pfad, this.basisUrl);
    for (const [k, v] of Object.entries(parameter ?? {})) url.searchParams.set(k, String(v));
    return this.begrenzer.ausfuehren(async () => {
      let antwort: Response;
      try {
        antwort = await this.abrufen(url, { method: "GET", headers: this.kopf, redirect: "follow", signal: AbortSignal.timeout(30_000) });
      } catch (fehler) {
        throw new StudIPNichtErreichbar(fehler instanceof Error ? fehler.message : undefined);
      }
      this.anfragen += 1;
      if (antwort.status === 401) throw new AnmeldungFehlgeschlagen();
      if (antwort.status >= 400) throw new StudIPFehler(antwort.status, pfad.split("?")[0]);
      return antwort;
    });
  }

  private async json(pfad: string, parameter?: Record<string, string | number>): Promise<Antwort> {
    return (await (await this.get(pfad, parameter)).json()) as Antwort;
  }

  /** Lädt alle Seiten einer Liste, indem es `links.next` folgt. */
  private async alle(pfad: string, parameter?: Record<string, string | number>, maxSeiten = 50): Promise<Ressource[]> {
    let daten = await this.json(pfad, parameter);
    const eintraege = [...((daten.data as Ressource[]) ?? [])];
    for (let seiten = 1; daten.links?.next && seiten < maxSeiten; seiten += 1) {
      daten = await this.json(daten.links.next);
      eintraege.push(...((daten.data as Ressource[]) ?? []));
    }
    return eintraege;
  }

  // --- Konto und Semester ----------------------------------------------------------

  async nutzer(): Promise<Person> {
    const d = (await this.json("users/me")).data as Ressource;
    return { id: d.id, name: textOderNull(erstes(d.attributes, "formatted-name", "username")) };
  }

  async semester(): Promise<Semester[]> {
    const ergebnis: Semester[] = [];
    for (const s of await this.alle("semesters")) {
      const beginn = zeit(s.attributes?.start);
      const ende = zeit(s.attributes?.end);
      if (beginn && ende) {
        ergebnis.push({ id: s.id, titel: String(s.attributes?.title ?? ""), beginn, ende, istAktuell: Boolean(s.attributes?.["is-current"]) });
      }
    }
    return ergebnis;
  }

  async kurse(nutzerId: string): Promise<Kurs[]> {
    return (await this.alle(`users/${nutzerId}/courses`)).map((k) => ({
      id: k.id,
      titel: String(k.attributes?.title || "Kurs"),
      nummer: textOderNull(k.attributes?.["course-number"]),
      dateibereichAktiv: Boolean(k.relationships && "folders" in k.relationships),
      startSemesterId: relId(k, "start-semester"),
      endSemesterId: relId(k, "end-semester"),
    }));
  }

  // --- Dateien ---------------------------------------------------------------------

  async ordner(kursId: string): Promise<Ordner[]> {
    return (await this.alle(`courses/${kursId}/folders`)).map((o) => {
      const anzahl = o.relationships?.["file-refs"]?.meta?.count;
      return {
        id: o.id,
        kursId,
        name: String(o.attributes?.name || "Ordner"),
        typ: String(o.attributes?.["folder-type"] || "StandardFolder"),
        elternId: relId(o, "parent"),
        lesbar: o.attributes?.["is-readable"] !== false,
        dateiAnzahl: typeof anzahl === "number" ? anzahl : null,
      };
    });
  }

  async dateien(ordnerId: string): Promise<Datei[]> {
    return (await this.alle(`folders/${ordnerId}/file-refs`)).map((r) => ({
      id: r.id,
      ordnerId,
      dateiId: relId(r, "file") ?? r.id,
      name: String(r.attributes?.name || "Datei"),
      chdate: zeit(r.attributes?.chdate) ?? new Date(),
      groesse: Number(r.attributes?.filesize ?? 0),
      mimeTyp: textOderNull(r.attributes?.["mime-type"]),
      nutzungsbedingung: relId(r, "terms-of-use"),
      herunterladbar: r.attributes?.["is-downloadable"] !== false,
      status: DateiStatus.NEU,
      grund: null,
      lokalerPfad: null,
      markdownPfad: null,
      inhaltHash: null,
      gelesenAm: null,
    }));
  }

  async herunterladen(dateiRefId: string): Promise<Uint8Array> {
    return new Uint8Array(await (await this.get(`file-refs/${dateiRefId}/content`)).arrayBuffer());
  }

  // --- Termine, Ankündigungen, Nachrichten, Personen --------------------------------

  async termine(kursId: string): Promise<Termin[]> {
    const ergebnis: Termin[] = [];
    for (const t of await this.alle(`courses/${kursId}/events`, undefined, 10)) {
      const a = t.attributes;
      const beginn = zeit(erstes(a, "start", "begin", "start-date"));
      if (!beginn) continue;
      ergebnis.push({
        id: t.id,
        kursId,
        beginn,
        ende: zeit(erstes(a, "end", "end-date")),
        titel: textOderNull(erstes(a, "title", "summary")),
        art: textOderNull(erstes(a, "categories", "category")),
        raum: textOderNull(erstes(a, "location", "room")),
        gruppe: textOderNull(erstes(a, "group", "groups")),
        faelltAus: Boolean(erstes(a, "is-cancelled", "cancelled", "canceled")),
      });
    }
    return ergebnis;
  }

  async ankuendigungen(kursId: string): Promise<Ankuendigung[]> {
    let eintraege: Ressource[];
    try {
      eintraege = await this.alle(`courses/${kursId}/news`, undefined, 5);
    } catch (fehler) {
      if (fehler instanceof StudIPFehler && (fehler.status === 403 || fehler.status === 404)) return []; // abgeschaltet
      throw fehler;
    }
    return eintraege.map((n) => ({
      id: n.id,
      kursId,
      titel: String(n.attributes?.title || "Ankündigung"),
      inhalt: htmlZuText(erstes(n.attributes, "content", "body")),
      veroeffentlicht: zeit(erstes(n.attributes, "publication-start", "mkdate", "chdate")) ?? new Date(),
      gelesenAm: null,
    }));
  }

  /** Posteingang seitenweise, bis die Nachrichten älter als `seit` sind (US-16 AK1). */
  async nachrichten(nutzerId: string, seit: Date): Promise<Nachricht[]> {
    const parameter: Record<string, string | number> = { "page[limit]": 50, include: "sender" };
    let daten: Antwort;
    try {
      daten = await this.json(`users/${nutzerId}/inbox`, parameter);
    } catch (fehler) {
      if (!(fehler instanceof StudIPFehler)) throw fehler;
      delete parameter.include;
      daten = await this.json(`users/${nutzerId}/inbox`, parameter);
    }
    const nachrichten: Nachricht[] = [];
    const namen = new Map<string, string | null>();
    for (let seiten = 1; ; seiten += 1) {
      for (const n of daten.included ?? []) {
        if (n.type === "users") namen.set(n.id, textOderNull(erstes(n.attributes, "formatted-name", "username")));
      }
      for (const m of (daten.data as Ressource[]) ?? []) {
        const absenderId = relId(m, "sender");
        nachrichten.push({
          id: m.id,
          betreff: String(m.attributes?.subject || "(ohne Betreff)"),
          inhalt: htmlZuText(erstes(m.attributes, "message", "content", "body")),
          gesendet: zeit(erstes(m.attributes, "mkdate", "date")) ?? new Date(),
          absenderId,
          absenderName: absenderId ? (namen.get(absenderId) ?? null) : null,
          inStudipGelesen: Boolean(m.attributes?.["is-read"]),
          gelesenAm: null,
        });
      }
      const aelteste = Math.min(...nachrichten.map((n) => n.gesendet.getTime()));
      const weiter = daten.links?.next;
      if (!weiter || seiten >= 10 || aelteste < seit.getTime()) break;
      daten = await this.json(weiter);
    }
    return nachrichten.filter((n) => n.gesendet.getTime() >= seit.getTime());
  }

  async lehrende(kursId: string): Promise<Lehrende[]> {
    const ergebnis: Lehrende[] = [];
    for (const m of await this.alle(`courses/${kursId}/memberships`, { "page[limit]": 100 }, 10)) {
      const recht = m.attributes?.permission;
      if (recht === "dozent" || recht === "tutor") {
        ergebnis.push({ personId: relId(m, "user") ?? m.id.split("_").pop()!, rolle: recht as Lehrrolle });
      }
    }
    return ergebnis;
  }

  async person(personId: string): Promise<Person | null> {
    try {
      const d = (await this.json(`users/${personId}`)).data as Ressource;
      return { id: personId, name: textOderNull(erstes(d.attributes, "formatted-name", "username")) };
    } catch (fehler) {
      if (fehler instanceof StudIPFehler) return null;
      throw fehler;
    }
  }
}

/** Erzeugt für Benutzer und Passwort einen Client. Nur die Composition Root ruft das auf. */
export function studipFabrik(optionen: StudIPClientOptionen = {}): StudIPFabrik {
  return (benutzer, passwort) => new StudIPClient(benutzer, passwort, optionen);
}
