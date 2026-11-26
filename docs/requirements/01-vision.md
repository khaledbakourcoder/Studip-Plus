# Produktvision

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: _offen_.
>
> Geändert am 10.11.2026: Alle KI-Funktionen der App (Sprachmodell, Tutor-Chat, Bedeutungssuche, Agenten) sind entfallen. Die App durchsucht Material mit einer Volltextsuche. Die KI-Unterstützung bei der Erstellung der Artefakte bleibt offengelegt.

**Arbeitstitel:** StudIP-Tutor

## Problem

Lehrmaterialien liegen in Stud.IP verteilt über viele Kurse und Ordner. Vorlesung und Labor eines Moduls sind oft getrennte Kurse. Wer offline lernen will, muss die Dateien Kurs für Kurs herunterladen und selbst aktuell halten. Eine bestimmte Stelle in den Unterlagen zu finden, ist mühsam: Die Suche in Stud.IP findet Dateinamen, aber nicht den Text in PDF- und Folien-Dateien. Neue Dateien, Ankündigungen und Nachrichten der Lehrenden gehen in vielen Unterseiten unter.

## Zielgruppe

Studierende der Hochschule Flensburg, die Stud.IP (`elearning.hs-flensburg.de`) mit einem Benutzerkonto nutzen und ihre Kursmaterialien selbstständig nacharbeiten.

## Nutzen

- Alle Materialien der aktuellen Kurse liegen lokal vor und werden bei jedem Start automatisch aktualisiert.
- Eine Volltextsuche findet Begriffe im Text der Dateien, in Ankündigungen und in Nachrichten, pro Modul oder über alle Module. Zu jedem Treffer nennt die App die Quelle (Datei und Seite bzw. Folie).
- „Mein Tag“ zeigt die Veranstaltungen des Tages und das Neue aus allen Modulen.
- Neue Dateien und Stud.IP-Nachrichten der Lehrenden erscheinen direkt beim passenden Modul.
- Zugangsdaten bleiben geschützt. Kursinhalte verlassen das Gerät nicht.

## Abgrenzung (Release v1.0)

Nicht enthalten sind: jede Form von KI (Sprachmodelle, Chat-Antworten, Zusammenfassungen, Bedeutungssuche, Agenten), Inhalte aus Courseware und Wiki, Texterkennung (OCR) für gescannte Dokumente, Knowledge Graph und personalisiertes Dashboard. Die Entfernung der KI ist in [03-epics.md](03-epics.md) und in `CHANGELOG.md` festgehalten.
