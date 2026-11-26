# Entwurfsprinzipien und Entwurfsmuster


> **Überholt (26.11.2026):** Stack-Wechsel auf Next.js/TypeScript (ADR-09). Inhaltlich noch gültig, Technik-Bezüge (Python-Pakete, Dateinamen) sind zu überarbeiten.
> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.

> Geändert am 10.11.2026: Das Strategie-Muster für Sprachmodelle, `TutorService`, `BriefingService` und `AgentenService` sind entfallen. Neu ist der `InhaltsSucheService`.

## Prinzipien (Kursbuch, Kapitel 4.1)

| Prinzip | Umsetzung im Entwurf |
|---|---|
| Modularität | Ein Python-Paket pro Schicht, ein Modul pro Dienst (siehe Paketstruktur in [01-klassendiagramm.md](01-klassendiagramm.md)). |
| Abstraktion | Dienste kennen nur Schnittstellen wie `IStudIP` oder `ISearchIndex`, nicht HTTP oder SQL. |
| Trennung der Belange | Abgleich (SyncService), Aufbereitung, Suche (InhaltsSucheService) und Anzeige liegen in getrennten Klassen. Fachregeln wie „dringend“ oder „geändert“ liegen in den Fachklassen. |
| Information Hiding | `StudIPClient` verbirgt Paginierung, Basic Auth und Drosselung. `KeyringStore` verbirgt das Betriebssystem. Nach außen gibt es nur Fachobjekte. |
| Hohe Kohäsion | Jeder Dienst gehört zu genau einem Epic, z. B. `FristenService` zu EP-08. |
| Lose Kopplung | Dienste hängen über Schnittstellen voneinander ab. Konkrete Klassen werden nur in `start.py` erzeugt. |
| DRY | Die Delta-Regel steht nur in `Datei.hat_sich_geaendert`, die Dringlichkeit nur in `Frist.ist_dringend`. Alle Ansichten nutzen dieselben Werte. |

## Entwurfsmuster

### Model-View-Controller (Kursbuch 4.3.2)

- **Zweck:** Darstellung, Steuerung und Daten trennen.
- **Anwendung:** View ist die Weboberfläche, Controller sind die Endpunkte in `api.py`, Model sind die Dienste mit ihren Fachklassen.
- **Konsequenz:** Die Oberfläche lässt sich umgestalten, ohne Dienste zu ändern. Das ist bereits beim Wechsel der Entwurfsvarianten nötig gewesen.

### Strategie

Entfallen am 10.11.2026. Das Muster diente dazu, Sprachmodelle auszutauschen (`ILanguageModel`). Mit den KI-Funktionen ist auch dieser Anlass entfallen. Austauschbare Teile gibt es weiter über Adapter hinter Schnittstellen (siehe unten).

### Adapter

- **Zweck:** Fremde Schnittstellen an die eigene anpassen.
- **Anwendung:** `StudIPClient` (JSON:API), `MarkItDownConverter` (MarkItDown), `KeyringStore` (keyring), `Fts5Suchindex` (SQLite FTS5).
- **Konsequenz:** Ändert Stud.IP seine API, ist nur `StudIPClient` betroffen. Im Integrationstest liefert ein Adapter aufgezeichnete Antworten statt echter Anfragen.

### Repository

- **Zweck:** Datenzugriff hinter einer fachlichen Schnittstelle verbergen.
- **Anwendung:** `SqliteRepository` liest und schreibt Fachobjekte, Dienste sehen kein SQL.
- **Konsequenz:** Transaktionen für NFR-06 liegen an einer Stelle.

### Dependency Injection mit Composition Root

- **Zweck:** Abhängigkeiten von außen übergeben statt sie in der Klasse zu erzeugen.
- **Anwendung:** `start.py` erzeugt alle Adapter und übergibt sie den Diensten im Konstruktor. Nur `start.py` wählt die konkreten Klassen aus, zum Beispiel `KeyringStore` oder das Demo-Stud.IP.
- **Konsequenz:** `InhaltsSucheService` bekommt nie Zugriff auf Zugangsdaten (NFR-02). Unit-Tests übergeben Test-Adapter.

## Regeln für den Code

- Ein Dienst importiert aus `infrastruktur` nur Schnittstellen (`typing.Protocol`), nie konkrete Klassen.
- `anwendung/inhaltssuche.py` importiert weder `infrastruktur.studip_client` noch `infrastruktur.credentials` noch `anwendung.nachrichten`. Ein Architekturtest in `tests/architektur/` prüft das.
- Der Server startet ausschließlich auf `127.0.0.1` (ADR-02). Ein Test prüft die Bindung.
