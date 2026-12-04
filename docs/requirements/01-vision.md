# Produktvision

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: Alle KI-Funktionen der App (Sprachmodell, Tutor-Chat, Bedeutungssuche, Agenten) sind entfallen. Die App durchsucht Material mit einer Volltextsuche. Die KI-Unterstützung bei der Erstellung der Artefakte bleibt offengelegt.
>
> Geändert am 26.11.2026: Projekt umbenannt zu **studip-plus**. Das Projekt ist jetzt ausdrücklich keine Tutor-/KI-Anwendung, sondern eine bessere Nutzeroberfläche für Stud.IP mit Zusatzfunktionen (Dashboard, Volltextsuche, Fristen-Tracker). Stack-Wechsel auf Next.js/TypeScript (ADR-09).

**Arbeitstitel:** studip-plus

## Problem

Die Oberfläche von Stud.IP selbst ist für den Alltag unübersichtlich: Termine, neue Dateien, Ankündigungen und Nachrichten der Lehrenden verteilen sich über viele Unterseiten, Vorlesung und Labor eines Moduls sind oft getrennte Kurse, und die eingebaute Suche findet nur Dateinamen, nicht den Text in PDF- und Folien-Dateien. Wer offline lernen will, muss Dateien zudem Kurs für Kurs selbst herunterladen und aktuell halten. Abgabefristen gehen in dieser Unübersichtlichkeit leicht unter.

## Zielgruppe

Studierende der Hochschule Flensburg, die Stud.IP (`elearning.hs-flensburg.de`) mit einem Benutzerkonto nutzen.

## Nutzen

- **Dashboard „Mein Tag“:** Veranstaltungen des Tages, Neues aus allen Modulen und anstehende Fristen auf einen Blick, statt verteilt über Stud.IP-Unterseiten.
- **Volltextsuche:** findet Begriffe im Text der Dateien, in Ankündigungen und in Nachrichten, pro Modul oder über alle Module, mit Quellenangabe (Datei und Seite bzw. Folie) zu jedem Treffer.
- **Fristen-Tracker:** Abgabefristen aus Stud.IP und selbst eingetragene Fristen gemeinsam je Modul und auf dem Dashboard, mit verbleibenden Tagen und Abhaken.
- Alle Materialien der aktuellen Kurse liegen lokal vor und werden bei jedem Start automatisch aktualisiert; neue Dateien und Nachrichten erscheinen direkt beim passenden Modul.
- Zugangsdaten bleiben geschützt. Kursinhalte verlassen das Gerät nicht.

## Abgrenzung (Release v1.0)

Nicht enthalten sind: jede Form von KI (Sprachmodelle, Chat-Antworten, Zusammenfassungen, Bedeutungssuche, Agenten), Inhalte aus Courseware und Wiki, Texterkennung (OCR) für gescannte Dokumente, Schreibzugriff auf Stud.IP selbst (die App bleibt lesend). Die Entfernung der KI ist in [03-epics.md](03-epics.md) und in `CHANGELOG.md` festgehalten.
