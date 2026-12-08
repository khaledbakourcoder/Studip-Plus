/**
 * Seite „Neuigkeiten“ über alle Module mit Filtern (US-11, US-16).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { allesAktualisieren, senden } from "../_komponenten/api";
import type { Neuigkeit, QuellenTyp } from "../_komponenten/api";
import { gelesenRueckfrage, kuerzel, modulFarbe, tagKurz, zeitgruppe } from "../_komponenten/format";
import { NeuigkeitenListe } from "../_komponenten/neuigkeiten-liste";
import { useApi, useModule } from "../_komponenten/rahmen";

const FILTER: [QuellenTyp | "", string][] = [
  ["", "Alle"],
  ["NACHRICHT", "Nachrichten"],
  ["ANKUENDIGUNG", "Ankündigungen"],
  ["DATEI", "Dateien"],
];
const ZEITGRUPPEN = ["Heute", "Gestern", "Diese Woche", "Älter"];

type Ordnung = "modul" | "zeit";

interface ModulGruppe {
  schluessel: string;
  name: string;
  modulName: string | null;
  eintraege: Neuigkeit[];
}

/**
 * Teilt Einträge nach Modul auf (US-11 AK2). Module mit dem jüngsten Eintrag zuerst,
 * Einträge ohne Modul („Allgemein“) am Ende; innerhalb eines Moduls neueste zuerst.
 */
function nachModul(eintraege: Neuigkeit[]): ModulGruppe[] {
  const gruppen = new Map<string, ModulGruppe>();
  for (const e of eintraege) {
    const schluessel = e.modulId ?? "__allgemein";
    if (!gruppen.has(schluessel)) {
      gruppen.set(schluessel, { schluessel, name: e.modulName ?? "Allgemein", modulName: e.modulName, eintraege: [] });
    }
    gruppen.get(schluessel)!.eintraege.push(e);
  }
  const neueste = (g: ModulGruppe) => Math.max(...g.eintraege.map((e) => new Date(e.datum).getTime()));
  for (const g of gruppen.values()) g.eintraege.sort((a, b) => new Date(b.datum).getTime() - new Date(a.datum).getTime());
  return [...gruppen.values()].sort((a, b) => {
    if ((a.modulName === null) !== (b.modulName === null)) return a.modulName === null ? 1 : -1;
    return neueste(b) - neueste(a);
  });
}

/**
 * Aufklappbarer Block eines Moduls. Ob er offen ist, legt das erste Anzeigen fest (offen bei Ungelesenem
 * oder gewähltem Modul); danach ändert es nur der Nutzer. Sonst klappte der Block zu, sobald sein
 * letzter ungelesener Eintrag gelesen ist (BUG-10).
 */
function ModulBlock({ gruppe: g, anfangsOffen }: { gruppe: ModulGruppe; anfangsOffen: boolean }) {
  const ungelesen = g.eintraege.filter((e) => !e.gelesen).length;
  const [offen, setOffen] = useState(() => ungelesen > 0 || anfangsOffen);
  return (
    <section className="zeitgruppe modulgruppe" aria-labelledby={`gruppe-${g.schluessel}`}>
      <details open={offen} onToggle={(ev) => setOffen((ev.currentTarget as HTMLDetailsElement).open)}>
        <summary>
          <h2 id={`gruppe-${g.schluessel}`}>
            <span className="linie-schild" style={g.modulName ? modulFarbe(g.modulName) : undefined} aria-hidden="true">
              {g.modulName ? kuerzel(g.modulName) : "ALLG"}
            </span>
            <span className="gruppen-name">{g.name}</span>
            <span className="gruppen-zahl">
              {ungelesen > 0 && <span className="marke-klein">{ungelesen} neu</span>}
              <span className="klein nebentext">
                {g.eintraege.length === 1 ? "1 Eintrag" : `${g.eintraege.length} Einträge`}, zuletzt {tagKurz(g.eintraege[0].datum)}
              </span>
            </span>
          </h2>
        </summary>
        <NeuigkeitenListe eintraege={g.eintraege} />
      </details>
    </section>
  );
}

/** „Neuigkeiten“ über alle Module mit Filtern (US-11, US-16). */
function Neuigkeiten() {
  const start = useSearchParams().get("typ") ?? "";
  const [typ, setTyp] = useState(start);
  const [modul, setModul] = useState("");
  const [nurUngelesen, setNurUngelesen] = useState(false);
  const [ordnung, setOrdnung] = useState<Ordnung>("modul");
  const moduleListe = useModule();

  const allgemein = modul === "__allgemein";
  const parameter = new URLSearchParams({
    ...(typ ? { typ } : {}),
    ...(modul && !allgemein ? { modul } : {}),
    ...(allgemein ? { allgemein: "1" } : {}),
    ...(nurUngelesen ? { ungelesen: "1" } : {}),
  });
  const { daten } = useApi<Neuigkeit[]>(`/api/neuigkeiten?${parameter}`);
  const ungelesen = daten?.filter((e) => !e.gelesen).length ?? 0;

  return (
    <>
      <div className="kopf">
        <div>
          <h1>Neuigkeiten</h1>
          <p className="nebentext">Neue Dateien, Ankündigungen und Nachrichten seit dem letzten Sync. „Gelesen“ gilt nur in dieser App.</p>
        </div>
        <button
          className="knopf"
          disabled={ungelesen === 0}
          onClick={() => {
            const bereich = allgemein ? "Allgemein" : (moduleListe.find((m) => m.id === modul)?.name ?? null);
            if (!window.confirm(gelesenRueckfrage(ungelesen, bereich, typ))) return;
            senden("/api/gelesen/alle", { typ: typ || undefined, modul: allgemein ? undefined : modul || undefined, allgemein }).then(allesAktualisieren);
          }}
        >
          Alle als gelesen markieren
        </button>
      </div>
      <div className="filter-leiste">
        <div className="segmente" role="group" aria-label="Art">
          {FILTER.map(([wert, text]) => (
            <button key={text} aria-pressed={typ === wert} onClick={() => setTyp(wert)}>
              {text}
            </button>
          ))}
        </div>
        <select className="auswahl" value={modul} onChange={(e) => setModul(e.target.value)} aria-label="Modul">
          <option value="">Alle Module</option>
          <option value="__allgemein">Allgemein (ohne Modul)</option>
          {moduleListe.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
        <div className="segmente" role="group" aria-label="Ordnen nach">
          <button aria-pressed={ordnung === "modul"} onClick={() => setOrdnung("modul")}>
            Nach Modul
          </button>
          <button aria-pressed={ordnung === "zeit"} onClick={() => setOrdnung("zeit")}>
            Nach Zeit
          </button>
        </div>
        <label className="schalter">
          <input type="checkbox" checked={nurUngelesen} onChange={(e) => setNurUngelesen(e.target.checked)} />
          Nur ungelesene
        </label>
      </div>
      {!daten ? (
        <p className="nebentext">Lädt …</p>
      ) : daten.length === 0 ? (
        <div className="karte">
          <p className="leer">Nichts Neues</p>
        </div>
      ) : (
        <div className="karte neuigkeiten-karte">
          {ordnung === "modul"
            ? nachModul(daten).map((g) => <ModulBlock key={g.schluessel} gruppe={g} anfangsOffen={Boolean(modul)} />)
            : ZEITGRUPPEN.map((g) => {
                const eintraege = daten.filter((e) => zeitgruppe(e.datum) === g);
                if (!eintraege.length) return null;
                return (
                  <section key={g} className="zeitgruppe" aria-labelledby={`gruppe-${g}`}>
                    <h2 id={`gruppe-${g}`}>
                      {g} <span className="klein nebentext">{eintraege.length}</span>
                    </h2>
                    <NeuigkeitenListe eintraege={eintraege} mitModul />
                  </section>
                );
              })}
        </div>
      )}
    </>
  );
}

/** Seite „Neuigkeiten“; `Suspense` ist nötig, weil die Filter aus der URL gelesen werden. */
export default function NeuigkeitenSeite() {
  return (
    <Suspense>
      <Neuigkeiten />
    </Suspense>
  );
}
