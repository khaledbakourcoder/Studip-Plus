/**
 * Route Handler für die Neuigkeiten über alle Module (US-11, US-16).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { behandeln, quellenTyp } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/** GET /api/neuigkeiten?modul=&typ=&ungelesen=1&allgemein=1 (US-11, US-16). */
export async function GET(anfrage: Request) {
  return behandeln(anfrage, () => {
    const p = new URL(anfrage.url).searchParams;
    return dienste().nachrichten.neuigkeiten({
      modulId: p.get("modul") || null,
      typ: quellenTyp(p.get("typ")),
      nurUngelesen: p.get("ungelesen") === "1",
      nurAllgemein: p.get("allgemein") === "1",
    });
  });
}
