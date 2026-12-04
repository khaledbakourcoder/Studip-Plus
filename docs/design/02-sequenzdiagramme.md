# Sequenz- und Aktivitätsdiagramme

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Neu gefasst am 30.11.2026 für die Umsetzung in Next.js/TypeScript. Neu ist „Frist eintragen“ (US-14). Die Namen entsprechen dem Code unter `src/`.

Drei zentrale Anwendungsfälle (siehe [Use Cases](../requirements/08-use-cases.md)): UC-02 Synchronisieren, UC-03 Inhalte durchsuchen, UC-04 Frist eintragen.

## SD-01 Synchronisieren (UC-02; US-04, US-05, US-07, US-12, NFR-06, NFR-08)

```mermaid
sequenceDiagram
    actor S as Studierende:r
    participant UI as Weboberfläche
    participant R as Route Handler POST /api/sync
    participant A as AnmeldeService
    participant Y as SyncService
    participant C as StudIPClient
    participant Rep as SqliteRepository
    participant F as LokaleDateiablage
    participant Auf as AufbereitungService

    S->>UI: „Jetzt synchronisieren“
    UI->>R: POST /api/sync
    R->>A: client()
    A-->>R: IStudIP (Passwort aus dem Schlüsselbund)
    R-)Y: synchronisieren(client) (im Hintergrund)
    R-->>UI: 202 Fortschritt
    loop jede Sekunde
        UI->>R: GET /api/status
        R-->>UI: Phase, Kurs i von n, geladene Dateien
    end
    Y->>C: nutzer(), semester(), kurse(nutzerId)
    C-->>Y: Kurse des aktuellen Semesters
    loop je Kurs
        Y->>C: lehrende, ordner (GET, höchstens 4 gleichzeitig)
        Y->>C: dateien(ordnerId) je Ordner ohne Abgabeordner
        loop je Datei
            alt übersprungen (Typ, > 50 MB, nicht ladbar)
                Y->>Rep: dateiSpeichern(Status UEBERSPRUNGEN, Grund)
            else unverändert (chdate, Größe, Datei-ID gleich)
                Note over Y: nichts laden (US-05 AK1)
            else neu oder geändert
                Y->>C: herunterladen(id)
                Y->>Rep: transaktion(…)
                Y->>F: dateiSpeichern(kurs, ordner, name)
                Y->>Rep: dateiSpeichern(NEU / GEAENDERT)
                Y->>Auf: aufbereiten(datei, modulId)
                Auf->>Auf: Converter.zuSeiten, Markdown mit Seitenmarken, Abschnitte ≤ 400 Token
            end
        end
        Y->>C: termine(kursId)
        Y->>Rep: termineErsetzen, fristenStudipErsetzen(Abgabetermine)
        Y->>C: ankuendigungen(kursId)
        Y->>Auf: textAufbereiten(Ankündigung)
    end
    Y->>C: nachrichten(nutzerId, Semesterbeginn)
    Y->>Rep: nachrichtSpeichern, moduleFuerPerson
    Y->>Auf: textAufbereiten(Nachricht, Module der Lehrenden oder „Allgemein“)
    Y->>Rep: syncBeenden(FERTIG)
    UI->>UI: alle Ansichten neu laden
```

Bei einem Fehler (z. B. `StudIPNichtErreichbar`) beendet der SyncService den Lauf mit `ABGEBROCHEN`. Bereits geladene Dateien bleiben gültig, weil Datei und Datenbankeintrag gemeinsam geschrieben werden; der nächste Lauf lädt nur den Rest (NFR-06, Test TC-I12).

## SD-02 Inhalte durchsuchen (UC-03; US-09, NFR-02, NFR-04)

```mermaid
sequenceDiagram
    actor S as Studierende:r
    participant UI as Suche (React)
    participant R as GET /api/suche
    participant Q as InhaltsSucheService
    participant X as Fts5Suchindex
    participant D as DateienService

    S->>UI: Suchbegriff, Enter
    UI->>R: GET /api/suche?q=…&modul=k-db
    R->>Q: suchen(q, modulId)
    Q->>X: suchen(q, modulId, 20)
    X->>X: suchanfrage(): Stoppwörter weg, Wortstamm, Präfix
    X->>X: FTS5 MATCH, Modulfilter, ohne ENTFERNT/NICHT_LESBAR, ORDER BY bm25
    X-->>Q: Treffer mit Quelle und Seite
    Q-->>R: höchstens 20 Treffer
    opt ohne Modul („Mein Tag“, US-09 AK7)
        R->>D: suchen(q) nach Dateinamen
    end
    R-->>UI: Quelle (quelleBeschreiben) und Ausschnitt ≤ 300 Zeichen
    UI-->>S: Trefferliste oder „Keine Treffer in Dateien, Ankündigungen und Nachrichten“
```

Der InhaltsSucheService kennt nur `ISearchIndex`. Es gibt keinen Pfad zu Stud.IP, Schlüsselbund oder Netz (NFR-02, Architekturtest TC-A06, Akzeptanztest AT-N02).

## SD-03 Frist eintragen (UC-04; US-14 AK1–AK4)

```mermaid
sequenceDiagram
    actor S as Studierende:r
    participant UI as FristFormular
    participant R as POST /api/fristen
    participant FS as FristenService
    participant Reg as fristPruefen (Domäne)
    participant Rep as SqliteRepository

    S->>UI: Titel, Datum, optional Uhrzeit, „Frist speichern“
    UI->>R: POST {modulId, titel, datum, uhrzeit}
    R->>FS: eintragen(eingabe)
    FS->>Reg: fristPruefen(eingabe, jetzt)
    alt Pflichtfeld fehlt oder Datum vergangen
        Reg-->>FS: fehler {titel: "Pflichtfeld", datum: …}
        FS-->>R: EingabeUngueltig
        R-->>UI: 422 mit Feldern
        UI-->>S: „Pflichtfeld“ bzw. „Das Datum liegt in der Vergangenheit“ am Feld
    else gültig
        Reg-->>FS: faellig (ohne Uhrzeit 23:59), mitUhrzeit
        FS->>Rep: fristSpeichern(Herkunft EIGEN)
        FS-->>R: Frist
        R-->>UI: 201
        UI->>UI: allesAktualisieren(): Navigation „T−n“, Seitenleiste, Mein Tag
    end
```

## AD-01 Aktivitätsdiagramm: Datei beim Sync (US-04 AK4, US-05, US-07 AK4)

```mermaid
flowchart TD
    A([Datei aus Stud.IP]) --> B{ausschlussgrund?}
    B -- "Typ nicht unterstützt / > 50 MB / nicht ladbar" --> C[Status UEBERSPRUNGEN mit Grund] --> Z([fertig])
    B -- nein --> D{lokal vorhanden und<br/>chdate, Größe, Datei-ID gleich?}
    D -- ja --> Z
    D -- nein --> E[herunterladen]
    E --> F[[Transaktion: Datei speichern + Eintrag NEU/GEAENDERT<br/>erster Sync: AKTUELL]]
    F --> G[in Seiten umwandeln]
    G --> H{Text vorhanden?}
    H -- nein --> I[Status NICHT_LESBAR, aus dem Index] --> Z
    H -- ja --> J[Markdown mit Seitenmarken speichern]
    J --> K{gleicher Inhalt im Modul<br/>schon indiziert?}
    K -- ja --> Z
    K -- nein --> L[Abschnitte ≤ 400 Token indizieren] --> Z
```
