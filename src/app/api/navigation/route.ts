/**
 * Route Handler für die Navigation: Module mit Zählern und nächster Frist (US-12 AK3).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
import { dienste } from "@/lib/container";
import { behandeln } from "@/lib/steuerung/api";

export const dynamic = "force-dynamic";

/**
 * GET /api/navigation: Kurzinfos für die Navigation: ungelesene Einträge (US-11 AK1),
 * Mails (US-16 AK4, AK7), Tage bis zur nächsten Frist (US-12 AK1), Termine heute (US-13 AK7).
 */
export async function GET(anfrage: Request) {
  return behandeln(anfrage, () => {
    const tag = dienste().uebersicht.meinTag();
    return {
      meinTag: { termine: tag.kennzahlen.termine, allgemeineMails: tag.ungelesenAllgemein },
      neuigkeiten: tag.kennzahlen.dateien + tag.kennzahlen.ankuendigungen + tag.kennzahlen.nachrichten,
      fristen: tag.kennzahlen.fristen,
      module: tag.module.map((z) => ({
        id: z.modul.id,
        name: z.modul.name,
        ungelesen: z.ungelesen,
        mails: z.mails,
        naechsteFristTage: z.naechsteFristTage,
      })),
    };
  });
}
