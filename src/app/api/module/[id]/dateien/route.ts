/**
 * Route Handler für den Ordnerbaum eines Moduls (US-17 AK1–AK3).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { baumDarstellen, behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** GET /api/module/{id}/dateien?q=: Ordnerbaum, optional nach Dateinamen gefiltert (US-17 AK1–AK3). */
export async function GET(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return behandeln(anfrage, () => {
    const q = new URL(anfrage.url).searchParams.get("q") ?? "";
    const d = dienste();
    return { baum: baumDarstellen(d.dateien.baum(id, q)), anzahl: d.dateien.dateien(id, q).length };
  });
}
