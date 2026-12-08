/**
 * Liste der Neuigkeiten mit Gruppierung nach Modul oder Zeit und „Als gelesen markieren“ (US-11, US-16).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import type { CSSProperties } from "react";
import { allesAktualisieren, senden } from "./api";
import type { Neuigkeit } from "./api";
import { modulFarbe, uhrzeit } from "./format";
import { dateiOeffnen } from "./suche";

const ART: Record<Neuigkeit["typ"], string> = { DATEI: "Datei", ANKUENDIGUNG: "Ankündigung", NACHRICHT: "E-Mail" };

/** Strich-Symbole je Art: Brief, Megafon, Blatt. */
const SYMBOL: Record<Neuigkeit["typ"], string> = {
  NACHRICHT: "M4 6h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM3.5 7l8.5 6 8.5-6",
  ANKUENDIGUNG: "M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1zM16 9a4 4 0 0 1 0 6",
  DATEI: "M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5",
};

function gelesen(e: Neuigkeit) {
  if (!e.gelesen) senden("/api/gelesen", { typ: e.typ, id: e.id }).then(allesAktualisieren);
}

/** Datum kurz: heute nur die Uhrzeit, sonst Tag und Monat, z. B. „26.11.“ */
function wann(iso: string): string {
  const d = new Date(iso);
  if (d.toDateString() === new Date().toDateString()) return uhrzeit(d);
  return d.toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" });
}

/**
 * Zweite Zeile eines Eintrags: nur was der Titel nicht schon sagt.
 * E-Mail: Absender; Datei: Typ, Größe, Ordner; Ankündigung: nichts (das Modul steht schon davor).
 */
function details(e: Neuigkeit, mitModul: boolean): string {
  const teile = [ART[e.typ]];
  if (e.typ === "NACHRICHT") teile.push(e.unterzeile);
  if (e.typ === "DATEI") teile.push(e.text.replace(/^[A-Z0-9]+ · /, ""));
  if (mitModul) teile.push(e.modulName ?? "Allgemein");
  return teile.filter(Boolean).join(" · ");
}

/**
 * Einträge aus „Neuigkeiten“: Dateien, Ankündigungen, Nachrichten (US-11 AK2–AK5, US-16 AK2–AK5).
 * Ungelesene sind markiert; Öffnen markiert als gelesen, nur in der App.
 */
export function NeuigkeitenListe({ eintraege, mitModul = false, leer = "Nichts Neues" }: { eintraege: Neuigkeit[]; mitModul?: boolean; leer?: string }) {
  if (eintraege.length === 0) return <p className="leer">{leer}</p>;
  return (
    <ul className="liste neuigkeiten">
      {eintraege.map((e) => {
        const farbe: CSSProperties = e.modulName ? modulFarbe(e.modulName) : {};
        return (
          <li key={`${e.typ}-${e.id}`} className={`eintrag ${e.gelesen ? "gelesen" : "ungelesen"}`}>
            <span className="eintrag-symbol" style={farbe} aria-hidden="true">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={SYMBOL[e.typ]} />
              </svg>
            </span>
            <div className="eintrag-text">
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
              <div className="eintrag-details">{details(e, mitModul)}</div>
            </div>
            <div className="eintrag-rechts">
              <time dateTime={e.datum} title={new Date(e.datum).toLocaleString("de-DE")}>
                {wann(e.datum)}
              </time>
              {!e.gelesen && (
                <button className="knopf link klein" onClick={() => gelesen(e)} aria-label={`„${e.titel}“ als gelesen markieren`}>
                  gelesen
                </button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
