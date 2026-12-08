/**
 * Rahmen der Oberfläche: Navigation, Sync-Anzeige und Statusabfrage (US-03, US-04, US-12 AK3).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AKTUALISIEREN, allesAktualisieren, holen, senden } from "./api";
import type { ModulKurz, Status } from "./api";
import { kuerzel, modulFarbe, relativ, tageKurz } from "./format";
import { Anmeldung } from "./anmeldung";

interface NavDaten {
  meinTag: { termine: number; allgemeineMails: number };
  neuigkeiten: number;
  fristen: number;
  module: (ModulKurz & { ungelesen: number; mails: number; naechsteFristTage: number | null })[];
}

const ModulKontext = createContext<ModulKurz[]>([]);

/** Liste der Module für Formulare (z. B. Modulauswahl beim Eintragen einer Frist). */
export function useModule(): ModulKurz[] {
  return useContext(ModulKontext);
}

/** Lädt Daten von der API neu, sobald irgendwo etwas geändert wurde. */
export function useApi<T>(pfad: string | null): { daten: T | null; fehler: string | null; neuLaden: () => void } {
  const [daten, setDaten] = useState<T | null>(null);
  const [fehler, setFehler] = useState<string | null>(null);
  const laden = useCallback(() => {
    if (!pfad) return;
    holen<T>(pfad)
      .then((d) => {
        setDaten(d);
        setFehler(null);
      })
      .catch((e: Error) => setFehler(e.message));
  }, [pfad]);
  useEffect(() => {
    laden();
    window.addEventListener(AKTUALISIEREN, laden);
    return () => window.removeEventListener(AKTUALISIEREN, laden);
  }, [laden]);
  return { daten, fehler, neuLaden: laden };
}

function Marke({ text, art = "", titel }: { text: string; art?: string; titel: string }) {
  return (
    <span className={`marke-klein ${art}`} title={titel}>
      {text}
    </span>
  );
}

const ICONS = {
  tag: "M12 3v2M12 19v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M3 12h2M19 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
  fristen: "M5 21V4M5 4h11l-2 4 2 4H5",
  neu: "M4 13h4l2 3h4l2-3h4M4 13l2.5-7h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z",
  dateien: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
};

/** Einfaches Strich-Symbol für die Navigation. */
function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg className="icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Text zum Sync-Fortschritt, wird per aria-live angesagt. */
function syncText(status: Status): string {
  const s = status.sync;
  if (s.laeuft) {
    if (s.phase === "kurs") return `Sync: ${s.kurs} (${s.kursNr}/${s.kurseGesamt}) · ${s.dateienGeladen} Dateien`;
    if (s.phase === "nachrichten") return "Sync: Nachrichten …";
    if (s.phase === "aufbereiten") return `Bereite Dateien auf (${s.kursNr}/${s.kurseGesamt}) …`;
    return "Sync startet …";
  }
  if (s.phase === "abgebrochen") return `Sync abgebrochen: ${s.fehler ?? "unbekannter Fehler"}`;
  if (status.letzterSync) return `Stand: ${relativ(status.letzterSync)}`;
  return "Noch kein Sync";
}

/** Rahmen der App: Anmeldung beim ersten Start, sonst Navigation und Inhalt. */
export function Rahmen({ children }: { children: ReactNode }) {
  const pfad = usePathname();
  const [status, setStatus] = useState<Status | null>(null);
  const [nav, setNav] = useState<NavDaten | null>(null);
  const liefVorher = useRef(false);

  const navLaden = useCallback(() => {
    holen<NavDaten>("/api/navigation").then(setNav).catch(() => undefined);
  }, []);

  const statusLaden = useCallback(() => {
    holen<Status>("/api/status")
      .then((s) => {
        setStatus(s);
        if (liefVorher.current && !s.sync.laeuft) allesAktualisieren(); // Sync fertig: alles neu laden
        liefVorher.current = s.sync.laeuft;
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    statusLaden();
    navLaden();
    window.addEventListener(AKTUALISIEREN, navLaden);
    return () => window.removeEventListener(AKTUALISIEREN, navLaden);
  }, [statusLaden, navLaden]);

  // Während des Syncs jede Sekunde nachfragen, sonst alle 30 Sekunden
  useEffect(() => {
    const laeuft = status?.sync.laeuft ?? false;
    const t = setInterval(statusLaden, laeuft ? 1000 : 30_000);
    if (laeuft) navLaden();
    return () => clearInterval(t);
  }, [status?.sync.laeuft, status?.sync.kursNr, statusLaden, navLaden]);

  if (!status) return <main className="anmeldung nebentext">studip-plus lädt …</main>;
  if (!status.angemeldet) {
    return (
      <Anmeldung
        demo={status.demo}
        angemeldet={() => {
          liefVorher.current = true;
          statusLaden();
          navLaden();
        }}
      />
    );
  }

  const sync = status.sync;
  const anteil = sync.laeuft && sync.kurseGesamt ? Math.round((sync.kursNr / sync.kurseGesamt) * 100) : 0;
  const aktiv = (ziel: string) => (pfad === ziel ? "nav-eintrag aktiv" : "nav-eintrag");

  return (
    <ModulKontext.Provider value={nav?.module ?? []}>
      <div className="rahmen">
        <aside className="navigation">
          <div className="marke">
            <span className="logo" aria-hidden="true">s+</span>
            studip-plus
            {status.demo && <span className="marke-klein signal">DEMO</span>}
          </div>
          <nav aria-label="Hauptnavigation">
            <Link className={aktiv("/")} href="/" aria-current={pfad === "/" ? "page" : undefined}>
              <Icon name="tag" />
              <span className="name">Mein Tag</span>
              <span className="marken">
                {nav && nav.meinTag.termine > 0 && <Marke text={`${nav.meinTag.termine} TERMINE`} titel="Veranstaltungen heute" />}
                {nav && nav.meinTag.allgemeineMails > 0 && <Marke text={`${nav.meinTag.allgemeineMails} MAIL`} titel="Ungelesene allgemeine Nachrichten" />}
              </span>
            </Link>
            <Link className={aktiv("/fristen")} href="/fristen">
              <Icon name="fristen" />
              <span className="name">Fristen</span>
              {nav && nav.fristen > 0 && <Marke text={String(nav.fristen)} art="grau" titel="Anstehende Fristen" />}
            </Link>
            <Link className={aktiv("/neuigkeiten")} href="/neuigkeiten">
              <Icon name="neu" />
              <span className="name">Neuigkeiten</span>
              {nav && nav.neuigkeiten > 0 && <Marke text={`${nav.neuigkeiten} NEU`} titel="Ungelesene Einträge" />}
            </Link>
            <Link className={aktiv("/dateien")} href="/dateien">
              <Icon name="dateien" />
              <span className="name">Dateien</span>
            </Link>
            <h2>Module</h2>
            {nav?.module.length === 0 && <p className="leer klein" style={{ padding: "0 10px" }}>Noch keine Module – Sync abwarten.</p>}
            {nav?.module.map((m) => (
              <Link key={m.id} className={aktiv(`/modul/${m.id}`)} href={`/modul/${m.id}`} title={m.name}>
                <span className="linie-schild" style={modulFarbe(m.name)} aria-hidden="true">{kuerzel(m.name)}</span>
                <span className="name zweizeilig">{m.name}</span>
                <span className="marken spalte">
                  {m.naechsteFristTage !== null && (
                    <Marke text={tageKurz(m.naechsteFristTage)} art={m.naechsteFristTage <= 4 ? "signal" : "grau"} titel="Tage bis zur nächsten Frist" />
                  )}
                  {m.mails > 0 && <Marke text={`${m.mails} MAIL`} titel="Ungelesene Nachrichten" />}
                  {m.ungelesen - m.mails > 0 && <Marke text={`${m.ungelesen - m.mails} NEU`} titel="Neue Dateien und Ankündigungen" />}
                </span>
              </Link>
            ))}
          </nav>
          <div className="nav-fuss">
            <div aria-live="polite" className={sync.phase === "abgebrochen" ? "fehlertext" : "nebentext"}>
              {syncText(status)}
            </div>
            {sync.laeuft && (
              <div className="fortschritt" role="progressbar" aria-valuenow={anteil} aria-valuemin={0} aria-valuemax={100}>
                <div style={{ width: `${Math.max(5, anteil)}%` }} />
              </div>
            )}
            <button
              className="knopf haupt"
              disabled={sync.laeuft}
              onClick={() => senden("/api/sync").then(statusLaden).catch(statusLaden)}
            >
              {sync.laeuft ? "Synchronisiert …" : "Jetzt synchronisieren"}
            </button>
            <div className="nebentext">
              {status.name}
              {" · "}
              <button
                className="knopf link klein"
                onClick={() => {
                  if (window.confirm("Abmelden? Das Passwort wird aus dem Schlüsselbund entfernt, die lokalen Dateien bleiben.")) {
                    senden("/api/abmelden").then(statusLaden);
                  }
                }}
              >
                Abmelden
              </button>
            </div>
          </div>
        </aside>
        <main className="inhalt">{children}</main>
      </div>
    </ModulKontext.Provider>
  );
}
