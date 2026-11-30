import { dienste } from "@/lib/container";
import { behandeln, dateiDarstellen, trefferDarstellen } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/suche?q=&modul=: Volltextsuche (US-09). Mit `modul` nur in diesem Modul (AK2),
 * ohne über alle Module und zusätzlich nach Dateinamen (AK7).
 */
export async function GET(anfrage: Request) {
  return behandeln(anfrage, () => {
    const p = new URL(anfrage.url).searchParams;
    const q = p.get("q") ?? "";
    const modul = p.get("modul") || null;
    const d = dienste();
    return {
      treffer: d.inhaltssuche.suchen(q, modul).map(trefferDarstellen),
      dateien: modul ? [] : d.dateien.suchen(q).map(dateiDarstellen),
    };
  });
}
