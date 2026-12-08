/**
 * Spalten der Zeitleiste (US-13, BUG-09): Termine, die sich zeitlich überschneiden,
 * stehen nebeneinander statt übereinander. Reine Funktion ohne React, damit sie testbar ist.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

/** Was die Spaltenberechnung von einem Termin braucht. */
export interface ZeitraumMitId {
  id: string;
  beginn: string;
  ende: string | null;
}

/** Lage eines Termins: seine Spalte (ab 0) und die Zahl der Spalten seiner Gruppe. */
export interface Lage {
  spalte: number;
  anzahl: number;
}

/** Stunde des Tages als Dezimalzahl in Ortszeit, z. B. 08:30 → 8,5. */
export function stunden(iso: string): number {
  const d = new Date(iso);
  return d.getHours() + d.getMinutes() / 60;
}

/** Ende eines Termins in Stunden; ohne Ende gilt eine Stunde nach Beginn. */
export function endeVon(t: ZeitraumMitId): number {
  return t.ende ? stunden(t.ende) : stunden(t.beginn) + 1;
}

/**
 * Verteilt Termine auf Spalten. Eine Gruppe sind Termine, die über Überschneidungen
 * zusammenhängen; jeder Termin nimmt die erste freie Spalte seiner Gruppe.
 * Termine, die genau enden, wenn ein anderer beginnt, überschneiden sich nicht.
 */
export function spalten(termine: ZeitraumMitId[]): Map<string, Lage> {
  const ergebnis = new Map<string, Lage>();
  const sortiert = [...termine].sort((a, b) => stunden(a.beginn) - stunden(b.beginn));
  let gruppe: { id: string; spalte: number }[] = [];
  let spaltenEnde: number[] = [];
  const abschliessen = () => {
    gruppe.forEach((g) => ergebnis.set(g.id, { spalte: g.spalte, anzahl: spaltenEnde.length }));
    gruppe = [];
    spaltenEnde = [];
  };
  for (const t of sortiert) {
    const beginn = stunden(t.beginn);
    if (gruppe.length && spaltenEnde.every((e) => e <= beginn)) abschliessen();
    let spalte = spaltenEnde.findIndex((e) => e <= beginn);
    if (spalte === -1) spalte = spaltenEnde.length;
    spaltenEnde[spalte] = endeVon(t);
    gruppe.push({ id: t.id, spalte });
  }
  abschliessen();
  return ergebnis;
}
