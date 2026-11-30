"use client";

import { allesAktualisieren, senden } from "./api";
import type { Neuigkeit } from "./api";
import { datum, uhrzeit } from "./format";
import { dateiOeffnen } from "./suche";

const ART: Record<Neuigkeit["typ"], string> = { DATEI: "Datei", ANKUENDIGUNG: "Ankündigung", NACHRICHT: "E-Mail" };

function gelesen(e: Neuigkeit) {
  if (!e.gelesen) senden("/api/gelesen", { typ: e.typ, id: e.id }).then(allesAktualisieren);
}

/**
 * Einträge aus „Neuigkeiten“: Dateien, Ankündigungen, Nachrichten (US-11 AK2–AK5, US-16 AK2–AK5).
 * Ungelesene sind markiert; Öffnen markiert als gelesen, nur in der App.
 */
export function NeuigkeitenListe({ eintraege, mitModul = false, leer = "Nichts Neues" }: { eintraege: Neuigkeit[]; mitModul?: boolean; leer?: string }) {
  if (eintraege.length === 0) return <p className="leer">{leer}</p>;
  return (
    <ul className="liste">
      {eintraege.map((e) => (
        <li key={`${e.typ}-${e.id}`} className={`eintrag ${e.gelesen ? "gelesen" : "ungelesen"}`}>
          <div className="eintrag-text">
            <div className="klein nebentext">
              {ART[e.typ]} · {datum(e.datum)} {uhrzeit(e.datum)}
              {mitModul && ` · ${e.modulName ?? "Allgemein"}`}
            </div>
            {e.typ === "DATEI" ? (
              <button className="eintrag-titel" onClick={() => dateiOeffnen(e.id).then(allesAktualisieren)} title="Lokale Kopie öffnen">
                {e.titel}
              </button>
            ) : (
              <details onToggle={(ev) => (ev.currentTarget as HTMLDetailsElement).open && gelesen(e)}>
                <summary>
                  <span className="eintrag-titel">{e.titel}</span>
                </summary>
                <pre>{e.text}</pre>
              </details>
            )}
            <div className="klein nebentext">{e.typ === "DATEI" ? e.text : e.unterzeile}</div>
          </div>
          {!e.gelesen && (
            <button className="knopf link klein" onClick={() => gelesen(e)} aria-label={`„${e.titel}“ als gelesen markieren`}>
              gelesen
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
