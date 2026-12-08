/**
 * Seite „Dateien“: Modulauswahl und Ordnerbaum (US-07, US-17).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import { useState } from "react";
import { DateiBaum } from "../_komponenten/datei-baum";
import { kuerzel, modulFarbe } from "../_komponenten/format";
import { useModule } from "../_komponenten/rahmen";

/** „Dateien“: Modulauswahl links, Ordnerbaum des gewählten Moduls rechts (US-07, US-17). */
export default function DateienSeite() {
  const moduleListe = useModule();
  const [gewaehlt, setGewaehlt] = useState<string | null>(null);
  const modulId = gewaehlt ?? moduleListe[0]?.id ?? null;
  const modul = moduleListe.find((m) => m.id === modulId);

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
        <div className="dateien-raster">
          {/* Auf schmalen Bildschirmen ersetzt eine Auswahlliste die Spalte */}
          <select className="modul-auswahl-schmal" value={modulId ?? ""} onChange={(e) => setGewaehlt(e.target.value)} aria-label="Modul">
            {moduleListe.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          <div className="modul-auswahl" role="tablist" aria-orientation="vertical" aria-label="Module">
            {moduleListe.map((m) => (
              <button key={m.id} role="tab" aria-selected={m.id === modulId} onClick={() => setGewaehlt(m.id)} title={m.name}>
                <span className="linie-schild" style={modulFarbe(m.name)} aria-hidden="true">
                  {kuerzel(m.name)}
                </span>
                <span className="name">{m.name}</span>
              </button>
            ))}
          </div>
          <section className="karte dateien-panel" role="tabpanel" aria-label={modul?.name}>
            {modul && (
              <h2 className="dateien-titel">
                <span className="linie-schild" style={modulFarbe(modul.name)} aria-hidden="true">
                  {kuerzel(modul.name)}
                </span>
                {modul.name}
              </h2>
            )}
            {modulId && <DateiBaum key={modulId} modulId={modulId} />}
          </section>
        </div>
      )}
    </>
  );
}
