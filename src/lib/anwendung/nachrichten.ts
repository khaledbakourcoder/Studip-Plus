/**
 * NachrichtenService: Neuigkeiten, Nachrichten beim Modul und Lesestatus (US-11, US-16).
 * „Gelesen“ gilt nur in der App; an Stud.IP ändert sich nichts.
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { QuellenTyp } from "../domaene/modelle";
import type { Neuigkeit } from "../domaene/modelle";
import type { IRepository } from "../domaene/schnittstellen";
import type { Uhr } from "./sync";

/** Filter der Neuigkeiten nach Modul, Art und Lesestatus (US-11 AK4). */
export interface NeuigkeitenFilter {
  modulId?: string | null;
  typ?: QuellenTyp | null;
  nurUngelesen?: boolean;
  /** Nur Nachrichten ohne Modul (US-16 AK7). */
  nurAllgemein?: boolean;
}

/** Anwendungsfall Neuigkeiten lesen (UC-07, US-11, US-16): Liste und Lesestatus. */
export class NachrichtenService {
  constructor(
    private readonly repo: IRepository,
    private readonly uhr: Uhr = () => new Date(),
  ) {}

  /** Einträge nach Filter, neueste zuerst. */
  neuigkeiten(filter: NeuigkeitenFilter = {}): Neuigkeit[] {
    let eintraege = this.repo.neuigkeiten(filter.nurAllgemein ? null : (filter.modulId ?? null));
    if (filter.nurAllgemein) eintraege = eintraege.filter((e) => e.modulId === null);
    if (filter.typ) eintraege = eintraege.filter((e) => e.typ === filter.typ);
    if (filter.nurUngelesen) eintraege = eintraege.filter((e) => !e.gelesen);
    return eintraege;
  }

  /** Nachrichten der Lehrenden eines Moduls, neueste zuerst (US-16 AK2, AK3). */
  nachrichtenDesModuls(modulId: string): Neuigkeit[] {
    return this.neuigkeiten({ modulId, typ: QuellenTyp.NACHRICHT });
  }

  allgemeineNachrichten(): Neuigkeit[] {
    return this.neuigkeiten({ typ: QuellenTyp.NACHRICHT, nurAllgemein: true });
  }

  alsGelesenMarkieren(typ: QuellenTyp, objektId: string): boolean {
    return this.repo.alsGelesen(typ, objektId, this.uhr());
  }

  /** Markiert alle Einträge des Filters als gelesen (US-11 AK5). */
  alleAlsGelesenMarkieren(filter: NeuigkeitenFilter = {}): number {
    let anzahl = 0;
    for (const e of this.neuigkeiten({ ...filter, nurUngelesen: true })) {
      if (this.repo.alsGelesen(e.typ, e.id, this.uhr())) anzahl += 1;
    }
    return anzahl;
  }

  /** Ungelesene Einträge je Modul; der Schlüssel `null` steht für allgemeine Nachrichten (US-11 AK1, US-16 AK4). */
  ungelesenJeModul(): Map<string | null, number> {
    const ergebnis = new Map<string | null, number>();
    for (const m of this.repo.module()) {
      ergebnis.set(m.id, this.repo.neuigkeiten(m.id).filter((e) => !e.gelesen).length);
    }
    ergebnis.set(null, this.repo.neuigkeiten(null).filter((e) => e.modulId === null && !e.gelesen).length);
    return ergebnis;
  }

  /** Ungelesene Nachrichten je Modul (US-16 AK4, „1 MAIL“). */
  ungeleseneMailsJeModul(): Map<string, number> {
    const ergebnis = new Map<string, number>();
    for (const m of this.repo.module()) {
      ergebnis.set(m.id, this.repo.neuigkeiten(m.id).filter((e) => e.typ === QuellenTyp.NACHRICHT && !e.gelesen).length);
    }
    return ergebnis;
  }
}
