# Klassendiagramm und Paketstruktur


> **Überholt (26.11.2026):** Stack-Wechsel auf Next.js/TypeScript (ADR-09). Inhaltlich noch gültig, Technik-Bezüge (Python-Pakete, Dateinamen) sind zu überarbeiten.
> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.
>
> Geändert am 10.11.2026: Die KI-Klassen (`Antwort`, `Agent`, `EigeneDatei`, `TutorService`, `BriefingService`, `AgentenService`, `ILanguageModel`, `OllamaModel`, `OpenAIModel`) sind entfallen. Neu ist der `InhaltsSucheService`. `Frist` und `FristenService` sind Entwurf nach dem MVP und noch nicht im Code.

Der Detailentwurf verfeinert die Komponenten aus [02-komponenten.md](../architecture/02-komponenten.md) zu Klassen. Die Namen gelten auch im Code, damit die Traceability-Matrix Anforderung → Entwurf → Code → Test durchgängig ist.

## Fachklassen (Domäne)

```mermaid
classDiagram
    class Modul {
        <<entity>>
        +id: str
        +name: str
    }
    class Kurs {
        <<entity>>
        +id: str
        +titel: str
        +semester_id: str
        +dateibereich_aktiv: bool
    }
    class Ordner {
        <<entity>>
        +id: str
        +name: str
        +typ: str
    }
    class Datei {
        <<entity>>
        +id: str
        +datei_id: str
        +name: str
        +chdate: datetime
        +groesse: int
        +mime_typ: str
        +nutzungsbedingung: str
        +lokaler_pfad: str
        +status: DateiStatus
        +hat_sich_geaendert(lokal: Datei) bool
        +ist_unterstuetzt() bool
    }
    class Abschnitt {
        <<value>>
        +inhalt: str
        +seite: int
        +tokens: int
    }
    class Ankuendigung {
        <<entity>>
        +id: str
        +titel: str
        +inhalt: str
        +veroeffentlicht: datetime
    }
    class Frist {
        <<entity, nach dem MVP>>
        +id: str
        +titel: str
        +faellig: datetime
        +herkunft: Herkunft
        +erledigt: bool
        +verbleibende_tage(heute: date) int
        +ist_dringend(heute: date) bool
    }
    class Termin {
        <<entity>>
        +id: str
        +beginn: datetime
        +ende: datetime
        +titel: str
        +art: str
        +raum: str
        +faellt_aus: bool
        +laeuft(jetzt: datetime) bool
    }
    class Nachricht {
        <<entity>>
        +id: str
        +betreff: str
        +inhalt: str
        +gesendet: datetime
        +gelesen_am: datetime
    }
    class Person {
        <<entity>>
        +id: str
        +name: str
    }
    class Treffer {
        <<value>>
        +quelle_typ: QuellenTyp
        +titel: str
        +inhalt: str
        +seite: int
        +datum: datetime
        +modul_id: str
        +quelle_beschreiben() str
        +ausschnitt(laenge: int) str
    }
    class DateiStatus {
        <<enumeration>>
        NEU
        AKTUELL
        GEAENDERT
        ENTFERNT
        NICHT_LESBAR
        UEBERSPRUNGEN
    }
    class Herkunft {
        <<enumeration, nach dem MVP>>
        STUDIP
        EIGEN
    }
    class QuellenTyp {
        <<enumeration>>
        DATEI
        ANKUENDIGUNG
        NACHRICHT
    }

    Modul "1" o-- "1..*" Kurs : umfasst
    Kurs "1" *-- "0..*" Ordner : hat
    Ordner "1" *-- "0..*" Datei : enthält
    Datei "1" *-- "0..*" Abschnitt : geteilt in
    Modul "1" --> "0..*" Frist : hat
    Kurs "1" --> "0..*" Termin : hat
    Kurs "1" --> "0..*" Ankuendigung : hat
    Ankuendigung "1" *-- "0..*" Abschnitt : geteilt in
    Nachricht "1" *-- "0..*" Abschnitt : geteilt in
    Kurs "0..*" --> "0..*" Person : Lehrende
    Nachricht "0..*" --> "1" Person : Absender
    Datei ..> DateiStatus
    Frist ..> Herkunft
    Treffer ..> QuellenTyp
```

**Lesehilfe:** Ein Modul fasst Kurse zusammen (Aggregation, US-08). Ordner, Dateien und Abschnitte existieren nur mit ihrem Kurs (Komposition). Zu welchem Modul eine Nachricht gehört, wird nicht gespeichert, sondern über die Lehrenden der Kurse ermittelt (US-16 AK2). Ein `Treffer` ist ein Ergebnis der Inhaltssuche: ein Abschnitt mit seiner Quelle.

| Operation | Regel | Anforderung |
|---|---|---|
| `Datei.hat_sich_geaendert` | `chdate`, `groesse` oder `datei_id` unterscheiden sich | US-05 AK3 |
| `Datei.ist_unterstuetzt` | Dateityp in der Liste, höchstens 50 MB, herunterladbar | US-04 AK4 |
| `Frist.verbleibende_tage` | Kalendertage bis zum Fälligkeitstag, morgen = 1 (nach dem MVP) | US-12 AK1 |
| `Frist.ist_dringend` | höchstens 4 verbleibende Tage (nach dem MVP) | US-12 AK4 |
| `Termin.laeuft` | `beginn <= jetzt <= ende` | US-13 AK3 |
| `Treffer.quelle_beschreiben` | Modul, dann Datei mit Seite bzw. Folie oder Titel mit Datum | US-09 AK3, NFR-04 |
| `Treffer.ausschnitt` | Inhalt auf einer Zeile, höchstens 300 Zeichen | US-09 AK3 |

## Dienste und Schnittstellen

```mermaid
classDiagram
    direction LR
    class AnmeldeService {
        +anmelden(benutzer: str, passwort: str) Person
        +status() dict
    }
    class SyncService {
        +synchronisieren(client: IStudIP) SyncErgebnis
        -kurs_abgleichen(kurs: Kurs) void
    }
    class AufbereitungService {
        +aufbereiten(datei: Datei, modul_id: str) DateiStatus
        +text_aufbereiten(typ: QuellenTyp, objekt_id: str, modul_ids: list~str~, titel: str, text: str) void
        +entfernen(datei_id: str) void
    }
    class InhaltsSucheService {
        +suchen(anfrage: str, modul_id: str, anzahl: int) list~Treffer~
    }
    class UebersichtService {
        +mein_tag() MeinTag
        +module() list~ModulZeile~
    }
    class NachrichtenService {
        +neuigkeiten(modul_id: str, typ: QuellenTyp, nur_ungelesen: bool, allgemein: bool) list~Neuigkeit~
        +als_gelesen_markieren(typ: QuellenTyp, objekt_id: str) bool
        +alle_als_gelesen_markieren(modul_id: str, typ: QuellenTyp, allgemein: bool) int
    }
    class DateienService {
        +dateien(modul_id: str, suche: str, ordner: str, nur_neue: bool) list~DateiEintrag~
        +ordner(modul_id: str) dict
        +suchen(suche: str) list~DateiEintrag~
        +oeffnen(datei_id: str) void
        +ordner_oeffnen(modul_id: str) void
    }
    class FristenService {
        <<nach dem MVP>>
        +anstehend(modul_id: str) list~Frist~
        +eintragen(modul_id: str, titel: str, faellig: datetime) Frist
        +abhaken(frist_id: str) void
    }

    class IStudIP {
        <<interface>>
        +nutzer() Person
        +semester() list~Semester~
        +kurse(nutzer_id: str) list~Kurs~
        +ordner(kurs_id: str) list~Ordner~
        +dateien(ordner_id: str) list~Datei~
        +herunterladen(datei_ref_id: str) bytes
        +termine(kurs_id: str) list~Termin~
        +ankuendigungen(kurs_id: str) list~Ankuendigung~
        +nachrichten(nutzer_id: str, seit: datetime) list~Nachricht~
        +lehrende(kurs_id: str) list
    }
    class ISearchIndex {
        <<interface>>
        +datei_indizieren(datei_id: str, modul_id: str, abschnitte: list~Abschnitt~) void
        +text_indizieren(typ: QuellenTyp, objekt_id: str, modul_ids: list~str~, abschnitte: list~Abschnitt~) void
        +entfernen(typ: QuellenTyp, objekt_id: str) void
        +suchen(anfrage: str, modul_id: str, anzahl: int) list~Treffer~
    }
    class IRepository {
        <<interface>>
    }
    class ICredentials {
        <<interface>>
        +lesen(konto: str) str
        +speichern(konto: str, geheimnis: str) void
        +loeschen(konto: str) void
    }
    class IFileStore {
        <<interface>>
        +datei_speichern(kurs: str, ordner: list, name: str, inhalt: bytes) Path
        +markdown_speichern(original: Path, text: str) Path
        +kursordner(kurs: str) Path
        +oeffnen(pfad: Path) void
    }
    class IConverter {
        <<interface>>
        +zu_seiten(pfad: Path) list~Seite~
    }

    IStudIP <|.. StudIPClient
    ISearchIndex <|.. Fts5Suchindex
    IRepository <|.. SqliteRepository
    ICredentials <|.. KeyringStore
    IFileStore <|.. LokaleDateiablage
    IConverter <|.. MarkItDownConverter

    AnmeldeService ..> ICredentials
    AnmeldeService ..> IStudIP
    AnmeldeService ..> IRepository
    SyncService ..> IStudIP
    SyncService ..> IRepository
    SyncService ..> IFileStore
    SyncService ..> AufbereitungService
    AufbereitungService ..> IConverter
    AufbereitungService ..> ISearchIndex
    InhaltsSucheService ..> ISearchIndex
    UebersichtService ..> IRepository
    UebersichtService ..> NachrichtenService
    NachrichtenService ..> IRepository
    DateienService ..> IRepository
    DateienService ..> IFileStore
    FristenService ..> IRepository
```

| Dienst | User Stories |
|---|---|
| AnmeldeService | US-01, US-02, US-03 |
| SyncService | US-04, US-05, US-06, US-11, US-13, US-16 (Laden) |
| AufbereitungService | US-07, US-09 AK2 (Ankündigungen, Nachrichten) |
| InhaltsSucheService | US-08, US-09 |
| UebersichtService | US-13, US-11 (Kennzahlen unter „Mein Tag“) |
| NachrichtenService | US-11 AK5, US-16 |
| DateienService | US-17 |
| FristenService (nach dem MVP) | US-12, US-14 |

Der `InhaltsSucheService` hängt nur von `ISearchIndex` ab, nicht von `IStudIP`, `ICredentials` oder `NachrichtenService` (NFR-02). Ein Architekturtest prüft das. Die Quelle jedes `Treffer`s stammt aus dem Suchindex. So ist NFR-04 durch den Aufbau erfüllt.

Ankündigungen und Nachrichten kommen beim Sync über `AufbereitungService.text_aufbereiten` in den Suchindex. Eine leere `modul_id` durchsucht alle Module (US-09 AK7). `anzahl` ist höchstens 20. Den Lesestatus für Nachrichten, Ankündigungen und neue Dateien verwaltet der `NachrichtenService` über die Spalten `gelesen_am` (US-11 AK5, US-16 AK5, siehe [07-datenbankschema.md](07-datenbankschema.md)).

## Paketstruktur (Entwicklungssicht)

```
src/studip_tutor/
├── praesentation/        Weboberfläche: HTML, CSS, JavaScript, lokale Schriften
├── steuerung/            api.py – FastAPI-Router, wandelt HTTP in Dienstaufrufe
├── anwendung/            anmeldung.py, sync.py, aufbereitung.py, inhaltssuche.py,
│                         nachrichten.py, dateien.py, uebersicht.py (Daten für „Mein Tag“);
│                         nach dem MVP: fristen.py
├── demo/                 erfundenes Stud.IP für Demo-Modus und Tests
├── domaene/              modelle.py – Fachklassen und Aufzählungen
├── infrastruktur/
│   ├── studip_client.py
│   ├── credentials.py
│   ├── repository.py
│   ├── dateiablage.py
│   ├── converter.py
│   └── suchindex.py
└── start.py              verdrahtet alle Objekte und startet den Server auf 127.0.0.1
tests/
├── unit/                 Fachregeln, Dienste mit Test-Adaptern
├── integration/          Stud.IP-Client gegen aufgezeichnete Antworten, SQLite, HTTP-API
├── akzeptanz/            aus den Akzeptanzkriterien abgeleitet
└── architektur/          prüft die verbotenen Abhängigkeiten (NFR-02)
```

Die Schnittstellen (`I…`) sind als `typing.Protocol` in den Modulen der Infrastrukturschicht definiert. Dienste importieren nur diese Protokolle, nie die konkreten Klassen. Welche Klasse eine Schnittstelle erfüllt, entscheidet allein `start.py`.
