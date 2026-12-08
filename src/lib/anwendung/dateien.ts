/**
 * DateienService: Dateien eines Moduls als Ordnerbaum anzeigen, suchen und öffnen (US-17).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { NichtGefunden } from "../domaene/fehler";
import { DateiStatus, istNeuOderGeaendert } from "../domaene/modelle";
import type { Datei } from "../domaene/modelle";
import type { DateiMitOrt, IFileStore, IRepository } from "../domaene/schnittstellen";

/** Status einer Datei in Worten der Oberfläche (US-17 AK2). */
export function textstatus(datei: Datei): string {
  switch (datei.status) {
    case DateiStatus.UEBERSPRUNGEN:
      return `nicht übernommen: ${datei.grund}`;
    case DateiStatus.NICHT_LESBAR:
      return "nicht lesbar (kein Text)";
    case DateiStatus.NEU:
      return "neu · als Text aufbereitet";
    case DateiStatus.GEAENDERT:
      return "geändert · als Text aufbereitet";
    default:
      return "als Text aufbereitet";
  }
}

/** Knoten des Ordnerbaums eines Moduls mit Dateien und Unterordnern (US-17). */
export interface OrdnerKnoten {
  id: string;
  name: string;
  /** Dateien direkt in diesem Ordner (US-17 AK1) */
  anzahl: number;
  dateien: DateiMitOrt[];
  unterordner: OrdnerKnoten[];
}

/** Anwendungsfall Dateien durchsuchen und öffnen (UC-08, US-17). */
export class DateienService {
  constructor(
    private readonly repo: IRepository,
    private readonly ablage: IFileStore,
  ) {}

  /** Dateien eines Moduls, neueste zuerst; Namenssuche ohne Groß- und Kleinschreibung (US-17 AK3). */
  dateien(modulId: string, suche = "", nurNeue = false): DateiMitOrt[] {
    const begriff = suche.trim().toLocaleLowerCase("de");
    return this.repo
      .dateienDesModuls(modulId)
      .filter((e) => !begriff || e.datei.name.toLocaleLowerCase("de").includes(begriff))
      .filter((e) => !nurNeue || istNeuOderGeaendert(e.datei));
  }

  /**
   * Ordnerbaum wie in Stud.IP (US-17 AK1). Mit Suchbegriff bleiben nur Dateien, deren Name ihn
   * enthält, zusammen mit ihren Ordnern (US-17 AK3). Leere Ordner fallen bei einer Suche weg.
   */
  baum(modulId: string, suche = ""): OrdnerKnoten[] {
    const dateien = this.dateien(modulId, suche);
    const knoten = new Map<string, OrdnerKnoten>();
    // deutsche Sortierung: „Übungen“ steht bei U, nicht hinter Z
    const ordner = this.repo.ordnerDesModuls(modulId).sort((a, b) => a.name.localeCompare(b.name, "de"));
    for (const o of ordner) knoten.set(o.id, { id: o.id, name: o.name, anzahl: 0, dateien: [], unterordner: [] });
    for (const e of dateien) {
      const k = knoten.get(e.ordnerId);
      if (k) {
        k.dateien.push(e);
        k.anzahl += 1;
      }
    }
    const wurzeln: OrdnerKnoten[] = [];
    for (const o of ordner) {
      const k = knoten.get(o.id)!;
      const eltern = o.elternId ? knoten.get(o.elternId) : undefined;
      if (eltern) eltern.unterordner.push(k);
      else wurzeln.push(k);
    }
    const hatInhalt = (k: OrdnerKnoten): boolean => k.dateien.length > 0 || k.unterordner.some(hatInhalt);
    const beschneiden = (liste: OrdnerKnoten[]): OrdnerKnoten[] =>
      liste.filter(hatInhalt).map((k) => ({ ...k, unterordner: beschneiden(k.unterordner) }));
    return suche.trim() ? beschneiden(wurzeln) : wurzeln;
  }

  /** Dateinamen über alle Module, z. B. für das Suchfeld unter „Mein Tag“ (US-09 AK7). */
  suchen(suche: string, grenze = 8): DateiMitOrt[] {
    const woerter = suche.trim().toLocaleLowerCase("de").split(/\s+/).filter(Boolean);
    if (woerter.join("").length < 2) return [];
    return this.repo
      .alleDateien()
      .filter((e) => woerter.every((w) => e.datei.name.toLocaleLowerCase("de").includes(w)))
      .slice(0, grenze);
  }

  /** Pfad der lokalen Kopie; wirft `NichtGefunden`, wenn es keine gibt. */
  lokalerPfad(dateiId: string): string {
    const datei = this.repo.datei(dateiId);
    if (!datei?.lokalerPfad || !this.ablage.existiert(datei.lokalerPfad)) throw new NichtGefunden("Lokale Kopie");
    return datei.lokalerPfad;
  }

  /** Öffnet die lokale Kopie mit dem Standardprogramm (US-17 AK4). */
  oeffnen(dateiId: string): void {
    this.ablage.oeffnen(this.lokalerPfad(dateiId));
  }

  /** Öffnet den lokalen Ordner des Moduls im Dateimanager (US-17 AK5). */
  ordnerOeffnen(modulId: string): void {
    const modul = this.repo.modul(modulId);
    if (!modul) throw new NichtGefunden("Modul");
    const ordner = this.ablage.kursordner(modul.name);
    if (!this.ablage.existiert(ordner)) throw new NichtGefunden("Lokaler Ordner");
    this.ablage.oeffnen(ordner);
  }
}
