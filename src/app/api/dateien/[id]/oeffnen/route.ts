/**
 * Route Handler zum Öffnen einer lokalen Datei (US-17 AK4, US-09 AK3).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { QuellenTyp } from "@/lib/domaene/modelle";
import { behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** POST /api/dateien/{id}/oeffnen: lokale Kopie mit dem Standardprogramm öffnen (US-17 AK4, US-09 AK3). */
export async function POST(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return behandeln(anfrage, () => {
    const d = dienste();
    d.dateien.oeffnen(id);
    d.nachrichten.alsGelesenMarkieren(QuellenTyp.DATEI, id);
  });
}
