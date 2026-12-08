/**
 * InhaltsSucheService: Volltextsuche in Dateien, Ankündigungen und Nachrichten,
 * jeder Treffer mit Quelle (US-09, NFR-04, ADR-06).
 *
 * NFR-02: Dieses Modul nutzt nur den lokalen Suchindex. Es importiert weder den
 * Stud.IP-Client noch den Schlüsselbund noch den NachrichtenService; ein
 * Architekturtest prüft das.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import type { Treffer } from "../domaene/modelle";
import type { ISearchIndex } from "../domaene/schnittstellen";

/** US-09 AK2: höchstens so viele Treffer, der beste zuerst. */
export const MAX_TREFFER = 20;

/** Anwendungsfall Inhalte durchsuchen (UC-03, US-09). Kennt nur den Suchindex, keine Zugangsdaten und kein Stud.IP (NFR-02). */
export class InhaltsSucheService {
  constructor(private readonly index: ISearchIndex) {}

  /** Beste Abschnitte zur Anfrage. Ohne `modulId` über alle Module (US-09 AK2, AK7). */
  suchen(anfrage: string, modulId: string | null = null, anzahl = MAX_TREFFER): Treffer[] {
    const text = anfrage.trim();
    if (!text) return [];
    return this.index.suchen(text, modulId, Math.min(anzahl, MAX_TREFFER));
  }
}
