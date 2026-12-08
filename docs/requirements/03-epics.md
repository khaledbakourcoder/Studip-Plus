# Epics

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 26.11.2026: Projekt umbenannt zu studip-plus (Zusatzfunktionen statt KI-Tutor). EP-08 Fristenübersicht ist jetzt eine der drei Kernfunktionen (Dashboard, Suche, Fristen-Tracker) und wechselt von Should auf Must; US-12 und US-14 gehören jetzt zum MVP (siehe [06-mvp.md](06-mvp.md)).

Epics beschreiben die großen Funktionsbereiche aus Sicht der Nutzerrolle. Sie werden in [04-user-stories.md](04-user-stories.md) zu User Stories verfeinert. Die Priorisierung folgt MoSCoW (Must, Should, Could, Won't). Welche Stories zum MVP gehören, steht in [06-mvp.md](06-mvp.md).

**Nutzerrolle:** Studierende:r, die bzw. der Stud.IP mit einem Benutzerkonto nutzt.

## Übersicht

| ID | Epic | Priorität | Ziele | User Stories |
|---|---|---|---|---|
| EP-01 | Sichere Anmeldung | Must | G-02.1 | US-01, US-02, US-03 |
| EP-02 | Material-Synchronisation | Must | G-01.1, G-01.2 | US-04, US-05, US-06 |
| EP-03 | Aufbereitung als Markdown | Must | G-03.1 | US-07 |
| EP-04 | Inhaltssuche | Must | G-02.3, G-03.2 | US-08, US-09 |
| EP-05 | Neuigkeiten-Übersicht | Should | G-01.3 | US-11 |
| EP-06 | Knowledge Graph pro Modul | entfallen | – | – |
| EP-07 | Personalisiertes Dashboard | Won't (v1.0) | – | – |
| EP-08 | Fristenübersicht (Fristen-Tracker) | Must | G-04.1 | US-12, US-14 |
| EP-09 | Tagesübersicht | Should | G-04.2 | US-13 |
| EP-10 | Nachrichten beim Modul | Should | G-05 | US-16 |
| EP-11 | Dateien im Modul | Should | G-01.3 | US-17 |

**Entfallen am 10.11.2026 (KI-Funktionen):** US-10 (Cloud-Sprachmodell), US-15 (Tagesbriefing), US-18 (Arbeitsbereich für den Tutor) und US-19 (Agenten) sowie EP-06 (Knowledge Graph) und die Ziele G-03.3, G-04.3 und G-06. Ihre IDs werden nicht wiederverwendet, damit alte Verweise auffindbar bleiben.

## EP-01 Sichere Anmeldung

**Beschreibung:** Als Studierende:r möchte ich mich einmal mit meinen Stud.IP-Zugangsdaten anmelden, ohne dass mein Passwort im Klartext gespeichert wird.

**Ziele:** G-02.1

**Priorität:** Must. **Begründung:** Ohne Anmeldung ist kein Zugriff auf Kurse und Dateien möglich. Alle anderen Epics hängen davon ab.

**Akzeptanzkriterien:**
- US-01 und US-02 sind abgenommen.
- NFR-01 ist erfüllt.

## EP-02 Material-Synchronisation

**Beschreibung:** Als Studierende:r möchte ich die Dateien meiner aktuellen Kurse lokal haben und bei jedem Start nur Änderungen nachladen.

**Ziele:** G-01.1, G-01.2

**Priorität:** Must. **Begründung:** Die lokalen Materialien sind die Grundlage für Aufbereitung und Tutor. Das Nachladen nur geänderter Dateien macht den täglichen Start erst praktikabel.

**Akzeptanzkriterien:**
- US-04 und US-05 sind abgenommen.
- NFR-05 und NFR-06 sind erfüllt.

## EP-03 Aufbereitung als Markdown

**Beschreibung:** Als Studierende:r möchte ich meine Vorlesungsdateien als Text vorliegen haben, damit die Suche ihren Inhalt finden kann.

**Ziele:** G-03.1

**Priorität:** Must. **Begründung:** Eine Volltextsuche braucht Text. PDF- und Office-Dateien müssen dafür umgewandelt werden.

**Akzeptanzkriterien:**
- US-07 ist abgenommen.

## EP-04 Inhaltssuche

**Beschreibung:** Als Studierende:r möchte ich die Inhalte meiner Materialien, Ankündigungen und Nachrichten durchsuchen und zu jedem Treffer die Quelle sehen.

**Ziele:** G-02.3, G-03.2

**Priorität:** Must. **Begründung:** Die Suche ist der Kernnutzen der App und unterscheidet sie von einem reinen Download-Werkzeug. Stud.IP findet Dateinamen, aber nicht den Text in den Dateien.

**Akzeptanzkriterien:**
- US-09 ist abgenommen.
- NFR-02, NFR-03 und NFR-04 sind erfüllt.

*Früher „Modul-Tutor“ mit einem Sprachmodell. Die KI ist am 10.11.2026 entfallen (US-10).*

## EP-05 Neuigkeiten-Übersicht

**Beschreibung:** Als Studierende:r möchte ich sehen, welche Materialien seit dem letzten Start neu oder geändert sind.

**Ziele:** G-01.3

**Priorität:** Should. **Begründung:** Die Übersicht spart Zeit, der Kernnutzen funktioniert aber auch ohne sie. Die nötigen Daten entstehen ohnehin beim Sync (EP-02), der Aufwand ist daher gering.

**Akzeptanzkriterien:**
- US-11 ist abgenommen.

## EP-06 Knowledge Graph pro Modul

**Status:** entfallen (10.11.2026). Die Erstellung des Graphen erforderte ein Sprachmodell.

## EP-07 Personalisiertes Dashboard

**Beschreibung:** Als Studierende:r möchte ich nach einem kurzen Onboarding eine auf mich zugeschnittene Startseite erhalten.

**Priorität:** Won't (v1.0). **Begründung:** Hoher Aufwand bei Entwurf und Test, und das Epic trägt zu keinem Must-Ziel bei. Personalisierung nach „Lernstilen“ ist zudem wissenschaftlich nicht belegt (Pashler et al., 2008). Das Epic bleibt als mögliche Erweiterung dokumentiert.

*Abzugrenzen von „Mein Tag“ (EP-05, EP-08, EP-09): Das ist bereits ein Dashboard mit Übersicht, Suche, Neuigkeiten und Fristen für alle Module — nur ohne individuelles Onboarding/Personalisierung. EP-07 beschreibt ausschließlich diese zusätzliche Personalisierungsschicht.*

## EP-08 Fristenübersicht (Fristen-Tracker)

**Beschreibung:** Als Studierende:r möchte ich die anstehenden Abgabefristen meiner Module in der Navigation, beim Modul und unter „Mein Tag“ sehen und eigene Fristen eintragen.

**Ziele:** G-04.1

**Priorität:** Must (seit 26.11.2026; vorher Should). **Begründung:** Der Fristen-Tracker ist neben Dashboard und Suche eine der drei namensgebenden Zusatzfunktionen von studip-plus gegenüber Stud.IP selbst. Stud.IP liefert keine eigenen Abgabefristen über die API; die App erkennt Abgaben an Kursterminen ([ADR-11](../architecture/adr/ADR-11-fristenquelle.md)), alle übrigen Fristen tragen Studierende selbst ein (US-14).

**Akzeptanzkriterien:**
- US-12 und US-14 sind abgenommen.

## EP-09 Tagesübersicht

**Beschreibung:** Als Studierende:r möchte ich unter „Mein Tag“ sehen, welche Veranstaltungen ich heute habe.

**Ziele:** G-04.2

**Priorität:** Should. **Begründung:** Der Tagesplan ist neben den Fristen die wichtigste Information beim Öffnen der App. Stud.IP stellt Stundenplandaten über die API bereit (Relation `schedule` am Nutzerkonto), das Risiko ist daher gering. Der Kernnutzen funktioniert aber auch ohne.

**Akzeptanzkriterien:**
- US-13 ist abgenommen.

*Das frühere Tagesbriefing (US-15) ist am 10.11.2026 entfallen, weil es ein Sprachmodell brauchte.*

## EP-10 Nachrichten beim Modul

**Beschreibung:** Als Studierende:r möchte ich die Stud.IP-Nachrichten meiner Lehrenden direkt beim passenden Modul sehen.

**Ziele:** G-05

**Priorität:** Should. **Begründung:** Lehrende verschicken wichtige Hinweise (Raumänderungen, Hinweise zu Übungsblättern) als Stud.IP-Nachricht. Beim Modul stehen sie neben Dateien und Fristen und gehen nicht im Posteingang unter. Die API liefert den Posteingang über die Relation `inbox` am Nutzerkonto. Der Kernnutzen funktioniert aber auch ohne.

**Akzeptanzkriterien:**
- US-16 ist abgenommen.

## EP-11 Dateien im Modul

**Beschreibung:** Als Studierende:r möchte ich die Dateien eines Moduls nach Ordnern geordnet ansehen, nach Namen filtern und öffnen.

**Ziele:** G-01.3

**Priorität:** Should. **Begründung:** Die Daten liegen nach dem Sync ohnehin vor, der Aufwand ist gering.

**Akzeptanzkriterien:**
- US-17 ist abgenommen.

*Der frühere Arbeitsbereich für den Tutor (US-18) und die Agenten (US-19) sind am 10.11.2026 entfallen.*
