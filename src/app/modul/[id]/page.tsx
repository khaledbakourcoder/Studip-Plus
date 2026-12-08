/**
 * Seite eines Moduls: Suche im Modul und Seitenleiste mit Aktuell, Fristen und Dateien (US-09, US-11, US-12, US-17).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import { use, useState } from "react";
import { allesAktualisieren, senden } from "../../_komponenten/api";
import type { Frist, Neuigkeit, Termin } from "../../_komponenten/api";
import { DateiBaum } from "../../_komponenten/datei-baum";
import { gelesenRueckfrage, kuerzel, modulFarbe, tagKurz, uhrzeit } from "../../_komponenten/format";
import { FristenListe } from "../../_komponenten/fristen";
import { NeuigkeitenListe } from "../../_komponenten/neuigkeiten-liste";
import { useApi } from "../../_komponenten/rahmen";
import { Suche } from "../../_komponenten/suche";

interface ModulDaten {
  id: string;
  name: string;
  details: { nummern: string[]; semester: string | null; lehrende: string[]; tutoren: string[]; dateien: number };
  naechsterTermin: Termin | null;
  neuigkeiten: Neuigkeit[];
  fristen: Frist[];
}

type Reiter = "aktuell" | "fristen" | "dateien";

/** Modulansicht: Suche im Modul (US-09 AK2, AK6) und Seitenleiste mit Aktuell, Fristen, Dateien. */
export default function ModulSeite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { daten, fehler } = useApi<ModulDaten>(`/api/module/${id}`);
  const [reiter, setReiter] = useState<Reiter>("aktuell");

  if (fehler) return <p className="fehlertext">{fehler}</p>;
  if (!daten) return <p className="nebentext">Lädt …</p>;

  // ungelesene zuerst, sonst neueste zuerst (US-11 AK2, US-16 AK2)
  const aktuell = [...daten.neuigkeiten].sort((a, b) => Number(a.gelesen) - Number(b.gelesen));
  const ungelesen = aktuell.filter((e) => !e.gelesen).length;
  const d = daten.details;

  return (
    <>
      <div className="kopf">
        <div>
          <h1 className="modul-titel">
            <span className="linie-schild" style={modulFarbe(daten.name)} aria-hidden="true">{kuerzel(daten.name)}</span>
            {daten.name}
          </h1>
          <p className="nebentext klein">
            {[
              d.nummern.length ? `Nr. ${d.nummern.join(", ")}` : null,
              d.lehrende.length ? d.lehrende.join(", ") : null,
              d.tutoren.length ? `Tutorium: ${d.tutoren.join(", ")}` : null,
              d.semester,
              `${d.dateien} Dateien`,
              daten.naechsterTermin ? `nächster Termin ${tagKurz(daten.naechsterTermin.beginn)}, ${uhrzeit(daten.naechsterTermin.beginn)}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </div>
      <div className="modul-raster">
        <div>
          <Suche key={id} modulId={id} platzhalter={`In ${daten.name} suchen: Dateien, Ankündigungen, Nachrichten`} />
          <p className="klein nebentext">
            Die Suche läuft nur lokal über die Inhalte dieses Moduls. Jeder Treffer nennt seine Quelle; ein Klick auf eine Datei öffnet die lokale Kopie.
          </p>
        </div>
        <aside className="karte" aria-label="Seitenleiste">
          <div className="reiter" role="tablist">
            {(
              [
                ["aktuell", `Aktuell${ungelesen ? ` (${ungelesen})` : ""}`],
                ["fristen", `Fristen${daten.fristen.length ? ` (${daten.fristen.length})` : ""}`],
                ["dateien", "Dateien"],
              ] as [Reiter, string][]
            ).map(([schluessel, text]) => (
              <button key={schluessel} role="tab" aria-selected={reiter === schluessel} onClick={() => setReiter(schluessel)}>
                {text}
              </button>
            ))}
          </div>
          <div role="tabpanel">
            {reiter === "aktuell" && (
              <>
                {ungelesen > 0 && (
                  <button
                    className="knopf klein"
                    onClick={() => window.confirm(gelesenRueckfrage(ungelesen, daten.name)) && senden("/api/gelesen/alle", { modul: id }).then(allesAktualisieren)}
                    style={{ marginBottom: 8 }}
                  >
                    Alle als gelesen markieren
                  </button>
                )}
                <NeuigkeitenListe eintraege={aktuell} />
              </>
            )}
            {reiter === "fristen" && <FristenListe fristen={daten.fristen} modulId={id} />}
            {reiter === "dateien" && <DateiBaum modulId={id} />}
          </div>
        </aside>
      </div>
    </>
  );
}
