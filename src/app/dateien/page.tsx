"use client";

import { useState } from "react";
import { DateiBaum } from "../_komponenten/datei-baum";
import { useModule } from "../_komponenten/rahmen";

/** „Dateien“: Ordnerbaum je Modul mit Namensfilter (US-07, US-17). */
export default function DateienSeite() {
  const moduleListe = useModule();
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const modulId = gewaehlt ?? moduleListe[0]?.id ?? null;

  return (
    <>
      <div className="kopf">
        <div>
          <h1>Dateien</h1>
          <p className="nebentext">Alle Dateien deiner Module wie in Stud.IP. Ein Klick öffnet die lokale Kopie.</p>
        </div>
      </div>
      {moduleListe.length === 0 ? (
        <p className="leer">Noch keine Dateien. Der erste Sync lädt sie.</p>
      ) : (
        <>
          <div className="reiter" role="tablist" style={{ margin: "0 0 14px", flexWrap: "wrap" }}>
            {moduleListe.map((m) => (
              <button key={m.id} role="tab" aria-selected={m.id === modulId} onClick={() => setGewaehlt(m.id)}>
                {m.name}
              </button>
            ))}
          </div>
          <section className="karte" role="tabpanel">
            {modulId && <DateiBaum key={modulId} modulId={modulId} />}
          </section>
        </>
      )}
    </>
  );
}
