# Entwurfsprinzipien und Entwurfsmuster

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

> Geändert am 10.11.2026: Das Strategie-Muster für Sprachmodelle, `TutorService`, `BriefingService` und `AgentenService` sind entfallen. Neu ist der `InhaltsSucheService`.
>
> Geändert am 30.11.2026: Auf die Umsetzung in TypeScript angepasst. Schnittstellen liegen jetzt in der Domäne (Dependency Inversion), die Composition Root ist `src/lib/container.ts`.

## Prinzipien (Kursbuch, Kapitel 4.1)

| Prinzip | Umsetzung im Entwurf |
|---|---|
| Modularität | Ein Ordner pro Schicht unter `src/lib/`, eine Datei pro Dienst (siehe Paketstruktur in [01-klassendiagramm.md](01-klassendiagramm.md)). |
| Abstraktion | Dienste kennen nur Schnittstellen wie `IStudIP` oder `ISearchIndex`, nicht HTTP oder SQL. |
| Trennung der Belange | Abgleich (SyncService), Aufbereitung, Suche (InhaltsSucheService) und Anzeige liegen in getrennten Klassen. Fachregeln wie „dringend“ oder „geändert“ liegen in den Fachklassen. |
| Information Hiding | `StudIPClient` verbirgt Paginierung, Basic Auth und Drosselung. `KeyringStore` verbirgt das Betriebssystem. Nach außen gibt es nur Fachobjekte. |
| Hohe Kohäsion | Jeder Dienst gehört zu genau einem Epic, z. B. `FristenService` zu EP-08. |
| Lose Kopplung | Dienste hängen über Schnittstellen aus `domaene/schnittstellen.ts` ab. Konkrete Klassen werden nur in `src/lib/container.ts` erzeugt. |
| DRY | Die Delta-Regel steht nur in `dateiHatSichGeaendert`, die verbleibenden Tage nur in `verbleibendeTage`, die Abgabe-Erkennung nur in `istAbgabetermin`. Navigation, Seitenleiste und „Mein Tag“ nutzen dieselben Werte des FristenService. |
| Dependency Inversion (SOLID) | Die Anwendung definiert, was sie braucht (`IStudIP`, `IRepository` …), die Infrastruktur setzt es um. Weder Anwendung noch Infrastruktur hängen von einer höheren Schicht ab (Architekturtest TC-A02, TC-A03). |

## SOLID im Einzelnen

Bewertung aller fünf SOLID-Prinzipien (Kursbuch 4.1), ergänzt am 08.12.2026 (#38). Verstöße sind offen benannt.

| Prinzip | Umsetzung | Bewertung |
|---|---|---|
| Single Responsibility (SRP) | Je Anwendungsfall ein Dienst (`AnmeldeService`, `SyncService`, `FristenService` …). Fachregeln liegen als reine Funktionen in der Domäne. | Erfüllt für die Dienste. **Verletzt** von `SqliteRepository`: Eine Klasse speichert Semester, Kurse, Dateien, Termine, Nachrichten, Fristen und Einstellungen (rund 40 Methoden). Aufteilung je Fachobjekt wäre der nächste Schritt (Code-Smell „Large Class“, siehe Coding-Standard §8). |
| Open/Closed (OCP) | Neue externe Systeme oder Speicher kommen als neuer Adapter hinzu, ohne Dienste zu ändern (Beispiel: `DemoStudIP` neben `StudIPClient`). | Weitgehend erfüllt. Ein neuer Dateityp erfordert eine Änderung im `DateiConverter`, aber nicht in Anwendung oder Präsentation (QS-05). |
| Liskov Substitution (LSP) | `StudIPClient` und `DemoStudIP` setzen `IStudIP` um, `KeyringStore` und `SpeicherCredentials` setzen `ICredentials` um. Die Dienste funktionieren mit beiden. | Erfüllt. Die Integrations- und Akzeptanztests laufen mit den Ersatzklassen, die App läuft mit den echten. |
| Interface Segregation (ISP) | Kleine Schnittstellen für Stud.IP, Zugangsdaten, Ablage, Umwandlung und Suchindex. | **Teilweise verletzt:** `IRepository` hat rund 40 Methoden. Jeder Dienst hängt von der ganzen Schnittstelle ab, obwohl er nur wenige Methoden nutzt (z. B. `FristenService` nur die Fristen-Methoden). |
| Dependency Inversion (DIP) | Siehe Tabelle oben: Schnittstellen liegen in der Domäne, Adapter in der Infrastruktur, Verdrahtung nur in `container.ts`. | Erfüllt, automatisch geprüft (TC-A02, TC-A03). |

## Entwurfsmuster

### Model-View-Controller (Kursbuch 4.3.2)

- **Zweck:** Darstellung, Steuerung und Daten trennen.
- **Anwendung:** View sind die React-Seiten unter `src/app/`, Controller die Route Handlers unter `src/app/api/` (mit `src/lib/steuerung/api.ts`), Model die Dienste mit ihren Fachklassen.
- **Konsequenz:** Die Oberfläche lässt sich umgestalten, ohne Dienste zu ändern. Das ist bereits beim Wechsel der Entwurfsvarianten nötig gewesen.

### Strategie

Entfallen am 10.11.2026. Das Muster diente dazu, Sprachmodelle auszutauschen (`ILanguageModel`). Mit den KI-Funktionen ist auch dieser Anlass entfallen. Austauschbare Teile gibt es weiter über Adapter hinter Schnittstellen (siehe unten).

### Adapter

- **Zweck:** Fremde Schnittstellen an die eigene anpassen.
- **Anwendung:** `StudIPClient` (JSON:API über `fetch`), `DateiConverter` (`unpdf`, `jszip`), `KeyringStore` (`@napi-rs/keyring`), `Fts5Suchindex` (SQLite FTS5), `DemoStudIP` (erfundene Daten).
- **Konsequenz:** Ändert Stud.IP seine API, ist nur `StudIPClient` betroffen. Im Integrationstest antwortet ein simulierter Stud.IP-Server über echtes HTTP (`tests/integration/studip-client.test.ts`).

### Repository

- **Zweck:** Datenzugriff hinter einer fachlichen Schnittstelle verbergen.
- **Anwendung:** `SqliteRepository` liest und schreibt Fachobjekte, Dienste sehen kein SQL.
- **Konsequenz:** Transaktionen für NFR-06 liegen an einer Stelle.

### Dependency Injection mit Composition Root

- **Zweck:** Abhängigkeiten von außen übergeben statt sie in der Klasse zu erzeugen.
- **Anwendung:** `diensteErstellen()` in `src/lib/container.ts` erzeugt alle Adapter und übergibt sie den Diensten im Konstruktor. Nur dort werden die konkreten Klassen ausgewählt, zum Beispiel `KeyringStore` oder das Demo-Stud.IP. Tests rufen dieselbe Funktion mit Test-Adaptern auf (`tests/hilfen.ts`).
- **Konsequenz:** `InhaltsSucheService` bekommt nie Zugriff auf Zugangsdaten (NFR-02). Unit-Tests übergeben Test-Adapter.

### Singleton über die Composition Root

- **Zweck:** Genau eine Datenbankverbindung und ein Sync-Zustand je Serverprozess.
- **Anwendung:** `dienste()` in `src/lib/container.ts` legt die Dienste beim ersten Aufruf an und merkt sie sich auf `globalThis`, damit auch das Neuladen im Entwicklungsmodus keine zweite Verbindung öffnet.
- **Konsequenz:** Ein zweiter gleichzeitiger Sync wird erkannt und abgelehnt (`SyncLaeuftBereits`, TC-I11).

## Regeln für den Code

- Ein Dienst importiert nie aus `infrastruktur`, nur Schnittstellen aus `domaene/schnittstellen.ts`.
- `anwendung/inhaltssuche.ts` importiert weder den Stud.IP-Client noch den Schlüsselbund noch den NachrichtenService. Der Architekturtest `tests/architektur/abhaengigkeiten.test.ts` prüft das (TC-A06).
- Der Server startet ausschließlich auf `127.0.0.1` (`scripts/start.mjs`, ADR-09). Jeder Route Handler prüft Host und Ursprung (ADR-12).
- Weitere Regeln: [Coding-Standard](../implementation/coding-standard.md).
