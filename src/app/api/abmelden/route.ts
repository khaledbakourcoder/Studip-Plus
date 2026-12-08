/**
 * Route Handler für das Abmelden (US-03).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** POST /api/abmelden: Zugangsdaten aus dem Schlüsselbund entfernen (US-03). */
export async function POST(anfrage: Request) {
  return behandeln(anfrage, () => dienste().anmeldung.abmelden());
}
