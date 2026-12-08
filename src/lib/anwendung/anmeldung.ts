/**
 * AnmeldeService: Anmelden und Zugangsdaten sichern (US-01, US-02, NFR-01).
 *
 * Das Passwort geht nur an Stud.IP und in den Schlüsselbund. In der Datenbank stehen nur
 * Benutzername und Anzeigename, keine Geheimnisse.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import type { Person } from "../domaene/modelle";
import type { ICredentials, IRepository, IStudIP, StudIPFabrik } from "../domaene/schnittstellen";

/** Ob jemand angemeldet ist und unter welchem Namen (US-02 AK3). */
export interface AnmeldeStatus {
  angemeldet: boolean;
  name: string | null;
}

/** Anwendungsfall Anmelden und Abmelden (UC-01, UC-09): prüft die Zugangsdaten bei Stud.IP und legt sie im Schlüsselbund ab (US-01 bis US-03, NFR-01). */
export class AnmeldeService {
  constructor(
    private readonly fabrik: StudIPFabrik,
    private readonly credentials: ICredentials,
    private readonly repo: IRepository,
  ) {}

  /**
   * Prüft die Zugangsdaten bei Stud.IP und speichert sie erst danach (US-01 AK2, AK3).
   * Wirft `AnmeldungFehlgeschlagen` oder `StudIPNichtErreichbar`; dann ist nichts gespeichert.
   */
  async anmelden(benutzer: string, passwort: string): Promise<Person> {
    const person = await this.fabrik(benutzer, passwort).nutzer();
    this.credentials.speichern(benutzer, passwort);
    this.repo.einstellungSchreiben("benutzer", benutzer);
    this.repo.einstellungSchreiben("nutzer_name", person.name ?? benutzer);
    return person;
  }

  /** Client mit gespeicherten Zugangsdaten, ohne erneute Eingabe (US-02 AK3). */
  client(): IStudIP | null {
    const benutzer = this.repo.einstellungLesen("benutzer");
    if (!benutzer) return null;
    const passwort = this.credentials.lesen(benutzer);
    return passwort ? this.fabrik(benutzer, passwort) : null;
  }

  status(): AnmeldeStatus {
    const benutzer = this.repo.einstellungLesen("benutzer");
    const angemeldet = Boolean(benutzer && this.credentials.lesen(benutzer));
    return { angemeldet, name: angemeldet ? this.repo.einstellungLesen("nutzer_name") : null };
  }

  /** Entfernt die Zugangsdaten aus dem Schlüsselbund; lokale Materialien bleiben (US-03). */
  abmelden(): void {
    const benutzer = this.repo.einstellungLesen("benutzer");
    if (benutzer) this.credentials.loeschen(benutzer);
    this.repo.einstellungLoeschen("benutzer");
    this.repo.einstellungLoeschen("nutzer_name");
  }
}
