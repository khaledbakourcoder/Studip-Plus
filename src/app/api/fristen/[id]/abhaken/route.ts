/**
 * Route Handler zum Abhaken und Wiederherstellen einer Frist (US-12 AK5, AK8).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { behandeln, koerper } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** POST /api/fristen/{id}/abhaken {erledigt?}: Frist abhaken oder zurückholen (US-12 AK5). */
export async function POST(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return behandeln(anfrage, async () => {
    const { erledigt } = await koerper<{ erledigt: boolean }>(anfrage);
    return dienste().fristen.abhaken(id, erledigt !== false);
  });
}
