/**
 * Integrationstests: StudIPClient gegen einen simulierten Stud.IP-Server über echtes HTTP
 * (TC-I20 bis TC-I25). Prüft JSON:API-Format, Paginierung, Fehler, nur GET und NFR-08.
 */

import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { AnmeldungFehlgeschlagen, StudIPNichtErreichbar } from "@/lib/domaene/fehler";
import { StudIPClient } from "@/lib/infrastruktur/studip-client";

const BENUTZER = "test";
const PASSWORT = "geheim";

let server: http.Server;
let basis: string;
const methoden: string[] = [];
let gleichzeitig = 0;
let hoechstens = 0;

function antworten(res: http.ServerResponse, status: number, daten: unknown): void {
  res.writeHead(status, { "Content-Type": "application/vnd.api+json" });
  res.end(JSON.stringify(daten));
}

beforeAll(async () => {
  server = http.createServer(async (req, res) => {
    methoden.push(req.method ?? "");
    gleichzeitig += 1;
    hoechstens = Math.max(hoechstens, gleichzeitig);
    await new Promise((r) => setTimeout(r, 15)); // langsamer Server, damit sich Anfragen überlappen
    gleichzeitig -= 1;
    const erwartet = `Basic ${Buffer.from(`${BENUTZER}:${PASSWORT}`).toString("base64")}`;
    if (req.headers.authorization !== erwartet) return antworten(res, 401, { errors: [{ status: "401" }] });
    const url = new URL(req.url ?? "/", "http://x");
    const pfad = url.pathname.replace("/jsonapi.php/v1/", "");
    if (pfad === "users/me") return antworten(res, 200, { data: { id: "u1", type: "users", attributes: { "formatted-name": "Alex Test" } } });
    if (pfad === "semesters") {
      const offset = Number(url.searchParams.get("page[offset]") ?? 0);
      const seite = [{ id: `s${offset}`, attributes: { title: `S${offset}`, start: "2026-10-01T00:00:00+02:00", end: "2027-03-31T23:59:59+02:00", "is-current": offset === 1 } }];
      // links.next als Pfad ab der Wurzel, wie Stud.IP ihn liefert
      return antworten(res, 200, { data: seite, links: offset < 2 ? { next: `/jsonapi.php/v1/semesters?page[offset]=${offset + 1}` } : {} });
    }
    if (pfad === "courses/k1/folders") {
      return antworten(res, 200, {
        data: [
          { id: "o1", attributes: { name: "Hauptordner", "folder-type": "RootFolder" }, relationships: { "file-refs": { meta: { count: 1 } } } },
          { id: "o2", attributes: { name: "Abgaben", "folder-type": "HomeworkFolder" }, relationships: { parent: { data: { id: "o1" } } } },
        ],
      });
    }
    if (pfad.match(/^folders\/o\d+\/file-refs$/)) {
      return antworten(res, 200, {
        data: [{ id: `${pfad}-f`, attributes: { name: "Blatt.pdf", filesize: 3, chdate: "2026-11-01T10:00:00+01:00", "mime-type": "application/pdf" }, relationships: { file: { data: { id: "file-1" } } } }],
      });
    }
    if (pfad === "file-refs/f1/content") {
      res.writeHead(200);
      return res.end(Buffer.from([1, 2, 3]));
    }
    if (pfad === "courses/k1/news") return antworten(res, 403, {});
    if (pfad === "courses/k1/events") {
      return antworten(res, 200, { data: [{ id: "e1", attributes: { start: "2026-12-01T10:00:00+01:00", end: "2026-12-01T11:30:00+01:00", title: "Vorlesung", categories: ["Vorlesung"], location: "A 2.03", "is-cancelled": true } }] });
    }
    if (pfad === "users/u1/inbox") {
      return antworten(res, 200, {
        data: [
          { id: "m1", attributes: { subject: "Hinweis", message: "<p>Text &amp; mehr</p>", mkdate: "2026-11-29T09:00:00+01:00", "is-read": false }, relationships: { sender: { data: { id: "p1" } } } },
          { id: "m0", attributes: { subject: "Alt", message: "", mkdate: "2026-01-01T09:00:00+01:00" }, relationships: { sender: { data: { id: "p1" } } } },
        ],
        included: [{ id: "p1", type: "users", attributes: { "formatted-name": "Prof. Dr. Test" } }],
      });
    }
    if (pfad === "courses/k1/memberships") {
      return antworten(res, 200, {
        data: [
          { id: "k1_p1", attributes: { permission: "dozent" }, relationships: { user: { data: { id: "p1" } } } },
          { id: "k1_p2", attributes: { permission: "autor" }, relationships: { user: { data: { id: "p2" } } } },
        ],
      });
    }
    return antworten(res, 404, {});
  });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  basis = `http://127.0.0.1:${(server.address() as AddressInfo).port}/jsonapi.php/v1/`;
});

afterAll(() => new Promise<void>((ok) => server.close(() => ok())));
beforeEach(() => {
  methoden.length = 0;
  hoechstens = 0;
});

const client = (passwort = PASSWORT) => new StudIPClient(BENUTZER, passwort, { basisUrl: basis });

describe("StudIPClient gegen simulierten Server", () => {
  it("TC-I20 Anmeldung: Name bei gültigen Zugangsdaten, Fehler bei ungültigen (US-01 AK1, AK2)", async () => {
    expect(await client().nutzer()).toEqual({ id: "u1", name: "Alex Test" });
    await expect(client("falsch").nutzer()).rejects.toBeInstanceOf(AnmeldungFehlgeschlagen);
  });

  it("TC-I21 Stud.IP nicht erreichbar (US-01 AK3)", async () => {
    const tot = new StudIPClient(BENUTZER, PASSWORT, { basisUrl: "http://127.0.0.1:1/jsonapi.php/v1/" });
    await expect(tot.nutzer()).rejects.toBeInstanceOf(StudIPNichtErreichbar);
  });

  it("TC-I22 folgt links.next über alle Seiten", async () => {
    const semester = await client().semester();
    expect(semester.map((s) => s.id)).toEqual(["s0", "s1", "s2"]);
    expect(semester.find((s) => s.istAktuell)?.id).toBe("s1");
  });

  it("TC-I23 wandelt JSON:API in Fachobjekte (Ordner, Dateien, Termine, Nachrichten, Lehrende)", async () => {
    const c = client();
    const ordner = await c.ordner("k1");
    expect(ordner[1]).toMatchObject({ typ: "HomeworkFolder", elternId: "o1" });
    expect(ordner[0].dateiAnzahl).toBe(1);
    expect((await c.dateien("o1"))[0]).toMatchObject({ name: "Blatt.pdf", groesse: 3, dateiId: "file-1" });
    expect(await c.herunterladen("f1")).toEqual(new Uint8Array([1, 2, 3]));
    expect(await c.ankuendigungen("k1")).toEqual([]); // 403: Ankündigungen abgeschaltet
    expect((await c.termine("k1"))[0]).toMatchObject({ art: "Vorlesung", raum: "A 2.03", faelltAus: true });
    const nachrichten = await c.nachrichten("u1", new Date("2026-10-01"));
    expect(nachrichten).toHaveLength(1);
    expect(nachrichten[0]).toMatchObject({ betreff: "Hinweis", inhalt: "Text & mehr", absenderName: "Prof. Dr. Test" });
    expect(await c.lehrende("k1")).toEqual([{ personId: "p1", rolle: "dozent" }]);
  });

  it("TC-I24 sendet nur GET-Anfragen (Stud.IP wird nur gelesen)", async () => {
    const c = client();
    await c.nutzer();
    await c.semester();
    await c.ordner("k1");
    await c.herunterladen("f1");
    expect(methoden.length).toBeGreaterThan(0);
    expect(new Set(methoden)).toEqual(new Set(["GET"]));
  });

  it("TC-I25 höchstens 4 gleichzeitige Anfragen (NFR-08)", async () => {
    const c = client();
    await Promise.all(Array.from({ length: 12 }, (_, i) => c.dateien(`o${i}`)));
    expect(hoechstens).toBeLessThanOrEqual(4);
    expect(hoechstens).toBeGreaterThan(1);
  });
});
