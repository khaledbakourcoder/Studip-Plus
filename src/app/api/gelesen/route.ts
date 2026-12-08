/**
 * Route Handler, der einen Eintrag lokal als gelesen markiert (US-11 AK5, US-16 AK5).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { HttpFehler, behandeln, koerper, quellenTyp } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** POST /api/gelesen {typ, id}: Eintrag nur lokal als gelesen markieren (US-11 AK5, US-16 AK5). */
export async function POST(anfrage: Request) {
  return behandeln(anfrage, async () => {
    const { typ, id } = await koerper<{ typ: string; id: string }>(anfrage);
    const t = quellenTyp(typ);
    if (!t || !id) throw new HttpFehler(422, "typ und id fehlen");
    return { geaendert: dienste().nachrichten.alsGelesenMarkieren(t, id) };
  });
}
