/**
 * Suchfeld und Trefferliste mit Quellenangabe (US-09, NFR-04).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { holen, senden } from "./api";
import type { DateiInfo, Treffer } from "./api";

interface Ergebnis {
  treffer: Treffer[];
  dateien: DateiInfo[];
}

export const KEINE_TREFFER = "Keine Treffer in Dateien, Ankündigungen und Nachrichten";

/** Lokale Kopie einer Datei mit dem Standardprogramm öffnen (US-17 AK4). */
export function dateiOeffnen(id: string): Promise<void> {
  return senden(`/api/dateien/${id}/oeffnen`).then(
    () => undefined,
    (f: Error) => window.alert(`Datei lässt sich nicht öffnen: ${f.message}`),
  );
}

/** Hebt die Suchbegriffe im Ausschnitt hervor. */
function hervorheben(text: string, anfrage: string) {
  const woerter = anfrage
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!woerter.length) return text;
  const teile = text.split(new RegExp(`(${woerter.join("|")})`, "gi"));
  return teile.map((t, i) => (i % 2 === 1 ? <mark key={i}>{t}</mark> : t));
}

/**
 * Suchfeld mit Trefferliste (US-09). Mit `modulId` sucht es nur in diesem Modul (AK2, AK6),
 * sonst in allen Modulen und zusätzlich nach Dateinamen (AK7). Beim Modulwechsel mit `key` neu erzeugen.
 */
export function Suche({ modulId, platzhalter }: { modulId?: string; platzhalter: string }) {
  const [eingabe, setEingabe] = useState("");
  const [anfrage, setAnfrage] = useState("");
  const [ergebnis, setErgebnis] = useState<Ergebnis | null>(null);

  async function suchen(e: FormEvent) {
    e.preventDefault();
    const q = eingabe.trim();
    setAnfrage(q);
    if (!q) return setErgebnis(null);
    const parameter = new URLSearchParams({ q, ...(modulId ? { modul: modulId } : {}) });
    setErgebnis(await holen<Ergebnis>(`/api/suche?${parameter}`));
  }

  return (
    <section aria-label="Suche">
      <form className="suchfeld" role="search" onSubmit={suchen}>
        <input
          type="search"
          aria-label={platzhalter}
          placeholder={platzhalter}
          value={eingabe}
          onChange={(e) => {
            setEingabe(e.target.value);
            // Feld geleert (z. B. mit ✕): alte Treffer ausblenden (BUG-11)
            if (!e.target.value) setErgebnis(null);
          }}
        />
        <button className="knopf haupt" type="submit">
          Suchen
        </button>
      </form>
      <div aria-live="polite">
        {ergebnis && (
          <div className="karte" style={{ marginBottom: 16 }}>
            {ergebnis.dateien.length > 0 && (
              <>
                <h2>Dateien, deren Name „{anfrage}“ enthält</h2>
                <ul className="liste" style={{ marginBottom: 12 }}>
                  {ergebnis.dateien.map((d) => (
                    <li key={d.id}>
                      <button className="knopf link" onClick={() => dateiOeffnen(d.id)}>
                        {d.name}
                      </button>{" "}
                      <span className="klein nebentext">
                        {d.modulName} · {d.ordner}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <h2>
              Treffer im Inhalt <span className="klein nebentext">{ergebnis.treffer.length} (höchstens 20, der beste zuerst)</span>
            </h2>
            {ergebnis.treffer.length === 0 ? (
              <p className="leer">{KEINE_TREFFER}</p>
            ) : (
              <ol className="liste treffer">
                {ergebnis.treffer.map((t, i) => (
                  <li key={`${t.quelleId}-${i}`}>
                    <div className="quelle">
                      {t.quelleTyp === "DATEI" ? (
                        <button onClick={() => dateiOeffnen(t.quelleId)} title="Lokale Kopie öffnen">
                          {t.quelle}
                        </button>
                      ) : (
                        t.quelle
                      )}
                    </div>
                    <p>{hervorheben(t.ausschnitt, anfrage)}</p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
