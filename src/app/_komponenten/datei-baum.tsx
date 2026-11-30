"use client";

import { useState } from "react";
import { allesAktualisieren, senden } from "./api";
import type { OrdnerInfo } from "./api";
import { useApi } from "./rahmen";
import { dateiOeffnen } from "./suche";

function statusKlasse(status: string): string {
  if (status === "NEU" || status === "GEAENDERT") return "status neu";
  if (status === "NICHT_LESBAR" || status === "UEBERSPRUNGEN") return "status warnung";
  return "status";
}

function Ordner({ ordner, offen }: { ordner: OrdnerInfo; offen: boolean }) {
  const gesamt = (o: OrdnerInfo): number => o.anzahl + o.unterordner.reduce((s, u) => s + gesamt(u), 0);
  return (
    <li>
      <details open={offen}>
        <summary>
          {ordner.name} <span className="klein nebentext">({gesamt(ordner)})</span>
        </summary>
        {ordner.unterordner.length > 0 && (
          <ul className="baum">
            {ordner.unterordner.map((u) => (
              <Ordner key={u.id} ordner={u} offen={offen} />
            ))}
          </ul>
        )}
        {ordner.dateien.map((d) => (
          <div key={d.id} className="datei">
            {d.lokal ? (
              <button onClick={() => dateiOeffnen(d.id).then(allesAktualisieren)} title="Lokale Kopie öffnen">
                {d.name}
              </button>
            ) : (
              <span>{d.name}</span>
            )}
            <span className={statusKlasse(d.status)}>{d.textstatus}</span>
          </div>
        ))}
      </details>
    </li>
  );
}

/**
 * Dateien eines Moduls als aufklappbarer Ordnerbaum mit Namensfilter (US-17 AK1–AK5).
 */
export function DateiBaum({ modulId }: { modulId: string }) {
  const [suche, setSuche] = useState("");
  const { daten } = useApi<{ baum: OrdnerInfo[]; anzahl: number }>(`/api/module/${modulId}/dateien?q=${encodeURIComponent(suche)}`);
  return (
    <div>
      <div className="filter">
        <input
          type="search"
          className="feld"
          style={{ flex: 1, minHeight: 36, padding: "0 10px", border: "1px solid var(--rand)", borderRadius: 8 }}
          placeholder="Dateiname filtern"
          aria-label="Dateiname filtern"
          value={suche}
          onChange={(e) => setSuche(e.target.value)}
        />
        <button
          className="knopf klein"
          onClick={() => senden(`/api/module/${modulId}/ordner-oeffnen`).catch((f: Error) => window.alert(f.message))}
        >
          Ordner öffnen
        </button>
      </div>
      {daten && (
        <>
          <p className="klein nebentext" style={{ margin: "0 0 6px" }}>
            {daten.anzahl} Dateien{suche && ` mit „${suche}“ im Namen`}
          </p>
          {daten.anzahl === 0 ? (
            <p className="leer">{suche ? "Keine Datei mit diesem Namen" : "Keine Dateien"}</p>
          ) : (
            <ul className="baum">
              {daten.baum.map((o) =>
                // Wurzelordner des Kurses direkt aufklappen
                <Ordner key={o.id} ordner={o} offen={Boolean(suche) || daten.baum.length === 1} />,
              )}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
