/**
 * Route Handler zum Ändern und Löschen eigener Fristen (US-14 AK5, AK6).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import type { FristEingabe } from "@/lib/domaene/fristen";
import { behandeln, koerper } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** PUT /api/fristen/{id}: eigene Frist ändern (US-14 AK5, AK6). */
export async function PUT(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return behandeln(anfrage, async () => {
    const k = await koerper<FristEingabe>(anfrage);
    return dienste().fristen.aendern(id, { modulId: k.modulId ?? "", titel: k.titel ?? "", datum: k.datum ?? "", uhrzeit: k.uhrzeit });
  });
}

/** DELETE /api/fristen/{id}: eigene Frist löschen (US-14 AK5, AK6). */
export async function DELETE(anfrage: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return behandeln(anfrage, () => dienste().fristen.loeschen(id));
}
