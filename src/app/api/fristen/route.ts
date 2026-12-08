/**
 * Route Handler zum Lesen und Eintragen von Fristen (US-12, US-14).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import type { FristEingabe } from "@/lib/domaene/fristen";
import { behandeln, koerper } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** GET /api/fristen?modul=&erledigt=1: anstehende Fristen (US-12 AK2, AK3) bzw. wiederherstellbare erledigte (AK8). */
export async function GET(anfrage: Request) {
  return behandeln(anfrage, () => {
    const parameter = new URL(anfrage.url).searchParams;
    const modulId = parameter.get("modul") || null;
    return parameter.get("erledigt") === "1" ? dienste().fristen.erledigte(modulId) : dienste().fristen.anstehende(modulId);
  });
}

/** POST /api/fristen {modulId, titel, datum, uhrzeit?}: eigene Frist eintragen (US-14 AK1–AK4). */
export async function POST(anfrage: Request) {
  return behandeln(anfrage, async () => {
    const k = await koerper<FristEingabe>(anfrage);
    const frist = dienste().fristen.eintragen({ modulId: k.modulId ?? "", titel: k.titel ?? "", datum: k.datum ?? "", uhrzeit: k.uhrzeit });
    return Response.json(frist, { status: 201 });
  });
}
