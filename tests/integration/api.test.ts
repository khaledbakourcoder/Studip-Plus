/**
 * Systemnahe Tests der HTTP-API: Route Handlers mit echten Diensten (TC-I30 bis TC-I37).
 * Die Handler werden direkt mit `Request`-Objekten aufgerufen, wie Next.js es tut.
 */

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as anmelden from "@/app/api/anmelden/route";
import * as dateiOeffnen from "@/app/api/dateien/[id]/oeffnen/route";
import * as fristAbhaken from "@/app/api/fristen/[id]/abhaken/route";
import * as fristEinzeln from "@/app/api/fristen/[id]/route";
import * as fristen from "@/app/api/fristen/route";
import * as gelesen from "@/app/api/gelesen/route";
import * as meinTag from "@/app/api/mein-tag/route";
import * as modul from "@/app/api/module/[id]/route";
import * as modulDateien from "@/app/api/module/[id]/dateien/route";
import * as navigation from "@/app/api/navigation/route";
import * as status from "@/app/api/status/route";
import * as suche from "@/app/api/suche/route";
import * as sync from "@/app/api/sync/route";
import { diensteSetzen } from "@/lib/container";
import { aufraeumen, umgebung } from "../hilfen";
import type { TestUmgebung } from "../hilfen";

const BASIS = "http://127.0.0.1:8765";
let u: TestUmgebung;

function anfrage(pfad: string, methode = "GET", koerper?: object, kopf: Record<string, string> = {}): Request {
  return new Request(`${BASIS}${pfad}`, {
    method: methode,
    headers: { host: "127.0.0.1:8765", "content-type": "application/json", ...kopf },
    body: koerper ? JSON.stringify(koerper) : undefined,
  });
}
const params = (id: string) => ({ params: Promise.resolve({ id }) });

async function syncAbwarten(): Promise<void> {
  for (let i = 0; i < 200 && u.d.sync.fortschritt().laeuft; i += 1) await new Promise((r) => setTimeout(r, 25));
}

beforeEach(() => {
  u = umgebung();
  diensteSetzen(u.d);
});
afterEach(() => {
  diensteSetzen(undefined);
  aufraeumen(u);
});

describe("Anmeldung über die API (US-01, US-02, NFR-07)", () => {
  it("TC-I30 falsches Passwort: 401 mit Meldung, nichts gespeichert (US-01 AK2)", async () => {
    const antwort = await anmelden.POST(anfrage("/api/anmelden", "POST", { benutzer: "demo", passwort: "falsch" }));
    expect(antwort.status).toBe(401);
    expect(await antwort.json()).toEqual({ fehler: "Benutzername oder Passwort falsch" });
    expect(u.credentials.lesen("demo")).toBeNull();
    expect((await (await status.GET(anfrage("/api/status"))).json()).angemeldet).toBe(false);
  });

  it("TC-I31 leere Felder: 422 mit Pflichtfeld je Feld", async () => {
    const antwort = await anmelden.POST(anfrage("/api/anmelden", "POST", { benutzer: "", passwort: "" }));
    expect(antwort.status).toBe(422);
    expect((await antwort.json()).felder).toEqual({ benutzer: "Pflichtfeld", passwort: "Pflichtfeld" });
  });

  it("TC-I32 richtige Zugangsdaten: Name, Passwort im Schlüsselbund, erster Sync startet von selbst (US-01 AK1, US-02, NFR-07)", async () => {
    const antwort = await anmelden.POST(anfrage("/api/anmelden", "POST", { benutzer: "demo", passwort: "demo" }));
    expect(await antwort.json()).toEqual({ name: "Alex Beispiel" });
    expect(u.credentials.lesen("demo")).toBe("demo");
    expect(u.d.sync.fortschritt().laeuft).toBe(true);
    await syncAbwarten();
    const s = await (await status.GET(anfrage("/api/status"))).json();
    expect(s).toMatchObject({ angemeldet: true, name: "Alex Beispiel", sync: { phase: "fertig" } });
    expect((await sync.POST(anfrage("/api/sync", "POST"))).status).toBe(202);
    expect((await sync.POST(anfrage("/api/sync", "POST"))).status).toBe(409); // läuft schon
    await syncAbwarten();
  });

  it("TC-I33 Sync ohne Anmeldung: 401", async () => {
    expect((await sync.POST(anfrage("/api/sync", "POST"))).status).toBe(401);
  });
});

describe("Ansichten und Aktionen nach dem Sync", () => {
  beforeEach(async () => {
    await anmelden.POST(anfrage("/api/anmelden", "POST", { benutzer: "demo", passwort: "demo" }));
    await syncAbwarten();
  });

  it("TC-I34 Mein Tag, Navigation und Modulansicht liefern die Daten der Oberfläche", async () => {
    const tag = await (await meinTag.GET(anfrage("/api/mein-tag"))).json();
    expect(tag.kennzahlen).toMatchObject({ termine: 3, fristen: 2 });
    expect(tag.allgemein.map((n: { titel: string }) => n.titel)).toContain("Prüfungsanmeldung läuft");
    const nav = await (await navigation.GET(anfrage("/api/navigation"))).json();
    expect(nav.meinTag).toEqual({ termine: 3, allgemeineMails: 1 });
    expect(nav.module.find((m: { id: string }) => m.id === "k-db")).toMatchObject({ mails: 1, naechsteFristTage: 3 });
    const db = await (await modul.GET(anfrage("/api/module/k-db"), params("k-db"))).json();
    expect(db.details.lehrende).toEqual(["Prof. Dr. Jansen"]);
    expect(db.fristen).toHaveLength(1);
    expect((await modul.GET(anfrage("/api/module/xyz"), params("xyz"))).status).toBe(404);
  });

  it("TC-I35 Suche im Modul und über alle Module mit Dateinamen (US-09 AK2, AK7)", async () => {
    const imModul = await (await suche.GET(anfrage("/api/suche?q=Normalform&modul=k-db"))).json();
    expect(imModul.dateien).toEqual([]);
    expect(imModul.treffer[0].quelle).toMatch(/^Datenbanken · /);
    const ueberall = await (await suche.GET(anfrage("/api/suche?q=Normalform"))).json();
    expect(ueberall.dateien.map((d: { name: string }) => d.name)).toEqual(["Blatt 5 – Normalformen.pdf"]);
    const leer = await (await suche.GET(anfrage("/api/suche?q=Quantenchromodynamik"))).json();
    expect(leer).toEqual({ treffer: [], dateien: [] });
  });

  it("TC-I36 Fristen eintragen, ändern, abhaken, löschen; Stud.IP-Fristen nur abhaken (US-12 AK5, US-14)", async () => {
    const fehlt = await fristen.POST(anfrage("/api/fristen", "POST", { modulId: "k-db", titel: "", datum: "" }));
    expect(fehlt.status).toBe(422);
    expect((await fehlt.json()).felder).toEqual({ titel: "Pflichtfeld", datum: "Pflichtfeld" });
    const neu = await fristen.POST(anfrage("/api/fristen", "POST", { modulId: "k-db", titel: "Lerngruppe", datum: "2026-12-02" }));
    expect(neu.status).toBe(201);
    const frist = await neu.json();
    const geaendert = await fristEinzeln.PUT(anfrage(`/api/fristen/${frist.id}`, "PUT", { modulId: "k-m2", titel: "Lerngruppe M2", datum: "2026-12-02", uhrzeit: "18:00" }), params(frist.id));
    expect(await geaendert.json()).toMatchObject({ modulId: "k-m2", titel: "Lerngruppe M2", mitUhrzeit: true });
    expect((await fristEinzeln.DELETE(anfrage("/api/fristen/studip-k-db-abgabe5", "DELETE"), params("studip-k-db-abgabe5"))).status).toBe(403);
    await fristAbhaken.POST(anfrage("/api/fristen/studip-k-db-abgabe5/abhaken", "POST", {}), params("studip-k-db-abgabe5"));
    await fristEinzeln.DELETE(anfrage(`/api/fristen/${frist.id}`, "DELETE"), params(frist.id));
    const offen = await (await fristen.GET(anfrage("/api/fristen"))).json();
    expect(offen.map((f: { titel: string }) => f.titel)).toEqual(["Abgabe Projekt-Meilenstein v0.9"]);
  });

  it("TC-I39 Abhaken zurücknehmen: erledigte Frist erscheint unter ?erledigt=1 und nach dem Zurückholen wieder als anstehend (US-12 AK8)", async () => {
    const id = "studip-k-db-abgabe5";
    await fristAbhaken.POST(anfrage(`/api/fristen/${id}/abhaken`, "POST", {}), params(id));
    const erledigt = await (await fristen.GET(anfrage("/api/fristen?erledigt=1"))).json();
    expect(erledigt.map((f: { id: string }) => f.id)).toEqual([id]);
    expect(erledigt[0]).toMatchObject({ modulName: "Datenbanken", verbleibendeTage: 3 });
    await fristAbhaken.POST(anfrage(`/api/fristen/${id}/abhaken`, "POST", { erledigt: false }), params(id));
    expect(await (await fristen.GET(anfrage("/api/fristen?erledigt=1"))).json()).toEqual([]);
    const offen = await (await fristen.GET(anfrage("/api/fristen?modul=k-db"))).json();
    expect(offen.map((f: { id: string }) => f.id)).toEqual([id]);
  });

  it("TC-I37 Datei öffnen, gelesen markieren, Ordnerbaum filtern (US-11 AK5, US-17 AK3, AK4)", async () => {
    expect((await dateiOeffnen.POST(anfrage("/api/dateien/f-b5/oeffnen", "POST"), params("f-b5"))).status).toBe(200);
    expect(u.geoeffnet[0]).toMatch(/Blatt 5 – Normalformen\.pdf$/);
    expect((await dateiOeffnen.POST(anfrage("/api/dateien/f-video/oeffnen", "POST"), params("f-video"))).status).toBe(404);
    expect((await (await gelesen.POST(anfrage("/api/gelesen", "POST", { typ: "NACHRICHT", id: "m-blatt5" }))).json()).geaendert).toBe(true);
    const baum = await (await modulDateien.GET(anfrage("/api/module/k-db/dateien?q=BLATT"), params("k-db"))).json();
    expect(baum.anzahl).toBe(2);
    expect(baum.baum[0].unterordner.map((o: { name: string }) => o.name)).toEqual(["Übungsblätter"]);
  });
});

describe("Schutz der lokalen API", () => {
  it("TC-I38 fremder Host (DNS-Rebinding) und fremder Ursprung (CSRF) werden abgelehnt", async () => {
    const fremderHost = new Request(`${BASIS}/api/status`, { headers: { host: "boese.example:8765" } });
    expect((await status.GET(fremderHost)).status).toBe(403);
    const fremd = anfrage("/api/anmelden", "POST", { benutzer: "demo", passwort: "demo" }, { origin: "https://boese.example" });
    expect((await anmelden.POST(fremd)).status).toBe(403);
    expect(u.credentials.lesen("demo")).toBeNull();
  });
});
