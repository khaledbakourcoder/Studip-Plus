/**
 * Route Handler für die Anmeldung bei Stud.IP (US-01, US-02).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { HttpFehler, behandeln, koerper } from "@/lib/steuerung/api";
import { syncStarten } from "@/lib/steuerung/sync-starten";

export const dynamic = "force-dynamic";

/**
 * POST /api/anmelden {benutzer, passwort}: prüft bei Stud.IP, speichert im Schlüsselbund
 * und startet den ersten Sync (US-01, US-02, NFR-07).
 */
export async function POST(anfrage: Request) {
  return behandeln(anfrage, async () => {
    const { benutzer, passwort } = await koerper<{ benutzer: string; passwort: string }>(anfrage);
    const felder: Record<string, string> = {};
    if (!benutzer?.trim()) felder.benutzer = "Pflichtfeld";
    if (!passwort) felder.passwort = "Pflichtfeld";
    if (Object.keys(felder).length) throw new HttpFehler(422, "Pflichtfeld", felder);
    const person = await dienste().anmeldung.anmelden(benutzer!.trim(), passwort!);
    syncStarten();
    return { name: person.name };
  });
}
