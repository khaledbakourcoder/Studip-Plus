# ADR-11 Fristen aus Stud.IP-Abgabeterminen und lokaler Fristen-Tabelle

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** akzeptiert · **Datum:** 30.11.2026 · **Bezug:** US-12, US-14, EP-08, NFR-03, ADR-03

## Kontext

Seit dem 26.11.2026 ist der Fristen-Tracker Teil des MVP (Änderung [CR-02](../../change-request.md)). US-12 nennt als offenen Punkt, ob die Stud.IP-JSON:API Abgabefristen liefert. Der Spike ([spike-studip/README.md](../../../spike-studip/README.md)) fand keinen eigenen Endpunkt für Fristen. Abgabeordner (`HomeworkFolder`) tragen in der JSON:API kein Fälligkeitsdatum. Lehrende tragen Abgaben in Stud.IP aber häufig als Kurstermin ein, z. B. „Abgabe Übungsblatt 5“.

## Entscheidung

1. **Quelle „aus Stud.IP“:** Der SyncService liest wie bisher die Kurstermine (`GET courses/{id}/events`). Ein Termin gilt als Abgabe, wenn Titel oder Art eines der Wörter *Abgabe, Abgabefrist, Frist, Deadline, Einreichung* enthält und er nicht ausfällt (Fachregel `istAbgabetermin` in `src/lib/domaene/fristen.ts`). Daraus entsteht eine Frist mit Herkunft `STUDIP` und der ID `studip-<Termin-ID>`.
2. **Quelle „selbst eingetragen“:** Eigene Fristen (US-14) liegen mit Herkunft `EIGEN` in derselben Tabelle `frist` der lokalen SQLite-Datenbank. Sie werden nie an Stud.IP gesendet (US-14 AK7, NFR-03).
3. **Abhaken nur lokal:** `erledigt_am` ist ein lokales Feld. Beim nächsten Sync ersetzt der Abgleich nur Titel und Fälligkeit der Stud.IP-Fristen; der Erledigt-Status bleibt erhalten (Akzeptanztest AT-16).
4. **Kalendertage in Ortszeit:** Die verbleibenden Tage rechnet die Domäne nach Kalendertagen in Ortszeit, nicht nach 24-Stunden-Blöcken (US-12 AK1), auch über die Zeitumstellung hinweg (TC-U20).

## Betrachtete Alternativen

- **Nur eigene Fristen:** am einfachsten, aber Studierende müssten jede Abgabe abtippen, die in Stud.IP schon steht.
- **Fristen aus Ankündigungstexten erkennen:** findet mehr, aber unzuverlässig (Datumsangaben in Freitext) und schwer testbar.
- **Courseware/Aufgaben-Plugin abfragen:** an der HS Flensburg nicht über die JSON:API verfügbar (Spike).

## Konsequenzen

- **Positiv:** Ein Modell und eine Tabelle für beide Herkünfte; Navigation, Seitenleiste und „Mein Tag“ lesen dieselbe Liste. Die Erkennungsregel ist eine reine Funktion und mit Äquivalenzklassen getestet (TC-U24).
- **Negativ:** Abgaben, die Lehrende nicht als Termin eintragen, erscheinen nicht automatisch. Ein Termin mit „Frist“ im Titel, der keine Abgabe ist, erscheint fälschlich als Frist; Studierende können ihn abhaken. Der Abgleich mit dem echten Stud.IP der HS Flensburg ist noch nicht geprüft (siehe Testbericht, offene Punkte).
