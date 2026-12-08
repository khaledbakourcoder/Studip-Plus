# ADR-06 Volltextsuche mit SQLite FTS5 statt Vektordatenbank oder Knowledge Graph

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: Die KI-Funktionen sind entfallen. Die Entscheidung für FTS5 bleibt. Die Token-Regeln für das Sprachmodell (Budget pro Frage, Verlauf, Treffer pro Frage, Nachrichten nur lokal) sind entfernt. Die Suche liefert jetzt selbst die Antwort: eine Trefferliste mit Quelle.

**Status:** akzeptiert · **Datum:** 29.10.2026, überarbeitet 10.11.2026 · **Bezug:** NFR-03, NFR-04, US-09, US-11, US-16

## Kontext

Die App durchsucht Abschnitte aus einem Modul (US-09 AK2) oder aus allen Modulen unter „Mein Tag“ (US-09 AK7). Quellen sind die Dateien der Kurse, die Ankündigungen und die Nachrichten der Lehrenden. Jeder Treffer muss seine Quelle nennen (NFR-04). Die Suche muss lokal laufen (NFR-03) und in der Projektzeit umsetzbar sein.

Die Datenmenge ist klein. Ein Semester mit etwa 15 Kursen hat einige hundert Dateien, also grob 5.000 bis 10.000 Abschnitte.

## Entscheidung

Die Markdown-Fassungen werden an den Seiten- bzw. Foliengrenzen in Abschnitte geteilt. Jeder Abschnitt wird mit Modul, Quelle und Seite in einer SQLite-FTS5-Tabelle indiziert. Ankündigungen und Nachrichten kommen beim Sync ebenfalls als Abschnitte in diese Tabelle. Die Inhaltssuche (`InhaltsSucheService`) liefert mit BM25-Ranking die besten Abschnitte, höchstens 20, mit ihrer Quelle und einem Ausschnitt von höchstens 300 Zeichen.

## Regeln

1. **Listen aus der Datenbank.** Listen wie Fristen, Termine, neue Dateien oder ungelesene Nachrichten erzeugt die App aus der Datenbank, nicht aus dem Suchindex.
2. **Kleine Abschnitte.** Ein Abschnitt ist eine Seite oder Folie. Längere Abschnitte werden an Absätzen weiter geteilt, sodass keiner mehr als 400 Token hat. Die App schätzt Token als Zeichenzahl geteilt durch 3. Der Wert stammt aus einer früheren Messung an deutschem Kursmaterial (6.389 Zeichen ergaben 2.212 Token) und dient nur als Faustwert für die Abschnittsgröße. Kleine Abschnitte machen die Trefferausschnitte aussagekräftig.
3. **Einmal aufbereiten.** Umwandlung und Indizierung laufen beim Sync, nur für neue und geänderte Dateien (US-07 AK3). Inhaltsgleiche Dateien in mehreren Kursen erkennt die App am Inhalts-Hash und indiziert sie nur einmal.
4. **Nicht indizieren, was nicht lesbar ist.** Videos, Archive, Dateien über 50 MB und nicht unterstützte Typen kommen nicht in den Index (US-04 AK4).
5. **Alles lokal.** Index und Suche laufen im selben Prozess und in derselben SQLite-Datei. Nachrichten gehen an keinen anderen Dienst (NFR-03, US-16 AK6).

**Prüfung:** Ein Test führt 20 Suchanfragen aus. Er prüft, dass jeder Treffer eine Quelle nennt und dass die Stelle existiert (NFR-04), und dass kein Abschnitt mehr als 400 Token hat (`tests/akzeptanz/nfr.test.ts`, AT-N03; Abschnittsgröße in `tests/unit/suche-und-aufbereitung.test.ts`, TC-U32).

## Betrachtete Alternativen

- **Vektorsuche mit Embeddings:** findet auch Umschreibungen, braucht aber ein Embedding-Modell, also KI. Sie ist am 10.11.2026 mit allen KI-Funktionen entfallen (früher ADR-08). Kursmaterial enthält viele genaue Fachbegriffe und Bezeichnungen wie „3. Normalform“ oder „Blatt 5“, die BM25 zuverlässig findet.
- **Knowledge Graph (EP-06):** gut zur Visualisierung, aber die Erstellung braucht ein Sprachmodell. Entfallen.
- **Suche in Stud.IP selbst:** findet nur Dateinamen, nicht den Text in PDF- und Folien-Dateien.

## Konsequenzen

- **Positiv:** Keine zusätzliche Abhängigkeit, FTS5 ist in SQLite enthalten. Jede Fundstelle trägt ihre Quelle, NFR-04 ist damit direkt erfüllbar. Die Suche ist deterministisch und gut testbar.
- **Negativ:** Suchbegriffe, die anders lauten als im Material, finden weniger Treffer. Deutsche zusammengesetzte Wörter werden nur am Wortanfang gefunden. Der FTS5-Tokenizer `trigram` findet auch Wortteile, z. B. „system“ in „Datenbanksysteme“, braucht aber mehr Speicher. Er ist zu vergleichen, falls das stört.
- **Später:** Weitere Suchverfahren können als zweiter Adapter hinter `ISearchIndex` folgen.
