/**
 * Route Handler zum Starten des Syncs und Abfragen des Fortschritts (US-04, US-05).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { behandeln } from "@/lib/steuerung/api";
import { syncStarten } from "@/lib/steuerung/sync-starten";

export const dynamic = "force-dynamic";

/** GET /api/sync: Fortschritt des laufenden oder letzten Syncs. */
export async function GET(anfrage: Request) {
  return behandeln(anfrage, () => dienste().sync.fortschritt());
}

/** POST /api/sync: Sync starten (US-04, US-05). */
export async function POST(anfrage: Request) {
  return behandeln(anfrage, () => {
    syncStarten();
    return Response.json(dienste().sync.fortschritt(), { status: 202 });
  });
}
