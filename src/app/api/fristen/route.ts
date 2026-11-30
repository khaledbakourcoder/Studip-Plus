import { dienste } from "@/lib/container";
import type { FristEingabe } from "@/lib/domaene/fristen";
import { behandeln, koerper } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** GET /api/fristen?modul=: anstehende Fristen (US-12 AK2, AK3). */
export async function GET(anfrage: Request) {
  return behandeln(anfrage, () => dienste().fristen.anstehende(new URL(anfrage.url).searchParams.get("modul") || null));
}

/** POST /api/fristen {modulId, titel, datum, uhrzeit?}: eigene Frist eintragen (US-14 AK1–AK4). */
export async function POST(anfrage: Request) {
  return behandeln(anfrage, async () => {
    const k = await koerper<FristEingabe>(anfrage);
    const frist = dienste().fristen.eintragen({ modulId: k.modulId ?? "", titel: k.titel ?? "", datum: k.datum ?? "", uhrzeit: k.uhrzeit });
    return Response.json(frist, { status: 201 });
  });
}
