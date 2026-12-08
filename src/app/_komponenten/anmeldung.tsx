/**
 * Anmeldeformular mit Benutzername und Passwort; startet nach Erfolg den ersten Sync (US-01, US-02, NFR-07).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */
"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { ApiFehler, senden } from "./api";

/**
 * Anmeldung beim ersten Start (US-01, US-02). Danach startet der erste Sync von selbst:
 * App öffnen, Zugangsdaten eingeben, „Anmelden“ – drei Schritte (NFR-07).
 */
export function Anmeldung({ demo, angemeldet }: { demo: boolean; angemeldet: () => void }) {
  const [benutzer, setBenutzer] = useState("");
  const [passwort, setPasswort] = useState("");
  const [fehler, setFehler] = useState<string | null>(null);
  const [felder, setFelder] = useState<Record<string, string>>({});
  const [laeuft, setLaeuft] = useState(false);

  async function absenden(e: FormEvent) {
    e.preventDefault();
    setLaeuft(true);
    setFehler(null);
    setFelder({});
    try {
      await senden("/api/anmelden", { benutzer, passwort });
      angemeldet();
    } catch (f) {
      if (f instanceof ApiFehler) {
        setFelder(f.felder);
        if (f.status !== 422) setFehler(f.message);
      } else {
        setFehler("Stud.IP nicht erreichbar");
      }
    } finally {
      setLaeuft(false);
    }
  }

  return (
    <main className="anmeldung">
      <form className="karte" onSubmit={absenden} noValidate>
        <h1>studip-plus</h1>
        <p className="nebentext" style={{ margin: 0 }}>
          Melde dich mit deinem Stud.IP-Konto der HS Flensburg an. Danach lädt die App deine Kurse des aktuellen Semesters.
        </p>
        {demo && (
          <p className="klein demo-hinweis">
            Demo-Modus: erfundene Daten, Anmeldung mit <b>demo</b> / <b>demo</b>.
          </p>
        )}
        <div className={`feld ${felder.benutzer ? "fehlerhaft" : ""}`}>
          <label htmlFor="benutzer">Benutzername</label>
          <input id="benutzer" autoComplete="username" value={benutzer} onChange={(e) => setBenutzer(e.target.value)} autoFocus />
          {felder.benutzer && <span className="meldung">{felder.benutzer}</span>}
        </div>
        <div className={`feld ${felder.passwort ? "fehlerhaft" : ""}`}>
          <label htmlFor="passwort">Passwort</label>
          <input id="passwort" type="password" autoComplete="current-password" value={passwort} onChange={(e) => setPasswort(e.target.value)} />
          {felder.passwort && <span className="meldung">{felder.passwort}</span>}
        </div>
        {fehler && (
          <p role="alert" className="fehlertext" style={{ margin: 0 }}>
            {fehler}
          </p>
        )}
        <button className="knopf haupt" type="submit" disabled={laeuft}>
          {laeuft ? "Prüfe Zugangsdaten …" : "Anmelden"}
        </button>
        <p className="klein nebentext" style={{ margin: 0 }}>
          Das Passwort liegt danach nur im Schlüsselbund des Betriebssystems (unter Windows: Anmeldeinformationsverwaltung), nie in einer Datei.
        </p>
      </form>
    </main>
  );
}
