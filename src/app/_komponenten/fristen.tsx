"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { ApiFehler, allesAktualisieren, senden } from "./api";
import type { Frist } from "./api";
import { tageKurz, tagDatum, uhrzeit } from "./format";
import { useModule } from "./rahmen";

/** US-12 AK4: ab so wenigen Tagen in Signalfarbe. */
const SIGNAL_TAGE = 4;

function eingabeAus(frist: Frist) {
  const f = new Date(frist.faellig);
  const zwei = (n: number) => String(n).padStart(2, "0");
  return {
    modulId: frist.modulId,
    titel: frist.titel,
    datum: `${f.getFullYear()}-${zwei(f.getMonth() + 1)}-${zwei(f.getDate())}`,
    uhrzeit: frist.mitUhrzeit ? `${zwei(f.getHours())}:${zwei(f.getMinutes())}` : "",
  };
}

/** Formular „Frist eintragen“ bzw. „Frist ändern“ (US-14 AK1–AK5). */
export function FristFormular({ modulId, frist, fertig }: { modulId?: string; frist?: Frist; fertig: () => void }) {
  const moduleListe = useModule();
  const [werte, setWerte] = useState(frist ? eingabeAus(frist) : { modulId: modulId ?? "", titel: "", datum: "", uhrzeit: "" });
  const [felder, setFelder] = useState<Record<string, string>>({});

  async function speichern(e: FormEvent) {
    e.preventDefault();
    try {
      if (frist) await senden(`/api/fristen/${frist.id}`, werte, "PUT");
      else await senden("/api/fristen", werte);
      allesAktualisieren();
      fertig();
    } catch (f) {
      setFelder(f instanceof ApiFehler ? { ...f.felder, ...(Object.keys(f.felder).length ? {} : { titel: f.message }) } : { titel: "Fehler beim Speichern" });
    }
  }

  const feld = (name: keyof typeof werte, label: string, typ = "text") => (
    <div className={`feld ${felder[name] ? "fehlerhaft" : ""} ${name === "titel" ? "breit" : ""}`}>
      <label htmlFor={`frist-${name}`}>{label}</label>
      <input
        id={`frist-${name}`}
        type={typ}
        value={werte[name]}
        onChange={(e) => setWerte({ ...werte, [name]: e.target.value })}
        aria-invalid={Boolean(felder[name])}
      />
      {felder[name] && <span className="meldung">{felder[name]}</span>}
    </div>
  );

  return (
    <form className="frist-formular" onSubmit={speichern} noValidate aria-label={frist ? "Frist ändern" : "Frist eintragen"}>
      {feld("titel", "Titel")}
      {(!modulId || frist) && (
        <div className={`feld breit ${felder.modulId ? "fehlerhaft" : ""}`}>
          <label htmlFor="frist-modul">Modul</label>
          <select id="frist-modul" value={werte.modulId} onChange={(e) => setWerte({ ...werte, modulId: e.target.value })}>
            <option value="">– Modul wählen –</option>
            {moduleListe.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
          {felder.modulId && <span className="meldung">{felder.modulId}</span>}
        </div>
      )}
      {feld("datum", "Datum", "date")}
      {feld("uhrzeit", "Uhrzeit (optional)", "time")}
      <div className="aktionen">
        <button className="knopf haupt" type="submit">
          Frist speichern
        </button>
        <button className="knopf" type="button" onClick={fertig}>
          Abbrechen
        </button>
      </div>
    </form>
  );
}

/** Eine Frist mit Kästchen zum Abhaken (US-12 AK3, AK5) und, wenn eigen, Ändern/Löschen (US-14 AK5, AK6). */
function FristZeile({ frist, mitModul }: { frist: Frist; mitModul: boolean }) {
  const [bearbeiten, setBearbeiten] = useState(false);
  const dringend = frist.verbleibendeTage <= SIGNAL_TAGE;
  const eigen = frist.herkunft === "EIGEN";

  if (bearbeiten) return <FristFormular frist={frist} fertig={() => setBearbeiten(false)} />;
  return (
    <div className="frist">
      <input
        type="checkbox"
        aria-label={`„${frist.titel}“ als erledigt abhaken`}
        onChange={() => senden(`/api/fristen/${frist.id}/abhaken`, { erledigt: true }).then(allesAktualisieren)}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div>{frist.titel}</div>
        <div className="klein nebentext">
          {mitModul && `${frist.modulName} · `}
          fällig {tagDatum(frist.faellig)}
          {frist.mitUhrzeit && `, ${uhrzeit(frist.faellig)} Uhr`} · {eigen ? "selbst eingetragen" : "aus Stud.IP"}
          {eigen && (
            <>
              {" · "}
              <button className="knopf link klein" onClick={() => setBearbeiten(true)}>
                ändern
              </button>
              <button
                className="knopf link klein gefahr"
                onClick={() => window.confirm(`Frist „${frist.titel}“ löschen?`) && senden(`/api/fristen/${frist.id}`, undefined, "DELETE").then(allesAktualisieren)}
              >
                löschen
              </button>
            </>
          )}
        </div>
      </div>
      <span className={`tage ${dringend ? "signal" : "nebentext"}`} title={`${frist.verbleibendeTage} Kalendertage`}>
        {tageKurz(frist.verbleibendeTage)}
      </span>
    </div>
  );
}

/** Liste anstehender Fristen, aufsteigend nach Fälligkeit (US-12 AK2, AK3, AK7). */
export function FristenListe({ fristen, mitModul = false, modulId }: { fristen: Frist[]; mitModul?: boolean; modulId?: string }) {
  const [neu, setNeu] = useState(false);
  return (
    <div>
      {fristen.length === 0 ? (
        <p className="leer">Keine anstehenden Fristen</p>
      ) : (
        <ul className="liste">
          {fristen.map((f) => (
            <li key={f.id}>
              <FristZeile frist={f} mitModul={mitModul} />
            </li>
          ))}
        </ul>
      )}
      {neu ? (
        <FristFormular modulId={modulId} fertig={() => setNeu(false)} />
      ) : (
        <button className="knopf klein" style={{ marginTop: 8 }} onClick={() => setNeu(true)}>
          + Frist eintragen
        </button>
      )}
    </div>
  );
}
