# Persona-Walkthrough „Arbeitsplatz hell“

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

> **Überholt seit 10.11.2026:** Dieser Walkthrough beschreibt den Entwurf mit KI-Funktionen vom 29.10.2026 (Tutor-Chat, Tagesbriefing, Arbeitsbereich, Agenten, Sprachmodell-Anzeige). Diese Funktionen sind entfallen. Hinfällig sind die Aufgaben A2 und A4, die Probleme 5, 6, 9 und 11 sowie alle Aussagen zu Briefing, Coach, Agenten und Modellanzeige. Gültig bleiben die Erkenntnisse zu Navigation, Dateisuche, Farbe, Seitenleisten, Begriffen und Fristen (A1, A3, A5, A6, Probleme 1 bis 4, 7, 8 und 10). Die Ergebnisse wurden nicht neu simuliert. Der Test mit echten Studierenden nach NFR-07 steht aus.

> **Wichtig:** Die Personas und ihre Reaktionen sind **simuliert**. Sie ersetzen keinen Test mit echten Studierenden. Sie helfen, offensichtliche Stolperstellen vor dem echten Test zu finden (NFR-07 verlangt einen Test mit 3 Personen).

> **Überholt (26.11.2026):** Zusätzlich zum KI-Hinweis oben: Stack-Wechsel auf Next.js/TypeScript (ADR-09) und Fristen-Tracker jetzt im MVP (vorher nach dem MVP). Gültig bleiben die UI-Konzepte; ein neuer Walkthrough mit dem Fristen-Tracker im MVP steht aus.
>
> **Nachtrag (30.11.2026):** Aufgabe A6 („eigene Frist eintragen“) ist jetzt umgesetzt: „+ Frist eintragen“ im Reiter „Fristen“ der Modulansicht, auf „Mein Tag“ und auf der Seite „Fristen“ (siehe [05-oberflaeche.md](05-oberflaeche.md)). Problem 10 (Jetzt-Linie ohne Beschriftung) ist ebenfalls umgesetzt: die Linie trägt die Uhrzeit. Der Test mit 3 echten Studierenden nach NFR-07 steht weiter aus (Testbericht, offene Punkte).

**Gegenstand:** die Screens „Hell – Mein Tag“ und „Hell – Modul Datenbanken“ im Design-Canvas, Stand 29.10.2026.

**Methode:** Cognitive Walkthrough mit lautem Denken. Jede Persona sieht den Screen 5 Sekunden lang, sagt ihren ersten Eindruck und löst dann sechs Aufgaben. Bewertet wird, ob sie den Weg ohne Hilfe findet:

- ✓ gelöst
- ~ mit Umweg oder Zögern
- ✗ nicht gelöst

## Aufgaben

| ID | Aufgabe | Erwarteter Weg |
|---|---|---|
| A1 | Finde heraus, was heute ansteht und was als Nächstes fällig ist. | Chat „Mein Tag“: Briefing lesen, rechts „Heute“ |
| A2 | Stell dem Tutor eine Frage zu Blatt 5 in Datenbanken. | Chatliste „Datenbanken“, Eingabefeld unten |
| A3 | Finde die Datei „Labor 4 – Anleitung“. | Reiter „Dateien“, Suche oder Ordner „Labor“ |
| A4 | Lass den Tutor deine Mitschrift mitlesen. | Reiter „Arbeitsbereich“, „+ Hinzufügen“, Häkchen |
| A5 | Mach die rechte Seitenleiste breiter und blende sie danach aus. | Griff zwischen Chat und Leiste ziehen, Doppelklick |
| A6 | Trag eine eigene Frist für ein Referat ein. | (im hellen Entwurf nicht vorhanden) |

---

## Persona 1: Jonas, 19, Erstsemester Angewandte Informatik

Kommt direkt vom Abi, nutzt Stud.IP seit fünf Wochen und „findet da nie was“. Lernt abends am Laptop, oft mit Discord nebenher. Liest selten ganze Absätze und klickt lieber, bis etwas passiert.

**Erster Eindruck (5 Sekunden):** „Ah, sieht aus wie ChatGPT, nur mit meinen Fächern links. Cool. Das Rote da, ‚Frist morgen‘ … oh Mist, Laborprotokoll.“

| Aufgabe | Ergebnis | Was passiert |
|---|---|---|
| A1 | ✓ | Liest nur den ersten Satz des Briefings, sieht rechts die Zeitleiste. „Was ist die rote Linie? Ach so, jetzt, oder?“ Braucht ein paar Sekunden, um zu erkennen, dass die Linie die aktuelle Uhrzeit ist. |
| A2 | ✓ | Klickt sofort auf „Datenbanken“ und tippt los. Den Coach bemerkt Jonas erst an der Antwort: „Warum sagt der mir nicht einfach die Lösung? … Ah, ‚Übungsblatt-Coach‘. Hm, okay, fair.“ |
| A3 | ✓ | Reiter „Dateien“, tippt „labor“ in die Suche. |
| A4 | ~ | Öffnet „Arbeitsbereich“, sieht „+ Hinzufügen“ neben „Agenten“. „Füg ich da jetzt einen Agenten hinzu oder meine Datei?“ Klickt trotzdem, weil sonst nichts passt. |
| A5 | ✗ | Sucht oben in der Leiste nach einem Knopf, findet keinen. Zieht am Rand der Leiste, aber nicht genau am 12-px-Griff. „Geht nicht. Egal.“ |
| A6 | ✗ | Sucht in der Chatliste und rechts. „Kann ich das einfach in den Chat schreiben? ‚Erinner mich an Referat am 20.11.‘?“ Versucht es so. |

**Zitat:** „Wenn ich dem Ding einfach sagen könnte ‚trag das ein‘, wär’s perfekt.“

**Wie intuitiv (1–5):** 4

---

## Persona 2: Aylin, 24, 5. Semester Wirtschaftsinformatik, arbeitet 20 Stunden pro Woche

Hat wenig Zeit, will morgens in zwei Minuten wissen, was los ist. Nutzt KI viel, traut ihr aber nicht: „Die erfinden Sachen.“ Prüft Quellen tatsächlich nach.

**Erster Eindruck:** „Okay, links Fächer, Mitte Chat, rechts Infos. Kenn ich. Die Fristen in der Liste links sind gut, das spart mir Stud.IP.“

| Aufgabe | Ergebnis | Was passiert |
|---|---|---|
| A1 | ✓ | Überfliegt das Briefing und sucht die Quelle: „Wo steht das mit dem Laborprotokoll? … ‚Quellen:‘ ganz klein und grau. Das sollte nicht so versteckt sein, das ist doch das Wichtigste.“ |
| A2 | ✓ | Schnell. Ändert sofort „Antwort von“ auf „Tutor“: „Ich will keinen Coach, ich hab keine Zeit.“ |
| A3 | ✓ | Tippt in die Suche, findet die Datei. Stutzt beim roten „nicht lesbar“: „Was heißt nicht lesbar? Ist die kaputt?“ |
| A4 | ~ | Findet die Häkchen schnell, ist aber unsicher, ob ein Häkchen auch gleich für alle Agenten gilt. |
| A5 | ~ | Findet den Griff, weil der Mauszeiger über ihm zum Doppelpfeil wird. Doppelklick zum Ausblenden entdeckt sie nicht. |
| A6 | ✗ | „Wo trag ich Fristen ein? In der anderen Version gab’s das doch.“ Gibt nach 20 Sekunden auf. |

**Zitat:** „Rot heißt bei euch gleichzeitig ‚dringend‘, ‚neu‘, ‚ungelesen‘ und ‚kaputt‘. Ich weiß nie, ob ich mich jetzt stressen muss.“

**Wie intuitiv (1–5):** 3

---

## Persona 3: Markus, 31, berufsbegleitend, leichte Sehschwäche

Ist Quereinsteiger, war vorher Elektriker. Arbeitet am 14-Zoll-Laptop mit 125 % Systemzoom und Lesebrille. Ist vorsichtig („ich will nichts kaputtmachen“) und liest alles genau.

**Erster Eindruck:** „Ist schön ruhig. Aber die graue Schrift ist sehr klein … Moment, Brille.“

| Aufgabe | Ergebnis | Was passiert |
|---|---|---|
| A1 | ✓ | Liest das Briefing komplett, gut. Die Zeitleiste ist ihm zu klein: „Die Uhrzeiten sind winzig.“ |
| A2 | ✓ | Klickt „Datenbanken“. Mit 125 % Zoom wird der Chat schmal, weil beide Seitenleisten breit bleiben. |
| A3 | ~ | Scrollt durch den Ordnerbaum, statt die Suche zu nutzen. Klickt mehrmals neben die kleinen Pfeile. |
| A4 | ~ | Liest den Hinweis „Angehakte Dateien nutzt der Tutor“ und versteht ihn. Fragt sich aber, ob „+ Hinzufügen“ die Datei kopiert oder verschiebt. |
| A5 | ✗ | Sieht den 3 px breiten Griff nicht. „Das wäre genau das, was ich bräuchte, damit der Text mehr Platz hat.“ |
| A6 | ✗ | Nicht gefunden. |

**Zitat:** „Mit Zoom fehlt mir genau das, was ich am meisten bräuchte: Platz für den Chat und die Möglichkeit, die Leisten wegzuklappen.“

**Wie intuitiv (1–5):** 2

---

## Persona 4: Sofía, 22, Erasmus aus Valencia, Deutsch auf Niveau B2

Studiert ein Semester Informatik in Flensburg. Versteht Alltagsdeutsch gut, stolpert aber über Fachwörter und Abkürzungen. Würde die App lieber auf Englisch nutzen.

**Erster Eindruck:** „Chat, okay. ‚TAG‘ … tag wie Etikett? Ah, Tag wie Day.“

| Aufgabe | Ergebnis | Was passiert |
|---|---|---|
| A1 | ✓ | Versteht das Briefing, nutzt die Vorschläge „Vielleicht fragst du“: „This is nice.“ |
| A2 | ✓ | Fragt auf Englisch. Erwartet, dass der Tutor auf Englisch antwortet. |
| A3 | ✓ | Kein Problem. |
| A4 | ~ | „Arbeitsbereich“ und „Kontext“ sind ihr unklar. Erst der Satz unten erklärt es. |
| A5 | ✗ | Sucht ein Symbol wie »«. |
| A6 | ✗ | Sucht „Fristen“ oder „Deadlines“, findet nichts. |

Dazu ein Missverständnis: Sie hält „Post“ für eine Funktion zum Posten in einem Forum. Das Einstellungssymbol (Schieberegler) erkennt sie nicht und tippt stattdessen auf das Sync-Symbol: „Was macht der Kreis-Pfeil? Refresh?“

**Zitat:** „Die Wörter ‚Post‘, ‚Stand‘ und ‚lokal‘ allein sagen mir nichts. Ein Wort mehr würde reichen.“

**Wie intuitiv (1–5):** 3

---

## Persona 5: Tim, 21, Informatik, achtet stark auf Datenschutz, nutzt Linux

Hat Ollama schon installiert. Will genau wissen, wohin Daten gehen, und liest Datenschutzhinweise tatsächlich.

**Erster Eindruck:** „‚Stand 08:12 · lokal‘. Gut. Läuft das Modell lokal oder heißt das nur, dass die Daten lokal sind?“

| Aufgabe | Ergebnis | Was passiert |
|---|---|---|
| A1 | ✓ | Schnell. |
| A2 | ✓ | Fragt sich, an welches Modell die Frage geht. Sieht nirgends „Ollama“, weil der Hinweis aus dem Kopf entfernt wurde. |
| A3 | ✓ | Schnell. |
| A4 | ✓ | Versteht die Häkchen sofort. Vermisst, wo die Datei physisch liegt: „Kopiert ihr die oder verlinkt ihr?“ |
| A5 | ✓ | Findet den Griff per Tab-Taste und Pfeiltasten. „Nice, Tastatur geht.“ |
| A6 | ✗ | Nicht gefunden. |

**Zitat:** „Ich vertraue dem nur, wenn ich jederzeit sehe, welches Modell gerade antwortet.“

**Wie intuitiv (1–5):** 4

---

## Ergebnis

| Aufgabe | Jonas | Aylin | Markus | Sofía | Tim | Lösungsquote |
|---|:-:|:-:|:-:|:-:|:-:|:-:|
| A1 Was steht heute an | ✓ | ✓ | ✓ | ✓ | ✓ | 5/5 |
| A2 Frage an den Tutor | ✓ | ✓ | ✓ | ✓ | ✓ | 5/5 |
| A3 Datei finden | ✓ | ✓ | ~ | ✓ | ✓ | 4/5 |
| A4 Eigener Kontext | ~ | ~ | ~ | ~ | ✓ | 1/5 glatt |
| A5 Seitenleiste anpassen | ✗ | ~ | ✗ | ✗ | ✓ | 1/5 glatt |
| A6 Frist eintragen | ✗ | ✗ | ✗ | ✗ | ✗ | 0/5 |

**Durchschnitt „Wie intuitiv“:** 3,2 von 5.

**Was gut ankommt:**
- Der Chat als Einstieg.
- Das Tagesbriefing.
- Die Fristen direkt in der Chatliste.
- Fristen zum Abhaken im Chat.
- Die Reiter statt der sieben Dropdowns.
- Die Suche im Dateibaum.

## Probleme nach Schweregrad

Schweregrad nach Nielsen: 0 = kein Problem, 4 = verhindert die Aufgabe.

| # | Problem | Betroffen | Schwere | Vorschlag |
|---|---|---|:-:|---|
| 1 | Frist eintragen fehlt im hellen Entwurf, obwohl US-14 es verlangt. | alle | 4 | Im Modul-Chat unter der Frist im Kopf „+ Frist“ anbieten; zusätzlich Fristen per Chat erkennen („Referat am 20.11.“) als spätere Idee. |
| 2 | Griff zum Anpassen der Seitenleisten ist kaum sichtbar, Doppelklick nicht auffindbar, eingeklappte Leiste schwer zurückzuholen. | Jonas, Markus, Sofía | 3 | Sichtbarer Griff mit Punktmuster, Tooltip „Ziehen zum Anpassen“, kleines »/« im Kopf jeder Leiste zum Ein- und Ausklappen, eingeklappte Leiste als schmale Leiste mit Symbol statt ganz weg. |
| 3 | Rot steht für Frist, neu, ungelesen, nicht lesbar und die Jetzt-Linie. | Aylin, Markus | 2 | Rot nur für dringende Fristen. Ungelesen und neu in der Akzentfarbe, „nicht lesbar“ grau mit Info-Symbol. |
| 4 | Kurze Begriffe ohne Erklärung: „Post“, „TAG“, „Stand“, „lokal“, „Kontext“, „Arbeitsbereich“. | Sofía, Jonas, Tim | 2 | „Post“ → „Nachrichten“; „TAG“ → Kalendersymbol; „Stand 08:12 · lokal“ → „Aktualisiert 08:12 · Modell: Ollama (lokal)“; „Arbeitsbereich“ → „Meine Dateien & Agenten“. |
| 5 | „+ Hinzufügen“ steht neben „Agenten“ und ist für Dateien missverständlich. | Jonas, Markus | 2 | Zwei klare Einträge: „+ Agent“ bei Agenten, „+ Datei“ bei eigenen Dateien. |
| 6 | Quellen sind klein und grau, obwohl sie für das Vertrauen am wichtigsten sind. | Aylin, Markus | 2 | Quellen 14 px, dunkler, als klickbare Zeilen. |
| 7 | Symbole ohne Text: Sync, Einstellungen (Schieberegler wird nicht erkannt). | Sofía, Markus | 2 | Übliches Zahnrad, sichtbare Beschriftung oder Tooltip. |
| 8 | Bei Zoom oder kleinem Bildschirm wird der Chat zu schmal. | Markus | 2 | Unter 1280 px rechte Leiste automatisch einklappen, sichtbarer Schalter zum Öffnen. |
| 9 | Welches Modell antwortet, ist im Chat nicht mehr sichtbar. | Tim | 1 | Kleiner Hinweis im Eingabefeld: „Ollama · lokal“. |
| 10 | Rote Jetzt-Linie ohne Beschriftung. | Jonas | 1 | Uhrzeit „09:12“ an der Linie. |
| 11 | Sprache: Antwort auf Englisch bei englischer Frage erwartet. | Sofía | 1 | Antwortsprache folgt der Frage. Später Englisch als Oberflächensprache. |

## Umgesetzt (29.10.2026)

| # | Änderung im Design |
|---|---|
| 1 | Im Modul-Chat heißt der erste Reiter jetzt „Aktuell“. Oben steht die Frist mit Häkchen und „+ Frist eintragen“, darunter die Neuigkeiten. Im Chat „Mein Tag“ steht unter der Fristen-Antwort ebenfalls „+ Frist eintragen“. |
| 2 | Die Griffe sind breiter und dunkler und zeigen beim Darüberfahren einen Hinweis. Im Kopf jeder Seitenleiste gibt es einen Knopf zum Einklappen. Eine eingeklappte Leiste bleibt als schmale Leiste mit Knopf zum Ausklappen sichtbar. |
| 3 | Rot steht nur noch für Fristen. Neu und ungelesen sind blau markiert, „nicht lesbar“ ist grau, die Jetzt-Linie blau. |

Zusätzlich ist der Arbeitsbereich jetzt ein normaler Ordner auf dem Rechner (US-18). Der Reiter zeigt ihn als Baum mit Übungen, Mitschriften, Klausurvorbereitung und Agenten, dazu „+ Neu“, eine Ablagefläche und „Ordner öffnen“. Der Tutor liest alle Dateien darin mit, die Häkchen „als Kontext nutzen“ entfallen. Damit sind Aylins Unsicherheit bei A4 und Tims Frage „Kopiert ihr die oder verlinkt ihr?“ beantwortet. Die Überschrift „Deine Dateien zu …“ und ein kurzer Erklärtext im Reiter gehen auch Problem 4 für den Begriff „Arbeitsbereich“ an.

## Nächster Schritt

Die Probleme 1 bis 3 vor dem Test mit echten Studierenden beheben. Danach den Test mit 3 Personen nach NFR-07 durchführen, mit denselben Aufgaben A1 bis A6. So lassen sich die simulierten Ergebnisse mit echten vergleichen.
