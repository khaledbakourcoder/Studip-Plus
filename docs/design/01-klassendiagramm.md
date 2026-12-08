# Klassendiagramm

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Neu gefasst am 30.11.2026 für die Umsetzung in Next.js/TypeScript (ADR-09). Der frühere Stand (Python, 10.11.2026) steht in der Git-Historie. Neu sind `Frist`, `FristenService` und die Schnittstellen in der Domäne. Maßgeblich ist der Code unter `src/lib/`.
>
> Geändert am 03.12.2026: Abgleich mit dem Code. Alle Klassen zeigen jetzt ihre Attribute und Operationen; ein Attribut pro Zeile. Ergänzt: `IStudIP.person`, `IFileStore.verschieben`, fehlende Felder von `Datei`, `Ordner`, `Nachricht`, `Kurs`, fehlende Operationen der Dienste, die Typen `QuellenTyp`, `Lehrende`, `Seite`, `Neuigkeit`, `SyncErgebnis`, `FristEingabe` und die Abschnitte von Ankündigungen und Nachrichten.

Das Diagramm zeigt die zentralen Klassen und Schnittstellen nach Schichten (Notation UML, Kursbuch Kapitel 4). Fachobjekte sind in TypeScript `interface`s ohne Verhalten; ihre Regeln stehen als reine Funktionen im selben Modul der Domäne (z. B. `dateiHatSichGeaendert`, `istDringend`). Im Diagramm sind diese Funktionen als Operationen des Fachobjekts gezeigt, zu dem sie gehören. Das Fachobjekt selbst ist dabei der erste Parameter und fällt im Diagramm weg. Funktionen, die kein einzelnes Objekt bearbeiten, sind statisch (unterstrichen, in Mermaid mit `$`).

Nicht gezeigt sind Konstanten (z. B. `MAX_DATEIGROESSE`, `SIGNAL_TAGE`), reine Hilfsfunktionen für Text und Anzeige (`tokensSchaetzen`, `endung`, `herkunftText`, `tageKurz`) und die Rückgabetypen der Dienste (`AnmeldeStatus`, `SyncFortschritt`, `OrdnerKnoten`, `FristMitModul`, `ModulZeile`, `MeinTag`, `NeuigkeitenFilter`). Diese sind Datenstrukturen ohne Verhalten und stehen in der Datei des jeweiligen Dienstes.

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
    class Semester {
        +id: string
        +titel: string
        +beginn: Date
        +ende: Date
        +istAktuell: boolean
        +semesterEnthaelt(zeitpunkt) boolean
        +aktuellesSemester(liste, jetzt)$ Semester?
    }
    class Kurs {
        +id: string
        +titel: string
        +nummer: string?
        +dateibereichAktiv: boolean
        +startSemesterId: string?
        +endSemesterId: string?
        +semesterId: string?
        +modulId: string?
        +kursLiegtIn(aktuell, alle) boolean
    }
    class Person {
        +id: string
        +name: string?
    }
    class Lehrende {
        +personId: string
        +rolle: Lehrrolle
    }
    class Lehrrolle {
        <<enumeration>>
        dozent
        tutor
    }
    class Ordner {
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
        +dateiHatSichGeaendert(alt) boolean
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
        +id: string
        +kursId: string
        +beginn: Date
        +ende: Date?
        +titel: string?
        +art: string?
        +raum: string?
        +gruppe: string?
        +faelltAus: boolean
        +terminLaeuft(jetzt) boolean
        +istAbgabetermin() boolean
        +fristAusTermin(modulId) Frist
    }
    class Ankuendigung {
        +id: string
        +kursId: string
        +titel: string
        +inhalt: string
        +veroeffentlicht: Date
        +gelesenAm: Date?
    }
    class Nachricht {
        +id: string
        +betreff: string
        +inhalt: string
        +gesendet: Date
        +absenderId: string?
        +absenderName: string?
        +inStudipGelesen: boolean
        +gelesenAm: Date?
        +modulFuerNachricht(betreff, kandidaten)$ Modul?
    }
    class Frist {
        +id: string
        +modulId: string
        +titel: string
        +faellig: Date
        +mitUhrzeit: boolean
        +herkunft: FristHerkunft
        +erledigtAm: Date?
        +verbleibendeTage(jetzt) number
        +istDringend(jetzt) boolean
        +istAnstehend(jetzt) boolean
        +istWiederherstellbar(jetzt) boolean
        +istAenderbar() boolean
        +nachFaelligkeit(a, b)$ number
    }
    class FristHerkunft {
        <<enumeration>>
        STUDIP
        EIGEN
    }
    class FristEingabe {
        +modulId: string
        +titel: string
        +datum: string
        +uhrzeit: string?
        +fristPruefen(jetzt) PruefErgebnis
    }
    class Abschnitt {
        +inhalt: string
        +seite: number?
    }
    class Seite {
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
        +quelleTyp: QuellenTyp
        +quelleId: string
        +titel: string
        +inhalt: string
        +seite: number?
        +datum: Date?
        +modulId: string?
        +modulName: string?
        +quelleBeschreiben() string
        +ausschnitt(laenge = 300) string
    }
    class Neuigkeit {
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

    Modul "1" o-- "1..*" Kurs
    Kurs "0..*" --> "1..*" Semester : liegt in
    Kurs "1" *-- "0..*" Ordner
    Ordner "1" *-- "0..*" Ordner : Unterordner
    Ordner "1" *-- "0..*" Datei
    Datei --> DateiStatus
    Kurs "1" *-- "0..*" Termin
    Kurs "1" *-- "0..*" Ankuendigung
    Kurs "1" *-- "0..*" Lehrende
    Lehrende "0..*" --> "1" Person
    Lehrende --> Lehrrolle
    Person "1" -- "0..*" Nachricht : sendet
    Modul "1" *-- "0..*" Frist
    Frist --> FristHerkunft
    FristEingabe ..> Frist : wird zu
    Termin ..> Frist : fristAusTermin
    Datei "1" *-- "0..*" Abschnitt
    Ankuendigung "1" *-- "0..*" Abschnitt
    Nachricht "1" *-- "0..*" Abschnitt
    Seite ..> Abschnitt : wird geteilt in
    Treffer ..> Abschnitt : verweist auf Quelle
    Treffer --> QuellenTyp
    Neuigkeit --> QuellenTyp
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
        +herunterladen(dateiRefId) Promise~Uint8Array~
        +termine(kursId) Promise~Termin[]~
        +ankuendigungen(kursId) Promise~Ankuendigung[]~
        +nachrichten(nutzerId, seit) Promise~Nachricht[]~
        +lehrende(kursId) Promise~Lehrende[]~
        +person(personId) Promise~Person?~
    }
    class IRepository {
        <<interface>>
        +transaktion(arbeit) T
        +einstellungLesen(schluessel) string?
        +einstellungSchreiben(schluessel, wert)
        +einstellungLoeschen(schluessel)
        +istErsterSync() boolean
        +syncBeginnen(jetzt) number
        +syncBeenden(laufId, ergebnis, status, jetzt)
        +letzterSync() Date?
        +semesterSpeichern(semester)
        +kursSpeichern(kurs)
        +personSpeichern(person)
        +personenOhneNamen(ids) string[]
        +lehrendeSetzen(kursId, lehrende)
        +ordnerSpeichern(ordner)
        +dateienDesKurses(kursId) Map~string, Datei~
        +dateiSpeichern(datei, gelesenZuruecksetzen)
        +dateiStatusSetzen(dateiId, status, grund)
        +markdownPfadSetzen(dateiId, pfad)
        +datei(dateiId) Datei?
        +gleicherInhaltIndiziert(inhaltHash, modulId, ausserDateiId) boolean
        +termineErsetzen(kursId, termine)
        +termineZwischen(von, bis) TerminMitModul[]
        +termineDesKurses(kursId) Termin[]
        +kommendeTermine(modulId, ab, anzahl) Termin[]
        +ankuendigungSpeichern(ankuendigung, alsGelesen) boolean
        +nachrichtSpeichern(nachricht) boolean
        +moduleFuerPerson(personId) string[]
        +alsGelesen(typ, objektId, jetzt) boolean
        +module() Modul[]
        +modul(modulId) Modul?
        +modulDetails(modulId) ModulDetails
        +neuigkeiten(modulId) Neuigkeit[]
        +dateienDesModuls(modulId) DateiMitOrt[]
        +ordnerDesModuls(modulId) OrdnerEintrag[]
        +alleDateien() DateiMitOrt[]
        +fristenStudipErsetzen(modulId, fristen)
        +fristSpeichern(frist)
        +frist(fristId) Frist?
        +fristLoeschen(fristId)
        +fristen(modulId) Frist[]
    }
    class ISearchIndex {
        <<interface>>
        +dateiIndizieren(dateiId, modulId, abschnitte)
        +textIndizieren(typ, objektId, modulIds, abschnitte)
        +entfernen(typ, objektId)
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
        +verschieben(alt, kurs, ordner, name) string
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
        -fabrik: StudIPFabrik
        +anmelden(benutzer, passwort) Promise~Person~
        +client() IStudIP?
        +status() AnmeldeStatus
        +abmelden()
    }
    class SyncService {
        -stand: SyncFortschritt
        -uhr: Uhr
        +synchronisieren(studip) Promise~SyncErgebnis~
        +fortschritt() SyncFortschritt
        -melden(felder)
        -ablauf(studip) Promise~SyncErgebnis~
        -neuAufbereitenFallsNoetig() Promise
        -bereich(ergebnis, beschreibung, arbeit) Promise
        -kursAbgleichen(studip, kurs, erster, ergebnis) Promise
        -dateienAbgleichen(studip, kurs, erster, ergebnis) Promise
        -dateiAbgleichen(studip, kurs, pfad, datei, alt, erster, ergebnis) Promise
        -nachrichtenAbgleichen(studip, nutzer, semester, ergebnis) Promise
    }
    class AufbereitungService {
        +aufbereiten(datei, modulId) Promise~DateiStatus~
        +textAufbereiten(typ, objektId, modulIds, titel, text)
        +entfernen(dateiId)
    }
    class InhaltsSucheService {
        +suchen(anfrage, modulId, anzahl = 20) Treffer[]
    }
    class NachrichtenService {
        -uhr: Uhr
        +neuigkeiten(filter) Neuigkeit[]
        +nachrichtenDesModuls(modulId) Neuigkeit[]
        +allgemeineNachrichten() Neuigkeit[]
        +alsGelesenMarkieren(typ, objektId) boolean
        +alleAlsGelesenMarkieren(filter) number
        +ungelesenJeModul() Map~string?, number~
        +ungeleseneMailsJeModul() Map~string, number~
    }
    class DateienService {
        +dateien(modulId, suche, nurNeue) DateiMitOrt[]
        +baum(modulId, suche) OrdnerKnoten[]
        +suchen(suche, grenze = 8) DateiMitOrt[]
        +lokalerPfad(dateiId) string
        +oeffnen(dateiId)
        +ordnerOeffnen(modulId)
    }
    class FristenService {
        -uhr: Uhr
        +anstehende(modulId) FristMitModul[]
        +erledigte(modulId) FristMitModul[]
        +naechsteJeModul() Map~string, number~
        +eintragen(eingabe) Frist
        +aendern(fristId, eingabe) Frist
        +loeschen(fristId)
        +abhaken(fristId, erledigt) Frist
        -mitModul(fristen) FristMitModul[]
        -aenderbare(fristId) Frist
        -pruefen(eingabe) Faelligkeit
    }
    class UebersichtService {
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
        -basisUrl: string
        -abrufen: fetch
        -kopf: Record~string, string~
        -begrenzer: Begrenzer
        +anfragen: number
        +nutzer() Promise~Person~
        +semester() Promise~Semester[]~
        +kurse(nutzerId) Promise~Kurs[]~
        +ordner(kursId) Promise~Ordner[]~
        +dateien(ordnerId) Promise~Datei[]~
        +herunterladen(dateiRefId) Promise~Uint8Array~
        +termine(kursId) Promise~Termin[]~
        +ankuendigungen(kursId) Promise~Ankuendigung[]~
        +nachrichten(nutzerId, seit) Promise~Nachricht[]~
        +lehrende(kursId) Promise~Lehrende[]~
        +person(personId) Promise~Person?~
        -get(pfad, parameter) Promise~Response~
        -json(pfad, parameter) Promise~Antwort~
        -alle(pfad, parameter, maxSeiten = 50) Promise~Ressource[]~
    }
    class Begrenzer {
        -maximum: number
        -laufend: number
        -wartend: Funktion[]
        +ausfuehren(aufgabe) Promise~T~
    }
    class DemoStudIP {
        -welt: DemoWelt
        +heruntergeladen: string[]
        +nutzer() Promise~Person~
        +semester() Promise~Semester[]~
        +kurse() Promise~Kurs[]~
        +ordner(kursId) Promise~Ordner[]~
        +dateien(ordnerId) Promise~Datei[]~
        +herunterladen(dateiRefId) Promise~Uint8Array~
        +termine(kursId) Promise~Termin[]~
        +ankuendigungen(kursId) Promise~Ankuendigung[]~
        +nachrichten(nutzerId, seit) Promise~Nachricht[]~
        +lehrende(kursId) Promise~Lehrende[]~
        +person(personId) Promise~Person?~
        -kurs(kursId) DemoKurs
        -dateiInhalt(datei) Promise~Uint8Array~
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
        +inhalt(name) Promise~Uint8Array~
        +chdate(datei) Date
        +kurse() DemoKurs[]
    }
    class SqliteRepository {
        -db: Datenbank
        +transaktion(arbeit) T
    }
    class Datenbank {
        +verbindung: better-sqlite3
        -tiefe: number
        +transaktion(arbeit) T
        +alle(sql, parameter) T[]
        +eine(sql, parameter) T?
        +ausfuehren(sql, parameter) Aenderung
        +schliessen()
    }
    class Fts5Suchindex {
        -db: Datenbank
        +dateiIndizieren(dateiId, modulId, abschnitte)
        +textIndizieren(typ, objektId, modulIds, abschnitte)
        +entfernen(typ, objektId)
        +suchen(eingabe, modulId, anzahl) Treffer[]
    }
    class DateiConverter {
        +zuSeiten(pfad) Promise~Seite[]~
    }
    class LokaleDateiablage {
        +wurzel: string
        -oeffner: Oeffner
        +dateiSpeichern(kurs, ordner, name, inhalt) string
        +markdownSpeichern(original, text) string
        +verschieben(alt, kurs, ordner, name) string
        +kursordner(kurs) string
        +existiert(pfad) boolean
        +oeffnen(pfad)
        -innerhalb(pfad) string
    }
    class KeyringStore {
        -dienst: string
        -modul: KeyringModul?
        +lesen(konto) string?
        +speichern(konto, geheimnis)
        +loeschen(konto)
        -eintrag(konto) KeyringEntry
    }
    class SpeicherCredentials {
        -daten: Map~string, string~
        +lesen(konto) string?
        +speichern(konto, geheimnis)
        +loeschen(konto)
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
