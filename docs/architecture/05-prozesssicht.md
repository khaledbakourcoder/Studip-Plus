# Prozesssicht

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Angelegt am 08.12.2026 (#37).
>
> Prozesssicht der 4+1-Sichten (Kursbuch 3.5): Nebenläufigkeit, Synchronisation und Leistung zur Laufzeit.

## 1. Prozesse und Ausführungsfäden

| Element | Art | Aufgabe |
|---|---|---|
| Node.js-Prozess mit Next.js-Server | ein Betriebssystemprozess, eine Ereignisschleife | Beantwortet alle Anfragen der Oberfläche und führt den Sync aus. Lauscht nur auf `127.0.0.1` (ADR-12). |
| Browser-Tab | eigener Prozess | Zeigt die Oberfläche. Fragt den Sync-Status regelmäßig ab. |
| SQLite (`better-sqlite3`) | Bibliothek im Node-Prozess, synchron | Speichert Metadaten, Fristen und den Suchindex. WAL-Modus: Lesen ist während eines Schreibvorgangs möglich. |

Es gibt keine eigenen Threads oder Worker. Nebenläufigkeit entsteht nur durch asynchrone Netzwerkaufrufe (`fetch`) in der einen Ereignisschleife.

## 2. Ablauf eines Syncs

```mermaid
sequenceDiagram
    participant B as Browser (rahmen.tsx)
    participant R as POST/GET /api/sync
    participant S as SyncService
    participant C as StudIPClient + Begrenzer
    participant DB as SqliteRepository

    B->>R: POST /api/sync
    R->>S: synchronisieren(client) ohne await
    R-->>B: 202 Accepted + Fortschritt
    par Hintergrund
        S->>DB: syncBeginnen (Status LAEUFT)
        loop je Kurs
            S->>C: Dateilisten holen (Promise.all)
            Note over C: höchstens 4 Anfragen gleichzeitig (NFR-08)
            C-->>S: Dateien
            S->>DB: dateiSpeichern, kursSpeichern
        end
        S->>DB: syncBeenden (FERTIG oder ABGEBROCHEN)
    and Abfrage
        loop jede Sekunde, solange laeuft = true
            B->>R: GET /api/sync
            R-->>B: Phase, Kurs i von n
        end
    end
    B->>B: Sync fertig: alle Ansichten neu laden
```

## 3. Synchronisationsmechanismen

| Mechanismus | Wo | Zweck |
|---|---|---|
| Sperre gegen doppelten Sync | `syncStarten()` prüft `fortschritt().laeuft` und antwortet mit 409. `SyncService.synchronisieren()` wirft zusätzlich `SyncLaeuftBereits`. | Zwei gleichzeitige Syncs würden dieselben Dateien doppelt laden und schreiben. |
| Begrenzer (Semaphor) | `Begrenzer` in `src/lib/infrastruktur/studip-client.ts`, Standard 4 | Begrenzt gleichzeitige Anfragen an Stud.IP (NFR-08, QS-04). |
| Fortschritt als Zustand im Dienst | `SyncService.stand`, gelesen über `GET /api/sync` | Der Sync läuft asynchron weiter. Die Oberfläche fragt jede Sekunde ab, im Ruhezustand alle 30 Sekunden. |
| Sync-Lauf in der Datenbank | Tabelle `sync_lauf` mit Status `LAEUFT`, `FERTIG` oder `ABGEBROCHEN` | Ein abgebrochener Lauf lässt bereits geladene Dateien gültig. Der nächste Sync lädt nur den Rest (NFR-06, QS-03). |
| Transaktionen | `Datenbank.transaktion()` | Zusammengehörige Schreibvorgänge werden ganz oder gar nicht ausgeführt. |

## 4. Bewertung

- **Positiv:** Ein Prozess ohne Threads ist leicht zu verstehen und zu testen. Die Oberfläche bleibt während des Syncs bedienbar.
- **Negativ:** Der Fortschritt liegt nur im Speicher. Wird der Server während des Syncs beendet, bleibt der Lauf in `sync_lauf` auf `LAEUFT` stehen. Der nächste Start beginnt trotzdem einen neuen Lauf.
- **Grenze:** Die App ist für eine Person auf einem Rechner gedacht (Annahme A-05). Mehrere Browser-Tabs teilen sich denselben Sync-Zustand.
