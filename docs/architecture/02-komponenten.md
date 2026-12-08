# Komponenten (logische Sicht)

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: TutorService, BriefingService, AgentenService, EinstellungenService und LLMProvider sind entfallen. Neu ist der InhaltsSucheService.
>
> Geändert am 30.11.2026: Umsetzung in Next.js/TypeScript (ADR-09). Neu sind der FristenService (US-12, US-14) und der Adapter-Wechsel des Converters (ADR-10). Die Schnittstellen liegen jetzt in der Domäne (`src/lib/domaene/schnittstellen.ts`), damit weder Anwendung noch Infrastruktur von einer höheren Schicht abhängen. Stand: Code vom 30.11.2026.

## Komponentendiagramm

Kästen sind Komponenten, Pfeile bedeuten „nutzt die Schnittstelle“. Die Beschriftung nennt die Schnittstelle. Jede Schicht nutzt nur Schichten darunter. Die Adapter der Infrastruktur setzen Schnittstellen um, die in der Domäne definiert sind (Dependency Inversion); verdrahtet werden sie nur in der Composition Root `src/lib/container.ts`.

```mermaid
flowchart TB
    subgraph P["Präsentation (src/app, React)"]
        UI["Weboberfläche"]
    end
    subgraph S["Steuerung (src/app/api, src/lib/steuerung)"]
        API["HTTP-API (Route Handlers)"]
    end
    subgraph A["Anwendung (src/lib/anwendung)"]
        AUTH["AnmeldeService"]
        SYNC["SyncService"]
        CONV["AufbereitungService"]
        SUCHE["InhaltsSucheService"]
        UEB["UebersichtService"]
        MSG["NachrichtenService"]
        DAT["DateienService"]
        FRI["FristenService"]
    end
    subgraph D["Domäne (src/lib/domaene)"]
        DOM["Modul · Kurs · Datei · Termin · Ankündigung · Nachricht · Treffer · Frist<br/>Fachregeln · Schnittstellen I*"]
    end
    subgraph I["Infrastruktur (src/lib/infrastruktur)"]
        STUDIP["StudIPClient"]
        CRED["KeyringStore"]
        REPO["SqliteRepository"]
        FILES["LokaleDateiablage"]
        MD["DateiConverter (unpdf, jszip)"]
        IDX["Fts5Suchindex"]
    end

    UI -- "HTTP/JSON" --> API
    API --> AUTH & SYNC & SUCHE & UEB & MSG & DAT & FRI
    AUTH -- ICredentials --> CRED
    AUTH -- IStudIP --> STUDIP
    AUTH -- IRepository --> REPO
    SYNC -- IStudIP --> STUDIP
    SYNC -- IRepository --> REPO
    SYNC -- IFileStore --> FILES
    SYNC --> CONV
    CONV -- IConverter --> MD
    CONV -- ISearchIndex --> IDX
    SUCHE -- ISearchIndex --> IDX
    UEB --> MSG
    UEB --> FRI
    UEB -- IRepository --> REPO
    MSG -- IRepository --> REPO
    DAT -- IRepository --> REPO
    DAT -- IFileStore --> FILES
    FRI -- IRepository --> REPO
    A -. nutzt .-> D
    I -. setzt um .-> D
```

**Legende**

| Element | Bedeutung |
|---|---|
| Rechteck | Komponente (Klasse oder Modul) |
| Rahmen (Subgraph) | Schicht mit Ordner im Code |
| Durchgezogener Pfeil mit Beschriftung | Komponente nutzt die genannte Schnittstelle (benötigte Schnittstelle) |
| Durchgezogener Pfeil ohne Beschriftung | Direkter Aufruf eines Dienstes derselben Schicht bzw. der Steuerung |
| Gestrichelter Pfeil „nutzt“ | Abhängigkeit einer ganzen Schicht von der Domäne |
| Gestrichelter Pfeil „setzt um“ | Adapter implementieren Schnittstellen `I*` der Domäne (bereitgestellte Schnittstelle) |

## Verbotene Abhängigkeiten (NFR-02)

| Komponente | darf nicht nutzen | Grund |
|---|---|---|
| InhaltsSucheService | StudIPClient, Schlüsselbund, NachrichtenService, Netzwerk | Die Suche braucht nur den lokalen Index. Je weniger Zugriffe, desto kleiner die Angriffsfläche (QS-01). |
| Anwendung | Infrastruktur | Dienste kennen nur Schnittstellen der Domäne. |
| Infrastruktur | Anwendung, Steuerung, Präsentation | Adapter kennen nur die Domäne. |
| Domäne | alles andere, auch npm-Pakete | Fachregeln bleiben ohne Technik testbar. |
| Präsentation | alles außer HTTP | Die Oberfläche spricht nur über die API mit dem Server. |

Der Architekturtest `tests/architektur/abhaengigkeiten.test.ts` (TC-A01 bis TC-A06) liest die `import`-Anweisungen aller Dateien unter `src/` und prüft diese Regeln bei jedem Testlauf.

## Komponenten und Verantwortung

| Komponente | Datei | Schicht | Verantwortung | User Stories |
|---|---|---|---|---|
| Weboberfläche | `src/app/**/page.tsx`, `src/app/_komponenten/` | Präsentation | „Mein Tag“, Modulansicht mit Suche und Seitenleiste, Fristen, Neuigkeiten, Dateien, Anmeldung | alle sichtbaren |
| HTTP-API | `src/app/api/**/route.ts`, `src/lib/steuerung/` | Steuerung | nimmt Anfragen an, prüft Host und Ursprung (ADR-12), ruft Dienste auf, liefert JSON | – |
| AnmeldeService | `anwendung/anmeldung.ts` | Anwendung | Anmelden, Zugangsdaten sichern, Status, Abmelden | US-01, US-02, US-03 |
| SyncService | `anwendung/sync.ts` | Anwendung | Kurse, Ordner, Dateien, Termine, Ankündigungen, Nachrichten abgleichen; Delta; Entfernen; Fristen aus Abgabeterminen | US-04, US-05, US-06 (AK1), US-11, US-12, US-13, US-16 |
| AufbereitungService | `anwendung/aufbereitung.ts` | Anwendung | Dateien in Markdown mit Seitenmarken umwandeln, in Abschnitte teilen und indizieren | US-07, US-09, US-16 AK6 |
| InhaltsSucheService | `anwendung/inhaltssuche.ts` | Anwendung | Volltextsuche je Modul oder über alle Module, höchstens 20 Treffer | US-08 AK1, US-09 |
| UebersichtService | `anwendung/uebersicht.ts` | Anwendung | „Mein Tag“: Termine, Kennzahlen, Fristen, Neues, Module mit Kurzinfos | US-12 AK1/AK3, US-13 |
| NachrichtenService | `anwendung/nachrichten.ts` | Anwendung | Neuigkeiten, Nachrichten je Modul und „Allgemein“, Lesestatus nur lokal | US-11, US-16 |
| DateienService | `anwendung/dateien.ts` | Anwendung | Ordnerbaum, Namensfilter, Dateien und Ordner öffnen | US-17 |
| FristenService | `anwendung/fristen.ts` | Anwendung | anstehende Fristen, eintragen, ändern, löschen, abhaken | US-12, US-14 |
| StudIPClient | `infrastruktur/studip-client.ts` | Infrastruktur | JSON:API über HTTPS mit Basic Auth, nur GET, Paginierung, höchstens 4 parallele Anfragen | – |
| KeyringStore | `infrastruktur/credentials.ts` | Infrastruktur | Schlüsselbund des Betriebssystems (`@napi-rs/keyring`) | – |
| SqliteRepository | `infrastruktur/repository.ts` | Infrastruktur | SQLite-Datenbank (`better-sqlite3`) für Fachobjekte und Sync-Zustand | – |
| LokaleDateiablage | `infrastruktur/dateiablage.ts` | Infrastruktur | Originaldateien und Markdown im lokalen Ordner, Öffnen mit dem Standardprogramm | – |
| DateiConverter | `infrastruktur/converter.ts` | Infrastruktur | Text je Seite/Folie aus PDF, PPTX, DOCX, XLSX, CSV, TXT (ADR-10) | – |
| Fts5Suchindex | `infrastruktur/suchindex.ts` | Infrastruktur | SQLite FTS5 mit BM25 über Abschnitte aus Dateien, Ankündigungen und Nachrichten | – |
| Demo-Stud.IP | `src/lib/demo/` | (Testhilfe) | erfundenes Stud.IP für Demo-Modus und Tests, erfüllt `IStudIP` | – |

## Schnittstellen

| Schnittstelle | Angeboten von | Operationen |
|---|---|---|
| HTTP/JSON | HTTP-API | `GET /api/status`, `POST /api/anmelden`, `POST /api/abmelden`, `GET/POST /api/sync`, `GET /api/navigation`, `GET /api/mein-tag`, `GET /api/module/{id}`, `GET /api/module/{id}/dateien?q=`, `POST /api/module/{id}/ordner-oeffnen`, `GET /api/neuigkeiten?modul=&typ=&ungelesen=&allgemein=`, `POST /api/gelesen`, `POST /api/gelesen/alle`, `GET /api/suche?q=&modul=`, `POST /api/dateien/{id}/oeffnen`, `GET/POST /api/fristen`, `PUT/DELETE /api/fristen/{id}`, `POST /api/fristen/{id}/abhaken` |
| IStudIP | StudIPClient | `nutzer()`, `semester()`, `kurse(nutzerId)`, `ordner(kursId)`, `dateien(ordnerId)`, `herunterladen(dateiRefId)`, `termine(kursId)`, `ankuendigungen(kursId)`, `nachrichten(nutzerId, seit)`, `lehrende(kursId)`, `person(personId)` – alle asynchron |
| ICredentials | KeyringStore | `lesen(konto)`, `speichern(konto, geheimnis)`, `loeschen(konto)` |
| IRepository | SqliteRepository | Lesen und Schreiben der Fachobjekte, Fristen und des Sync-Zustands; `transaktion(arbeit)` |
| IFileStore | LokaleDateiablage | `dateiSpeichern(kurs, ordner, name, inhalt)`, `markdownSpeichern(original, text)`, `kursordner(kurs)`, `existiert(pfad)`, `oeffnen(pfad)` |
| IConverter | DateiConverter | `zuSeiten(pfad)` liefert Text je Seite bzw. Folie |
| ISearchIndex | Fts5Suchindex | `dateiIndizieren(...)`, `textIndizieren(...)`, `entfernen(typ, objekt)`, `suchen(anfrage, modul, anzahl)` – höchstens `anzahl` Abschnitte mit Quelle, nach BM25 geordnet; ohne `modul` über alle Module (US-09 AK7) |

Die Signaturen stehen vollständig in `src/lib/domaene/schnittstellen.ts`.
