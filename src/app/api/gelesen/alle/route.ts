import { dienste } from "@/lib/container";
import { behandeln, koerper, quellenTyp } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** POST /api/gelesen/alle {modul?, typ?, allgemein?}: „Alle als gelesen markieren“ (US-11 AK5). */
export async function POST(anfrage: Request) {
  return behandeln(anfrage, async () => {
    const k = await koerper<{ modul: string; typ: string; allgemein: boolean }>(anfrage);
    const anzahl = dienste().nachrichten.alleAlsGelesenMarkieren({
      modulId: k.modul || null,
      typ: quellenTyp(k.typ),
      nurAllgemein: Boolean(k.allgemein),
    });
    return { anzahl };
  });
}
