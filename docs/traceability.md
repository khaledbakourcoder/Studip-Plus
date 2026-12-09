# Traceability-Matrix

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Stand 09.12.2026 (Version 1.0.0); alle genannten Dateien, Funktionen und Test-IDs am 09.12.2026 im Code und in `tests/` nachgeschlagen. Richtung: Anforderung → Use Case → Architektur → Entwurf → Code → Test. Pfade im Code relativ zu `src/`, Testfälle in [02-testfaelle.md](testing/02-testfaelle.md) und [03-akzeptanztests.md](testing/03-akzeptanztests.md).

Abkürzungen: **K** = Komponente in [02-komponenten.md](architecture/02-komponenten.md), **KD** = [Klassendiagramm](design/01-klassendiagramm.md), **SD** = [Sequenzdiagramme](design/02-sequenzdiagramme.md), **DM** = [Datenmodell](design/03-datenmodell.md)/[Schema](design/07-datenbankschema.md), **UI** = [Oberfläche](design/05-oberflaeche.md).

## Pre-Traceability: Herkunft der Anforderungen

Rückwärtsrichtung nach Kursbuch 2.6: Aus welchem Ziel und von welchem Stakeholder stammt jede Anforderung? Ziele in [02-ziele.md](requirements/02-ziele.md), Stakeholder in [07-stakeholder.md](requirements/07-stakeholder.md), Randbedingungen in [09-kontext-randbedingungen-annahmen.md](requirements/09-kontext-randbedingungen-annahmen.md).

| Anforderung | Epic | Ziel | Stakeholder | Erhebung |
|---|---|---|---|---|
| US-01, US-02, US-03 | EP-01 | G-02.1 | SH-01, SH-05 | Eigene Nutzung; Postman-Analyse der API (29.10.2026) |
| US-04, US-05, US-06 | EP-02 | G-01.1, G-01.2 | SH-01 | Eigene Nutzung; Analyse der API |
| US-07 | EP-03 | G-03.1 | SH-01 | Abgeleitet aus EP-04 (Suche braucht Text) |
| US-08, US-09 | EP-04 | G-02.3, G-03.2 | SH-01, SH-06 | Eigene Nutzung; Entscheidung vom 10.11.2026 (CR-01) |
| US-11 | EP-05 | G-01.3 | SH-01 | Eigene Nutzung |
| US-12, US-14 | EP-08 | G-04.1 | SH-01 | Eigene Nutzung; Entscheidung vom 26.11.2026 (CR-02) |
| US-13 | EP-09 | G-04.2 | SH-01 | Eigene Nutzung; Oberflächenentwurf vom 29.10.2026 |
| US-16 | EP-10 | G-05 | SH-01, SH-04, SH-07 | Eigene Beobachtung: Mails der Lehrenden gehören zu einem Modul (29.10.2026) |
| US-17 | EP-11 | G-01.3 | SH-01 | Oberflächenentwurf vom 29.10.2026 |
| NFR-01 | – | G-02.1 | SH-05 | RB-08 |
| NFR-02, NFR-03 | – | G-02.2, G-02.3 | SH-04, SH-06 | RB-04 |
| NFR-04 | – | G-03.2 | SH-01 | Nachvollziehbarkeit von Suchtreffern |
| NFR-05, NFR-06 | – | G-01.2, G-01 | SH-01 | Eigene Nutzung |
| NFR-07 | – | G-00 | SH-01 | Erstnutzung ohne Vorkenntnisse |
| NFR-08 | – | G-01 | SH-05 | RB-03 |

## Funktionale Anforderungen

| Anforderung | UC | Architektur | Entwurf | Code | Tests |
|---|---|---|---|---|---|
| US-01 Anmelden | UC-01 | K AnmeldeService, StudIPClient; ADR-04 | KD; UI Anmeldung | `lib/anwendung/anmeldung.ts`, `lib/infrastruktur/studip-client.ts`, `app/api/anmelden/route.ts`, `app/_komponenten/anmeldung.tsx` | AT-01, AT-02, TC-I20, TC-I21, TC-I30–I32, AT-M01 |
| US-02 Zugangsdaten sicher speichern | UC-01 | K KeyringStore; ADR-04 | KD ICredentials | `lib/infrastruktur/credentials.ts`, `lib/anwendung/anmeldung.ts` | AT-03, AT-N01, TC-I32 |
| US-03 Abmelden *(nicht MVP, umgesetzt)* | UC-09 | K AnmeldeService | UI Navigation | `anmeldung.ts` (`abmelden`), `app/api/abmelden/route.ts` | AT-04 |
| US-04 Erstsynchronisation | UC-02 | K SyncService, StudIPClient, LokaleDateiablage; ADR-03 | SD-01, AD-01; DM datei, ordner | `lib/anwendung/sync.ts`, `lib/domaene/modelle.ts` (`ausschlussgrund`, `kursLiegtIn`, `istAbgabeordner`), `lib/infrastruktur/dateiablage.ts` | TC-U01, TC-U03, TC-U40, TC-U41, TC-I01–I03 |
| US-05 Nur Änderungen nachladen | UC-02 | K SyncService; ADR-03 | SD-01, AD-01 | `sync.ts`, `modelle.ts` (`dateiHatSichGeaendert`) | TC-U02, TC-I08, AT-N04 |
| US-06 Gelöschte/umbenannte Dateien *(nicht MVP, umgesetzt)* | UC-02 | K SyncService, IFileStore | AD-01 | `sync.ts`, `dateiablage.ts` (`verschieben`) | TC-I10, TC-I13, TC-U35 |
| US-07 Dateien in Markdown umwandeln | UC-02 | K AufbereitungService, DateiConverter; ADR-06, ADR-10 | SD-01, AD-01 | `lib/anwendung/aufbereitung.ts`, `lib/infrastruktur/converter.ts` | TC-U31, TC-U32, TC-U42, TC-I04, TC-I05, AT-05 |
| US-08 AK1 Ein Kurs = ein Modul | UC-03 | K SyncService, SqliteRepository | DM modul, kurs | `repository.ts` (`kursSpeichern`), `sync.ts` | AT-06 |
| US-09 Inhalte durchsuchen | UC-03 | K InhaltsSucheService, Fts5Suchindex; ADR-06 | SD-02; DM abschnitt | `lib/anwendung/inhaltssuche.ts`, `lib/infrastruktur/suchindex.ts`, `app/api/suche/route.ts`, `app/_komponenten/suche.tsx` | TC-U05, TC-U06, TC-U30, TC-U33–U36, TC-I35, AT-07–AT-09, AT-N03, AT-M03 |
| US-11 Änderungen seit dem letzten Sync | UC-07 | K NachrichtenService | UI Neuigkeiten, Seitenleiste „Aktuell“ | `lib/anwendung/nachrichten.ts`, `repository.ts` (`neuigkeiten`, `alsGelesen`), `app/neuigkeiten/page.tsx`, `app/_komponenten/neuigkeiten-liste.tsx`, `app/_komponenten/format.ts` (`gelesenRueckfrage`, AK6) | TC-U48, TC-I09, TC-I37, AT-10, AT-11, AT-M08, AT-M13 |
| US-12 Anstehende Fristen sehen | UC-05, UC-06 | K FristenService, SyncService, UebersichtService; ADR-11 | KD Frist; DM frist; UI Fristen | `lib/domaene/fristen.ts`, `lib/anwendung/fristen.ts`, `sync.ts` (Abgabetermine), `app/_komponenten/fristen.tsx`, `app/fristen/page.tsx` (Erledigte, AK8), `api/fristen/route.ts` (`?erledigt=1`), `rahmen.tsx` (T−n) | TC-U20–U22, TC-U24, TC-U25, TC-U47, TC-I07, TC-I34, TC-I36, TC-I39, AT-12–AT-16, AT-27, AT-M05, AT-M12 |
| US-13 Heutige Veranstaltungen | UC-06 | K UebersichtService | UI Zeitleiste | `lib/anwendung/uebersicht.ts`, `app/_komponenten/zeitleiste.tsx`, `app/_komponenten/zeitleiste-spalten.ts`, `app/page.tsx` | TC-U07, TC-U45, TC-I23, TC-I34, AT-22, AT-M04 |
| US-14 Frist selbst eintragen | UC-04 | K FristenService; ADR-11 | SD-03; DM frist | `fristen.ts` (Domäne: `fristPruefen`; Anwendung: `eintragen`, `aendern`, `loeschen`), `app/api/fristen/**`, `app/_komponenten/fristen.tsx` | TC-U23, TC-I36, AT-17–AT-21, AT-M06, AT-M07 |
| US-16 Nachrichten beim Modul | UC-07 | K NachrichtenService, SyncService | DM nachricht, Sicht `nachricht_modul` | `nachrichten.ts`, `sync.ts`, `repository.ts`, `modelle.ts` (`modulFuerNachricht`) | TC-I06, TC-U43, TC-U46, AT-23, AT-24 |
| US-17 Dateien als Ordnerstruktur | UC-08 | K DateienService, LokaleDateiablage | UI Dateibaum | `lib/anwendung/dateien.ts`, `app/api/module/[id]/dateien/route.ts`, `app/_komponenten/datei-baum.tsx` | TC-I37, AT-25, AT-26, AT-M09 |
| US-10, US-15, US-18, US-19 | – | entfallen (CR-01) | – | – | – |
| US-08 AK2 | – | nach v1.0 | – | – | – (OFF-07) |

## Nichtfunktionale Anforderungen

| NFR | Architektur | Entwurf / Code | Tests |
|---|---|---|---|
| NFR-01 Zugangsdaten nur im Schlüsselbund | ADR-04, ADR-12 | `credentials.ts`; Einstellungen ohne Geheimnisse (`anmeldung.ts`) | AT-N01, AT-03, TC-I30 |
| NFR-02 Suchkomponente isoliert | ADR-01, K (verbotene Abhängigkeiten) | `inhaltssuche.ts` importiert nur `ISearchIndex` | TC-A01–TC-A06, AT-N02 |
| NFR-03 Kursinhalte bleiben lokal | ADR-09, ADR-06, ADR-10, ADR-11, ADR-12 | Server nur `127.0.0.1` (`scripts/start.mjs`), Host-/Origin-Prüfung (`lib/steuerung/api.ts`), keine externen Schriften | AT-N02, TC-I24, TC-I38; Mitschnitt offen (OFF-04) |
| NFR-04 Quellenangabe | ADR-06, ADR-10 | `quelleBeschreiben`, Seitenmarken im Converter | TC-U05, TC-U42, AT-N03 |
| NFR-05 Schneller Delta-Sync | ADR-03 | Delta-Regel, keine Downloads ohne Änderung | AT-N04 (Demo); echte Messung offen (OFF-01) |
| NFR-06 Konsistenz bei Abbruch | ADR-03 | Transaktion für Datei + Eintrag, `.teil`-Datei und Umbenennen | TC-I12, TC-U41 |
| NFR-07 Erster Sync in wenigen Schritten | ADR-09 | Auto-Sync nach Anmeldung (`app/api/anmelden/route.ts`) | TC-I32, AT-M02; Personentest offen (OFF-03) |
| NFR-08 Begrenzte Last auf Stud.IP | K StudIPClient | `Begrenzer` (4) in `studip-client.ts` | TC-U44, TC-I25 |

## Rückwärts: ADR → Anforderungen

| ADR | Anforderungen |
|---|---|
| ADR-01 Schichtenarchitektur | NFR-02 |
| ADR-03 SQLite und Dateiablage | US-04, US-05, NFR-05, NFR-06 |
| ADR-04 Schlüsselbund | US-02, US-03, NFR-01 |
| ADR-06 Volltextsuche | US-09, NFR-03, NFR-04 |
| ADR-09 Next.js/TypeScript | NFR-03, NFR-07 |
| ADR-10 Dateiumwandlung | US-07, NFR-04 |
| ADR-11 Fristenquelle | US-12, US-14 |
| ADR-12 Lokale API absichern | NFR-01, NFR-03 |
