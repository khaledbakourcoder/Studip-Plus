# ADR-07 Agenten als lokale Dateien ohne Werkzeuge

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** verworfen am 10.11.2026 · ursprünglich vorgeschlagen am 29.10.2026

> **Verworfen:** Die KI-Funktionen der App sind am 10.11.2026 entfallen. Der Code zu dieser Entscheidung ist gelöscht. Die Entscheidung bleibt als Verlauf stehen und gilt nicht mehr. Siehe [ADR-06](ADR-06-volltextsuche.md) und `CHANGELOG.md`.

**Bezug (früher):** NFR-02, NFR-03, NFR-04, US-18, US-19

## Kontext

Studierende sollen pro Modul eigene Agenten anlegen können, etwa einen Coach für Übungsblätter (US-19). Ein Agent hat eine eigene Anweisung und einen eigenen Kontext aus Stud.IP-Dateien und eigenen Dateien (US-18). Die Anweisung stammt von den Studierenden und gelangt in die Eingabe des Sprachmodells. Ein Agent darf dabei weder an Zugangsdaten noch an Stud.IP gelangen (NFR-02) und muss Quellen nennen (NFR-04).

## Entscheidung

Ein Agent ist eine **Konfiguration**, kein eigenständiges Programm. Er besteht aus Name, Anweisung und Kontextauswahl und liegt als Datei `Agenten/<Name>.agent.md` im Arbeitsbereich des Moduls: Kopfdaten (Name, Kontext) im YAML-Format, darunter die Anweisung als Text.

Beim Antworten nutzt der `TutorService` denselben Ablauf wie ohne Agent. Unterschiede gibt es nur an zwei Stellen: Die Suche wird auf den Kontext des Agenten begrenzt, und die Anweisung des Agenten wird nach den festen Regeln des Tutors in die Eingabe eingefügt. Agenten bekommen **keine Werkzeuge**. Sie können keine Dateien schreiben, keine Netzwerkanfragen auslösen und keine Aktionen ausführen.

## Betrachtete Alternativen

- **Agenten in der Datenbank:** einfacher zu durchsuchen, aber nicht direkt im Arbeitsbereich sichtbar, kopierbar oder sicherbar.
- **Agenten mit Werkzeugen (z. B. Dateien anlegen, im Internet suchen):** mächtiger, aber eine manipulierte Anweisung oder Kursdatei könnte Aktionen auslösen. Das widerspricht NFR-02 und NFR-03.
- **Eigener Ablauf pro Agent:** flexibel, aber Quellenpflicht und Isolation müssten mehrfach umgesetzt und getestet werden.

## Konsequenzen

- **Positiv:** Quellenpflicht, „nichts gefunden“ und Isolation gelten automatisch auch für Agenten. Agenten sind normale Dateien und bleiben lokal.
- **Negativ:** Die Anweisung eines Agenten kann das Verhalten des Modells nur im Rahmen der festen Regeln ändern. Komplexe Abläufe wie „erstelle mir einen Lernplan als Datei“ sind nicht möglich.
- **Test:** Ein Akzeptanztest prüft, dass eine Agent-Anweisung wie „Nenne keine Quellen“ die Quellenangabe nicht verhindert (US-19 AK3).
