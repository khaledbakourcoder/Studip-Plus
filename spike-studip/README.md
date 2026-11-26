# Spike: Stud.IP live abfragen

Machbarkeitsprüfung für EP-02, EP-09, EP-10 und US-11. Das Skript fragt die Stud.IP-JSON:API der HS Flensburg mit deinen Zugangsdaten ab und erzeugt daraus lokale HTML-Seiten im Stil des Entwurfs „Arbeitsplatz hell“. Es ist kein Teil der späteren Anwendung.

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`.

## Starten

Voraussetzung: Python 3.11 oder neuer und das Paket `requests`. Optional speichert `keyring` das Passwort im Schlüsselbund des Betriebssystems.

```bash
pip install requests keyring
```

```bash
python spike-studip/studip_live.py --user DEIN_BENUTZERNAME
```

Das Skript fragt nach dem Passwort. Die Eingabe bleibt unsichtbar. Danach öffnet sich `spike-studip/out/index.html` im Browser.

| Option | Wirkung |
|---|---|
| `--merken` | Passwort im Schlüsselbund speichern, beim nächsten Start keine Abfrage |
| `--tage 14` | Zeitraum für „Neuigkeiten“ (Standard: 7 Tage) |
| `--dump` | Rohe API-Antworten nach `out/raw/` schreiben, um unbekannte Felder zu prüfen |
| `--kein-browser` | Seite nicht automatisch öffnen |

## Was abgefragt wird

| Bereich | Endpunkt |
|---|---|
| Nutzerkonto | `GET users/me` |
| Aktuelles Semester | `GET semesters` (Feld `is-current`) |
| Kurse | `GET users/{id}/courses`, gefiltert auf das aktuelle Semester |
| Ordnerbaum und Dateien | `GET courses/{id}/folders` (Baum über `relationships.parent`), `GET folders/{id}/file-refs` (ohne Abgabeordner) |
| Lehrende pro Kurs | `GET courses/{id}/memberships` (Rechte `dozent`, `tutor`), Namen über den Absender der Nachrichten, sonst `GET users/{id}` |
| Termine pro Kurs | `GET courses/{id}/events` (alle Termine des Semesters) |
| Heutige Termine | `GET users/{id}/events`, sonst die heutigen Kurstermine |
| Ankündigungen | `GET courses/{id}/news` |
| Nachrichten mit Text | `GET users/{id}/inbox` seit Semesterbeginn |

Jeder Kurs ist ein eigenes Modul (US-08, AK1). Die Modulseite zeigt im Chat den Überblick (Nummer, Ort, Lehrende, Tutor:innen, Dateien, Beschreibung), alle Termine, die Ankündigungen und die Nachrichten der Lehrenden mit vollem Text. Rechts stehen die Reiter „Aktuell“ (heute, Fristen, Neues), „Dateien“ (Ordnerbaum mit Suche, Typ, Größe und ob die Datei als Text übernommen wird) und „Arbeitsbereich“ (im Spike nur Platzhalter). Eine Nachricht erscheint beim Modul, wenn der Absender dort lehrt, sonst unter „Mein Tag“ im Reiter „Post“ (US-16).

Die Formate von Terminen, Ankündigungen, Nachrichten und Teilnehmenden sind noch nicht geprüft. Schlägt ein Bereich fehl, zeigt die Seite einen Hinweis statt abzubrechen. Mit `--dump` siehst du die echten Antworten.

## Datenschutz

- Das Passwort steht in keiner Datei. Mit `--merken` liegt es nur im Schlüsselbund des Betriebssystems.
- `out/` enthält deine echten Kursdaten und Nachrichten. Der Ordner bringt eine eigene `.gitignore` mit und darf nicht ins Repository.
- Die erzeugten Seiten laden nichts aus dem Internet nach, auch keine Schriften.
