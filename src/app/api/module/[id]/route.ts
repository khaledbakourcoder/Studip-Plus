/**
 * Route Handler für Kopf, Neuigkeiten und Fristen eines Moduls (US-11, US-12, US-16).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { NichtGefunden } from "@/lib/domaene/fehler";
import { behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** GET /api/module/{id}: Kopf, Neuigkeiten und Fristen eines Moduls (US-11 AK2–AK4, US-12 AK2, US-16 AK2). */
export async function GET(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return behandeln(anfrage, () => {
    const d = dienste();
    const zeile = d.uebersicht.module().find((z) => z.modul.id === id);
    if (!zeile) throw new NichtGefunden("Modul");
    return {
      id: zeile.modul.id,
      name: zeile.modul.name,
      details: zeile.details,
      naechsterTermin: zeile.naechsterTermin,
      neuigkeiten: d.nachrichten.neuigkeiten({ modulId: id }),
      fristen: d.fristen.anstehende(id),
    };
  });
}
