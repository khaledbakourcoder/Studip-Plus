/**
 * Zeitleiste „Heute“ mit den Veranstaltungen des Tages (US-13).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import { useEffect, useState } from "react";
import type { Termin } from "./api";
import { modulFarbe, uhrzeit } from "./format";
import { spalten, stunden } from "./zeitleiste-spalten";

const PIXEL_PRO_STUNDE = 44;

/**
 * Heutige Veranstaltungen auf einer Zeitleiste (US-13 AK1–AK6).
 * Die Leiste reicht mindestens von 08:00 bis 18:00 und wächst mit den Terminen.
 */
export function Zeitleiste({ termine }: { termine: (Termin & { modulName: string })[] }) {
  const [jetzt, setJetzt] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setJetzt(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  if (termine.length === 0) return <p className="leer">Heute keine Veranstaltungen</p>;

  const von = Math.min(8, ...termine.map((t) => Math.floor(stunden(t.beginn))));
  const bis = Math.max(18, ...termine.map((t) => Math.ceil(t.ende ? stunden(t.ende) : stunden(t.beginn) + 1)));
  const y = (h: number) => (h - von) * PIXEL_PRO_STUNDE;
  const jetztH = jetzt.getHours() + jetzt.getMinutes() / 60;
  const lage = spalten(termine);

  return (
    <div className="zeitleiste" style={{ height: y(bis) + 8 }} role="list" aria-label="Veranstaltungen heute">
      {Array.from({ length: bis - von + 1 }, (_, i) => von + i).map((h) => (
        <div key={h}>
          <span className="stunde" style={{ top: y(h) }}>
            {String(h).padStart(2, "0")}:00
          </span>
          <div className="linie-stunde" style={{ top: y(h) }} />
        </div>
      ))}
      {jetztH >= von && jetztH <= bis && (
        <div className="jetzt" style={{ top: y(jetztH) }} aria-label={`Jetzt ${uhrzeit(jetzt)}`}>
          <span className="jetzt-zeit">{uhrzeit(jetzt)}</span>
        </div>
      )}
      {termine.map((t) => {
        const beginn = new Date(t.beginn);
        const ende = t.ende ? new Date(t.ende) : new Date(beginn.getTime() + 3_600_000);
        const laeuft = beginn <= jetzt && jetzt <= ende && !t.faelltAus;
        const vorbei = ende < jetzt;
        const klasse = ["termin", t.faelltAus && "faellt-aus", laeuft && "laeuft", vorbei && !laeuft && "vorbei"].filter(Boolean).join(" ");
        const oben = y(stunden(t.beginn));
        const hoehe = Math.max(30, y(stunden(ende.toISOString())) - oben - 2);
        const { spalte, anzahl } = lage.get(t.id) ?? { spalte: 0, anzahl: 1 };
        const breite = `(100% - 12px) / ${anzahl}`;
        return (
          <div
            key={t.id}
            className={klasse}
            style={{ ...modulFarbe(t.modulName), top: oben, height: hoehe, left: `calc(8px + ${breite} * ${spalte})`, width: `calc(${breite} - 4px)` }}
            role="listitem"
          >
            <b className="mono">
              {uhrzeit(beginn)}–{uhrzeit(ende)}
            </b>{" "}
            <span className="titel">{t.modulName}</span>
            {laeuft && <span className="hinweis-laeuft"> · läuft</span>}
            {t.faelltAus && <> <span className="signal">fällt aus</span></>}
            <div className="klein nebentext">
              {[t.art, t.gruppe, t.raum].filter(Boolean).join(" · ")}
            </div>
          </div>
        );
      })}
    </div>
  );
}
