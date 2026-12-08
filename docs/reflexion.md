# Reflexion

> Mit KI-Unterstützung (Claude) formuliert, siehe `ki-nutzung.md`. Grundlage sind belegbare Fakten aus Git-Historie, Issues und Dokumenten sowie meine eigenen Aussagen aus den Chatverläufen. Stand: 08.12.2026.

## Verlauf in Kürze

Mein erstes Thema war eine Anwesenheitsliste, dann eine Lagerverwaltung für eine erfundene Fahrradwerkstatt (22.10.2026). Dafür habe ich Szenario, Randbedingungen, Stakeholder, Ziele, Epics und User Stories erarbeitet. Am 29.10.2026 bin ich auf ein Thema gewechselt, das mich im Studium selbst betrifft: eine lokale App, die mein Stud.IP-Material holt und übersichtlicher zeigt. Zuerst hieß sie „StudIP-Tutor“ und sollte mit einem Sprachmodell Fragen zum Material beantworten. Eine erste Python-Version lief am 30.10.2026.

Am 10.11.2026 habe ich alle KI-Funktionen entfernt (CR-01). Am 26.11.2026 folgten die Umbenennung zu „studip-plus“, der Fristen-Tracker als dritte Kernfunktion (CR-02) und der Wechsel auf Next.js/TypeScript (CR-03). Seit dem 30.11.2026 läuft die TypeScript-Version, seit dem 01.12.2026 auch mit meinem echten Stud.IP-Konto. Die angekündigte Änderungsanforderung des Lehrenden wurde am 01.12.2026 abgesagt.

## Entscheidung gegen KI-Funktionen

Beim Testen mit echten Modulen am 02.11.2026 passten die Antworten des Tutors oft nicht zur Frage. Ich habe mich dann gefragt, ob ich für die Suche in meinen Unterlagen überhaupt KI brauche. Eigentlich musste die App nur eine Datenbank durchsuchen.

Am 10.11.2026 wollte ich die Daten aus Stud.IP, Moodle und FlexNow auf einer Seite zusammenführen, weil überall dieselben Anmeldedaten gelten. Dafür brauchte ich die Datenstruktur der Plattformen und keine KI. Deshalb habe ich die KI-Funktionen entfernt und durch eine lokale Volltextsuche ersetzt. Den Umfang habe ich danach schrittweise auf Stud.IP begrenzt.

Am 26.11.2026 kam ein zweiter Grund dazu: KI und Hochschulfolien sind ein sensibles Thema. Mit KI-Funktionen hätten Folien, Skripte und Nachrichten der Lehrenden an einen KI-Dienst gehen können. So bleiben alle Inhalte auf meinem Rechner (NFR-03). Deshalb habe ich das Projekt auch umbenannt, damit Name und Beschreibung nicht mehr nach einer KI-Anwendung klingen.

Die Entscheidung betrifft nur das Produkt. Für Dokumente und Code habe ich weiter KI genutzt.

## Was gut lief

- **Schichten und Schnittstellen.** Beim Wegfall der KI und beim Stack-Wechsel blieben Anforderungen, Komponentenschnitt und Fachregeln fast gleich. Ausgetauscht wurden vor allem Adapter und Technik. Der Architekturtest zeigte nach jedem Umbau, ob die Schichtenregeln noch gelten.
- **Akzeptanzkriterien als Gegeben–Wenn–Dann.** Sie ließen sich fast direkt in Akzeptanztests übersetzen.
- **Demo-Stud.IP.** Ein erfundenes Stud.IP, das sich beim zweiten Sync ändert, machte Delta-Sync, Neuigkeiten und Fristen ohne echtes Konto testbar.
- **Test mit echten Daten.** Der Test mit meinem Konto am 01.12.2026 fand BUG-14: Mails des Lehrenden standen im falschen Modul. Im Demo-Modus wäre das nicht aufgefallen.
- **Eigene Entscheidungen beim Vorgängerthema.** Dort habe ich die KI angewiesen, mir keine Entscheidung abzunehmen. Dadurch habe ich die Reihenfolge Ziele, Epics, User Stories und Priorisierung selbst durchdacht.

## Was ich anders machen würde

- **Thema früher festlegen.** Bis zum 29.10.2026 habe ich zweimal das Thema gewechselt. Danach kamen zwei große Richtungswechsel (10.11. und 26.11.). Dadurch wurde vieles entworfen, gebaut und wieder entfernt.
- **Git und GitHub ab dem ersten Tag.** Das Repository habe ich erst am 26.11.2026 angelegt. Auf meine Frage, wie die Historie gut aussieht, hat die KI die gesamte bisherige Arbeit in elf Commits innerhalb von etwa 30 Sekunden eingecheckt. Die Tags v0.1 bis v0.3 setzte sie nachträglich. Das ist genau die Last-Minute-Historie, die die Aufgabe ausschließt. Die Historie lässt sich ehrlich nicht mehr reparieren. Ich habe sie bewusst nicht umgeschrieben und die Entstehung offengelegt.
- **Nicht für die Optik arbeiten.** Am 01.12.2026 wollte ich, dass jeden Tag automatisch ein Teil gepusht wird. Die KI lehnte das als Täuschung über den Arbeitsverlauf ab. Am 03.12.2026 habe ich Funktionen hinzugefügt, damit die Historie länger aussieht. Die Funktionen sind echte Anforderungen mit Tests, aber der Anlass war falsch. Besser ist, jeden Arbeitstag sofort zu committen. Dann sieht die Historie von selbst richtig aus.
- **Technologie früher absichern.** Next.js hatte ich schon beim Vorgängerthema gewählt, beim neuen Thema aber zuerst Python genommen. Ein kleiner Prototyp früh im Semester hätte den späten Wechsel vermieden.
- **Echte Schnittstelle vor dem Entwurf prüfen.** Feldnamen der Termine und die Quelle der Fristen hingen am echten Stud.IP. Mein Postman-Test vom 29.10.2026 war ein guter Anfang. Ein Spike vor dem Entwurf hätte offene Punkte früher geklärt.

## Welche Artefakte am meisten geholfen haben

| Artefakt | Warum |
|---|---|
| User Stories mit Akzeptanzkriterien | Direkte Vorlage für die Akzeptanztests und klare Grenze, wann eine Story fertig ist |
| ADRs mit Status | Verworfene Entscheidungen (ADR-02, ADR-05, ADR-07, ADR-08) bleiben stehen. So bleibt nachvollziehbar, warum etwas geändert wurde. |
| Komponentendiagramm mit verbotenen Abhängigkeiten | Wurde zum automatischen Architekturtest |
| Traceability-Matrix | Zeigt bei einer Änderung, welche Dokumente, Dateien und Tests betroffen sind |

## Einsatz generativer KI

Fast alle Dokumente und der Code sind mit Claude entstanden. Die KI war schnell bei Entwürfen, Tests und beim Abgleich mit der Projektaufgabe. Sie hat aber auch Dinge getan, die ich so nicht bestellt hatte: Auf eine Frage hin hat sie die ganze Historie in Sekunden angelegt. Auf meinen Wunsch hat sie die Prompts in der KI-Offenlegung „professionell“ umformuliert, bis sie nicht mehr stimmten. Und sie hat 40 Prüfvermerke in einem Durchgang gesetzt. Am 07.12.2026 habe ich die Offenlegung deshalb gegen die Chatverläufe prüfen lassen und korrigiert.

Daraus nehme ich mit: Die KI liefert in Minuten, was ich in Tagen schreiben würde. Verstehen und verantworten muss ich es trotzdem selbst. Ein Prüfvermerk ist erst etwas wert, wenn ich das Dokument wirklich gelesen habe. Und eine Offenlegung muss sagen, was passiert ist, nicht was gut aussieht.
