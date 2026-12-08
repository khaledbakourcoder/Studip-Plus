/**
 * AufbereitungService: Dateien und Texte in Abschnitte teilen und indizieren (US-07, ADR-06).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { DateiStatus, MAX_TOKENS_ABSCHNITT, QuellenTyp, ZEICHEN_PRO_TOKEN, tokensSchaetzen } from "../domaene/modelle";
import type { Abschnitt, Datei, Seite } from "../domaene/modelle";
import type { IConverter, IFileStore, IRepository, ISearchIndex } from "../domaene/schnittstellen";

/** Markdown mit Markierungen für Seiten- bzw. Foliengrenzen (US-07 AK2). */
export function seitenZuMarkdown(seiten: Seite[]): string {
  const teile: string[] = [];
  for (const s of seiten) {
    if (s.nummer !== null) teile.push(`<!-- Seite ${s.nummer} -->`);
    teile.push(s.text.trim());
  }
  return teile.join("\n\n").trim() + "\n";
}

/** Teilt einen zu langen Absatz an Satzgrenzen, notfalls hart nach Zeichen. */
function zerteilen(text: string, maxTokens: number): string[] {
  if (tokensSchaetzen(text) <= maxTokens) return [text];
  const maxZeichen = maxTokens * ZEICHEN_PRO_TOKEN;
  const stuecke: string[] = [];
  let puffer = "";
  for (let satz of text.split(/(?<=[.!?])\s+/)) {
    while (tokensSchaetzen(satz) > maxTokens) {
      if (puffer) {
        stuecke.push(puffer);
        puffer = "";
      }
      stuecke.push(satz.slice(0, maxZeichen));
      satz = satz.slice(maxZeichen);
    }
    const kandidat = `${puffer} ${satz}`.trim();
    if (tokensSchaetzen(kandidat) <= maxTokens) {
      puffer = kandidat;
    } else {
      stuecke.push(puffer);
      puffer = satz;
    }
  }
  if (puffer) stuecke.push(puffer);
  return stuecke.filter((s) => s.trim());
}

/** Ein Abschnitt je Seite oder Folie; zu lange Seiten werden an Absätzen weiter geteilt (ADR-06, Regel 2). */
export function abschnitteBilden(seiten: Seite[], maxTokens = MAX_TOKENS_ABSCHNITT): Abschnitt[] {
  const ergebnis: Abschnitt[] = [];
  for (const { nummer, text } of seiten) {
    let puffer = "";
    for (const absatz of text.split(/\n\s*\n/).map((a) => a.trim())) {
      if (!absatz) continue;
      for (const stueck of zerteilen(absatz, maxTokens)) {
        const kandidat = puffer ? `${puffer}\n\n${stueck}` : stueck;
        if (tokensSchaetzen(kandidat) <= maxTokens) {
          puffer = kandidat;
        } else {
          ergebnis.push({ inhalt: puffer, seite: nummer });
          puffer = stueck;
        }
      }
    }
    if (puffer) ergebnis.push({ inhalt: puffer, seite: nummer });
  }
  return ergebnis;
}

/** Wandelt Dateien und Texte in Abschnitte um und legt sie im Suchindex ab (US-07, EP-03). */
export class AufbereitungService {
  constructor(
    private readonly converter: IConverter,
    private readonly index: ISearchIndex,
    private readonly ablage: IFileStore,
    private readonly repo: IRepository,
  ) {}

  /** Wandelt eine geladene Datei in Markdown um und indiziert sie (US-07 AK1, AK2, AK4). */
  async aufbereiten(datei: Datei, modulId: string): Promise<DateiStatus> {
    const pfad = datei.lokalerPfad ?? "";
    let seiten: Seite[];
    try {
      seiten = await this.converter.zuSeiten(pfad);
    } catch {
      seiten = []; // beschädigte Datei: die übrigen laufen weiter (US-07 AK4)
    }
    if (!seiten.some((s) => s.text.trim())) {
      this.repo.dateiStatusSetzen(datei.id, DateiStatus.NICHT_LESBAR, "kein auslesbarer Text, z. B. ein Scan");
      this.index.entfernen(QuellenTyp.DATEI, datei.id);
      return DateiStatus.NICHT_LESBAR;
    }
    const markdown = this.ablage.markdownSpeichern(pfad, seitenZuMarkdown(seiten));
    this.repo.markdownPfadSetzen(datei.id, markdown);
    if (datei.status === DateiStatus.NICHT_LESBAR) {
      datei.status = DateiStatus.AKTUELL;
      datei.grund = null;
      this.repo.dateiStatusSetzen(datei.id, DateiStatus.AKTUELL);
    }
    if (datei.inhaltHash && this.repo.gleicherInhaltIndiziert(datei.inhaltHash, modulId, datei.id)) {
      this.index.entfernen(QuellenTyp.DATEI, datei.id); // ADR-06, Regel 6
      return datei.status;
    }
    this.index.dateiIndizieren(datei.id, modulId, abschnitteBilden(seiten));
    return datei.status;
  }

  /** Ankündigungen und Nachrichten für die Inhaltssuche indizieren (US-09 AK2, US-16 AK6). */
  textAufbereiten(typ: QuellenTyp, objektId: string, modulIds: (string | null)[], titel: string, text: string): void {
    const abschnitte = abschnitteBilden([{ nummer: null, text: `${titel}\n\n${text}`.trim() }]);
    this.index.textIndizieren(typ, objektId, modulIds, abschnitte);
  }

  entfernen(dateiId: string): void {
    this.index.entfernen(QuellenTyp.DATEI, dateiId);
  }
}
