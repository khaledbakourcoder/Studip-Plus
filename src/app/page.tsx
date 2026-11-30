"use client";

import Link from "next/link";
import type { Frist, Neuigkeit, Termin } from "./_komponenten/api";
import { FristenListe } from "./_komponenten/fristen";
import { datumZeit, kuerzel, tagKurz, tageKurz, uhrzeit } from "./_komponenten/format";
import { NeuigkeitenListe } from "./_komponenten/neuigkeiten-liste";
import { useApi } from "./_komponenten/rahmen";
import { Suche } from "./_komponenten/suche";
import { Zeitleiste } from "./_komponenten/zeitleiste";

interface MeinTagDaten {
  jetzt: string;
  termine: { termin: Termin; modulId: string; modulName: string }[];
  module: { id: string; name: string; ungelesen: number; naechsterTermin: Termin | null; naechsteFristTage: number | null; lehrende: string[] }[];
  kennzahlen: { termine: number; dateien: number; ankuendigungen: number; nachrichten: number; fristen: number };
  neueste: Neuigkeit[];
  allgemein: Neuigkeit[];
  fristen: Frist[];
  semester: string | null;
  letzterSync: string | null;
}

/** Startansicht „Mein Tag“ (US-09 AK5, AK7, US-11, US-12 AK3, US-13, US-16 AK7). */
export default function MeinTag() {
  const { daten } = useApi<MeinTagDaten>("/api/mein-tag");
  const heute = new Date().toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long" });

  return (
    <>
      <div className="kopf">
        <div>
          <h1>Mein Tag</h1>
          <p className="nebentext">
            {heute}
            {daten?.semester && ` · ${daten.semester}`}
          </p>
        </div>
      </div>
      <Suche platzhalter="Alle Module durchsuchen: Dateien, Ankündigungen, Nachrichten" />
      {!daten ? (
        <p className="nebentext">Lädt …</p>
      ) : (
        <>
          <div className="kennzahlen">
            <a className="kennzahl" href="#heute">
              <b>{daten.kennzahlen.termine}</b>
              <span>Termine heute</span>
            </a>
            <Link className="kennzahl" href="/fristen">
              <b>{daten.kennzahlen.fristen}</b>
              <span>Anstehende Fristen</span>
            </Link>
            <Link className="kennzahl" href="/neuigkeiten?typ=DATEI">
              <b>{daten.kennzahlen.dateien}</b>
              <span>Neue Dateien</span>
            </Link>
            <Link className="kennzahl" href="/neuigkeiten?typ=ANKUENDIGUNG">
              <b>{daten.kennzahlen.ankuendigungen}</b>
              <span>Ankündigungen</span>
            </Link>
            <Link className="kennzahl" href="/neuigkeiten?typ=NACHRICHT">
              <b>{daten.kennzahlen.nachrichten}</b>
              <span>Nachrichten</span>
            </Link>
          </div>
          <div className="raster">
            <section className="karte" id="heute" aria-labelledby="h-heute">
              <h2 id="h-heute">Heute</h2>
              <Zeitleiste termine={daten.termine.map((t) => ({ ...t.termin, modulName: t.modulName }))} />
            </section>
            <section className="karte" aria-labelledby="h-fristen">
              <h2 id="h-fristen">
                Fristen <Link className="klein" href="/fristen">alle</Link>
              </h2>
              <FristenListe fristen={daten.fristen.slice(0, 6)} mitModul />
            </section>
            <section className="karte" aria-labelledby="h-neu">
              <h2 id="h-neu">
                Neu in deinen Modulen <Link className="klein" href="/neuigkeiten">alle</Link>
              </h2>
              <NeuigkeitenListe eintraege={daten.neueste} mitModul leer="Nichts Neues" />
            </section>
            <section className="karte" aria-labelledby="h-allgemein">
              <h2 id="h-allgemein">Allgemeine Nachrichten</h2>
              <NeuigkeitenListe eintraege={daten.allgemein} leer="Keine allgemeinen Nachrichten" />
            </section>
            <section className="karte breit" aria-labelledby="h-module">
              <h2 id="h-module">Module</h2>
              {daten.module.length === 0 ? (
                <p className="leer">Noch keine Module. Der erste Sync lädt deine Kurse des aktuellen Semesters.</p>
              ) : (
                <ul className="liste">
                  {daten.module.map((m) => (
                    <li key={m.id} style={{ display: "flex", gap: 12, alignItems: "baseline", flexWrap: "wrap" }}>
                      <span className="mono nebentext" style={{ width: 44 }}>{kuerzel(m.name)}</span>
                      <Link href={`/modul/${m.id}`} style={{ fontWeight: 600, flex: "1 1 220px" }}>
                        {m.name}
                      </Link>
                      <span className="klein nebentext" style={{ flex: "1 1 220px" }}>
                        {m.naechsterTermin
                          ? `nächster Termin ${tagKurz(m.naechsterTermin.beginn)}, ${uhrzeit(m.naechsterTermin.beginn)}`
                          : "kein Termin"}
                      </span>
                      <span className="klein" style={{ minWidth: 120, textAlign: "right" }}>
                        {m.naechsteFristTage !== null && (
                          <span className={m.naechsteFristTage <= 4 ? "signal" : "nebentext"}>Frist {tageKurz(m.naechsteFristTage)} · </span>
                        )}
                        <span className="nebentext">{m.ungelesen > 0 ? `${m.ungelesen} neu` : "nichts Neues"}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
          <p className="klein nebentext" style={{ marginTop: 16 }}>
            {daten.letzterSync ? `Letzter Sync: ${datumZeit(daten.letzterSync)}. ` : ""}
            „Gelesen“ gilt nur in dieser App, in Stud.IP ändert sich nichts.
          </p>
        </>
      )}
    </>
  );
}
