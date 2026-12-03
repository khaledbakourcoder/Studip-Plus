# Klassendiagramm

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.
>
> Neu gefasst am 30.11.2026 für die Umsetzung in Next.js/TypeScript (ADR-09). Der frühere Stand (Python, 10.11.2026) steht in der Git-Historie. Neu sind `Frist`, `FristenService` und die Schnittstellen in der Domäne. Maßgeblich ist der Code unter `src/lib/`.

Das Diagramm zeigt die zentralen Klassen und Schnittstellen nach Schichten (Notation UML, Kursbuch Kapitel 4). Fachobjekte sind in TypeScript `interface`s ohne Verhalten; ihre Regeln stehen als reine Funktionen im selben Modul der Domäne (z. B. `dateiHatSichGeaendert`, `istDringend`). Im Diagramm sind diese Funktionen als Operationen des Fachobjekts gezeigt, zu dem sie gehören.

## Paketstruktur (Entwicklungssicht)

```
src/
├── app/                        Präsentation und Steuerung (Next.js App Router)
│   ├── page.tsx, modul/[id]/, fristen/, neuigkeiten/, dateien/   Seiten
│   ├── _komponenten/           React-Komponenten (Rahmen, Suche, Fristen, Dateibaum, Zeitleiste …)
│   └── api/**/route.ts         Route Handlers (HTTP-API)
└── lib/
    ├── steuerung/              gemeinsame Prüfung und Fehlerbehandlung der Route Handlers
    ├── container.ts            Composition Root: wählt die Adapter und baut die Dienste
    ├── anwendung/              Dienste (je Anwendungsfall eine Klasse)
    ├── domaene/                Fachobjekte, Fachregeln, Fehler, Schnittstellen
    ├── infrastruktur/          Adapter: Stud.IP, Schlüsselbund, SQLite, Suchindex, Ablage, Converter
    └── demo/                   erfundenes Stud.IP für Demo und Tests
```

## Domäne

```mermaid
classDiagram
    direction LR
    class Modul {
        +id: string
        +name: string
    }
    class Kurs {
        +id: string
        +titel: string
        +nummer: string?
        +dateibereichAktiv: boolean
        +startSemesterId: string?
        +endSemesterId: string?
        +kursLiegtIn(aktuell, alle) boolean
    }
    class Semester {
        +id, titel: string
        +beginn, ende: Date
        +istAktuell: boolean
        +aktuellesSemester(liste, jetzt) Semester?
    }
    class Ordner {
        +id, kursId, name, typ: string
        +elternId: string?
        +istAbgabeordner() boolean
    }
    class Datei {
        +id, ordnerId, dateiId, name: string
        +chdate: Date
        +groesse: number
        +status: DateiStatus
        +grund: string?
        +lokalerPfad, markdownPfad, inhaltHash: string?
        +gelesenAm: Date?
        +dateiHatSichGeaendert(alt) boolean
        +ausschlussgrund() string?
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
    class Termin {
        +id, kursId: string
        +beginn: Date
        +ende: Date?
        +titel, art, raum, gruppe: string?
        +faelltAus: boolean
        +terminLaeuft(jetzt) boolean
    }
    class Ankuendigung {
        +id, kursId, titel, inhalt: string
        +veroeffentlicht: Date
        +gelesenAm: Date?
    }
    class Nachricht {
        +id, betreff, inhalt: string
        +gesendet: Date
        +absenderId: string?
        +inStudipGelesen: boolean
        +gelesenAm: Date?
    }
    class Person {
        +id: string
        +name: string?
    }
    class Frist {
        +id, modulId, titel: string
        +faellig: Date
        +mitUhrzeit: boolean
        +herkunft: FristHerkunft
        +erledigtAm: Date?
        +verbleibendeTage(jetzt) number
        +istDringend(jetzt) boolean
        +istAnstehend(jetzt) boolean
        +istWiederherstellbar(jetzt) boolean
        +istAenderbar() boolean
    }
    class FristHerkunft {
        <<enumeration>>
        STUDIP
        EIGEN
    }
    class Treffer {
        +quelleTyp: QuellenTyp
        +quelleId, titel, inhalt: string
        +seite: number?
        +datum: Date?
        +modulId, modulName: string?
        +quelleBeschreiben() string
        +ausschnitt(300) string
    }
    class Abschnitt {
        +inhalt: string
        +seite: number?
    }

    Modul "1" o-- "1..*" Kurs
    Kurs "1" *-- "0..*" Ordner
    Ordner "1" *-- "0..*" Ordner : Unterordner
    Ordner "1" *-- "0..*" Datei
    Datei --> DateiStatus
    Kurs "1" *-- "0..*" Termin
    Kurs "1" *-- "0..*" Ankuendigung
    Kurs "0..*" -- "0..*" Person : lehrt
    Person "1" -- "0..*" Nachricht : sendet
    Modul "1" *-- "0..*" Frist
    Frist --> FristHerkunft
    Termin ..> Frist : istAbgabetermin / fristAusTermin
    Datei "1" *-- "0..*" Abschnitt
    Treffer ..> Abschnitt : verweist auf Quelle
```

## Anwendung und Schnittstellen

```mermaid
classDiagram
    direction TB
    class IStudIP {
        <<interface>>
        +nutzer() Promise~Person~
        +semester() Promise~Semester[]~
        +kurse(nutzerId) Promise~Kurs[]~
        +ordner(kursId) Promise~Ordner[]~
        +dateien(ordnerId) Promise~Datei[]~
        +herunterladen(id) Promise~Uint8Array~
        +termine(kursId) Promise~Termin[]~
        +ankuendigungen(kursId) Promise~Ankuendigung[]~
        +nachrichten(nutzerId, seit) Promise~Nachricht[]~
        +lehrende(kursId) Promise~Lehrende[]~
    }
    class IRepository {
        <<interface>>
        +transaktion(arbeit) T
        +dateiSpeichern(datei, gelesenZuruecksetzen)
        +neuigkeiten(modulId) Neuigkeit[]
        +fristen(modulId) Frist[]
        +fristSpeichern(frist)
        +fristenStudipErsetzen(modulId, fristen)
        +kommendeTermine(modulId, ab, n) Termin[]
        …
    }
    class ISearchIndex {
        <<interface>>
        +dateiIndizieren(dateiId, modulId, abschnitte)
        +textIndizieren(typ, id, modulIds, abschnitte)
        +entfernen(typ, id)
        +suchen(anfrage, modulId, anzahl) Treffer[]
    }
    class IConverter {
        <<interface>>
        +zuSeiten(pfad) Promise~Seite[]~
    }
    class IFileStore {
        <<interface>>
        +dateiSpeichern(kurs, ordner, name, inhalt) string
        +markdownSpeichern(original, text) string
        +kursordner(kurs) string
        +existiert(pfad) boolean
        +oeffnen(pfad)
    }
    class ICredentials {
        <<interface>>
        +lesen(konto) string?
        +speichern(konto, geheimnis)
        +loeschen(konto)
    }

    class AnmeldeService {
        +anmelden(benutzer, passwort) Promise~Person~
        +client() IStudIP?
        +status() AnmeldeStatus
        +abmelden()
    }
    class SyncService {
        -stand: SyncFortschritt
        +synchronisieren(studip) Promise~SyncErgebnis~
        +fortschritt() SyncFortschritt
    }
    class AufbereitungService {
        +aufbereiten(datei, modulId) Promise~DateiStatus~
        +textAufbereiten(typ, id, modulIds, titel, text)
        +entfernen(dateiId)
    }
    class InhaltsSucheService {
        +suchen(anfrage, modulId, anzahl=20) Treffer[]
    }
    class NachrichtenService {
        +neuigkeiten(filter) Neuigkeit[]
        +alsGelesenMarkieren(typ, id) boolean
        +alleAlsGelesenMarkieren(filter) number
        +ungelesenJeModul() Map
    }
    class DateienService {
        +baum(modulId, suche) OrdnerKnoten[]
        +suchen(suche) DateiMitOrt[]
        +oeffnen(dateiId)
        +ordnerOeffnen(modulId)
    }
    class FristenService {
        +anstehende(modulId) FristMitModul[]
        +erledigte(modulId) FristMitModul[]
        +naechsteJeModul() Map
        +eintragen(eingabe) Frist
        +aendern(id, eingabe) Frist
        +loeschen(id)
        +abhaken(id, erledigt) Frist
    }
    class UebersichtService {
        +meinTag() MeinTag
        +module() ModulZeile[]
    }

    AnmeldeService --> ICredentials
    AnmeldeService --> IRepository
    AnmeldeService ..> IStudIP : erzeugt über StudIPFabrik
    SyncService --> IRepository
    SyncService --> IFileStore
    SyncService --> AufbereitungService
    SyncService ..> IStudIP
    AufbereitungService --> IConverter
    AufbereitungService --> ISearchIndex
    AufbereitungService --> IFileStore
    AufbereitungService --> IRepository
    InhaltsSucheService --> ISearchIndex
    NachrichtenService --> IRepository
    DateienService --> IRepository
    DateienService --> IFileStore
    FristenService --> IRepository
    UebersichtService --> IRepository
    UebersichtService --> NachrichtenService
    UebersichtService --> FristenService
```

## Infrastruktur (Adapter)

```mermaid
classDiagram
    direction LR
    class StudIPClient {
        -begrenzer: Begrenzer
        -get(pfad) Promise~Response~
        -alle(pfad) Promise~Ressource[]~
    }
    class Begrenzer {
        -maximum = 4
        +ausfuehren(aufgabe) Promise
    }
    class SqliteRepository
    class Datenbank {
        +verbindung: better-sqlite3
        +transaktion(arbeit) T
    }
    class Fts5Suchindex
    class DateiConverter
    class LokaleDateiablage {
        +wurzel: string
        -innerhalb(pfad) string
    }
    class KeyringStore
    class SpeicherCredentials
    class DemoStudIP

    IStudIP <|.. StudIPClient
    IStudIP <|.. DemoStudIP
    StudIPClient *-- Begrenzer
    IRepository <|.. SqliteRepository
    SqliteRepository --> Datenbank
    ISearchIndex <|.. Fts5Suchindex
    Fts5Suchindex --> Datenbank
    IConverter <|.. DateiConverter
    IFileStore <|.. LokaleDateiablage
    ICredentials <|.. KeyringStore
    ICredentials <|.. SpeicherCredentials
```

## Zuordnung zu Dateien und Anforderungen

| Klasse / Modul | Datei | Anforderungen |
|---|---|---|
| Fachobjekte, Fachregeln | `src/lib/domaene/modelle.ts` | US-04 AK2/AK4, US-05 AK3, US-09 AK3, NFR-04 |
| Frist, Fristen-Regeln | `src/lib/domaene/fristen.ts` | US-12, US-14 |
| Fehlerklassen | `src/lib/domaene/fehler.ts` | US-01 AK2/AK3, US-14 AK3/AK6 |
| Schnittstellen I* | `src/lib/domaene/schnittstellen.ts` | NFR-02 (Dependency Inversion) |
| AnmeldeService | `src/lib/anwendung/anmeldung.ts` | US-01, US-02, US-03 |
| SyncService | `src/lib/anwendung/sync.ts` | US-04, US-05, US-06 AK1, US-12, US-16 AK1, NFR-06 |
| AufbereitungService | `src/lib/anwendung/aufbereitung.ts` | US-07 |
| InhaltsSucheService | `src/lib/anwendung/inhaltssuche.ts` | US-09, NFR-02 |
| NachrichtenService | `src/lib/anwendung/nachrichten.ts` | US-11, US-16 |
| DateienService | `src/lib/anwendung/dateien.ts` | US-17 |
| FristenService | `src/lib/anwendung/fristen.ts` | US-12, US-14 |
| UebersichtService | `src/lib/anwendung/uebersicht.ts` | US-12 AK1/AK3, US-13 |
| StudIPClient, Begrenzer | `src/lib/infrastruktur/studip-client.ts` | NFR-08, nur GET |
| SqliteRepository, Datenbank | `src/lib/infrastruktur/repository.ts`, `datenbank.ts`, `schema.ts` | ADR-03, NFR-06 |
| Fts5Suchindex | `src/lib/infrastruktur/suchindex.ts` | ADR-06, US-09 |
| DateiConverter | `src/lib/infrastruktur/converter.ts` | ADR-10, US-07 AK2 |
| LokaleDateiablage | `src/lib/infrastruktur/dateiablage.ts` | US-04 AK1/AK5, US-17 AK4/AK5 |
| KeyringStore | `src/lib/infrastruktur/credentials.ts` | ADR-04, NFR-01 |
