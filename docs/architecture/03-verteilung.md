# Verteilung (physische Sicht)

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: Ollama, Sprachmodell, Cloud-Sprachmodell und Arbeitsbereich sind entfallen. Ports stehen wie im Code: 8765 (App) und 8766 (Demo).
>
> Geändert am 30.11.2026: Laufzeit ist Node.js mit dem Next.js-Server (ADR-09); die Datenbankdatei heißt `studip-plus.db`.

## Verteilungsdiagramm

Äußere Kästen sind Knoten (Geräte oder Ausführungsumgebungen), innere Kästen sind Artefakte. Gestrichelte Verbindungen sind optional.

```mermaid
flowchart LR
    subgraph PC["«device» Rechner der Studierenden (Windows, macOS, Linux)"]
        subgraph BR["«execution environment» Browser"]
            UI["«artifact» Weboberfläche"]
        end
        subgraph PY["«execution environment» Node.js 20+"]
            APP["«artifact» studip-plus (Next.js-Server)"]
        end
        DB[("«artifact» studip-plus.db (SQLite)")]
        FS["«artifact» Materialordner"]
        KC["«OS-Dienst» Schlüsselbund"]
    end
    STUDIP["«device» Stud.IP-Server elearning.hs-flensburg.de"]

    UI -- "HTTP, 127.0.0.1:8765" --> APP
    APP --> DB
    APP --> FS
    APP --> KC
    APP -- "HTTPS, JSON:API, Basic Auth" --> STUDIP
```

## Knoten

| Knoten | Inhalt | Bemerkung |
|---|---|---|
| Rechner der Studierenden | alle Artefakte der App | Desktop-first, Fensterbreite ab 1280 px |
| Browser | Weboberfläche | lädt nur vom lokalen Server, keine externen Schriften oder Skripte (NFR-03) |
| Node.js-Laufzeit | studip-plus (Next.js-Server, gestartet mit `scripts/start.mjs`) | lauscht nur auf `127.0.0.1`, damit andere Geräte im Netz nicht zugreifen können; prüft Host und Ursprung jeder Anfrage (ADR-12) |
| SQLite-Datei | Metadaten, Sync-Zustand, Nachrichten, Fristen, Suchindex | `studip-plus.db` im Datenordner (Windows: `%LOCALAPPDATA%\studip-plus`, Demo: `./demo-daten`) |
| Materialordner | Originaldateien und Markdown-Fassungen | Struktur `<Kurs>/<Ordner>/<Datei>` (US-04) |
| Schlüsselbund | Stud.IP-Passwort | Windows-Anmeldeinformationsverwaltung, macOS-Schlüsselbund oder Secret Service (NFR-01) |
| Stud.IP-Server | Kurse, Dateien, Termine, Nachrichten | einzige Verbindung ins Internet |

## Verbindungen

| Von | Nach | Protokoll | Inhalt |
|---|---|---|---|
| Browser | Server | HTTP auf `127.0.0.1:8765` | Oberfläche, JSON |
| Server | Stud.IP | HTTPS, JSON:API, Basic Auth | Metadaten und Dateien, höchstens 4 parallele Anfragen (NFR-08) |
