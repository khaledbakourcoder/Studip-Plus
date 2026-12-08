/**
 * SyncService: Abgleich mit Stud.IP (EP-02, US-04, US-05, US-11, US-12, US-13, US-16).
 *
 * Lädt Kurse, Ordner, Dateien, Termine, Ankündigungen und Nachrichten des aktuellen
 * Semesters. Bricht der Sync ab, bleibt alles bisher Geladene gültig (NFR-06).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import { createHash } from "node:crypto";
import { StudIPFehler, SyncLaeuftBereits } from "../domaene/fehler";
import { fristAusTermin, istAbgabetermin } from "../domaene/fristen";
import {
  DateiStatus,
  QuellenTyp,
  aktuellesSemester,
  ausschlussgrund,
  dateiHatSichGeaendert,
  istAbgabeordner,
  kursLiegtIn,
  leeresSyncErgebnis,
  modulIdVon,
} from "../domaene/modelle";
import type { Datei, Kurs, Ordner, Person, Semester, SyncErgebnis } from "../domaene/modelle";
import type { IFileStore, IRepository, IStudIP } from "../domaene/schnittstellen";
import type { AufbereitungService } from "./aufbereitung";

/** Liefert die aktuelle Zeit; in Tests durch eine feste Uhr ersetzbar. */
export type Uhr = () => Date;

/** Erhöhen, wenn sich die Umwandlung ändert; der nächste Sync bereitet dann alle Dateien neu auf. */
export const AUFBEREITUNG_VERSION = "ts-1";

/** Pfad je Ordner ab dem Wurzelordner; null für Abgabeordner, nicht lesbare Ordner und ihre Unterordner (US-04 AK2). */
export function ordnerpfade(ordner: Ordner[]): Map<string, string[] | null> {
  const nachId = new Map(ordner.map((o) => [o.id, o]));
  const pfade = new Map<string, string[] | null>();
  const pfad = (o: Ordner, tiefe: number): string[] | null => {
    if (pfade.has(o.id)) return pfade.get(o.id)!;
    let ergebnis: string[] | null;
    if (istAbgabeordner(o) || !o.lesbar || tiefe > 50) ergebnis = null;
    else if (o.elternId === null) ergebnis = []; // Wurzelordner des Kurses
    else if (!nachId.has(o.elternId)) ergebnis = [o.name];
    else {
      const oben = pfad(nachId.get(o.elternId)!, tiefe + 1);
      ergebnis = oben === null ? null : [...oben, o.name];
    }
    pfade.set(o.id, ergebnis);
    return ergebnis;
  };
  for (const o of ordner) pfad(o, 0);
  return pfade;
}

/** Stand des laufenden oder letzten Syncs für die Fortschrittsanzeige. */
export interface SyncFortschritt {
  laeuft: boolean;
  phase: "" | "anmelden" | "aufbereiten" | "kurse" | "kurs" | "nachrichten" | "fertig" | "abgebrochen";
  kurs: string | null;
  kursNr: number;
  kurseGesamt: number;
  dateienGeladen: number;
  fehler: string | null;
  ergebnis: SyncErgebnis | null;
}

function leererFortschritt(): SyncFortschritt {
  return { laeuft: false, phase: "", kurs: null, kursNr: 0, kurseGesamt: 0, dateienGeladen: 0, fehler: null, ergebnis: null };
}

/**
 * Parameterobjekt für den Abgleich der Dateien eines Kurses (TD-03, Long Parameter List):
 * bündelt, was für alle Dateien eines Kurses gleich ist.
 */
interface Abgleichskontext {
  studip: IStudIP;
  kurs: Kurs;
  /** erster Sync: neue Dateien gelten als aktuell, nicht als neu */
  erster: boolean;
  ergebnis: SyncErgebnis;
}

/** Anwendungsfall Synchronisieren (UC-02, US-04, US-05): gleicht Stud.IP mit dem lokalen Bestand ab und meldet den Fortschritt. */
export class SyncService {
  private stand: SyncFortschritt = leererFortschritt();

  constructor(
    private readonly repo: IRepository,
    private readonly ablage: IFileStore,
    private readonly aufbereitung: AufbereitungService,
    private readonly uhr: Uhr = () => new Date(),
  ) {}

  fortschritt(): SyncFortschritt {
    return { ...this.stand };
  }

  private melden(felder: Partial<SyncFortschritt>): void {
    this.stand = { ...this.stand, ...felder };
  }

  /** Startet den Sync. Ein zweiter gleichzeitiger Sync wird abgelehnt. */
  async synchronisieren(studip: IStudIP): Promise<SyncErgebnis> {
    if (this.stand.laeuft) throw new SyncLaeuftBereits();
    this.stand = { ...leererFortschritt(), laeuft: true, phase: "anmelden" };
    try {
      const ergebnis = await this.ablauf(studip);
      this.melden({ laeuft: false, phase: "fertig", kurs: null, ergebnis });
      return ergebnis;
    } catch (fehler) {
      this.melden({ laeuft: false, phase: "abgebrochen", kurs: null, fehler: fehler instanceof Error ? fehler.message : String(fehler) });
      throw fehler;
    }
  }

  private async ablauf(studip: IStudIP): Promise<SyncErgebnis> {
    const jetzt = this.uhr();
    const erster = this.repo.istErsterSync();
    const lauf = this.repo.syncBeginnen(jetzt);
    const ergebnis = leeresSyncErgebnis();
    try {
      const nutzer = await studip.nutzer();
      await this.neuAufbereitenFallsNoetig();
      const alleSemester = await studip.semester();
      const semester = aktuellesSemester(alleSemester, jetzt);
      if (!semester) throw new Error("Kein aktuelles Semester gefunden.");
      this.repo.semesterSpeichern(semester);
      const nachId = new Map(alleSemester.map((s) => [s.id, s]));
      this.melden({ phase: "kurse" });
      const kurse = (await studip.kurse(nutzer.id)).filter((k) => kursLiegtIn(k, semester, nachId));
      this.melden({ kurseGesamt: kurse.length });
      for (const [i, kurs] of kurse.entries()) {
        this.melden({ phase: "kurs", kurs: kurs.titel, kursNr: i + 1 });
        kurs.semesterId = semester.id;
        kurs.modulId = modulIdVon(kurs);
        this.repo.kursSpeichern(kurs);
        await this.kursAbgleichen(studip, kurs, erster, ergebnis);
      }
      ergebnis.kurse = kurse.length;
      this.melden({ phase: "nachrichten", kurs: null });
      await this.nachrichtenAbgleichen(studip, nutzer, semester, ergebnis);
    } catch (fehler) {
      // z. B. AnmeldungFehlgeschlagen oder StudIPNichtErreichbar: Geladenes bleibt gültig (NFR-06)
      this.repo.syncBeenden(lauf, ergebnis, "ABGEBROCHEN", this.uhr());
      throw fehler;
    }
    this.repo.syncBeenden(lauf, ergebnis, "FERTIG", this.uhr());
    return ergebnis;
  }

  /** Bereitet vorhandene Dateien neu auf, ohne sie erneut herunterzuladen. */
  private async neuAufbereitenFallsNoetig(): Promise<void> {
    if (this.repo.einstellungLesen("aufbereitung_version") === AUFBEREITUNG_VERSION) return;
    const dateien = this.repo
      .alleDateien()
      .filter((e) => e.datei.status !== DateiStatus.UEBERSPRUNGEN && e.datei.lokalerPfad && this.ablage.existiert(e.datei.lokalerPfad));
    for (const [i, e] of dateien.entries()) {
      this.melden({ phase: "aufbereiten", kurs: e.datei.name, kursNr: i + 1, kurseGesamt: dateien.length });
      await this.aufbereitung.aufbereiten(e.datei, e.modulId);
    }
    this.repo.einstellungSchreiben("aufbereitung_version", AUFBEREITUNG_VERSION);
    this.melden({ kurs: null, kursNr: 0, kurseGesamt: 0 });
  }

  /** Teilbereiche eines Kurses; ein Fehler in einem Bereich wird vermerkt, die übrigen laufen weiter. */
  private async bereich(ergebnis: SyncErgebnis, beschreibung: string, arbeit: () => Promise<void>): Promise<void> {
    try {
      await arbeit();
    } catch (fehler) {
      if (!(fehler instanceof StudIPFehler)) throw fehler;
      ergebnis.hinweise.push(`${beschreibung} nicht lesbar (${fehler.message}).`);
    }
  }

  private async kursAbgleichen(studip: IStudIP, kurs: Kurs, erster: boolean, ergebnis: SyncErgebnis): Promise<void> {
    const modulId = modulIdVon(kurs);
    await this.bereich(ergebnis, `Lehrende von ${kurs.titel}`, async () => {
      const lehrende = await studip.lehrende(kurs.id);
      this.repo.lehrendeSetzen(kurs.id, lehrende);
      for (const personId of this.repo.personenOhneNamen(lehrende.map((l) => l.personId))) {
        const person = await studip.person(personId);
        if (person?.name) this.repo.personSpeichern(person);
      }
    });
    if (kurs.dateibereichAktiv) {
      // sonst ohne Fehlermeldung übersprungen (US-04 AK3)
      await this.bereich(ergebnis, `Dateien von ${kurs.titel}`, () => this.dateienAbgleichen(studip, kurs, erster, ergebnis));
    }
    await this.bereich(ergebnis, `Termine von ${kurs.titel}`, async () => {
      const termine = await studip.termine(kurs.id);
      this.repo.termineErsetzen(kurs.id, termine);
      // Fristen aus Stud.IP: Abgabetermine des Kurses (US-12)
      this.repo.fristenStudipErsetzen(modulId, termine.filter(istAbgabetermin).map((t) => fristAusTermin(t, modulId)));
    });
    await this.bereich(ergebnis, `Ankündigungen von ${kurs.titel}`, async () => {
      for (const a of await studip.ankuendigungen(kurs.id)) {
        if (this.repo.ankuendigungSpeichern(a, erster)) {
          this.aufbereitung.textAufbereiten(QuellenTyp.ANKUENDIGUNG, a.id, [modulId], a.titel, a.inhalt);
        }
      }
    });
  }

  private async dateienAbgleichen(studip: IStudIP, kurs: Kurs, erster: boolean, ergebnis: SyncErgebnis): Promise<void> {
    const kontext: Abgleichskontext = { studip, kurs, erster, ergebnis };
    const lokal = this.repo.dateienDesKurses(kurs.id);
    const gesehen = new Set<string>();
    const ordnerListe = await studip.ordner(kurs.id);
    const pfade = ordnerpfade(ordnerListe);
    for (const o of ordnerListe) if (pfade.get(o.id)) this.repo.ordnerSpeichern(o);
    // Dateilisten parallel holen; der Client begrenzt auf 4 gleichzeitige Anfragen (NFR-08)
    const listen = await Promise.all(
      ordnerListe
        .filter((o) => pfade.get(o.id) && o.dateiAnzahl !== 0)
        .map(async (o) => ({ pfad: pfade.get(o.id)!, dateien: await studip.dateien(o.id) })),
    );
    for (const { pfad, dateien } of listen) {
      for (const datei of dateien) {
        gesehen.add(datei.id);
        await this.dateiAbgleichen(kontext, pfad, datei, lokal.get(datei.id) ?? null);
      }
    }
    for (const [id, alt] of lokal) {
      if (!gesehen.has(id) && alt.status !== DateiStatus.ENTFERNT) {
        this.repo.dateiStatusSetzen(id, DateiStatus.ENTFERNT, alt.grund);
        this.aufbereitung.entfernen(id); // nicht mehr durchsuchbar (US-06 AK1)
        ergebnis.entfernt += 1;
      }
    }
  }

  /** Gleicht eine Datei ab: überspringen, lokal nachziehen oder herunterladen und aufbereiten. */
  private async dateiAbgleichen(kontext: Abgleichskontext, pfad: string[], datei: Datei, alt: Datei | null): Promise<void> {
    const { studip, kurs, erster, ergebnis } = kontext;
    const grund = ausschlussgrund(datei);
    if (grund) {
      // US-04 AK4: übersprungen und mit Grund vermerkt
      datei.status = DateiStatus.UEBERSPRUNGEN;
      datei.grund = grund;
      if (!alt || dateiHatSichGeaendert(datei, alt) || alt.status !== DateiStatus.UEBERSPRUNGEN) this.repo.dateiSpeichern(datei);
      ergebnis.uebersprungen += 1;
      return;
    }
    const unveraendert =
      alt !== null &&
      !dateiHatSichGeaendert(datei, alt) &&
      alt.status !== DateiStatus.ENTFERNT &&
      alt.lokalerPfad !== null &&
      this.ablage.existiert(alt.lokalerPfad);
    if (unveraendert) {
      // US-05 AK1: nichts herunterladen. Nur umbenannt oder verschoben? Dann lokal nachziehen (US-06 AK2).
      if (alt.name !== datei.name || alt.ordnerId !== datei.ordnerId) {
        const pfadNeu = this.ablage.verschieben(alt.lokalerPfad!, kurs.titel, pfad, datei.name);
        this.repo.dateiSpeichern({
          ...alt,
          name: datei.name,
          ordnerId: datei.ordnerId,
          lokalerPfad: pfadNeu,
          markdownPfad: alt.markdownPfad ? `${pfadNeu}.md` : null,
        });
      }
      return;
    }

    const inhalt = await studip.herunterladen(datei.id);
    this.melden({ dateienGeladen: this.stand.dateienGeladen + 1 });
    this.repo.transaktion(() => {
      // Datei und Datenbankeintrag gemeinsam (NFR-06)
      datei.lokalerPfad = this.ablage.dateiSpeichern(kurs.titel, pfad, datei.name, inhalt);
      datei.inhaltHash = createHash("sha256").update(inhalt).digest("hex");
      if (erster) datei.status = DateiStatus.AKTUELL; // erster Sync zeigt nicht alles als neu
      else datei.status = alt ? DateiStatus.GEAENDERT : DateiStatus.NEU;
      this.repo.dateiSpeichern(datei, alt !== null);
    });
    if (datei.status === DateiStatus.GEAENDERT) ergebnis.geaendert += 1;
    else if (datei.status === DateiStatus.NEU) ergebnis.neu += 1;
    if ((await this.aufbereitung.aufbereiten(datei, modulIdVon(kurs))) === DateiStatus.NICHT_LESBAR) {
      ergebnis.nichtLesbar += 1;
    }
  }

  private async nachrichtenAbgleichen(studip: IStudIP, nutzer: Person, semester: Semester, ergebnis: SyncErgebnis): Promise<void> {
    await this.bereich(ergebnis, "Posteingang", async () => {
      const nachrichten = await studip.nachrichten(nutzer.id, semester.beginn);
      for (const n of nachrichten) {
        if (n.inStudipGelesen) n.gelesenAm = this.uhr(); // Lesestatus aus Stud.IP übernehmen
        this.repo.nachrichtSpeichern(n);
        // Zuordnung kann sich mit den Lehrenden ändern, daher immer neu indizieren (US-16 AK2, AK3, AK7)
        const modulIds = this.repo.moduleFuerPerson(n.absenderId);
        this.aufbereitung.textAufbereiten(QuellenTyp.NACHRICHT, n.id, modulIds.length ? modulIds : [null], n.betreff, n.inhalt);
      }
      ergebnis.nachrichten = nachrichten.length;
    });
  }
}
