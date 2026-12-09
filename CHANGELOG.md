# Changelog

Alle wichtigen Änderungen je Release. Releases sind Git-Tags je Meilenstein der Projektaufgabe: v0.1 Anforderungen, v0.2 Architektur, v0.3 Entwurf, v0.9 Implementierung und Tests, v1.0 Abgabe.

## [1.0.0] – 08.12.2026: Abgabe

Tag `v1.0`. Das Repository ist seit dem 08.12.2026 öffentlich, damit der Lehrende Lesezugriff hat. Der Bedienbarkeitstest mit drei Personen (NFR-07, #17) war beim Setzen des Tags noch nicht durchgeführt und steht unter „Bekannte Einschränkungen“.

Der Tag `v1.0` wurde zuerst am 08.12.2026 auf `d5fc235` gesetzt. Nach den Korrekturen aus #58 wurde er vor dem Abgabetermin neu gesetzt; laut Projektbearbeiter ist das mit dem Lehrenden geklärt. Der Code blieb dabei unverändert, geändert wurden nur Dokumente.

### Neu
- **Fristen wiederherstellen** (US-12 AK8, #25): Nach dem Abhaken zeigt jede Fristenliste „Rückgängig“; die Seite „Fristen“ blendet erledigte, noch nicht abgelaufene Fristen ein und holt sie mit „Wiederherstellen“ zurück (`GET /api/fristen?erledigt=1`, Tests TC-U47, TC-I39, AT-27).
- **Rückfrage vor „Alle als gelesen markieren“** (US-11 AK6, #27): nennt Zahl, Art und Bereich der betroffenen Einträge; „Abbrechen“ ändert nichts; ohne Ungelesenes ist der Knopf deaktiviert (Test TC-U48, AT-M13).
- **Continuous Integration** (#41): `.github/workflows/ci.yml` prüft jeden Pull Request und jeden Push auf `main` mit Typprüfung, ESLint ohne Warnungen, allen Tests und Abdeckungsschwelle.
- **Definition of Done** (#41): `docs/definition-of-done.md`.
- **Dokumente:** Kontext, Randbedingungen und Annahmen mit Pre-Traceability (#36); Prozesssicht, ADD-Schritte und Qualitätsszenarien QS-07/QS-08 (#37); Review-Protokoll (#40).

### Geändert
- **Oberfläche „Modern hell“** (Branch `feature/oberflaeche-modern`): helle Navigation mit Symbolen und Logo, jedes Modul mit fester Farbe an Kürzel-Kachel und Terminen, Karten mit weicheren Rundungen, Suchfeld mit Lupe, Reiter als Umschalter, Filter als Pillen; Datum als Überschrift von „Mein Tag“, Kennzahlen als eine Leiste. Systemschrift Segoe UI Variable, weiterhin keine Schriften aus dem Internet (NFR-03). Beschrieben in `docs/design/05-oberflaeche.md`.
- **Dateiansicht aufgeräumt:** Module links als Liste statt 17 umbrechender Reiter; Dateien mit Typ-Kachel, Größe und Datum; Status nur noch als kurze Pille, wenn er etwas sagt; Ordner mit Symbol und Dateizahl; in der Seitenleiste der Modulansicht zweizeilige Namen.
- **Neuigkeiten aufgeräumt:** eine Liste mit Zwischenüberschriften statt einer Karte je Zeitgruppe; Einträge mit Symbol der Art in der Modulfarbe, Titel ohne Linkfarbe, kurzer Detailzeile ohne Wiederholungen (z. B. kein „Ankündigung im Kurs …“ mehr) und Datum rechts; Filter als Umschalter. Standardmäßig nach Modul aufgeteilt (aufklappbare Blöcke, offen nur mit Ungelesenem), wahlweise nach Zeit. Die neue Darstellung der Einträge gilt auch für „Mein Tag“ und die Seitenleiste der Modulansicht.
- **Code-Qualität** (#39): Dateikopf mit Zweck, Autor und Datum in allen Quelldateien, JSDoc für öffentliche Funktionen und Klassen; magische Zahlen als Konstanten (`BYTES_PRO_MB`, `MS_PRO_TAG`); eine Größenformatierung (`groesseLesbar`) und `modulIdVon()` statt doppelter Logik; toter Code entfernt. Register technischer Schulden TD-01 bis TD-03 im Coding-Standard (#49); davon TD-02 (`neuigkeiten()` aufgeteilt) und TD-03 (Parameterobjekt `Abgleichskontext`) abgebaut.
- **Entwurf** (#38): Klassendiagramm mit Multiplizitäten nach `schema.sql`, Assoziationsnamen, Rollen, Stereotypen und Parametertypen; ER-Diagramm mit `rolle`; SOLID einzeln begründet.
- **Tests** (#40): Grenznachbarn ergänzt, Teststufen nach Kursbuch, Äquivalenzklassen und Kombinationsstrategie im Testkonzept, Spalten „Erwartet“ und „Schwere“; Abdeckungsschwelle C0 85 %, C1 80 % in `vitest.config.ts`. 200 Tests, C0 95,7 %, C1 86,9 %.
- **Korrekturen vor dem Neusetzen des Tags** (#58): Stand der MVP-Abnahme mit offenen Punkten in `06-mvp.md`; Standangaben von Traceability-Matrix und Akzeptanztests auf v1.0 nach Nachprüfung aller Verweise; zusammengefasster Testbericht vom 09.12.2026 mit frischem Lauf und Start nach README (AT-M04 jetzt bestanden); getestete Node-Version im README; `ki-nutzung.md` um den 09.12.2026 ergänzt; Board-Status im Review-Protokoll und Angabe zu `spike-studip/` in `ki-nutzung.md` richtiggestellt (#56, #57).
- **Offenlegung und Meilensteine** (#31 bis #35): CHANGELOG für v0.1 bis v0.3, Testbericht auf 185 Tests, `ki-nutzung.md` mit den Chatverläufen abgeglichen, Absage der Änderungsanforderung vom 13.11.2026 in `change-request.md`, Reflexion fertiggestellt.

### Behoben
- **BUG-09:** Termine, die sich überschneiden, stehen in der Zeitleiste nebeneinander statt übereinander (`zeitleiste-spalten.ts`, Test TC-U45).
- **BUG-10 bis BUG-13** (exploratives Testen): Modulblock der Neuigkeiten klappte nach dem Lesen zu; alte Suchtreffer blieben nach Leeren des Felds stehen; Modulname im Gruppenkopf auf dem Handy verdrängt; Abstand im Formular „Frist ändern“.
- **BUG-14** (Test mit echten Daten): Eine Mail eines Lehrenden mit mehreren Modulen erscheint in der Gesamtliste beim Modul aus dem Betreff, nicht beim alphabetisch ersten (`modulFuerNachricht`, Test TC-U46).

### Bekannte Einschränkungen
- Bedienbarkeitstest mit drei Personen ohne Vorkenntnisse steht aus (OFF-03, #17).
- Netzwerkmitschnitt eines Syncs gegen das echte Stud.IP fehlt (OFF-04).
- `KeyringStore` nicht automatisiert getestet (OFF-02); DOCX/XLSX ohne Seitenangabe, keine OCR (OFF-06); mehrere Kurse je Modul nicht umgesetzt (OFF-07).
- Technische Schuld TD-01: `SqliteRepository` als Large Class (#49).

## [0.9.0] – 30.11.2026: Implementierung und Tests (Next.js/TypeScript)

### Neu
- **Next.js-App** unter `src/` mit Schichten Präsentation, Steuerung, Anwendung, Domäne, Infrastruktur (ADR-01, ADR-09). Start mit `npm start` bzw. `npm run start:demo`, nur auf `127.0.0.1`.
- **Fristen-Tracker** (US-12, US-14, CR-02): Fristen aus Stud.IP-Abgabeterminen und selbst eingetragene Fristen; Kurzinfo „T−n“ in der Navigation, Karte und Kennzahl auf „Mein Tag“, Reiter in der Modulansicht, Seite „Fristen“; abhaken, eintragen, ändern, löschen (ADR-11).
- Dashboard „Mein Tag“, Modulansicht mit Volltextsuche und Seitenleiste, Neuigkeiten, Dateibaum, Anmeldung mit automatischem ersten Sync (NFR-07).
- In Stud.IP umbenannte Dateien werden lokal umbenannt, ohne neuen Download (US-06 AK2); Abmelden (US-03).
- Lokale API prüft Host und Ursprung jeder Anfrage (ADR-12).
- Demo-Modus mit erfundenem Stud.IP, das beim zweiten Sync Änderungen liefert.
- **Tests:** 162 automatisierte Tests mit Vitest (96 Unit, 28 Integration, 7 Architektur, 31 Akzeptanz), Anweisungsüberdeckung 95,5 % von `src/lib`.
- **Doku:** Stakeholder, Use Cases, ADR-10 bis ADR-12, neues Klassen- und Sequenzdiagramm, Coding-Standard, Testkonzept, Testfälle, Akzeptanztests, Testbericht, Fehlerliste, Änderungsanforderungen mit Impact-Analyse, Traceability-Matrix, Reflexion (Entwurf).

### Geändert
- Dateiumwandlung mit `unpdf` und `jszip` statt `officeparser`, damit Seiten- und Foliengrenzen erhalten bleiben (ADR-10).
- Schnittstellen (`IStudIP`, `IRepository` …) liegen in der Domäne; Anwendung und Infrastruktur hängen nur noch nach unten ab.
- Datenbankdatei heißt `studip-plus.db`; neu sind Tabelle `frist` und Spalte `termin.gruppe`.
- Offener Punkt bei US-12 (Datenquelle der Fristen) entschieden; Testberichte unter `docs/testing/` statt `docs/tests/`.

### Behoben
- BUG-01 bis BUG-08, siehe `docs/testing/issues.md`.

### Bekannte Einschränkungen
- Sync gegen das echte Stud.IP, Netzwerkmitschnitt und Bedienbarkeitstest mit 3 Personen stehen aus (OFF-01, OFF-03, OFF-04).

## Unveröffentlicht (vor 0.9.0)

### Geändert (26.11.2026): Umbenennung zu studip-plus, Stack-Wechsel auf Next.js/TypeScript

Auslöser: Projektentscheidung, das Produkt klar als Nicht-KI-Anwendung zu positionieren ("bessere Stud.IP-Oberfläche" statt "Tutor") und auf Next.js/TypeScript umzusteigen.

**Name und Funktionsumfang**
- Arbeitstitel von „StudIP-Tutor“ zu „studip-plus“ geändert (`docs/requirements/01-vision.md`).
- EP-08 Fristenübersicht (Fristen-Tracker) von Should auf Must hochgestuft und ins MVP aufgenommen (US-12, US-14). Die drei Kernfunktionen sind jetzt: Dashboard „Mein Tag“, Volltextsuche, Fristen-Tracker.

**Stack**
- Neu: [ADR-09](docs/architecture/adr/ADR-09-nextjs-typescript.md) — Next.js (App Router) mit TypeScript statt Python/FastAPI.
- Ersetzt: [ADR-02](docs/architecture/adr/ADR-02-lokale-web-app-python.md) (Python/FastAPI). Überarbeitet: [ADR-04](docs/architecture/adr/ADR-04-schluesselbund.md) (Node-Bibliothek statt Python `keyring`).
- Node-Äquivalente: `better-sqlite3` statt Pythons `sqlite3`, `officeparser` statt MarkItDown, `@napi-rs/keyring` statt `keyring`.

**Code**
- Gelöscht: die komplette Python-Implementierung (`src/`, `tests/`, `pyproject.toml`), die Python-Launch-Konfiguration und die virtuelle Umgebung. Das Next.js-Projekt wird neu aufgesetzt.

**Nicht geprüft:** Next.js-Projekt war zu diesem Zeitpunkt noch nicht aufgesetzt (nachgeholt in 0.9.0).

### Entfernt (10.11.2026): alle KI-Funktionen

Auslöser: Entscheidung des Projektbearbeiters, die App ohne KI weiterzuführen. Die KI-Unterstützung bei der Erstellung von Entwurf und Code bleibt offengelegt (`ki-nutzung.md`).

**Code**
- Gelöscht: `infrastruktur/sprachmodell/` (Ollama, Embeddings, Schnittstelle), `infrastruktur/vektorsuche.py` (Hybridsuche), `anwendung/tutor.py` (Tutor mit Prompt und Nachbearbeitung), `demo/modell.py`.
- Neu: `anwendung/inhaltssuche.py` (`InhaltsSucheService`): Volltextsuche mit BM25, höchstens 20 Treffer, jeder mit Quelle und Ausschnitt.
- HTTP-API: `POST /api/fragen` entfernt. Neu ist `GET /api/inhaltssuche?q=&modul=`. `GET /api/status` enthält kein Feld `modell` mehr. In den Dateilisten heißt `fuer_tutor` jetzt `textstatus`.
- Start: Die Optionen `--modell` und `--ollama-url` sind entfernt.
- Datenbank: Die Tabelle `abschnitt_vektor` entfällt. Bestehende Datenbanken löschen sie beim Öffnen.
- Abhängigkeiten: `numpy` entfernt.
- Oberfläche: Der Chat im Modul ist eine Suche mit Trefferliste. Die Anzeige „KI lokal bereit“ ist entfernt.

**Anforderungen und Entwurf**
- Entfallen: US-10 (Cloud-Sprachmodell), US-15 (Tagesbriefing), US-18 (Arbeitsbereich), US-19 (Agenten), EP-06 (Knowledge Graph), Ziele G-03.3, G-04.3 und G-06.
- Umformuliert: US-09 (jetzt „Inhalte durchsuchen“), EP-04 (jetzt „Inhaltssuche“), NFR-02, NFR-03 und NFR-04, die Ziele G-02.2, G-02.3 und G-03.
- Verworfen: ADR-05 (Sprachmodell), ADR-07 (Agenten), ADR-08 (Hybridsuche). Überarbeitet: ADR-02, ADR-04, ADR-06.
- Aktualisiert: Architektur (Stil, Komponenten, Verteilung), Klassendiagramm, Sequenzdiagramme, Datenmodell, Datenbankschema, Entwurfsprinzipien, Oberfläche, README. Der Persona-Walkthrough und der Testbericht vom 02.11.2026 tragen einen Überholt-Hinweis.

**Tests**
- 154 Tests, alle bestanden (vorher 189). Gelöscht: Tests zu Ollama, Vektorsuche und Tutor. Neu oder angepasst: Inhaltssuche, API, Sync, Akzeptanz (20 Suchanfragen), Architektur.

**Nicht geprüft:** Sync und Suche gegen das echte Stud.IP, Auswirkung auf die Traceability-Matrix (noch nicht angelegt), Impact-Analyse in `docs/change-request.md` (für die Änderungsanforderung vom 13.11.2026 vorgesehen).

## Hinweis zu den Tags v0.1 bis v0.3

Die Arbeit an Anforderungen, Architektur und Entwurf begann am 29.10.2026. Das Git-Repository wurde erst am 26.11.2026 angelegt. Die Dokumente wurden dabei je Meilenstein in einem eigenen Commit eingecheckt, und die Tags `v0.1`, `v0.2` und `v0.3` wurden nachträglich am selben Tag auf diese Commits gesetzt. Die Tags zeigen deshalb den Stand vom 26.11.2026 vor der Umbenennung: Arbeitstitel „StudIP-Tutor“, Python-Stack, KI-Funktionen bereits entfernt (10.11.2026). Die Git-Historie wurde nicht umgeschrieben.

## [0.3.0] – 26.11.2026: Entwurf

Tag `v0.3`, Commit `d91f730`.

### Neu
- Klassendiagramm der zentralen Module (`docs/design/01-klassendiagramm.md`).
- Sequenzdiagramme für die Kern-Use-Cases (`02-sequenzdiagramme.md`).
- Datenmodell und Datenbankschema (`03-datenmodell.md`, `07-datenbankschema.md`, `schema.sql`).
- Angewandte Entwurfsprinzipien (`04-entwurfsprinzipien.md`), Oberfläche (`05-oberflaeche.md`) und Persona-Walkthrough (`06-persona-walkthrough.md`).

## [0.2.0] – 26.11.2026: Architektur

Tag `v0.2`, Commit `a1def2b`.

### Neu
- Schichtenarchitektur als Architekturstil mit Begründung (`docs/architecture/01-architekturstil.md`).
- Komponenten- und Verteilungsdiagramm (`02-komponenten.md`, `03-verteilung.md`).
- ADR-01 bis ADR-08 und ihre Zuordnung zu den nichtfunktionalen Anforderungen (`04-adr-nfr-zuordnung.md`). ADR-05, ADR-07 und ADR-08 stehen in diesem Stand bereits als verworfen (10.11.2026).

## [0.1.0] – 26.11.2026: Anforderungen

Tag `v0.1`, Commit `ad3fb2a`.

### Neu
- Produktvision (`docs/requirements/01-vision.md`) und Zielbaum (`02-ziele.md`).
- Epics EP-01 bis EP-11 mit Priorität (`03-epics.md`).
- User Stories US-01 bis US-19 mit Akzeptanzkriterien (`04-user-stories.md`).
- Nichtfunktionale Anforderungen NFR-01 bis NFR-08 (`05-nfr.md`).
- MVP-Schnitt (`06-mvp.md`).
