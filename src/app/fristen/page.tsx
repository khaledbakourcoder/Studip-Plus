"use client";

import type { Frist } from "../_komponenten/api";
import { FristenListe } from "../_komponenten/fristen";
import { useApi } from "../_komponenten/rahmen";

/** Fristen-Tracker: alle anstehenden Fristen aller Module (US-12 AK3, US-14). */
export default function FristenSeite() {
  const { daten } = useApi<Frist[]>("/api/fristen");
  return (
    <>
      <div className="kopf">
        <div>
          <h1>Fristen</h1>
          <p className="nebentext">
            Abgaben aus Stud.IP und selbst eingetragene Fristen, die nächste zuerst. Abgehakte und abgelaufene Fristen verschwinden. Eigene Fristen
            bleiben nur auf diesem Rechner.
          </p>
        </div>
      </div>
      <section className="karte" style={{ maxWidth: 760 }}>
        {daten ? <FristenListe fristen={daten} mitModul /> : <p className="nebentext">Lädt …</p>}
      </section>
    </>
  );
}
