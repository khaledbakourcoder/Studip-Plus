/**
 * Ordnerbaum der Dateien eines Moduls mit Filter, Status und Öffnen (US-17).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import { useState } from "react";
import { allesAktualisieren, senden } from "./api";
import type { DateiInfo, OrdnerInfo } from "./api";
import { datum } from "./format";
import { useApi } from "./rahmen";
import { dateiOeffnen } from "./suche";

/** Kurzer Status als Pille; „aktuell“ zeigt nichts, damit die Liste ruhig bleibt (US-17 AK3). */
const STATUS_KURZ: Record<string, { text: string; art: string } | undefined> = {
  NEU: { text: "neu", art: "neu" },
  GEAENDERT: { text: "geändert", art: "neu" },
  NICHT_LESBAR: { text: "kein Text", art: "warnung" },
  UEBERSPRUNGEN: { text: "nicht übernommen", art: "grau" },
};

/** Dateityp aus der Endung, z. B. „PDF“; bestimmt Beschriftung und Farbe der Typ-Kachel. */
function dateityp(name: string): string {
  const punkt = name.lastIndexOf(".");
  return punkt > 0 ? name.slice(punkt + 1).toUpperCase().slice(0, 4) : "?";
}

/** Dateigröße lesbar, z. B. „1,4 MB“. */
function groesse(bytes: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 ** 2).toLocaleString("de-DE", { maximumFractionDigits: 1 })} MB`;
}

function gesamt(o: OrdnerInfo): number {
  return o.anzahl + o.unterordner.reduce((s, u) => s + gesamt(u), 0);
}

function OrdnerSymbol() {
  return (
    <svg className="ordner-symbol" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    </svg>
  );
}

function DateiZeile({ datei }: { datei: DateiInfo }) {
  const typ = dateityp(datei.name);
  const status = STATUS_KURZ[datei.status];
  return (
    <li className="datei">
      <span className={`typ typ-${typ.toLowerCase()}`} aria-hidden="true">
        {typ}
      </span>
      <span className="datei-name">
        {datei.lokal ? (
          <button onClick={() => dateiOeffnen(datei.id).then(allesAktualisieren)} title="Lokale Kopie öffnen">
            {datei.name}
          </button>
        ) : (
          <span className="nicht-lokal">{datei.name}</span>
        )}
        {status && (
          <span className={`status-pille ${status.art}`} title={datei.textstatus}>
            {status.text}
          </span>
        )}
      </span>
      <span className="datei-meta">
        <span>{groesse(datei.groesse)}</span>
        <span>{datei.chdate ? datum(datei.chdate) : ""}</span>
      </span>
    </li>
  );
}

function Ordner({ ordner, offen }: { ordner: OrdnerInfo; offen: boolean }) {
  const anzahl = gesamt(ordner);
  return (
    <li className="ordner">
      <details open={offen}>
        <summary>
          <OrdnerSymbol />
          <span className="ordner-name">{ordner.name}</span>
          <span className="ordner-anzahl">{anzahl === 1 ? "1 Datei" : `${anzahl} Dateien`}</span>
        </summary>
        <ul className="baum">
          {ordner.unterordner.map((u) => (
            <Ordner key={u.id} ordner={u} offen={offen} />
          ))}
          {ordner.dateien.map((d) => (
            <DateiZeile key={d.id} datei={d} />
          ))}
        </ul>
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
    <div className="dateibaum">
      <div className="baum-werkzeuge">
        <input
          type="search"
          className="filterfeld"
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
          <p className="baum-zaehler klein nebentext">
            {daten.anzahl === 1 ? "1 Datei" : `${daten.anzahl} Dateien`}
            {suche && ` mit „${suche}“ im Namen`}
          </p>
          {daten.anzahl === 0 ? (
            <p className="leer">{suche ? "Keine Datei mit diesem Namen" : "Keine Dateien"}</p>
          ) : (
            <ul className="baum wurzel">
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
