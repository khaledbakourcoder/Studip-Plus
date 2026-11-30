"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { allesAktualisieren, senden } from "../_komponenten/api";
import type { Neuigkeit, QuellenTyp } from "../_komponenten/api";
import { zeitgruppe } from "../_komponenten/format";
import { NeuigkeitenListe } from "../_komponenten/neuigkeiten-liste";
import { useApi, useModule } from "../_komponenten/rahmen";

const FILTER: [QuellenTyp | "", string][] = [
  ["", "Alle"],
  ["NACHRICHT", "Nachrichten"],
  ["ANKUENDIGUNG", "Ankündigungen"],
  ["DATEI", "Dateien"],
];
const GRUPPEN = ["Heute", "Gestern", "Diese Woche", "Älter"];

/** „Neuigkeiten“ über alle Module mit Filtern (US-11, US-16). */
function Neuigkeiten() {
  const start = useSearchParams().get("typ") ?? "";
  const [typ, setTyp] = useState(start);
  const [modul, setModul] = useState("");
  const [nurUngelesen, setNurUngelesen] = useState(false);
  const moduleListe = useModule();

  const allgemein = modul === "__allgemein";
  const parameter = new URLSearchParams({
    ...(typ ? { typ } : {}),
    ...(modul && !allgemein ? { modul } : {}),
    ...(allgemein ? { allgemein: "1" } : {}),
    ...(nurUngelesen ? { ungelesen: "1" } : {}),
  });
  const { daten } = useApi<Neuigkeit[]>(`/api/neuigkeiten?${parameter}`);

  return (
    <>
      <div className="kopf">
        <div>
          <h1>Neuigkeiten</h1>
          <p className="nebentext">Neue Dateien, Ankündigungen und Nachrichten seit dem letzten Sync. „Gelesen“ gilt nur in dieser App.</p>
        </div>
        <button
          className="knopf"
          onClick={() =>
            senden("/api/gelesen/alle", { typ: typ || undefined, modul: allgemein ? undefined : modul || undefined, allgemein }).then(allesAktualisieren)
          }
        >
          Alle als gelesen markieren
        </button>
      </div>
      <div className="filter">
        {FILTER.map(([wert, text]) => (
          <button key={text} className="knopf klein" aria-pressed={typ === wert} onClick={() => setTyp(wert)}>
            {text}
          </button>
        ))}
        <select className="knopf klein" value={modul} onChange={(e) => setModul(e.target.value)} aria-label="Modul">
          <option value="">Alle Module</option>
          <option value="__allgemein">Allgemein (ohne Modul)</option>
          {moduleListe.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <label className="klein">
          <input type="checkbox" checked={nurUngelesen} onChange={(e) => setNurUngelesen(e.target.checked)} /> Nur ungelesene
        </label>
      </div>
      {!daten ? (
        <p className="nebentext">Lädt …</p>
      ) : daten.length === 0 ? (
        <div className="karte">
          <p className="leer">Nichts Neues</p>
        </div>
      ) : (
        GRUPPEN.map((g) => {
          const eintraege = daten.filter((e) => zeitgruppe(e.datum) === g);
          if (!eintraege.length) return null;
          return (
            <section key={g} className="karte" style={{ marginBottom: 14 }} aria-label={g}>
              <h2>{g}</h2>
              <NeuigkeitenListe eintraege={eintraege} mitModul />
            </section>
          );
        })
      )}
    </>
  );
}

export default function NeuigkeitenSeite() {
  return (
    <Suspense>
      <Neuigkeiten />
    </Suspense>
  );
}
