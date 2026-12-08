# Testbericht 02.11.2026

> Erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft: am 04.12.2026 vom Projektbearbeiter.

> **Teilweise überholt seit 10.11.2026:** Die Befunde zum Tutor (F-07 bis F-11), zum Chatverlauf (F-16) und der Nachtest zu den Prompts betreffen KI-Funktionen, die entfallen sind. Sie bleiben als Verlauf stehen. Die Befunde zur Datenaufbereitung (F-01 bis F-06) sowie F-12 bis F-15 betreffen weiter vorhandenen Code. Der Stand nach dem Entfernen der KI steht am Ende im Nachtrag vom 10.11.2026.

> **Überholt seit 26.11.2026:** Die getestete Python-Implementierung ist mit dem Stack-Wechsel auf Next.js/TypeScript (ADR-09) gelöscht. Keiner der hier beschriebenen Befunde lässt sich noch im Code nachvollziehen. Dieser Bericht bleibt nur als Verlauf stehen; ein neuer Testbericht entsteht mit dem Next.js-Code.

## Umfang

| Bereich | Wie getestet | Ergebnis |
|---|---|---|
| Automatische Tests | `pytest`, 185 Tests (Unit, Integration, Architektur, Akzeptanz) | alle bestanden |
| Datenqualität | Lesende SQL-Abfragen auf der echten `tutor.db` (Sync vom 30.10.2026, 13 Module, 225 Dateien, 1.946 Abschnitte) | siehe F-01 bis F-06 |
| HTTP-API | 23 Anfragen an die laufende App, auch Randfälle: leere und zu lange Eingaben, fremder Host, fehlende App-Kennung, Pfad-Tricks, unbekannte IDs | siehe F-12, sonst wie erwartet |
| Tutor mit echtem Modell | 9 Fragen in 7 Modulen und „Mein Tag“, `llama3.2` lokal, Bedeutungssuche mit `bge-m3` (Vektoren erst zu etwa 5 % berechnet) | siehe F-07 bis F-11 |
| Oberfläche | „Mein Tag“, „Dateien“, „Neuigkeiten“, Modul-Chat im Browser; Konsole ohne Fehler | siehe F-13 bis F-16 |

**Nicht getestet:** Anmeldung, Sync gegen das echte Stud.IP (er würde Daten ändern), Demo-Modus, Bedienung nur mit Tastatur, Screenreader, schmale Fenster unter 1100 px.

## Fehler und Auffälligkeiten

Schwere: **hoch** = falsche oder fehlende Antwort im Kernablauf, **mittel** = spürbar, aber umgehbar, **niedrig** = Schönheitsfehler.

### Datenaufbereitung

| ID | Schwere | Befund | Beleg |
|---|---|---|---|
| F-01 | hoch | Seitenzahlen fehlen: 1.322 von 1.892 Datei-Abschnitten haben Seite 1. Bei 47 Dateien haben alle Abschnitte Seite 1. Quellenangaben nennen dadurch fast immer „Seite 1“ (NFR-04). | Die Daten stammen aus der Aufbereitung vor der Umstellung auf pdfminer. Eine Neu-Aufbereitung fehlt. |
| F-02 | hoch | `.sql`-Dateien werden übersprungen: 21 Dateien, z. B. „08 Join I.sql“ in Datenbanksysteme. Sie sind reiner Text und für das Modul zentral. | `datei.status = UEBERSPRUNGEN`, Grund „Dateityp nicht unterstützt“, MIME `application/octet-stream` |
| F-03 | hoch | `.ppsx`-Folien werden übersprungen: 5 Vorlesungen VWL (z. B. „1. VL VWL I -II 1.2.ppsx“). Das Format entspricht PPTX. | MIME `…presentationml.slideshow` |
| F-04 | mittel | ZIP-Archive werden nicht entpackt: 15 Dateien. Das Modul „#AP - Advanced Programming“ hat dadurch 0 Abschnitte, seine Folien liegen nur in „Folien.zip“ (8,9 MB). | Ansicht „Dateien“: „0 von 1 Dateien kann der Tutor lesen“ |
| F-05 | mittel | Text geht bei der Umwandlung verloren oder wird verfälscht: 433 Abschnitte (22 %) enthalten `(cid:…)`-Platzhalter, 725 bestehen überwiegend aus Tabellenstrichen `\| --- \|`, 40 enthalten weniger als 5 Wörter. Gedrehter Text wird rückwärts gelesen, z. B. „ebagfuasgnubÜ“ für „Übungsaufgabe“. | SQL-Auswertung der Tabelle `abschnitt` |
| F-06 | niedrig | 32 Abschnittstexte kommen im selben Modul doppelt vor. | gleiche `inhalt` und `modul_id` |

### Tutor

| ID | Schwere | Befund | Beleg |
|---|---|---|---|
| F-07 | hoch | Der Tutor verneint, obwohl passende Abschnitte vorliegen. „Was ist die dritte Normalform?“ ergibt „Dazu steht nichts im Material.“, obwohl die Quellen „12/13 Relationale Entwurfstheorie“ lauten. Auch „Welche Laboraufgaben gibt es?“ (ERP) ergibt „keine“, obwohl „Laboraufgabe1_2026_10_26.pdf“ Quelle ist. | Der am 02.11. geänderte Prompt („Passt kein Abschnitt …, antworte nur …“) wird von `llama3.2` zu oft angewendet. Die Änderung hat das Problem verschärft. |
| F-08 | hoch | Leere oder unbrauchbare Antwort: „Wann verwende ich einen Chi-Quadrat-Test?“ ergibt nur „[3]“. | Statistische Analyseverfahren |
| F-09 | hoch | „Mein Tag“ beantwortet „Wann ist die nächste Klausur?“ mit „7. September 2026“. Das Datum liegt in der Vergangenheit und stammt aus einer alten E-Mail zu einem anderen Fach. Das Modell kennt das heutige Datum nicht. | Quelle: E-Mail „[V Mathematik für Wirtschaftswissenschaften] …“ vom 02.09.2026 |
| F-10 | mittel | Die Antworten zitieren selten im Format `[n]`. 6 von 8 Antworten mit Quellen haben kein Zitat, einmal steht „(1)“. Bei „Dazu steht nichts im Material. [1]“ werden trotzdem Quellen angezeigt. | Die App hängt immer alle gefundenen Quellen an, auch ungenutzte. |
| F-11 | mittel | Während die `bge-m3`-Vektoren berechnet werden (etwa 37 Minuten nach dem Start), prüft die Schwelle Worttreffer ohne Vektor nicht. Unpassende Abschnitte können dann durchrutschen. | Gewollt laut ADR-08, aber im Betrieb spürbar |

### API und Oberfläche

| ID | Schwere | Befund | Beleg |
|---|---|---|---|
| F-12 | niedrig | `GET /api/module/<unbekannt>/dateien` liefert 200 mit leerer Liste, `GET /api/module/<unbekannt>` dagegen 404. | uneinheitlich |
| F-13 | mittel | Die E-Mail „[402812: Digitale Wirtschaft]“ steht unter „Allgemein“, obwohl 402812 die Veranstaltungsnummer von Digitale Wirtschaft ist. | Ansicht „Neuigkeiten“, „Mein Tag“ |
| F-14 | mittel | Doppelte Termine: Das Labor ERP-Systeme am 02.11., 08:15–11:30, erscheint zweimal. Insgesamt gibt es 3 Paare mit gleichem Kurs, Beginn und Ende. Vermutlich zwei Laborgruppen, die die App nicht unterscheidet. | Tabelle `termin`, zwei verschiedene IDs |
| F-15 | niedrig | Die Kennzahl „Termine heute“ nennt als „nächster“ einen Termin, der schon läuft (12:15, „läuft“ um 17:22). | `app.js` Zeile 425 sucht den ersten Termin mit Ende nach jetzt. |
| F-16 | mittel | Der Chatverlauf geht beim Wechsel der Ansicht oder beim Neuladen verloren. | Der Verlauf liegt nur im DOM, nicht in der Datenbank oder im Browser-Speicher. |

## Was funktioniert

- Die Sicherheitsprüfungen der API greifen: Anfragen ohne App-Kennung ergeben 403, ein fremder Host ergibt 400, Pfad-Tricks ergeben 404.
- Zu lange oder leere Eingaben ergeben 422. Sonderzeichen in Suche und Frage verursachen keine Fehler.
- „hallo“, reine Füllwörter und Module ohne Abschnitte ergeben „nichts gefunden“ ohne Modellaufruf.
- „wann ist die Abgabe ?“ (Datenbanksysteme) ergibt „10.11.2026“ mit der richtigen Quelle. „gibt es Bonus Punkte“ (ABWL) ergibt korrekt „Dazu steht nichts im Material.“
- Antwortzeiten der Tutor-Fragen: 3–18 s.

## Nachtest 02.11.2026: F-07, F-08, F-09

**Prompt-Vergleich:** 8 Fragen, jeweils mit denselben Treffern. Getestet wurden der ursprüngliche Prompt, der Prompt vom Vormittag und ein neuer Prompt mit `llama3.2`, dazu der neue Prompt mit `qwen3:8b`.

| Variante | Ergebnis |
|---|---|
| ursprünglich, `llama3.2` | Inhalte meist richtig, aber erfundene Bonuspunkte (ABWL) und eine abgeschriebene Kopfzeile |
| Vormittag, `llama3.2` | 4 von 8 unbrauchbar: „nichts im Material“ trotz passender Treffer, nur „[3]“, Klausur im September |
| neu, `llama3.2` | 7 von 8 brauchbar, meist mit `[n]` |
| neu, `qwen3:8b` | bestes Zitieren, aber 20–100 s je Frage |

**Änderungen in `anwendung/tutor.py`:**
- Neuer Prompt `FESTE_REGELN`: 2 bis 5 Sätze, `[n]` hinter jede Aussage, „Dazu steht nichts im Material.“ nur, wenn kein Abschnitt passt.
- Die Anweisung enthält jetzt das heutige Datum („Heute ist Montag, der 02.11.2026. Termine vor diesem Datum sind vorbei.“).
- `nachbearbeiten()` korrigiert drei Fehlerbilder:
  - Eine abgeschriebene Kopfzeile „[n] Quelle: …“ wird entfernt.
  - Eine Antwort mit „Dazu steht nichts im Material“ wird zu genau diesem Satz, ohne Quellen.
  - Eine Antwort mit weniger als 3 Wörtern wird als „keine brauchbare Antwort“ gemeldet.

**Ergebnis mit der laufenden App:** 9 Fragen, 0–43 s je Frage.

| Frage | vorher | nachher |
|---|---|---|
| Was ist die dritte Normalform? | „Dazu steht nichts im Material.“ | richtige Erklärung (transitive Abhängigkeit) |
| Wann verwende ich einen Chi-Quadrat-Test? | „[3]“ | Erklärung mit [1] |
| Welche Laboraufgaben gibt es? (ERP) | „keine“ | Ablauf der Laboraufgaben mit [1] |
| Wann ist die nächste Klausur? (Mein Tag) | „7. September 2026“ | „im Januar 2027“ mit [1] |
| wann ist die Abgabe ? | „10.11.2026.“ ohne Zitat | „10.11.2026 … Challenge - ERM“ mit [1] |
| gibt es Bonus Punkte (ABWL) | „Dazu steht nichts im Material. [1]“ | „keine spezifischen Bonuspunkte“, aber mit Vermutung über mögliche weitere Punkte |

F-07, F-08 und F-09 gelten als behoben. Offen bleibt, dass `llama3.2` bei fehlender Information manchmal noch vermutet (Bonus-Frage). Gegen erfundene Inhalte hilft nur ein stärkeres Modell zuverlässig.

## Empfohlene Reihenfolge

1. ~~F-07 und F-08: Prompt zurücknehmen oder abschwächen und mit diesen 9 Fragen erneut messen.~~ Erledigt, siehe Nachtest. Offen ist die Entscheidung `llama3.2` oder `qwen3:8b` (Qualität gegen Wartezeit).
2. F-01: Dateien neu aufbereiten, damit die Seitenzahlen stimmen.
3. F-02, F-03: `.sql` als Text und `.ppsx` wie PPTX umwandeln.
4. ~~F-09: das heutige Datum in die Anweisung an das Modell aufnehmen.~~ Erledigt.
5. F-10: nur zitierte Quellen anzeigen.

## Nachtrag 10.11.2026: Stand nach dem Entfernen der KI

| Bereich | Wie getestet | Ergebnis |
|---|---|---|
| Automatische Tests | `pytest`, vorher 189 Tests, jetzt 154 Tests (Unit, Integration, Architektur, Akzeptanz) | alle bestanden |
| Oberfläche im Demo-Modus | Anmeldung mit dem Demo-Zugang, „Mein Tag“ mit Suche nach „Normalform“, Modulansicht Datenbanken mit Suche nach „dritte Normalform“; Konsole ohne Fehler | Dateitreffer und Inhaltstreffer mit Quelle erscheinen, Kopf der Navigation zeigt nur noch den Stand des Syncs |
| Alte Datenbank | Unit-Test: Eine Datenbank mit der Tabelle `abschnitt_vektor` verliert sie beim Öffnen | bestanden |

**Gelöscht mit der KI:** `test_ollama.py`, `test_vektorsuche.py`, `test_tutor.py`. **Neu oder angepasst:** `test_inhaltssuche.py`, `TestInhaltssuche` in `test_api.py`, `TestInhaltssucheNachSync` in `test_sync.py`, die Akzeptanztests in `test_nfr.py` (20 Suchanfragen statt 20 Fragen) und der Architekturtest für die Inhaltssuche. Die Gesamtzahl sank von 189 auf 154 Tests.

**Nicht getestet:** Sync und Anmeldung gegen das echte Stud.IP, die Suche mit echten Daten (225 Dateien, 1.946 Abschnitte), Bedienung nur mit Tastatur, Screenreader, schmale Fenster unter 1100 px (die Seitenleiste der Modulansicht war im Test ausgeblendet). Die Befunde F-01 bis F-06, F-12 bis F-15 sind weiter offen.
