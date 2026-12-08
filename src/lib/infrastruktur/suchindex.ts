/**
 * Volltextsuche mit SQLite FTS5 und BM25-Rangfolge (ADR-06, Adapter für ISearchIndex).
 * Tabellen: `abschnitt` und `abschnitt_fts`.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { QuellenTyp, tokensSchaetzen } from "../domaene/modelle";
import type { Abschnitt, Treffer } from "../domaene/modelle";
import type { ISearchIndex } from "../domaene/schnittstellen";
import { ausText } from "./datenbank";
import type { Datenbank } from "./datenbank";

/** Häufige Wörter tragen zur Suche nichts bei und würden BM25 verwässern. */
export const STOPPWOERTER = new Set(
  (
    "aber alle also auch auf aus bei bin bis bitte das dass dem den der des die dies im in es er an am um ob so da " +
    "wenn dann denn diese dieser doch ein eine einem einen einer eines für gibt habe hat ich ihr ist kann kannst mal " +
    "man mir mich mit noch nur oder sich sie sind soll und uns von vom war was welche welcher welches wie wir wird wo " +
    "zu zum zur über the and what kam kommt vor wurde wurden steht stehen etwas gab hatte nach wann warum wer wieso " +
    "muss müssen sollen einmal dazu darin davon"
  ).split(" "),
);

const ENDUNGEN = ["en", "er", "es", "e", "n", "s"];

/** Kappt eine deutsche Flexionsendung, damit „Normalformen“ auch „Normalform“ findet. */
export function stamm(wort: string): string {
  if (wort.length >= 6) {
    for (const e of ENDUNGEN) if (wort.endsWith(e)) return wort.slice(0, -e.length);
  }
  return wort;
}

/**
 * Macht aus der Eingabe eine FTS5-Anfrage, verknüpft mit OR.
 * Ab 4 Zeichen mit Präfixsuche auf den Wortstamm, kürzere Wörter wie „3nf“ nur exakt.
 * Liefert null, wenn nichts Suchbares übrig bleibt.
 */
export function suchanfrage(eingabe: string): string | null {
  const woerter: string[] = [];
  for (const roh of eingabe.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? []) {
    if (STOPPWOERTER.has(roh) || roh.length < 2) continue;
    const wort = stamm(roh);
    if (!woerter.includes(wort)) woerter.push(wort);
  }
  if (woerter.length === 0) return null;
  return woerter.map((w) => (w.length >= 4 ? `"${w}"*` : `"${w}"`)).join(" OR ");
}

const SPALTE: Record<QuellenTyp, string> = {
  [QuellenTyp.DATEI]: "datei_id",
  [QuellenTyp.ANKUENDIGUNG]: "ankuendigung_id",
  [QuellenTyp.NACHRICHT]: "nachricht_id",
};

type TrefferZeile = {
  id: number;
  inhalt: string;
  seite: number | null;
  modul_id: string | null;
  modul_name: string | null;
  datei_id: string | null;
  datei_name: string | null;
  ankuendigung_id: string | null;
  ank_titel: string | null;
  veroeffentlicht: string | null;
  nachricht_id: string | null;
  betreff: string | null;
  gesendet: string | null;
};

/** Adapter für `ISearchIndex`: Volltextsuche mit SQLite FTS5 (ADR-06). */
export class Fts5Suchindex implements ISearchIndex {
  constructor(private readonly db: Datenbank) {}

  dateiIndizieren(dateiId: string, modulId: string, abschnitte: Abschnitt[]): void {
    this.db.transaktion(() => {
      this.db.ausfuehren("DELETE FROM abschnitt WHERE datei_id = ?", dateiId);
      for (const a of abschnitte) {
        this.db.ausfuehren(
          "INSERT INTO abschnitt (modul_id, datei_id, seite, tokens, inhalt) VALUES (?, ?, ?, ?, ?)",
          modulId,
          dateiId,
          a.seite,
          Math.min(400, tokensSchaetzen(a.inhalt)),
          a.inhalt,
        );
      }
    });
  }

  /** Ankündigungen und Nachrichten; eine Nachricht bekommt ihre Abschnitte je Modul. */
  textIndizieren(typ: QuellenTyp, objektId: string, modulIds: (string | null)[], abschnitte: Abschnitt[]): void {
    const spalte = SPALTE[typ];
    this.db.transaktion(() => {
      this.db.ausfuehren(`DELETE FROM abschnitt WHERE ${spalte} = ?`, objektId);
      for (const modulId of modulIds.length ? modulIds : [null]) {
        for (const a of abschnitte) {
          this.db.ausfuehren(
            `INSERT INTO abschnitt (modul_id, ${spalte}, tokens, inhalt) VALUES (?, ?, ?, ?)`,
            modulId,
            objektId,
            Math.min(400, tokensSchaetzen(a.inhalt)),
            a.inhalt,
          );
        }
      }
    });
  }

  entfernen(typ: QuellenTyp, objektId: string): void {
    this.db.ausfuehren(`DELETE FROM abschnitt WHERE ${SPALTE[typ]} = ?`, objektId);
  }

  /** Beste Abschnitte nach BM25, der beste zuerst. Ohne `modulId` über alle Module (US-09 AK7). */
  suchen(eingabe: string, modulId: string | null, anzahl: number): Treffer[] {
    const anfrage = suchanfrage(eingabe);
    if (anfrage === null) return [];
    const zeilen = this.db.alle<TrefferZeile>(
      `SELECT a.id, a.inhalt, a.seite, a.modul_id, m.name AS modul_name,
              a.datei_id, d.name AS datei_name,
              a.ankuendigung_id, an.titel AS ank_titel, an.veroeffentlicht,
              a.nachricht_id, n.betreff, n.gesendet
       FROM abschnitt_fts f
       JOIN abschnitt a ON a.id = f.rowid
       LEFT JOIN modul m ON m.id = a.modul_id
       LEFT JOIN datei d ON d.id = a.datei_id
       LEFT JOIN ankuendigung an ON an.id = a.ankuendigung_id
       LEFT JOIN nachricht n ON n.id = a.nachricht_id
       WHERE abschnitt_fts MATCH @anfrage
         AND (@modul IS NULL OR a.modul_id = @modul)
         AND (d.id IS NULL OR d.status NOT IN ('ENTFERNT', 'NICHT_LESBAR'))
       ORDER BY bm25(abschnitt_fts)
       LIMIT @anzahl`,
      { anfrage, modul: modulId, anzahl },
    );
    return zeilen.map(zuTreffer);
  }
}

function zuTreffer(z: TrefferZeile): Treffer {
  const basis = { inhalt: z.inhalt, seite: z.seite, modulId: z.modul_id, modulName: z.modul_name };
  if (z.datei_id) {
    return { ...basis, quelleTyp: QuellenTyp.DATEI, quelleId: z.datei_id, titel: z.datei_name ?? "Datei", datum: null };
  }
  if (z.ankuendigung_id) {
    return {
      ...basis,
      quelleTyp: QuellenTyp.ANKUENDIGUNG,
      quelleId: z.ankuendigung_id,
      titel: z.ank_titel ?? "Ankündigung",
      datum: ausText(z.veroeffentlicht),
    };
  }
  return {
    ...basis,
    quelleTyp: QuellenTyp.NACHRICHT,
    quelleId: z.nachricht_id ?? "",
    titel: z.betreff ?? "(ohne Betreff)",
    datum: ausText(z.gesendet),
  };
}
