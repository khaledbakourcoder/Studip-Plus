/**
 * Seite „Fristen“: Fristen-Tracker aller Module mit erledigten Fristen (US-12, US-14).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import { useState } from "react";
import type { Frist } from "../_komponenten/api";
import { tagDatum, uhrzeit } from "../_komponenten/format";
import { FristenListe, wiederherstellen } from "../_komponenten/fristen";
import { useApi } from "../_komponenten/rahmen";

/** Abgehakte, noch nicht abgelaufene Fristen mit „Wiederherstellen“ (US-12 AK8). */
function Erledigte() {
  const { daten } = useApi<Frist[]>("/api/fristen?erledigt=1");
  const [offen, setOffen] = useState(false);
  if (!daten || daten.length === 0) return null;
  return (
    <div className="erledigte">
      <button className="knopf link klein" aria-expanded={offen} onClick={() => setOffen(!offen)}>
        {offen ? "Erledigte ausblenden" : `Erledigte anzeigen (${daten.length})`}
      </button>
      {offen && (
        <ul className="liste">
          {daten.map((f) => (
            <li key={f.id} className="frist erledigt">
              <div style={{ flex: 1, minWidth: 0 }}>
                <div>{f.titel}</div>
                <div className="klein nebentext">
                  {f.modulName} · fällig {tagDatum(f.faellig)}
                  {f.mitUhrzeit && `, ${uhrzeit(f.faellig)} Uhr`}
                </div>
              </div>
              <button className="knopf klein" onClick={() => wiederherstellen(f)} aria-label={`„${f.titel}“ wiederherstellen`}>
                Wiederherstellen
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Fristen-Tracker: alle anstehenden Fristen aller Module (US-12 AK3, AK8, US-14). */
export default function FristenSeite() {
  const { daten } = useApi<Frist[]>("/api/fristen");
  return (
    <>
      <div className="kopf">
        <div>
          <h1>Fristen</h1>
          <p className="nebentext">
            Abgaben aus Stud.IP und selbst eingetragene Fristen, die nächste zuerst. Abgehakte Fristen lassen sich unten wiederherstellen, solange sie
            nicht abgelaufen sind. Eigene Fristen bleiben nur auf diesem Rechner.
          </p>
        </div>
      </div>
      <section className="karte" style={{ maxWidth: 760 }}>
        {daten ? <FristenListe fristen={daten} mitModul /> : <p className="nebentext">Lädt …</p>}
        <Erledigte />
      </section>
    </>
  );
}
