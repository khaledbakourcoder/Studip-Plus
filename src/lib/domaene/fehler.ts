/**
 * Fachliche Fehler, die über Schichtgrenzen gehen. Sie liegen in der Domäne, damit die
 * Anwendungsschicht sie erkennt, ohne die Infrastruktur zu kennen.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

/** Stud.IP lehnt Benutzername oder Passwort ab (HTTP 401, US-01 AK2). */
export class AnmeldungFehlgeschlagen extends Error {
  constructor() {
    super("Benutzername oder Passwort falsch");
    this.name = "AnmeldungFehlgeschlagen";
  }
}

/** Keine Verbindung zu Stud.IP (US-01 AK3). */
export class StudIPNichtErreichbar extends Error {
  constructor(grund?: string) {
    super(grund ? `Stud.IP nicht erreichbar (${grund})` : "Stud.IP nicht erreichbar");
    this.name = "StudIPNichtErreichbar";
  }
}

/** Stud.IP antwortet mit einem HTTP-Fehler, z. B. 403 bei abgeschalteten Bereichen. */
export class StudIPFehler extends Error {
  constructor(
    readonly status: number,
    pfad: string,
  ) {
    super(`HTTP ${status} bei ${pfad}`);
    this.name = "StudIPFehler";
  }
}

/** Ein zweiter Sync wurde gestartet, während der erste noch läuft. */
export class SyncLaeuftBereits extends Error {
  constructor() {
    super("Der Sync läuft bereits.");
    this.name = "SyncLaeuftBereits";
  }
}

/** Eingaben verletzen eine Fachregel; `felder` nennt die betroffenen Felder (US-14 AK3, AK4). */
export class EingabeUngueltig extends Error {
  constructor(readonly felder: Record<string, string>) {
    super(Object.values(felder).join(", "));
    this.name = "EingabeUngueltig";
  }
}

/** Das gesuchte Objekt gibt es nicht (z. B. Modul, Datei oder Frist). */
export class NichtGefunden extends Error {
  constructor(was: string) {
    super(`${was} nicht gefunden`);
    this.name = "NichtGefunden";
  }
}

/** Die Aktion ist für dieses Objekt nicht erlaubt (z. B. Stud.IP-Frist löschen, US-14 AK6). */
export class NichtErlaubt extends Error {
  constructor(grund: string) {
    super(grund);
    this.name = "NichtErlaubt";
  }
}
