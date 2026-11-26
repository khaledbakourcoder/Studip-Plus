# Komponenten (logische Sicht)

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.
>
> Geändert am 10.11.2026: TutorService, BriefingService, AgentenService, EinstellungenService und LLMProvider sind entfallen. Neu ist der InhaltsSucheService. Der FristenService ist ein Entwurf nach dem MVP und noch nicht im Code.

## Komponentendiagramm

Kästen sind Komponenten, Pfeile bedeuten „nutzt die Schnittstelle“. Die Beschriftung nennt die Schnittstelle. Jede Schicht nutzt nur Schichten darunter.

```mermaid
flowchart TB
    subgraph P["Präsentation"]
        UI["Weboberfläche"]
    end
    subgraph S["Steuerung"]
        API["HTTP-API"]
    end
    subgraph A["Anwendung"]
        AUTH["AnmeldeService"]
        SYNC["SyncService"]
        CONV["AufbereitungService"]
        SUCHE["InhaltsSucheService"]
        UEB["UebersichtService"]
        MSG["NachrichtenService"]
        DAT["DateienService"]
    end
    subgraph D["Domäne"]
        DOM["Modul · Kurs · Datei · Termin · Ankündigung · Nachricht · Treffer"]
    end
    subgraph I["Infrastruktur"]
        STUDIP["StudIPClient"]
        CRED["CredentialStore"]
        REPO["Repository (SQLite)"]
        FILES["Dateiablage"]
        MD["Converter (MarkItDown)"]
        IDX["Suchindex (FTS5)"]
    end

    UI -- "HTTP/JSON" --> API
    API --> AUTH & SYNC & SUCHE & UEB & MSG & DAT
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
    UEB -- IRepository --> REPO
    UEB --> MSG
    MSG -- IRepository --> REPO
    DAT -- IRepository --> REPO
    DAT -- IFileStore --> FILES
    A -. nutzt .-> D
    REPO -. bildet ab .-> D
```

## Verbotene Abhängigkeiten (NFR-02)

| Komponente | darf nicht nutzen | Grund |
|---|---|---|
| InhaltsSucheService | StudIPClient, CredentialStore, NachrichtenService | Die Suche braucht nur den lokalen Index. Je weniger Zugriffe, desto kleiner die Angriffsfläche (QS-01). |

Ein automatisierter Architekturtest (`tests/architektur/test_abhaengigkeiten.py`) prüft diese Regel bei jedem Testlauf. Er prüft außerdem, dass Dienste aus der Infrastruktur nur Schnittstellen importieren, dass die Domäne von nichts abhängt und dass die Infrastruktur keine höhere Schicht kennt.

## Komponenten und Verantwortung

| Komponente | Schicht | Verantwortung | User Stories |
|---|---|---|---|
| Weboberfläche | Präsentation | Übersicht „Mein Tag“, Neuigkeiten, Dateien, Modulansicht mit Suche; Desktop-first | alle sichtbaren |
| HTTP-API | Steuerung | nimmt Anfragen der Oberfläche an, ruft Dienste auf, liefert JSON | – |
| AnmeldeService | Anwendung | Anmelden, Zugangsdaten sichern, Status | US-01, US-02 |
| SyncService | Anwendung | Kurse, Ordner, Dateien, Termine, Ankündigungen und Nachrichten abgleichen; Delta; Löschen und Umbenennen | US-04, US-05, US-06, US-11, US-13, US-16 |
| AufbereitungService | Anwendung | Dateien in Markdown mit Seitenmarken umwandeln und indizieren, Texte von Ankündigungen und Nachrichten in Abschnitte teilen und indizieren, Abschnitte entfernter Dateien aus dem Index löschen | US-07, US-09, US-16 |
| InhaltsSucheService | Anwendung | Volltextsuche je Modul oder über alle Module; liefert Treffer mit Quelle | US-08, US-09 |
| UebersichtService | Anwendung | „Mein Tag“: Termine, Kennzahlen, Module mit nächstem Termin, Neues | US-13 |
| NachrichtenService | Anwendung | Nachrichten Modulen zuordnen, „Allgemein“; Lesestatus für Nachrichten, Ankündigungen und neue Dateien, nur lokal | US-11, US-16 |
| DateienService | Anwendung | Ordnerliste und Dateisuche nach Namen je Modul; Dateien öffnen | US-17 |
| StudIPClient | Infrastruktur | JSON:API über HTTPS mit Basic Auth, Paginierung, höchstens 4 parallele Anfragen | – |
| CredentialStore | Infrastruktur | Zugriff auf den Schlüsselbund des Betriebssystems | – |
| Repository | Infrastruktur | SQLite-Datenbank für Metadaten und Sync-Zustand | – |
| Dateiablage | Infrastruktur | Originaldateien und Markdown-Fassungen im lokalen Ordner | – |
| Converter | Infrastruktur | Kapselt MarkItDown | – |
| Suchindex | Infrastruktur | SQLite FTS5 über Abschnitte aus Dateien, Ankündigungen und Nachrichten, je mit Quelle | – |

## Schnittstellen

| Schnittstelle | Angeboten von | Operationen |
|---|---|---|
| HTTP/JSON | HTTP-API | `GET /api/status`, `POST /api/anmelden`, `POST /api/sync`, `GET /api/sync/fortschritt`, `GET /api/mein-tag`, `GET /api/module`, `GET /api/module/{id}`, `GET /api/neuigkeiten`, `POST /api/gelesen`, `POST /api/gelesen/alle`, `GET /api/module/{id}/dateien`, `GET /api/suche?q=` (Dateinamen), `GET /api/inhaltssuche?q=&modul=` (Volltext), `POST /api/dateien/{id}/oeffnen`, `POST /api/module/{id}/ordner-oeffnen` |
| IStudIP | StudIPClient | `nutzer()`, `semester()`, `kurse(nutzer_id)`, `ordner(kurs_id)`, `dateien(ordner_id)`, `herunterladen(datei_ref_id)`, `termine(kurs_id)`, `ankuendigungen(kurs_id)`, `nachrichten(nutzer_id, seit)`, `lehrende(kurs_id)` |
| ICredentials | CredentialStore | `lesen(konto)`, `speichern(konto, geheimnis)`, `loeschen(konto)` |
| IRepository | Repository | Lesen und Schreiben der Fachobjekte und des Sync-Zustands, jeweils in einer Transaktion |
| IFileStore | Dateiablage | `datei_speichern(kurs, ordner, name, inhalt)`, `markdown_speichern(original, text)`, `kursordner(kurs)`, `oeffnen(pfad)` |
| IConverter | Converter | `zu_seiten(pfad)` liefert Text mit Seiten- bzw. Folienmarken |
| ISearchIndex | Suchindex | `datei_indizieren(...)`, `text_indizieren(...)`, `entfernen(typ, objekt)`, `suchen(anfrage, modul, anzahl)` liefert höchstens `anzahl` Abschnitte mit Quelle, nach BM25 geordnet; ohne `modul` über alle Module (US-09 AK7) |

Die Schnittstellen stammen aus dem Code (Stand 10.11.2026). Der frühere Entwurf nannte zusätzlich Operationen für Arbeitsbereich, Agenten und Sprachmodell. Sie sind entfallen.
