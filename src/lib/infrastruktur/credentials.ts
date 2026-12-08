/**
 * Zugangsdaten nur im Schlüsselbund des Betriebssystems (ADR-04, NFR-01).
 * Unter Windows ist das die Anmeldeinformationsverwaltung (US-02 AK1).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { createRequire } from "node:module";
import type { ICredentials } from "../domaene/schnittstellen";

export const DIENST = "studip-plus";

type KeyringEntry = {
  getPassword(): string | null | undefined;
  setPassword(passwort: string): void;
  deletePassword(): boolean;
};
type KeyringModul = { Entry: new (dienst: string, konto: string) => KeyringEntry };

/** Adapter für `@napi-rs/keyring`. Das native Modul wird erst bei Bedarf geladen. */
export class KeyringStore implements ICredentials {
  private modul: KeyringModul | null = null;

  constructor(private readonly dienst: string = DIENST) {}

  private eintrag(konto: string): KeyringEntry {
    if (!this.modul) this.modul = createRequire(import.meta.url)("@napi-rs/keyring") as KeyringModul;
    return new this.modul.Entry(this.dienst, konto);
  }

  lesen(konto: string): string | null {
    try {
      return this.eintrag(konto).getPassword() ?? null;
    } catch {
      return null; // kein Eintrag vorhanden
    }
  }

  speichern(konto: string, geheimnis: string): void {
    this.eintrag(konto).setPassword(geheimnis);
  }

  loeschen(konto: string): void {
    try {
      this.eintrag(konto).deletePassword();
    } catch {
      // schon gelöscht
    }
  }
}

/** Hält Zugangsdaten nur im Arbeitsspeicher, für Tests und den Demo-Modus. */
export class SpeicherCredentials implements ICredentials {
  private readonly daten = new Map<string, string>();

  lesen(konto: string): string | null {
    return this.daten.get(konto) ?? null;
  }

  speichern(konto: string, geheimnis: string): void {
    this.daten.set(konto, geheimnis);
  }

  loeschen(konto: string): void {
    this.daten.delete(konto);
  }
}
