import { dienste } from "@/lib/container";
import { behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** POST /api/module/{id}/ordner-oeffnen: lokalen Ordner im Dateimanager öffnen (US-17 AK5). */
export async function POST(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return behandeln(anfrage, () => dienste().dateien.ordnerOeffnen(id));
}
