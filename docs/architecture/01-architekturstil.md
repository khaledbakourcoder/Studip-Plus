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

## 3. Taktiken

| Szenario | Taktik |
|---|---|
| QS-01 | Isolation: Die Inhaltssuche kennt nur den Suchindex. Abhängigkeitsregeln werden automatisch geprüft. |
| QS-02 | Lokale Verarbeitung: Suchindex und Datenbank laufen auf dem Gerät. Keine externen Dienste, Schriften oder Telemetrie. |
| QS-03 | Transaktionaler Sync-Zustand: Eine Datei gilt erst als synchronisiert, wenn Download und Datenbankeintrag abgeschlossen sind. |
| QS-04 | Delta über Metadaten (`chdate`, `filesize`, Datei-ID), begrenzte Parallelität im Stud.IP-Client. |
| QS-05 | Schnittstellen und Adapter für alle externen Systeme (Stud.IP, Dateiumwandlung, Schlüsselbund). |
| QS-06 | Host- und Ursprungsprüfung in jedem Route Handler (`behandeln()` in `src/lib/steuerung/api.ts`). |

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
| Monolith ohne innere Struktur | Verworfen. NFR-02 wäre nicht prüfbar, und die Änderungsanforderung würde viele Stellen gleichzeitig treffen. |
| Service-orientierte Architektur (SOA) | Verworfen. Mehrere Dienste mit eigener Schnittstelle bringen Betriebsaufwand, aber für eine Einzelplatz-App keinen Nutzen. |
| Microservices | Verworfen. Getrennte Prozesse, Deployment und Kommunikation sind für ein Einzelprojekt bis Dezember zu aufwendig. |
| Event-driven / Serverless | Verworfen. Braucht Cloud-Infrastruktur und widerspricht NFR-03 (Daten bleiben lokal). |

## 6. Sichten (4+1)

| Sicht | Dokument |
|---|---|
| Logische Sicht | [02-komponenten.md](02-komponenten.md) |
| Verteilungssicht (physisch) | [03-verteilung.md](03-verteilung.md) |
| Entwicklungssicht | Paketstruktur in [01-klassendiagramm.md](../design/01-klassendiagramm.md) |
| Prozesssicht | Sequenzdiagramme „Sync“ und „Inhalte durchsuchen“ in [02-sequenzdiagramme.md](../design/02-sequenzdiagramme.md) |
| Szenarien | User Stories in [04-user-stories.md](../requirements/04-user-stories.md) |
