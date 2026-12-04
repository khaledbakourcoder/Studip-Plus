# ADR-01 Schichtenarchitektur als lokaler modularer Monolith

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** akzeptiert · **Datum:** 29.10.2026, überarbeitet 10.11.2026 · **Bezug:** NFR-02, QS-01, QS-05

> Geändert am 10.11.2026: Die KI-Funktionen sind entfallen. Ursprünglich war der Grund der Schutz vor manipulierten Anweisungen in Kursdateien, die ein Sprachmodell erreichen könnten. Die Schichten und die Isolation der Suchkomponente bleiben bestehen.

## Kontext

Die App verbindet Stud.IP, eine lokale Dateiablage und eine Volltextsuche. Die Suchkomponente verarbeitet Inhalte aus Kursdateien, die nicht vertrauenswürdig sind. Sie soll deshalb keinen Weg zu Zugangsdaten oder zu Stud.IP haben (NFR-02). Außerdem kommt am 13.11.2026 eine Änderungsanforderung, die durch alle Artefakte gezogen werden muss.

## Entscheidung

Das System ist ein einziges lokales Programm mit fünf Schichten: Präsentation, Steuerung, Anwendung, Domäne, Infrastruktur. Jede Schicht nutzt nur Schichten darunter. Externe Systeme liegen hinter Schnittstellen in der Infrastrukturschicht. Verbotene Abhängigkeiten (siehe [02-komponenten.md](../02-komponenten.md)) prüft ein automatisierter Architekturtest.

## Betrachtete Alternativen

- **Monolith ohne innere Struktur:** schnell begonnen, aber NFR-02 wäre nicht prüfbar.
- **SOA oder Microservices:** echte Prozesstrennung, aber hoher Aufwand für Betrieb und Kommunikation ohne Nutzen für eine Einzelplatz-App.
- **Event-driven / Serverless:** braucht Cloud-Infrastruktur und widerspricht NFR-03.

## Konsequenzen

- **Positiv:** Die Isolation der Inhaltssuche ist im Code sichtbar und automatisch prüfbar. Änderungen bleiben meist in einer Schicht. Ein einziger Startbefehl genügt.
- **Negativ:** Suche und Sync laufen im selben Prozess. Die Trennung beruht auf Abhängigkeitsregeln, nicht auf Betriebssystemgrenzen.
