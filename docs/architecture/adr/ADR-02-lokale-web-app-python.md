# ADR-02 Lokale Web-App mit Python und FastAPI

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** ersetzt am 26.11.2026 · **Datum:** 29.10.2026 · **Bezug:** NFR-03, NFR-07, QS-02

> **Ersetzt durch [ADR-09](ADR-09-nextjs-typescript.md).** Der Code zu dieser Entscheidung ist gelöscht. Die Entscheidung bleibt als Verlauf stehen und gilt nicht mehr.

## Kontext

Die App soll auf dem Desktop laufen und Kursinhalte nicht ins Internet schicken (NFR-03). Für die Umwandlung in Markdown ist MarkItDown vorgesehen, eine Python-Bibliothek. Für den Schlüsselbund des Betriebssystems gibt es ein Python-Paket. Der Machbarkeits-Spike (`spike-studip/`) ist bereits in Python geschrieben.

## Entscheidung

Der Server ist in Python (ab 3.11) mit FastAPI geschrieben. Die Oberfläche ist HTML, CSS und JavaScript und wird vom lokalen Server ausgeliefert. Der Server lauscht nur auf `127.0.0.1`. Ein Startbefehl startet den Server und öffnet die Oberfläche im Standardbrowser.

## Betrachtete Alternativen

- **TypeScript mit Next.js:** gute Oberflächen-Werkzeuge, aber MarkItDown bräuchte eine zweite Laufzeitumgebung neben Node.js.
- **Desktop-Toolkit (z. B. Qt oder Tkinter):** keine Browser-Abhängigkeit, aber das Chat-Design ist mit Web-Technik deutlich einfacher umzusetzen.
- **Electron oder Tauri:** echtes Desktop-Fenster, aber mehr Build-Aufwand. Kann später um die Web-App gelegt werden.

## Konsequenzen

- **Positiv:** Eine Sprache für Sync, Aufbereitung und Suche. FastAPI vereinfacht die HTTP-API und das Testen.
- **Negativ:** Studierende brauchen Python auf dem Rechner. Ollama ist seit dem 10.11.2026 nicht mehr nötig. Die README muss die Installation in wenigen Schritten erklären (NFR-07).
- **Sicherheit:** Bindet der Server versehentlich an `0.0.0.0`, wären Daten aus dem Netz erreichbar. Ein Test prüft die Bindung.
