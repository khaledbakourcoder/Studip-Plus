# Sequenzdiagramme


> **Überholt (26.11.2026):** Stack-Wechsel auf Next.js/TypeScript (ADR-09). Inhaltlich noch gültig, Technik-Bezüge (Python-Pakete, Dateinamen) sind zu überarbeiten.
> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.
>
> Geändert am 10.11.2026: Der Ablauf „Frage an den Modul-Tutor“ mit Sprachmodell ist durch „Inhalte durchsuchen“ ersetzt. Im Sync entfällt der Arbeitsbereich.

Die zwei zentralen Abläufe der App: der Abgleich mit Stud.IP und die Suche in den Inhalten. Die Teilnehmer sind die Klassen aus [01-klassendiagramm.md](01-klassendiagramm.md).

## Sync (US-04, US-05, US-06, US-07, US-11, US-13, US-16)

```mermaid
sequenceDiagram
    actor S as Studierende:r
    participant UI as Weboberfläche
    participant API as api.py
    participant Sync as SyncService
    participant Client as StudIPClient
    participant Repo as SqliteRepository
    participant Ablage as LokaleDateiablage
    participant Aufb as AufbereitungService

    S->>UI: App starten oder „Synchronisieren“
    UI->>API: POST /sync
    API->>Sync: synchronisieren()
    Sync->>Client: kurse(aktuelles Semester)
    Client-->>Sync: Kurse
    loop für jeden Kurs mit Dateibereich
        Sync->>Client: ordner(kurs) und dateien(ordner)
        Note right of Client: höchstens 4 parallele Anfragen (NFR-08),<br/>Abgabeordner übersprungen
        Client-->>Sync: Dateien laut Stud.IP
        Sync->>Repo: lokale Dateien des Kurses
        Repo-->>Sync: Dateien laut lokalem Stand
        loop für jede Datei laut Stud.IP
            alt nicht unterstützt (Typ, über 50 MB, nicht herunterladbar)
                Sync->>Repo: als übersprungen vermerken
            else neu oder hat_sich_geaendert()
                Sync->>Client: herunterladen(datei)
                Client-->>Sync: Inhalt
                Sync->>Ablage: speichern(datei, inhalt)
                Sync->>Repo: Datei speichern (eine Transaktion, NFR-06)
                Sync->>Aufb: aufbereiten(datei)
            else gleiche ID, anderer Name (US-06 AK2)
                Sync->>Ablage: umbenennen(datei, neuer Name)
                Sync->>Repo: Namen aktualisieren
            else unverändert
                Note over Sync: nichts zu tun (US-05 AK1)
            end
        end
        Sync->>Repo: fehlende Dateien als ENTFERNT markieren (US-06)
    end
    Sync->>Client: termine(heute), ankuendigungen(kurs), nachrichten(seit Semesterbeginn)
    Client-->>Sync: Termine, Ankündigungen, Nachrichten
    Sync->>Repo: Termine, Ankündigungen und Nachrichten speichern
    Sync->>Aufb: text_aufbereiten(...) für neue Ankündigungen und Nachrichten
    Note right of Aufb: Abschnitte mit höchstens 400 Token,<br/>Nachrichten je Modul des Absenders (ADR-06)
    Sync-->>API: SyncErgebnis (neu, geändert, entfernt, übersprungen)
    API-->>UI: JSON
    UI-->>S: Zahlen in der Navigation aktualisiert (US-11)
```

**Abbruch (NFR-06):** Bricht die Verbindung ab, ist jede bereits gespeicherte Datei vollständig in Ablage und Datenbank. Der nächste Sync findet die fehlenden Dateien über den Vergleich mit dem lokalen Stand und lädt nur diese.

## Inhalte durchsuchen (US-09)

```mermaid
sequenceDiagram
    actor S as Studierende:r
    participant UI as Weboberfläche
    participant API as api.py
    participant Suche as InhaltsSucheService
    participant Index as Fts5Suchindex

    S->>UI: Suchbegriff in der Modulansicht eingeben
    UI->>API: GET /api/inhaltssuche?q=...&modul={id}
    API->>Suche: suchen(anfrage, modul_id)
    alt Anfrage leer
        Suche-->>API: keine Treffer, kein Zugriff auf den Index
    else Anfrage vorhanden
        Suche->>Index: suchen(anfrage, modul_id, 20)
        Note right of Index: Material, Ankündigungen und Nachrichten (US-09 AK2),<br/>BM25-Rangfolge, entfernte und nicht lesbare Dateien ausgeschlossen
        Index-->>Suche: Treffer mit Datei und Seite
        Suche-->>API: Treffer
    end
    API->>API: je Treffer Quelle und Ausschnitt (höchstens 300 Zeichen) bilden
    API-->>UI: JSON
    alt keine Treffer
        UI-->>S: „Keine Treffer in Dateien, Ankündigungen und Nachrichten“ (US-09 AK4)
    else Treffer vorhanden
        UI-->>S: Trefferliste mit Quelle, Datei per Klick öffnen (US-09 AK3)
    end
```

**Isolation (NFR-02):** In diesem Ablauf gibt es keinen Aufruf an `StudIPClient` oder `KeyringStore`, und es entsteht keine Netzwerkverbindung (NFR-03). Die Quelle jedes Treffers stammt aus dem Suchindex, nicht aus einer Zusammenfassung (NFR-04). Ohne `modul` durchsucht die Suche alle Module (US-09 AK7).
