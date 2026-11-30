import { dienste } from "@/lib/container";
import { behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** POST /api/abmelden: Zugangsdaten aus dem Schlüsselbund entfernen (US-03). */
export async function POST(anfrage: Request) {
  return behandeln(anfrage, () => dienste().anmeldung.abmelden());
}
