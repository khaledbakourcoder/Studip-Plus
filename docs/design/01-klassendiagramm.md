# Klassendiagramm

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Neu gefasst am 30.11.2026 für die Umsetzung in Next.js/TypeScript (ADR-09). Der frühere Stand (Python, 10.11.2026) steht in der Git-Historie. Neu sind `Frist`, `FristenService` und die Schnittstellen in der Domäne. Maßgeblich ist der Code unter `src/lib/`.
>
> Geändert am 08.12.2026 (#38): Parametertypen aus den Signaturen im Code, Namen und Rollen der Assoziationen, Stereotypen. Multiplizitäten an das Schema angeglichen: Absender einer Nachricht ist optional (0..1), ein Kurs liegt in genau einem Semester.
>
> Geändert am 03.12.2026: Abgleich mit dem Code. Alle Klassen zeigen jetzt ihre Attribute und Operationen; ein Attribut pro Zeile. Ergänzt: `IStudIP.person`, `IFileStore.verschieben`, fehlende Felder von `Datei`, `Ordner`, `Nachricht`, `Kurs`, fehlende Operationen der Dienste, die Typen `QuellenTyp`, `Lehrende`, `Seite`, `Neuigkeit`, `SyncErgebnis`, `FristEingabe` und die Abschnitte von Ankündigungen und Nachrichten.

Das Diagramm zeigt die zentralen Klassen und Schnittstellen nach Schichten (Notation UML, Kursbuch Kapitel 4). Fachobjekte sind in TypeScript `interface`s ohne Verhalten; ihre Regeln stehen als reine Funktionen im selben Modul der Domäne (z. B. `dateiHatSichGeaendert`, `istDringend`). Im Diagramm sind diese Funktionen als Operationen des Fachobjekts gezeigt, zu dem sie gehören. Das Fachobjekt selbst ist dabei der erste Parameter und fällt im Diagramm weg. Funktionen, die kein einzelnes Objekt bearbeiten, sind statisch (unterstrichen, in Mermaid mit `$`).

Nicht gezeigt sind Konstanten (z. B. `MAX_DATEIGROESSE`, `SIGNAL_TAGE`), reine Hilfsfunktionen für Text und Anzeige (`tokensSchaetzen`, `endung`, `tageKurz`) und die Rückgabetypen der Dienste (`AnmeldeStatus`, `SyncFortschritt`, `OrdnerKnoten`, `FristMitModul`, `ModulZeile`, `MeinTag`, `NeuigkeitenFilter`). Diese sind Datenstrukturen ohne Verhalten und stehen in der Datei des jeweiligen Dienstes.

**Stereotypen:** `<<entity>>` Fachobjekt, das in der Datenbank gespeichert wird; `<<value>>` Wertobjekt ohne eigene Identität; `<<control>>` Anwendungsdienst, der einen Anwendungsfall steuert; `<<adapter>>` Infrastrukturklasse, die eine Schnittstelle der Domäne umsetzt; `<<interface>>` und `<<enumeration>>` wie in UML. Multiplizitäten und Rollennamen der Assoziationen folgen dem Datenbankschema (`src/lib/infrastruktur/schema.ts`).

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
        <<entity>>
        +id: string
        +name: string
    }
    class Semester {
        <<entity>>
        +id: string
        +titel: string
        +beginn: Date
        +ende: Date
        +istAktuell: boolean
        +semesterEnthaelt(zeitpunkt: Date) boolean
        +aktuellesSemester(liste: Semester[], jetzt: Date)$ Semester?
    }
    class Kurs {
        <<entity>>
        +id: string
        +titel: string
        +nummer: string?
        +dateibereichAktiv: boolean
        +startSemesterId: string?
        +endSemesterId: string?
        +semesterId: string?
        +modulId: string?
        +kursLiegtIn(aktuell: Semester, alle: Map~string, Semester~) boolean
    }
    class Person {
        <<entity>>
        +id: string
        +name: string?
    }
    class Lehrende {
        <<entity>>
        +personId: string
        +rolle: Lehrrolle
    }
    class Lehrrolle {
        <<enumeration>>
        dozent
        tutor
    }
    class Ordner {
        <<entity>>
        +id: string
        +kursId: string
        +name: string
        +typ: string
        +elternId: string?
        +lesbar: boolean
        +dateiAnzahl: number?
        +istAbgabeordner() boolean
    }
    class Datei {
        <<entity>>
        +id: string
        +ordnerId: string
        +dateiId: string
        +name: string
        +chdate: Date
        +groesse: number
        +mimeTyp: string?
        +nutzungsbedingung: string?
        +herunterladbar: boolean
        +status: DateiStatus
        +grund: string?
        +lokalerPfad: string?
        +markdownPfad: string?
        +inhaltHash: string?
        +gelesenAm: Date?
        +dateiHatSichGeaendert(alt: Datei) boolean
        +dateiIstUnterstuetzt() boolean
        +ausschlussgrund() string?
        +istNeuOderGeaendert() boolean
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
        <<entity>>
        +id: string
        +kursId: string
        +beginn: Date
        +ende: Date?
        +titel: string?
        +art: string?
        +raum: string?
        +gruppe: string?
        +faelltAus: boolean
        +terminLaeuft(jetzt: Date) boolean
        +istAbgabetermin() boolean
        +fristAusTermin(modulId: string) Frist
    }
    class Ankuendigung {
        <<entity>>
        +id: string
        +kursId: string
        +titel: string
        +inhalt: string
        +veroeffentlicht: Date
        +gelesenAm: Date?
    }
    class Nachricht {
        <<entity>>
        +id: string
        +betreff: string
        +inhalt: string
        +gesendet: Date
        +absenderId: string?
        +absenderName: string?
        +inStudipGelesen: boolean
        +gelesenAm: Date?
        +modulFuerNachricht(betreff: string, kandidaten: Modul[])$ Modul?
    }
    class Frist {
        <<entity>>
        +id: string
        +modulId: string
        +titel: string
        +faellig: Date
        +mitUhrzeit: boolean
        +herkunft: FristHerkunft
        +erledigtAm: Date?
        +verbleibendeTage(jetzt: Date) number
        +istDringend(jetzt: Date) boolean
        +istAnstehend(jetzt: Date) boolean
        +istWiederherstellbar(jetzt: Date) boolean
        +istAenderbar() boolean
        +nachFaelligkeit(a: Frist, b: Frist)$ number
    }
    class FristHerkunft {
        <<enumeration>>
        STUDIP
        EIGEN
    }
    class FristEingabe {
        <<value>>
        +modulId: string
        +titel: string
        +datum: string
        +uhrzeit: string?
        +fristPruefen(jetzt: Date) PruefErgebnis
    }
    class Abschnitt {
        <<entity>>
        +inhalt: string
        +seite: number?
    }
    class Seite {
        <<value>>
        +nummer: number?
        +text: string
    }
    class QuellenTyp {
        <<enumeration>>
        DATEI
        ANKUENDIGUNG
        NACHRICHT
    }
    class Treffer {
        <<value>>
        +quelleTyp: QuellenTyp
        +quelleId: string
        +titel: string
        +inhalt: string
        +seite: number?
        +datum: Date?
        +modulId: string?
        +modulName: string?
        +quelleBeschreiben() string
        +ausschnitt(laenge?: number) string
    }
    class Neuigkeit {
        <<value>>
        +typ: QuellenTyp
        +id: string
        +titel: string
        +unterzeile: string
        +datum: Date
        +gelesen: boolean
        +modulId: string?
        +modulName: string?
        +text: string
    }
    class SyncErgebnis {
        <<value>>
        +neu: number
        +geaendert: number
        +entfernt: number
        +uebersprungen: number
        +nichtLesbar: number
        +kurse: number
        +nachrichten: number
        +hinweise: string[]
        +leeresSyncErgebnis()$ SyncErgebnis
    }

    Modul "1" o-- "1..*" Kurs : umfasst
    Kurs "0..*" --> "1" Semester : läuft im
    Kurs "1" *-- "0..*" Ordner : hat
    Ordner "0..1 eltern" *-- "0..* unterordner" Ordner : enthält
    Ordner "1" *-- "0..*" Datei : enthält
    Datei --> "1" DateiStatus : hat Status
    Kurs "1" *-- "0..*" Termin : hat
    Kurs "1" *-- "0..*" Ankuendigung : hat
    Kurs "1" *-- "0..*" Lehrende : wird betreut von
    Lehrende "0..*" --> "1" Person : ist
    Lehrende --> "1" Lehrrolle : in Rolle
    Person "0..1 absender" -- "0..*" Nachricht : sendet
    Modul "1" *-- "0..*" Frist : hat
    Frist --> "1" FristHerkunft : stammt aus
    FristEingabe ..> Frist : wird zu
    Termin ..> Frist : fristAusTermin
    Datei "0..1" *-- "0..*" Abschnitt : geteilt in
    Ankuendigung "0..1" *-- "0..*" Abschnitt : geteilt in
    Nachricht "0..1" *-- "0..*" Abschnitt : geteilt in
    Seite ..> Abschnitt : wird geteilt in
    Treffer ..> Abschnitt : verweist auf Quelle
    Treffer --> "1" QuellenTyp : hat
    Neuigkeit --> "1" QuellenTyp : hat
```

## Anwendung und Schnittstellen

```mermaid
classDiagram
    direction TB
    class IStudIP {
        <<interface>>
        +nutzer() Promise~Person~
        +semester() Promise~Semester[]~
        +kurse(nutzerId: string) Promise~Kurs[]~
        +ordner(kursId: string) Promise~Ordner[]~
        +dateien(ordnerId: string) Promise~Datei[]~
        +herunterladen(dateiRefId: string) Promise~Uint8Array~
        +termine(kursId: string) Promise~Termin[]~
        +ankuendigungen(kursId: string) Promise~Ankuendigung[]~
        +nachrichten(nutzerId: string, seit: Date) Promise~Nachricht[]~
        +lehrende(kursId: string) Promise~Lehrende[]~
        +person(personId: string) Promise~Person?~
    }
    class IRepository {
        <<interface>>
        +transaktion(arbeit: Funktion~T~) T
        +einstellungLesen(schluessel: string) string?
        +einstellungSchreiben(schluessel: string, wert: string)
        +einstellungLoeschen(schluessel: string)
        +istErsterSync() boolean
        +syncBeginnen(jetzt: Date) number
        +syncBeenden(laufId: number, ergebnis: SyncErgebnis, status: string, jetzt: Date)
        +letzterSync() Date?
        +semesterSpeichern(semester: Semester)
        +kursSpeichern(kurs: Kurs)
        +personSpeichern(person: Person)
        +personenOhneNamen(ids: string[]) string[]
        +lehrendeSetzen(kursId: string, lehrende: Lehrende[])
        +ordnerSpeichern(ordner: Ordner)
        +dateienDesKurses(kursId: string) Map~string, Datei~
        +dateiSpeichern(datei: Datei, gelesenZuruecksetzen?: boolean)
        +dateiStatusSetzen(dateiId: string, status: DateiStatus, grund?: string)
        +markdownPfadSetzen(dateiId: string, pfad: string)
        +datei(dateiId: string) Datei?
        +gleicherInhaltIndiziert(inhaltHash: string, modulId: string, ausserDateiId: string) boolean
        +termineErsetzen(kursId: string, termine: Termin[])
        +termineZwischen(von: Date, bis: Date) TerminMitModul[]
        +kommendeTermine(modulId: string, ab: Date, anzahl: number) Termin[]
        +ankuendigungSpeichern(ankuendigung: Ankuendigung, alsGelesen: boolean) boolean
        +nachrichtSpeichern(nachricht: Nachricht) boolean
        +moduleFuerPerson(personId: string?) string[]
        +alsGelesen(typ: QuellenTyp, objektId: string, jetzt: Date) boolean
        +module() Modul[]
        +modul(modulId: string) Modul?
        +modulDetails(modulId: string) ModulDetails
        +neuigkeiten(modulId?: string) Neuigkeit[]
        +dateienDesModuls(modulId: string) DateiMitOrt[]
        +ordnerDesModuls(modulId: string) OrdnerEintrag[]
        +alleDateien() DateiMitOrt[]
        +fristenStudipErsetzen(modulId: string, fristen: Frist[])
        +fristSpeichern(frist: Frist)
        +frist(fristId: string) Frist?
        +fristLoeschen(fristId: string)
        +fristen(modulId?: string) Frist[]
    }
    class ISearchIndex {
        <<interface>>
        +dateiIndizieren(dateiId: string, modulId: string, abschnitte: Abschnitt[])
        +textIndizieren(typ: QuellenTyp, objektId: string, modulIds: string?[], abschnitte: Abschnitt[])
        +entfernen(typ: QuellenTyp, objektId: string)
        +suchen(anfrage: string, modulId?: string, anzahl?: number) Treffer[]
    }
    class IConverter {
        <<interface>>
        +zuSeiten(pfad: string) Promise~Seite[]~
    }
    class IFileStore {
        <<interface>>
        +dateiSpeichern(kurs: string, ordner: string[], name: string, inhalt: Uint8Array) string
        +markdownSpeichern(original: string, text: string) string
        +verschieben(alt: string, kurs: string, ordner: string[], name: string) string
        +kursordner(kurs: string) string
        +existiert(pfad: string) boolean
        +oeffnen(pfad: string)
    }
    class ICredentials {
        <<interface>>
        +lesen(konto: string) string?
        +speichern(konto: string, geheimnis: string)
        +loeschen(konto: string)
    }

    class AnmeldeService {

        <<control>>
        -fabrik: StudIPFabrik
        +anmelden(benutzer: string, passwort: string) Promise~Person~
        +client() IStudIP?
        +status() AnmeldeStatus
        +abmelden()
    }
    class SyncService {
        <<control>>
        -stand: SyncFortschritt
        -uhr: Uhr
        +synchronisieren(studip: IStudIP) Promise~SyncErgebnis~
        +fortschritt() SyncFortschritt
        -melden(felder: Partial~SyncFortschritt~)
        -ablauf(studip: IStudIP) Promise~SyncErgebnis~
        -neuAufbereitenFallsNoetig() Promise
        -bereich(ergebnis: SyncErgebnis, beschreibung: string, arbeit: Funktion~Promise~void~~) Promise
        -kursAbgleichen(studip: IStudIP, kurs: Kurs, erster: boolean, ergebnis: SyncErgebnis) Promise
        -dateienAbgleichen(studip: IStudIP, kurs: Kurs, erster: boolean, ergebnis: SyncErgebnis) Promise
        -dateiAbgleichen(kontext: Abgleichskontext, pfad: string[], datei: Datei, alt: Datei?) Promise
        -nachrichtenAbgleichen(studip: IStudIP, nutzer: Person, semester: Semester, ergebnis: SyncErgebnis) Promise
    }
    class Abgleichskontext {
        <<value>>
        +studip: IStudIP
        +kurs: Kurs
        +erster: boolean
        +ergebnis: SyncErgebnis
    }
    SyncService ..> Abgleichskontext : nutzt
    class AufbereitungService {
        <<control>>
        +aufbereiten(datei: Datei, modulId: string) Promise~DateiStatus~
        +textAufbereiten(typ: QuellenTyp, objektId: string, modulIds: string?[], titel: string, text: string)
        +entfernen(dateiId: string)
    }
    class InhaltsSucheService {
        <<control>>
        +suchen(anfrage: string, modulId?: string, anzahl?: number) Treffer[]
    }
    class NachrichtenService {
        <<control>>
        -uhr: Uhr
        +neuigkeiten(filter?: NeuigkeitenFilter) Neuigkeit[]
        +nachrichtenDesModuls(modulId: string) Neuigkeit[]
        +allgemeineNachrichten() Neuigkeit[]
        +alsGelesenMarkieren(typ: QuellenTyp, objektId: string) boolean
        +alleAlsGelesenMarkieren(filter?: NeuigkeitenFilter) number
        +ungelesenJeModul() Map~string?, number~
        +ungeleseneMailsJeModul() Map~string, number~
    }
    class DateienService {
        <<control>>
        +dateien(modulId: string, suche?: string, nurNeue?: boolean) DateiMitOrt[]
        +baum(modulId: string, suche?: string) OrdnerKnoten[]
        +suchen(suche: string, grenze?: number) DateiMitOrt[]
        +lokalerPfad(dateiId: string) string
        +oeffnen(dateiId: string)
        +ordnerOeffnen(modulId: string)
    }
    class FristenService {
        <<control>>
        -uhr: Uhr
        +anstehende(modulId?: string) FristMitModul[]
        +erledigte(modulId?: string) FristMitModul[]
        +naechsteJeModul() Map~string, number~
        +eintragen(eingabe: FristEingabe) Frist
        +aendern(fristId: string, eingabe: FristEingabe) Frist
        +loeschen(fristId: string)
        +abhaken(fristId: string, erledigt?: boolean) Frist
        -mitModul(fristen: Frist[]) FristMitModul[]
        -aenderbare(fristId: string) Frist
        -pruefen(eingabe: FristEingabe) Faelligkeit
    }
    class UebersichtService {
        <<control>>
        -uhr: Uhr
        +letzterSync() Date?
        +heute() Zeitraum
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

Die Abhängigkeiten eines Dienstes sind als Assoziation gezeigt und nicht noch einmal als Attribut. Im Code sind sie private Felder, die der Konstruktor setzt (Constructor Injection, `container.ts`). `Uhr` ist der Typ `() => Date`; Tests setzen damit eine feste Zeit. `Zeitraum` und `Faelligkeit` stehen für die anonymen Objekttypen `{ beginn, ende }` und `{ faellig, mitUhrzeit }`.

## Infrastruktur (Adapter)

Die Schnittstellen sind hier in Lollipop-Notation gezeigt (bereitgestellte Schnittstelle); ihre Operationen stehen im Diagramm „Anwendung und Schnittstellen“. `SqliteRepository` setzt alle 40 Operationen von `IRepository` um; sie sind dort aufgeführt und hier nicht wiederholt.

```mermaid
classDiagram
    direction LR
    class StudIPClient {
        <<adapter>>
        -basisUrl: string
        -abrufen: fetch
        -kopf: Record~string, string~
        -begrenzer: Begrenzer
        +nutzer() Promise~Person~
        +semester() Promise~Semester[]~
        +kurse(nutzerId: string) Promise~Kurs[]~
        +ordner(kursId: string) Promise~Ordner[]~
        +dateien(ordnerId: string) Promise~Datei[]~
        +herunterladen(dateiRefId: string) Promise~Uint8Array~
        +termine(kursId: string) Promise~Termin[]~
        +ankuendigungen(kursId: string) Promise~Ankuendigung[]~
        +nachrichten(nutzerId: string, seit: Date) Promise~Nachricht[]~
        +lehrende(kursId: string) Promise~Lehrende[]~
        +person(personId: string) Promise~Person?~
        -get(pfad: string, parameter?: Record~string, string|number~) Promise~Response~
        -json(pfad: string, parameter?: Record~string, string|number~) Promise~Antwort~
        -alle(pfad: string, parameter?: Record~string, string|number~, maxSeiten?: number) Promise~Ressource[]~
    }
    class Begrenzer {
        -maximum: number
        -laufend: number
        -wartend: Funktion[]
        +ausfuehren(aufgabe: Funktion~Promise~T~~) Promise~T~
    }
    class DemoStudIP {
        <<adapter>>
        -welt: DemoWelt
        +heruntergeladen: string[]
        +nutzer() Promise~Person~
        +semester() Promise~Semester[]~
        +kurse() Promise~Kurs[]~
        +ordner(kursId: string) Promise~Ordner[]~
        +dateien(ordnerId: string) Promise~Datei[]~
        +herunterladen(dateiRefId: string) Promise~Uint8Array~
        +termine(kursId: string) Promise~Termin[]~
        +ankuendigungen(kursId: string) Promise~Ankuendigung[]~
        +nachrichten(nutzerId: string, seit: Date) Promise~Nachricht[]~
        +lehrende(kursId: string) Promise~Lehrende[]~
        +person(personId: string) Promise~Person?~
        -kurs(kursId: string) DemoKurs
        -dateiInhalt(datei: DemoDatei) Promise~Uint8Array~
    }
    class DemoWelt {
        +runde: number
        +entfernt: Set~string~
        +umbenannt: Map~string, string~
        +uhr: Uhr
        +mitAenderungen: boolean
        -inhalte: Map
        -basis: Date
        +zweiteRunde: boolean
        +inhalt(name: string) Promise~Uint8Array~
        +chdate(datei: DemoDatei) Date
        +kurse() DemoKurs[]
    }
    class SqliteRepository {
        <<adapter>>
        -db: Datenbank
        +transaktion(arbeit: Funktion~T~) T
    }
    class Datenbank {
        +verbindung: better-sqlite3
        -tiefe: number
        +transaktion(arbeit: Funktion~T~) T
        +alle(sql: string, parameter: unknown[]) T[]
        +eine(sql: string, parameter: unknown[]) T?
        +ausfuehren(sql: string, parameter: unknown[]) Aenderung
        +schliessen()
    }
    class Fts5Suchindex {
        -db: Datenbank
        +dateiIndizieren(dateiId: string, modulId: string, abschnitte: Abschnitt[])
        +textIndizieren(typ: QuellenTyp, objektId: string, modulIds: string?[], abschnitte: Abschnitt[])
        +entfernen(typ: QuellenTyp, objektId: string)
        +suchen(eingabe: string, modulId: string?, anzahl: number) Treffer[]
    }
    class DateiConverter {
        <<adapter>>
        +zuSeiten(pfad: string) Promise~Seite[]~
    }
    class LokaleDateiablage {
        <<adapter>>
        +wurzel: string
        -oeffner: Oeffner
        +dateiSpeichern(kurs: string, ordner: string[], name: string, inhalt: Uint8Array) string
        +markdownSpeichern(original: string, text: string) string
        +verschieben(alt: string, kurs: string, ordner: string[], name: string) string
        +kursordner(kurs: string) string
        +existiert(pfad: string) boolean
        +oeffnen(pfad: string)
        -innerhalb(pfad: string) string
    }
    class KeyringStore {
        <<adapter>>
        -dienst: string
        -modul: KeyringModul?
        +lesen(konto: string) string?
        +speichern(konto: string, geheimnis: string)
        +loeschen(konto: string)
        -eintrag(konto: string) KeyringEntry
    }
    class SpeicherCredentials {
        <<adapter>>
        -daten: Map~string, string~
        +lesen(konto: string) string?
        +speichern(konto: string, geheimnis: string)
        +loeschen(konto: string)
    }

    StudIPClient --() IStudIP
    DemoStudIP --() IStudIP
    StudIPClient *-- Begrenzer
    DemoStudIP --> DemoWelt
    SqliteRepository --() IRepository
    SqliteRepository --> Datenbank
    Fts5Suchindex --() ISearchIndex
    Fts5Suchindex --> Datenbank
    DateiConverter --() IConverter
    LokaleDateiablage --() IFileStore
    KeyringStore --() ICredentials
    SpeicherCredentials --() ICredentials
```

`Begrenzer.maximum` setzt der Konstruktor von `StudIPClient`, Standardwert `MAX_PARALLEL = 4` (NFR-08). `SpeicherCredentials` hält Geheimnisse nur im Arbeitsspeicher und dient Tests und der Demo.

## Zuordnung zu Dateien und Anforderungen

| Klasse / Modul | Datei | Anforderungen |
|---|---|---|
| Fachobjekte, Fachregeln | `src/lib/domaene/modelle.ts` | US-04 AK2/AK4, US-05 AK3, US-09 AK3, NFR-04 |
| Frist, FristEingabe, Fristen-Regeln | `src/lib/domaene/fristen.ts` | US-12, US-14 |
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
| KeyringStore, SpeicherCredentials | `src/lib/infrastruktur/credentials.ts` | ADR-04, NFR-01 |
| DemoStudIP, DemoWelt | `src/lib/demo/studip.ts` | Demo und Tests |
