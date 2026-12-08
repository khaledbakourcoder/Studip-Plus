/**
 * Route Handler für das Dashboard „Mein Tag“ (US-11, US-12 AK3, US-13, US-16 AK7).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** GET /api/mein-tag: Dashboard „Mein Tag“ (US-09 AK5, US-11, US-12 AK3, US-13, US-16 AK7). */
export async function GET(anfrage: Request) {
  return behandeln(anfrage, () => {
    const tag = dienste().uebersicht.meinTag();
    return {
      ...tag,
      module: tag.module.map((z) => ({
        id: z.modul.id,
        name: z.modul.name,
        ungelesen: z.ungelesen,
        naechsterTermin: z.naechsterTermin,
        naechsteFristTage: z.naechsteFristTage,
        lehrende: z.details.lehrende,
      })),
    };
  });
}
