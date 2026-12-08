/**
 * UebersichtService: Daten für das Dashboard „Mein Tag“ und die Navigation
 * (US-11 AK1, US-12 AK1/AK3, US-13, US-16 AK4/AK7).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { istAbgabetermin } from "../domaene/fristen";
import { QuellenTyp } from "../domaene/modelle";
import type { Modul, Neuigkeit, Termin } from "../domaene/modelle";
import type { IRepository, ModulDetails, TerminMitModul } from "../domaene/schnittstellen";
import type { FristenService, FristMitModul } from "./fristen";
import type { NachrichtenService } from "./nachrichten";
import type { Uhr } from "./sync";

/** Zeile der Modulliste auf „Mein Tag“ mit Zählern und nächster Frist. */
export interface ModulZeile {
  modul: Modul;
  /** Ungelesene Einträge (US-11 AK1) */
  ungelesen: number;
  /** Ungelesene Nachrichten (US-16 AK4) */
  mails: number;
  /** Verbleibende Tage bis zur nächsten Frist, sonst null (US-12 AK1) */
  naechsteFristTage: number | null;
  naechsterTermin: Termin | null;
  details: ModulDetails;
}

/** Inhalt des Dashboards „Mein Tag“ (UC-06). */
export interface MeinTag {
  jetzt: Date;
  termine: TerminMitModul[];
  module: ModulZeile[];
  kennzahlen: { termine: number; dateien: number; ankuendigungen: number; nachrichten: number; fristen: number };
  neueste: Neuigkeit[];
  allgemein: Neuigkeit[];
  ungelesenAllgemein: number;
  fristen: FristMitModul[];
  semester: string | null;
  letzterSync: Date | null;
}

/** Anwendungsfall Tag überblicken (UC-06, US-13): stellt Termine, Module, Fristen und Neuigkeiten zusammen. */
export class UebersichtService {
  constructor(
    private readonly repo: IRepository,
    private readonly nachrichten: NachrichtenService,
    private readonly fristen: FristenService,
    private readonly uhr: Uhr = () => new Date(),
  ) {}

  letzterSync(): Date | null {
    return this.repo.letzterSync();
  }

  /** Beginn und Ende des heutigen Tages in Ortszeit. */
  heute(): { beginn: Date; ende: Date } {
    const jetzt = this.uhr();
    const beginn = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate());
    const ende = new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() + 1);
    return { beginn, ende };
  }

  /** Module mit Kurzinfos für Navigation und Übersicht. */
  module(): ModulZeile[] {
    const jetzt = this.uhr();
    const ungelesen = this.nachrichten.ungelesenJeModul();
    const mails = this.nachrichten.ungeleseneMailsJeModul();
    const fristen = this.fristen.naechsteJeModul();
    return this.repo.module().map((modul) => ({
      modul,
      ungelesen: ungelesen.get(modul.id) ?? 0,
      mails: mails.get(modul.id) ?? 0,
      naechsteFristTage: fristen.get(modul.id) ?? null,
      // Abgabetermine stehen bei den Fristen, nicht als nächste Veranstaltung
      naechsterTermin: this.repo.kommendeTermine(modul.id, jetzt, 10).find((t) => !istAbgabetermin(t)) ?? null,
      details: this.repo.modulDetails(modul.id),
    }));
  }

  meinTag(): MeinTag {
    const { beginn, ende } = this.heute();
    const alle = this.nachrichten.neuigkeiten();
    const ungelesen = alle.filter((e) => !e.gelesen);
    const modulZeilen = this.module();
    const termine = this.repo.termineZwischen(beginn, ende);
    const fristen = this.fristen.anstehende();
    return {
      jetzt: this.uhr(),
      termine,
      module: modulZeilen,
      kennzahlen: {
        termine: termine.filter((t) => !t.termin.faelltAus).length,
        dateien: ungelesen.filter((e) => e.typ === QuellenTyp.DATEI).length,
        ankuendigungen: ungelesen.filter((e) => e.typ === QuellenTyp.ANKUENDIGUNG).length,
        nachrichten: ungelesen.filter((e) => e.typ === QuellenTyp.NACHRICHT).length,
        fristen: fristen.length,
      },
      neueste: ungelesen.filter((e) => e.modulId !== null).slice(0, 5),
      allgemein: alle.filter((e) => e.typ === QuellenTyp.NACHRICHT && e.modulId === null).slice(0, 6),
      ungelesenAllgemein: ungelesen.filter((e) => e.modulId === null).length,
      fristen,
      semester: modulZeilen.find((z) => z.details.semester)?.details.semester ?? null,
      letzterSync: this.repo.letzterSync(),
    };
  }
}
