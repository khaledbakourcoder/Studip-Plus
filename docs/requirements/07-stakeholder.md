# Stakeholder und Nutzerrollen

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Angelegt am 30.11.2026. Die Stakeholder waren bisher nur in Vision und Zielen verteilt genannt; hier stehen sie nach dem Kursbuch (Kapitel 2.2, Stakeholder-Analyse) an einer Stelle.

## Stakeholder

| ID | Stakeholder | Interesse an studip-plus | Einfluss | Wie berücksichtigt |
|---|---|---|---|---|
| SH-01 | Studierende der HS Flensburg (Hauptnutzende) | Termine, Fristen, neue Dateien und Nachrichten schnell sehen; Inhalte durchsuchen; offline lernen | hoch | alle User Stories; Personas im [Walkthrough](../design/06-persona-walkthrough.md) |
| SH-02 | Projektbearbeiter (Entwickler, Einzelprojekt) | lauffähige, wartbare App bis 18.12.2026; jedes Artefakt erklären können | hoch | Architektur und Entwurf mit Schichten und Tests; `ki-nutzung.md` |
| SH-03 | Lehrender des Moduls Software Engineering (Auftraggeber, Bewertung) | vollständige, zueinander passende Artefakte nach dem Kursbuch; nachvollziehbare Evolution | hoch | Traceability-Matrix, Change-Request, Testbericht, Releases |
| SH-04 | Lehrende der übrigen Module | Materialien und Hinweise erreichen die Studierenden; Urheberrecht an Folien wird gewahrt | mittel | Materialien bleiben lokal (NFR-03); App nur lesend, keine Weitergabe |
| SH-05 | Hochschul-IT / Betrieb von Stud.IP | Stud.IP wird nicht überlastet; keine Schreibzugriffe; Zugangsdaten sicher | mittel | höchstens 4 parallele Anfragen (NFR-08), nur GET, Passwort im Schlüsselbund (NFR-01) |
| SH-06 | Datenschutzbeauftragte der Hochschule | Nachrichten und Kursinhalte verlassen das Gerät nicht | mittel | NFR-03, keine KI, keine Telemetrie, lokale API abgesichert (ADR-12) |
| SH-07 | Studiengangskoordination | allgemeine Hinweise (z. B. Prüfungsanmeldung) werden gelesen | niedrig | Nachrichten ohne Modul unter „Allgemein“ (US-16 AK7) |

## Nutzerrollen

| Rolle | Beschreibung | Typische Aufgaben | Stories |
|---|---|---|---|
| Studierende:r (angemeldet) | einzige Rolle in der App; nutzt sie auf dem eigenen Rechner | Tag planen, Fristen prüfen und abhaken, eigene Fristen eintragen, Material suchen und öffnen, Neuigkeiten lesen | US-01 bis US-17 |
| Erstnutzende:r (nicht angemeldet) | startet die App zum ersten Mal | anmelden, ersten Sync abwarten | US-01, US-02, US-04, NFR-07 |
| Demo-Nutzende:r | Vorführung ohne Stud.IP-Zugang (z. B. bei der Abgabe) | wie Studierende, mit erfundenen Daten (Anmeldung `demo` / `demo`) | alle |

Externe Systeme (Akteure ohne Person): **Stud.IP** (liefert Kurse, Dateien, Termine, Ankündigungen, Nachrichten; wird nur gelesen) und der **Schlüsselbund des Betriebssystems** (bewahrt das Passwort auf). Beide stehen im [Use-Case-Diagramm](08-use-cases.md).

## Ableitung der Anforderungen

| Stakeholder | führt zu |
|---|---|
| SH-01 | Epics EP-01 bis EP-05, EP-08 bis EP-11; NFR-04, NFR-05, NFR-07 |
| SH-02 | NFR-02 (prüfbare Schichten), Coding-Standard, automatisierte Tests |
| SH-03 | Artefaktstruktur unter `docs/`, Change-Request, Traceability |
| SH-04, SH-06 | NFR-03 |
| SH-05 | NFR-01, NFR-06, NFR-08 |
| SH-07 | US-16 AK7 |
