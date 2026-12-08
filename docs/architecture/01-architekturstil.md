# Architekturstil

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: Die KI-Komponenten (Sprachmodell, Tutor, Briefing, Agenten) sind entfallen. Der Architekturstil bleibt. Aus QS-05 und den Treibern sind die KI-Bezüge entfernt.
>
> Geändert am 26.11.2026: Stack-Wechsel von Python/FastAPI auf Next.js/TypeScript ([ADR-09](adr/ADR-09-nextjs-typescript.md)). Schichten und Qualitätsszenarien bleiben, nur die Technik je Schicht ändert sich (siehe Abschnitt 4).
>
> Geändert am 30.11.2026: Technik der Infrastruktur nach der Umsetzung angepasst (`unpdf`/`jszip` statt `officeparser`, [ADR-10](adr/ADR-10-dateiumwandlung-unpdf-jszip.md)); QS-06 und Taktik für die lokale API ergänzt ([ADR-12](adr/ADR-12-lokale-api-absichern.md)).

Die Architektur wird nach dem Attribute-Driven Design (ADD) des Kursbuchs (Kapitel 3.6) hergeleitet: von den Qualitätsanforderungen über Szenarien und Taktiken zum Architekturmuster.

## 1. Architekturtreiber

Die Treiber sind die nichtfunktionalen Anforderungen aus [05-nfr.md](../requirements/05-nfr.md), eingeordnet nach ISO/IEC 25010.

| Qualitätsmerkmal (ISO/IEC 25010) | Anforderung | Gewicht |
|---|---|---|
| Sicherheit – Vertraulichkeit | NFR-01 Zugangsdaten nur im Schlüsselbund | hoch |
| Sicherheit – Integrität | NFR-02 Suchkomponente isoliert | hoch |
| Sicherheit – Vertraulichkeit | NFR-03 Kursinhalte und Nachrichten bleiben lokal | hoch |
| Funktionale Eignung – Korrektheit | NFR-04 Quellenangabe bei Suchtreffern | hoch |
| Leistungseffizienz – Zeitverhalten | NFR-05 Schneller Delta-Sync | mittel |
| Zuverlässigkeit – Wiederherstellbarkeit | NFR-06 Konsistenz bei Sync-Abbruch | mittel |
| Benutzbarkeit – Erlernbarkeit | NFR-07 Erster Sync in wenigen Schritten | mittel |
| Leistungseffizienz – Ressourcennutzung | NFR-08 Begrenzte Last auf Stud.IP | mittel |
| Wartbarkeit – Änderbarkeit | Eigene Änderungen CR-01 bis CR-03 ([change-request.md](../change-request.md)); die angekündigte Änderung des Lehrenden wurde am 01.12.2026 abgesagt | hoch |

## 2. Qualitätsszenarien

| ID | Merkmal | Szenario | Metrik |
|---|---|---|---|
| QS-01 | Sicherheit | Eine Kursdatei oder ein Suchbegriff enthält präparierten Text, der die Suche zu einem Zugriff auf Zugangsdaten oder Stud.IP bringen soll. | Die Suchkomponente hat keinen Code-Pfad zu Zugangsdaten oder Stud.IP. Der Architekturtest meldet 0 Verstöße (NFR-02). |
| QS-02 | Sicherheit | Studierende nutzen die App: ein Sync, 20 Suchanfragen. | 0 Verbindungen zu anderen Hosts als Stud.IP und `localhost` (NFR-03). |
| QS-03 | Zuverlässigkeit | Die Verbindung bricht nach 20 von 40 Dateien ab. | Der nächste Sync lädt genau die 20 fehlenden Dateien, der lokale Bestand ist konsistent (NFR-06). |
| QS-04 | Leistung | Sync ohne Änderungen bei 8 Kursen. | Dauer unter 30 Sekunden (NFR-05), höchstens 4 gleichzeitige Anfragen (NFR-08). |
| QS-05 | Wartbarkeit | Ein weiterer Dateityp soll durchsuchbar werden. | Änderungen nur im Converter der Infrastrukturschicht und in der Liste der unterstützten Typen, keine in Präsentation oder Anwendung. |
| QS-06 | Sicherheit | Eine fremde Webseite im selben Browser schickt Anfragen an `127.0.0.1:8765`. | 0 beantwortete Anfragen mit fremdem Host oder fremdem Ursprung (ADR-12, Test TC-I38). |
| QS-07 | Korrektheit | Studierende suchen nach einem Begriff, der in einer PDF-Folie auf Seite 12 steht. | 100 % der Treffer nennen Datei und Seite bzw. Abschnitt; 20 von 20 Testanfragen liefern Treffer mit Quelle (NFR-04, AT-N03). |
| QS-08 | Benutzbarkeit | Eine Person ohne Vorkenntnisse startet die App zum ersten Mal. | Anmeldung und erster Sync gelingen ohne Hilfe in höchstens 3 Schritten; 3 von 3 Testpersonen schaffen es (NFR-07, AT-M11, offen #17). |

## 3. Taktiken

| Szenario | Taktik |
|---|---|
| QS-01 | Isolation: Die Inhaltssuche kennt nur den Suchindex. Abhängigkeitsregeln werden automatisch geprüft. |
| QS-02 | Lokale Verarbeitung: Suchindex und Datenbank laufen auf dem Gerät. Keine externen Dienste, Schriften oder Telemetrie. |
| QS-03 | Transaktionaler Sync-Zustand: Eine Datei gilt erst als synchronisiert, wenn Download und Datenbankeintrag abgeschlossen sind. |
| QS-04 | Delta über Metadaten (`chdate`, `filesize`, Datei-ID), begrenzte Parallelität im Stud.IP-Client. |
| QS-05 | Schnittstellen und Adapter für alle externen Systeme (Stud.IP, Dateiumwandlung, Schlüsselbund). |
| QS-06 | Host- und Ursprungsprüfung in jedem Route Handler (`behandeln()` in `src/lib/steuerung/api.ts`). |
| QS-07 | Aufbereitung je Seite: Der Converter liefert Abschnitte mit Seitenangabe, der Suchindex speichert sie mit (ADR-06, ADR-10). |
| QS-08 | Geführter Erststart: Anmeldeseite als einziger Einstieg, Sync startet nach der Anmeldung automatisch, Fortschrittsanzeige (Prozesssicht). |

## 4. Gewähltes Muster: Schichtenarchitektur als lokaler modularer Monolith

Das System ist **ein** Programm, das lokal auf dem Rechner der Studierenden läuft. Intern ist es in fünf Schichten geteilt. Jede Schicht nutzt nur die Schicht darunter. Externe Systeme werden in der Infrastrukturschicht über Adapter angebunden. Die Oberfläche läuft im Browser und spricht über HTTP mit dem lokalen Server (Client-Server auf einem Gerät).

| Schicht | Aufgabe | Technik (ADR-09) |
|---|---|---|
| Präsentation | Weboberfläche: Dashboard „Mein Tag“, Modulansicht, Suche, Fristen-Tracker | Next.js App Router, React Server/Client Components |
| Steuerung | Endpunkte, nehmen Anfragen an und rufen Anwendungsdienste auf | Next.js Route Handlers (`src/app/api`), gemeinsame Prüfung in `src/lib/steuerung` |
| Anwendung | Anwendungsfälle: Anmeldung, Sync, Aufbereitung, Inhaltssuche, Übersicht, Nachrichten, Dateien, Fristen | TypeScript, framework-unabhängig |
| Domäne | Fachobjekte: Modul, Kurs, Datei, Termin, Ankündigung, Nachricht, Treffer, Frist | TypeScript |
| Infrastruktur | Adapter zu Stud.IP, Schlüsselbund, SQLite, Dateiablage, Dateiumwandlung, Suchindex | `fetch`, `better-sqlite3` (mit FTS5), `@napi-rs/keyring`, `unpdf`, `jszip` |

Details: [02-komponenten.md](02-komponenten.md), [03-verteilung.md](03-verteilung.md), Begründung: [ADR-01](adr/ADR-01-schichtenarchitektur.md), [ADR-09](adr/ADR-09-nextjs-typescript.md).

## 5. Betrachtete Alternativen

| Alternative | Bewertung |
|---|---|
| Monolith ohne innere Struktur | Verworfen. NFR-02 wäre nicht prüfbar, und Änderungen wie CR-01 und CR-03 hätten viele Stellen gleichzeitig getroffen. |
| Service-orientierte Architektur (SOA) | Verworfen. Mehrere Dienste mit eigener Schnittstelle bringen Betriebsaufwand, aber für eine Einzelplatz-App keinen Nutzen. |
| Microservices | Verworfen. Getrennte Prozesse, Deployment und Kommunikation sind für ein Einzelprojekt bis Dezember zu aufwendig. |
| Event-driven / Serverless | Verworfen. Braucht Cloud-Infrastruktur und widerspricht NFR-03 (Daten bleiben lokal). |

## 6. Sichten (4+1)

| Sicht | Dokument |
|---|---|
| Logische Sicht (Klassen und ihre Beziehungen) | [01-klassendiagramm.md](../design/01-klassendiagramm.md), Fachobjekte in [03-datenmodell.md](../design/03-datenmodell.md) |
| Entwicklungssicht (Module, Schichten, Abhängigkeiten) | [02-komponenten.md](02-komponenten.md) mit verbotenen Abhängigkeiten und Ordnern unter `src/` |
| Prozesssicht (Nebenläufigkeit, Synchronisation) | [05-prozesssicht.md](05-prozesssicht.md) |
| Physische Sicht (Verteilung) | [03-verteilung.md](03-verteilung.md) |
| Szenarien (+1) | Use Cases in [08-use-cases.md](../requirements/08-use-cases.md), Sequenzdiagramme in [02-sequenzdiagramme.md](../design/02-sequenzdiagramme.md) |

## 7. ADD-Schritte und Prüfung gegen die Use Cases

Zuordnung der acht ADD-Schritte aus der Vorlesung zu diesem Dokument:

| Schritt | Umsetzung |
|---|---|
| 1. Modul wählen, das zerlegt wird | Das Gesamtsystem studip-plus (eine lokale App) |
| 2. Qualitätsszenarien formulieren | Abschnitt 2, QS-01 bis QS-08 |
| 3. Taktiken wählen | Abschnitt 3 |
| 4. Architekturmuster wählen | Abschnitt 4 (Schichten), Alternativen in Abschnitt 5 |
| 5. Module instanziieren, Verantwortlichkeiten zuweisen | [02-komponenten.md](02-komponenten.md), Tabelle „Komponenten und Verantwortung“ |
| 6. Schnittstellen definieren | Schnittstellen `I*` der Domäne, [01-klassendiagramm.md](../design/01-klassendiagramm.md) |
| 7. Use Cases gegen den Entwurf prüfen | Tabelle unten |
| 8. Nächstes Modul, iterieren | Zweite Iteration für die Anwendungsschicht: Aufteilung nach Anwendungsfall in acht Dienste. Dritte Iteration am 30.11.2026 nach dem Stack-Wechsel (ADR-09, ADR-10). |

**Schritt 7: Jeder Use Case lässt sich über die Komponenten abwickeln.**

| Use Case | Weg durch die Schichten | Ergebnis |
|---|---|---|
| UC-01 Anmelden | Oberfläche → `POST /api/anmelden` → AnmeldeService → StudIPClient, KeyringStore | abgedeckt |
| UC-02 Synchronisieren | Oberfläche → `POST /api/sync` → SyncService → StudIPClient, LokaleDateiablage, AufbereitungService, SqliteRepository | abgedeckt |
| UC-03 Inhalte durchsuchen | Oberfläche → `GET /api/suche` → InhaltsSucheService → Fts5Suchindex | abgedeckt, ohne Zugriff auf Stud.IP (QS-01) |
| UC-04 Frist eintragen | Oberfläche → `POST /api/fristen` → FristenService → SqliteRepository | abgedeckt |
| UC-05 Fristen verfolgen und abhaken | Oberfläche → `/api/fristen/…` → FristenService → SqliteRepository | abgedeckt |
| UC-06 Tag überblicken | Oberfläche → `GET /api/mein-tag` → UebersichtService → NachrichtenService, FristenService, SqliteRepository | abgedeckt |
| UC-07 Neuigkeiten lesen | Oberfläche → `/api/neuigkeiten` → NachrichtenService → SqliteRepository | abgedeckt |
| UC-08 Dateien durchsuchen und öffnen | Oberfläche → `/api/module/[id]/dateien` → DateienService → SqliteRepository, LokaleDateiablage | abgedeckt |
| UC-09 Abmelden | Oberfläche → `POST /api/abmelden` → AnmeldeService → KeyringStore | abgedeckt |
