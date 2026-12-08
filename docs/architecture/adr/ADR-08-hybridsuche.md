# ADR-08 Hybridsuche: Embeddings mit bge-m3 und Bonus für Worttreffer

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** verworfen am 10.11.2026 · ursprünglich vorgeschlagen am 02.11.2026

> **Verworfen:** Die KI-Funktionen der App sind am 10.11.2026 entfallen. Der Code zu dieser Entscheidung ist gelöscht. Die Entscheidung bleibt als Verlauf stehen und gilt nicht mehr. Siehe [ADR-06](ADR-06-volltextsuche.md) und `CHANGELOG.md`.

**Bezug (früher):** NFR-03, NFR-04, US-09, ADR-05, ADR-06

## Kontext

ADR-06 sucht nur nach Wörtern (FTS5 mit BM25). Fragen mit anderen Wörtern als im Material finden dadurch die richtige Stelle nicht, z. B. „Wie vermeide ich doppelte Daten?“ statt „Normalform“. ADR-06 sieht dafür eine Vektorsuche als zweiten Adapter hinter `ISearchIndex` vor.

Gemessen wurde mit echten Daten des Moduls Datenbanksysteme: 362 Abschnitte, 11 Fachfragen und 4 fachfremde Fragen. Ein Treffer zählt, wenn die erwartete Datei unter den ersten 5 ist.

| Suche | Treffer | Fachfremde Fragen ohne Treffer |
|---|---|---|
| nur BM25 | 6 von 10 (ohne „Abgabe“) | – |
| nur Embeddings, `nomic-embed-text` | 7 von 11 | – |
| BM25 und `nomic-embed-text`, gemischt mit RRF (erste Fassung) | 10 von 11 | 0 von 4 |
| nur Embeddings, `bge-m3` | 9 von 11 | – |
| **`bge-m3` mit Schwelle und Bonus für Worttreffer** | **10 von 11** | **3 von 4** |

Die erste Fassung mit `nomic-embed-text` und Reciprocal Rank Fusion hatte zwei Fehler:

- `nomic-embed-text` ist vor allem auf Englisch trainiert. Der beste Kosinus lag bei Fachfragen bei 0,65–0,80, bei fachfremden Fragen bei 0,65–0,67. Ein Schwellwert trennt da nicht.
- RRF füllt die 5 Plätze mit Abschnitten auf, die nur die Bedeutungssuche fand. Bei „wann ist die Abgabe?“ gab es nur einen Worttreffer, und die Plätze 2 bis 5 belegten unpassende Abschnitte. Einer davon war eine Übungsaufgabe zu Fanartikeln. Das Sprachmodell hat sie in seine Antwort übernommen.

Mit `bge-m3` liegt der beste Kosinus bei Fachfragen bei 0,49–0,63 und bei fachfremden bei 0,39–0,41.

## Entscheidung

- Jeder Abschnitt bekommt einen Vektor vom lokalen, mehrsprachigen Embedding-Modell `bge-m3` (Ollama, 1.024 Zahlen). Die Vektoren liegen in der Tabelle `abschnitt_vektor` in derselben Datenbank, normiert und als `float32`. Die Spalte `modell` sorgt dafür, dass nach einem Modellwechsel alle Vektoren neu berechnet werden.
- Die Vektoren berechnet ein Hintergrund-Thread nach dem Sync. Der Sync wartet nicht darauf. Nach jeder Frage ruht der Thread 180 s, damit Embedding- und Chat-Modell sich nicht die CPU teilen. Wird ein Abschnitt neu indiziert, löscht `ON DELETE CASCADE` seinen Vektor.
- `HybridSuchindex` erfüllt `ISearchIndex` (Entwurfsmuster Dekorator um `Fts5Suchindex`). Er ordnet nach dem Kosinus:
  - Ein Abschnitt zählt allein wegen seiner Bedeutung, wenn sein Kosinus mindestens **0,50** ist.
  - Ein Worttreffer aus BM25 bekommt **+0,05** und zählt schon ab **0,40**. Ein Worttreffer ohne passende Bedeutung fällt also weg.
  - Ein Worttreffer, dessen Vektor noch fehlt, zählt, als läge er auf 0,50.
- **Bleibt kein Abschnitt übrig, antwortet der Tutor ohne Modellaufruf mit „nichts gefunden“** (US-09 AK4, ADR-06 Regel 4).
- Alle Filter der Wortsuche gelten auch für die Vektoren: Modul, Ausschluss von Nachrichten bei Cloud-Modellen (US-16 AK6), entfernte und nicht lesbare Dateien.
- Die Bedeutungssuche ist nur an, wenn Ollama auf diesem Rechner läuft. Fehlen Ollama, das Modell oder alle Vektoren, sucht die App wie bisher nur mit BM25.

## Betrachtete Alternativen

- **`nomic-embed-text` mit RRF:** siehe Kontext. Keine verlässliche Trennung, unpassende Abschnitte in den Top 5.
- **Nur Embeddings:** 9 von 11. Worttreffer helfen bei genauen Begriffen wie „Abgabe“ oder „absteigend“.
- **`sqlite-vec`:** spart die Berechnung in Python, ist aber eine native Erweiterung mehr. Bei einigen tausend Abschnitten genügt numpy.
- **Embeddings beim Sync berechnen:** verlängert den ersten Sync um etwa 1,1 s pro Abschnitt (gemessen auf CPU), also um eine halbe Stunde und mehr.

## Konsequenzen

- **Positiv:** Umschreibungen werden gefunden, fachfremde Fragen meist nicht. Keine Tokens bei Anbietern, keine Daten verlassen den Rechner (NFR-03). Quellenangaben bleiben unverändert (NFR-04). `TutorService` ist unverändert.
- **Negativ:** Einmalig `ollama pull bge-m3` (etwa 1,2 GB). Der erste Durchlauf dauert pro 1.000 Abschnitte etwa 20 Minuten im Hintergrund. Bis dahin werden nicht berechnete Abschnitte nur über Worttreffer gefunden. Neue Abhängigkeit `numpy`.
- **Grenzen:** Schwelle und Bonus beruhen auf 15 Fragen aus einem Modul. Kurze Eingaben wie „hallo“ erreichen trotzdem 0,54 und liefern Treffer. Die Werte sollten mit eigenen Fragen aus weiteren Modulen geprüft werden.
- **Prüfung:** Unit-Tests mit nachgebautem Embedding-Modell (`tests/unit/test_vektorsuche.py`).
