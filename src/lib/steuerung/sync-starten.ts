/**
 * Startet den Sync im Hintergrund; die Oberfläche fragt den Fortschritt über GET /api/sync ab.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { dienste } from "../container";
import { HttpFehler } from "./api";

/** Wirft 401 ohne gespeicherte Zugangsdaten und 409, wenn schon ein Sync läuft. */
export function syncStarten(): void {
  const d = dienste();
  const client = d.anmeldung.client();
  if (!client) throw new HttpFehler(401, "Nicht angemeldet");
  if (d.sync.fortschritt().laeuft) throw new HttpFehler(409, "Der Sync läuft bereits.");
  d.sync.synchronisieren(client).catch(() => {
    // Der Fehler steht im Fortschritt (Phase „abgebrochen“) und wird dort angezeigt.
  });
}
