/**
 * Route Handler für Anmeldestatus, Modus und Sync-Stand (US-02 AK3).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** GET /api/status: Anmeldung, Modus und Sync-Stand (US-02 AK3). */
export async function GET(anfrage: Request) {
  return behandeln(anfrage, () => {
    const d = dienste();
    return { ...d.anmeldung.status(), demo: d.demo, letzterSync: d.uebersicht.letzterSync(), sync: d.sync.fortschritt() };
  });
}
