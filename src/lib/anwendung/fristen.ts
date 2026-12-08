/**
 * FristenService: Fristen-Tracker (EP-08, US-12, US-14).
 *
 * Zeigt anstehende Fristen aus Stud.IP und selbst eingetragene Fristen gemeinsam an.
 * Eigene Fristen liegen nur lokal und werden nie an Stud.IP übertragen (US-14 AK7).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { randomUUID } from "node:crypto";
import { EingabeUngueltig, NichtErlaubt, NichtGefunden } from "../domaene/fehler";
import { FristHerkunft, fristPruefen, istAenderbar, istAnstehend, istWiederherstellbar, nachFaelligkeit, verbleibendeTage } from "../domaene/fristen";
import type { Frist, FristEingabe } from "../domaene/fristen";
import type { IRepository } from "../domaene/schnittstellen";
import type { Uhr } from "./sync";

/** Frist mit Modulnamen und verbleibenden Tagen für die Anzeige (US-12 AK1, AK2). */
export interface FristMitModul extends Frist {
  modulName: string;
  verbleibendeTage: number;
}

/** Anwendungsfälle Frist eintragen und Fristen verfolgen (UC-04, UC-05, US-12, US-14). */
export class FristenService {
  constructor(
    private readonly repo: IRepository,
    private readonly uhr: Uhr = () => new Date(),
  ) {}

  /** Anstehende Fristen, aufsteigend nach Fälligkeit; ohne `modulId` aller Module (US-12 AK2, AK3, AK5, AK6). */
  anstehende(modulId: string | null = null): FristMitModul[] {
    const jetzt = this.uhr();
    return this.mitModul(this.repo.fristen(modulId).filter((f) => istAnstehend(f, jetzt)));
  }

  /** Sortiert nach Fälligkeit und ergänzt Modulname und verbleibende Tage. */
  private mitModul(fristen: Frist[]): FristMitModul[] {
    const jetzt = this.uhr();
    const namen = new Map(this.repo.module().map((m) => [m.id, m.name]));
    return [...fristen]
      .sort(nachFaelligkeit)
      .map((f) => ({ ...f, modulName: namen.get(f.modulId) ?? "", verbleibendeTage: verbleibendeTage(f.faellig, jetzt) }));
  }

  /** Abgehakte, noch nicht abgelaufene Fristen, aufsteigend nach Fälligkeit; zum Wiederherstellen (US-12 AK8). */
  erledigte(modulId: string | null = null): FristMitModul[] {
    return this.mitModul(this.repo.fristen(modulId).filter((f) => istWiederherstellbar(f, this.uhr())));
  }

  /** Verbleibende Tage bis zur nächsten Frist je Modul, für die Navigation (US-12 AK1). */
  naechsteJeModul(): Map<string, number> {
    const ergebnis = new Map<string, number>();
    for (const f of this.anstehende()) if (!ergebnis.has(f.modulId)) ergebnis.set(f.modulId, f.verbleibendeTage);
    return ergebnis;
  }

  /** Neue eigene Frist (US-14 AK1–AK4). Wirft `EingabeUngueltig` mit den betroffenen Feldern. */
  eintragen(eingabe: FristEingabe): Frist {
    const geprueft = this.pruefen(eingabe);
    const frist: Frist = {
      id: `eigen-${randomUUID()}`,
      modulId: eingabe.modulId,
      titel: eingabe.titel.trim(),
      faellig: geprueft.faellig,
      mitUhrzeit: geprueft.mitUhrzeit,
      herkunft: FristHerkunft.EIGEN,
      erledigtAm: null,
    };
    this.repo.fristSpeichern(frist);
    return frist;
  }

  /** Titel, Modul, Datum und Uhrzeit einer eigenen Frist ändern (US-14 AK5, AK6). */
  aendern(fristId: string, eingabe: FristEingabe): Frist {
    const alt = this.aenderbare(fristId);
    const geprueft = this.pruefen(eingabe);
    const frist: Frist = { ...alt, modulId: eingabe.modulId, titel: eingabe.titel.trim(), faellig: geprueft.faellig, mitUhrzeit: geprueft.mitUhrzeit };
    this.repo.fristSpeichern(frist);
    return frist;
  }

  /** Eigene Frist löschen; Fristen aus Stud.IP lassen sich nicht löschen (US-14 AK5, AK6). */
  loeschen(fristId: string): void {
    this.aenderbare(fristId);
    this.repo.fristLoeschen(fristId);
  }

  /** Frist als erledigt abhaken; gilt für beide Herkünfte (US-12 AK5, US-14 AK6). */
  abhaken(fristId: string, erledigt = true): Frist {
    const frist = this.repo.frist(fristId);
    if (!frist) throw new NichtGefunden("Frist");
    const neu = { ...frist, erledigtAm: erledigt ? this.uhr() : null };
    this.repo.fristSpeichern(neu);
    return neu;
  }

  private aenderbare(fristId: string): Frist {
    const frist = this.repo.frist(fristId);
    if (!frist) throw new NichtGefunden("Frist");
    if (!istAenderbar(frist)) throw new NichtErlaubt("Fristen aus Stud.IP lassen sich nur abhaken.");
    return frist;
  }

  private pruefen(eingabe: FristEingabe): { faellig: Date; mitUhrzeit: boolean } {
    const ergebnis = fristPruefen(eingabe, this.uhr());
    if (eingabe.modulId && !this.repo.modul(eingabe.modulId)) ergebnis.fehler.modulId = "Unbekanntes Modul";
    if (Object.keys(ergebnis.fehler).length || !ergebnis.faellig) throw new EingabeUngueltig(ergebnis.fehler as Record<string, string>);
    return { faellig: ergebnis.faellig, mitUhrzeit: ergebnis.mitUhrzeit };
  }
}
