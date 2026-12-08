# Änderungsanforderungen und Impact-Analyse

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Angelegt am 30.11.2026, ergänzt am 08.12.2026 (#33).

## Änderungsanforderung des Lehrenden (angekündigt für den 13.11.2026)

Die Projektaufgabe kündigte für den 13.11.2026 eine Änderung an den Anforderungen an. Am 01.12.2026 hat Prof. Petersen sie per Stud.IP-Nachricht („[Software Engineering] – Änderungsanforderungen“) abgesagt. Sinngemäß: Es gibt keine Änderungsanforderungen, die Projekte laufen mit den gegebenen Anforderungen weiter, und der Umgang mit Änderungsanforderungen ist nicht Teil der Bewertung.

Eine Impact-Analyse für eine Änderung des Lehrenden entfällt deshalb. Dieses Dokument hält stattdessen die drei Änderungen fest, die im Projekt selbst entschieden und durch die Artefakte gezogen wurden (CR-01 bis CR-03).

Vorgehen nach dem Kursbuch (Änderungsmanagement, Traceability): (1) Änderung beschreiben, (2) betroffene Artefakte über die [Traceability-Matrix](traceability.md) bestimmen, (3) Aufwand und Risiko abschätzen, (4) entscheiden, (5) umsetzen und (6) bis zum Test nachweisen.

## Übersicht

| ID | Datum | Änderung | Art | Status |
|---|---|---|---|---|
| CR-01 | 10.11.2026 | Alle KI-Funktionen entfernen, Volltextsuche statt Tutor | Anforderungen entfernt/umformuliert | umgesetzt (Python), mit Stack-Wechsel in TypeScript übernommen |
| CR-02 | 26.11.2026 | Fristen-Tracker (EP-08: US-12, US-14) von Should auf Must, in den MVP | Priorität und Umfang | umgesetzt am 30.11.2026 |
| CR-03 | 26.11.2026 | Stack-Wechsel Python/FastAPI → Next.js/TypeScript | technische Randbedingung | umgesetzt am 30.11.2026 |

---

## CR-02 Fristen-Tracker im MVP

### Auslöser und Beschreibung

Projektentscheidung vom 26.11.2026: studip-plus soll sich als „bessere Stud.IP-Oberfläche“ mit drei Kernfunktionen zeigen – Dashboard, Volltextsuche, **Fristen-Tracker**. Bisher waren US-12 (Fristen sehen) und US-14 (Frist eintragen) „Should“ und nicht im MVP; ihr Platz in der Oberfläche war nur als „später“ skizziert.

**Neue Anforderung:** US-12 und US-14 sind Must und Teil des MVP. Studierende sehen anstehende Fristen je Modul, in der Navigation (T−n) und auf „Mein Tag“, haken sie ab und tragen eigene Fristen ein, ändern und löschen sie.

### Impact-Analyse (vor der Umsetzung)

| Artefakt | Betroffen? | Art der Änderung | Aufwand |
|---|---|---|---|
| Vision ([01-vision.md](requirements/01-vision.md)) | ja | Fristen-Tracker als Nutzen nennen | klein |
| Ziele ([02-ziele.md](requirements/02-ziele.md)) | nein | G-04.1 existierte bereits | – |
| Epics ([03-epics.md](requirements/03-epics.md)) | ja | EP-08 Should → Must, Begründung | klein |
| User Stories ([04-user-stories.md](requirements/04-user-stories.md)) | ja | US-12, US-14 Priorität; offener Punkt „Datenquelle“ klären | mittel |
| MVP ([06-mvp.md](requirements/06-mvp.md)) | ja | US-12, US-14 „ja“ | klein |
| Use Cases | ja | UC-04, UC-05 neu | mittel |
| Architektur: Komponenten | ja | neuer `FristenService`; `SyncService` erzeugt Fristen aus Terminen; `UebersichtService` nutzt Fristen | mittel |
| Architektur: ADR | ja | neue Entscheidung zur Datenquelle (ADR-11) | mittel |
| Entwurf: Klassendiagramm | ja | `Frist`, `FristHerkunft`, `FristenService` | mittel |
| Entwurf: Sequenzdiagramm | ja | SD-03 „Frist eintragen“ | klein |
| Datenmodell und Schema | ja | Tabelle `frist` war nur „nach dem MVP“ skizziert, jetzt mit `mit_uhrzeit`, `erledigt_am` | mittel |
| Oberfläche | ja | Navigation „T−n“, Karte und Kennzahl auf „Mein Tag“, Reiter „Fristen“, Seite „Fristen“, Formular | groß |
| Code: Domäne | ja | `domaene/fristen.ts` (Regeln, Prüfung) | mittel |
| Code: Anwendung | ja | `anwendung/fristen.ts`, Änderungen in `sync.ts`, `uebersicht.ts` | mittel |
| Code: Infrastruktur | ja | Schema, Repository-Methoden für Fristen | mittel |
| Code: Steuerung/UI | ja | `/api/fristen…`, `_komponenten/fristen.tsx`, `fristen/page.tsx`, Navigation | groß |
| Tests | ja | Unit-Tests der Regeln (Grenzwerte!), Integration (Sync, API), Akzeptanztests je Kriterium | groß |
| NFR | geprüft | NFR-03: eigene Fristen dürfen nicht an Stud.IP gehen → nur lokal speichern | klein |

**Risiken:** (1) Stud.IP liefert eventuell keine Fristen → Fristen „aus Stud.IP“ leer. Gegenmaßnahme: US-14 trägt allein; Quelle per ADR entscheiden. (2) Kalendertage über Zeitumstellung und Mitternacht sind fehleranfällig → Grenzwerttests.

**Entscheidung:** angenommen am 26.11.2026 zusammen mit CR-03; Umsetzung im neuen TypeScript-Code, damit die Fristen nicht zweimal gebaut werden.

### Umsetzung und Nachweis (bis zum Test)

| Ebene | Umgesetzt in | Commit |
|---|---|---|
| Anforderungen | 01-vision, 03-epics, 04-user-stories, 06-mvp; offener Punkt US-12 am 30.11. entschieden | `c77154b`, `docs(requirements): resolve Fristen source …` |
| Use Cases | [UC-04, UC-05](requirements/08-use-cases.md) | `docs(requirements): add stakeholder analysis and use cases …` |
| Architektur | [02-komponenten.md](architecture/02-komponenten.md) (FristenService), [ADR-11](architecture/adr/ADR-11-fristenquelle.md) | `docs(architecture): … add ADR-10 to ADR-12` |
| Entwurf | [01-klassendiagramm](design/01-klassendiagramm.md), [SD-03](design/02-sequenzdiagramme.md), [03-datenmodell](design/03-datenmodell.md), [07-datenbankschema](design/07-datenbankschema.md), [05-oberflaeche](design/05-oberflaeche.md) | `docs(design): …` |
| Code | `src/lib/domaene/fristen.ts`, `src/lib/anwendung/fristen.ts`, `sync.ts` (Abgabetermine), `uebersicht.ts`, `repository.ts`, `schema.ts`, `src/app/api/fristen/**`, `src/app/_komponenten/fristen.tsx`, `src/app/fristen/page.tsx`, `rahmen.tsx` | `feat: add domain model, Fristen rules …`, `feat: add application services including Fristen-Tracker`, `feat: add API route handlers and web UI …` |
| Tests | TC-U20–TC-U25, TC-I07, TC-I36, AT-12–AT-21, AT-M05–AT-M07 | `test: add unit, integration, architecture and acceptance tests` |

Ergebnis: alle genannten Tests bestanden ([Testbericht](testing/testbericht-2026-11-30.md)).

---

## CR-01 Entfernung der KI-Funktionen (10.11.2026)

Ausführlich in [CHANGELOG.md](../CHANGELOG.md) (Abschnitt „Entfernt (10.11.2026)“). Kurzfassung der Impact-Analyse:

| Ebene | Wirkung |
|---|---|
| Anforderungen | US-10, US-15, US-18, US-19, EP-06 entfallen; US-09 neu als Volltextsuche; NFR-02 bis NFR-04 umformuliert |
| Architektur | ADR-05, ADR-07, ADR-08 verworfen; Komponenten Tutor, Briefing, Agenten, LLM-Provider entfallen; InhaltsSucheService neu |
| Entwurf | Klassendiagramm, Sequenzdiagramm „Frage stellen“ → „Inhalte durchsuchen“, Datenmodell ohne Vektoren |
| Code/Tests | im Python-Code umgesetzt und getestet (154 Tests); mit CR-03 in TypeScript neu umgesetzt: `InhaltsSucheService`, Architekturtest TC-A06, AT-N02 |

## CR-03 Stack-Wechsel auf Next.js/TypeScript (26.11.2026)

Keine Änderung der fachlichen Anforderungen, aber aller technischen Artefakte: ADR-09 (ersetzt ADR-02), ADR-10 (Folgeentscheidung), Architekturstil (Technik je Schicht), Verteilung, gesamter Entwurf, gesamter Code und alle Tests (pytest → Vitest). Die Git-Historie wurde dabei bewusst nicht umgeschrieben; der Python-Stand ist bis Commit `3adea65` nachvollziehbar.
