# Ziele

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: Die Ziele zu Sprachmodell, Tutor-Antworten, Tagesbriefing und Agenten sind entfallen (G-03.3, G-04.3, G-06). G-02.2, G-02.3 und G-03 sind auf die Volltextsuche umformuliert.

Die Ziele folgen der zielorientierten Anforderungsanalyse des Kursbuchs (Kapitel 2.5.3, Goal Trees). Jedes Epic und jede nichtfunktionale Anforderung verweist auf mindestens ein Ziel.

## Zielbaum

```mermaid
flowchart TD
    G00["G-00 Studierende arbeiten effizienter<br/>mit ihren Stud.IP-Materialien"]
    G01["G-01 Materialien sind lokal<br/>und aktuell verfügbar"]
    G02["G-02 Daten bleiben geschützt"]
    G03["G-03 Inhalte der Materialien<br/>sind auffindbar"]
    G04["G-04 Termine sind im Blick"]
    G041["G-04.1 Anstehende Abgabefristen<br/>sind im Blick"]
    G042["G-04.2 Die Veranstaltungen<br/>des Tages sind im Blick"]
    G05["G-05 Nachrichten der Lehrenden<br/>stehen beim passenden Modul"]
    G011["G-01.1 Alle Dateien der aktuellen<br/>Kurse werden heruntergeladen"]
    G012["G-01.2 Nur neue oder geänderte<br/>Dateien werden nachgeladen"]
    G013["G-01.3 Neue Materialien sind<br/>auf einen Blick erkennbar"]
    G021["G-02.1 Zugangsdaten liegen nur im<br/>Schlüsselbund des Betriebssystems"]
    G022["G-02.2 Die Suchkomponente hat keinen<br/>Zugriff auf Zugangsdaten und Stud.IP"]
    G023["G-02.3 Kursinhalte verlassen<br/>das Gerät nicht"]
    G031["G-03.1 Materialien liegen<br/>als Markdown vor"]
    G032["G-03.2 Jeder Suchtreffer nennt<br/>Datei und Seite"]

    G00 --- G01
    G00 --- G02
    G00 --- G03
    G01 --- G011
    G01 --- G012
    G01 --- G013
    G02 --- G021
    G02 --- G022
    G02 --- G023
    G03 --- G031
    G03 --- G032
    G00 --- G04
    G04 --- G041
    G04 --- G042
    G00 --- G05

    classDef optional stroke-dasharray: 5 5
    class G013,G04,G05 optional
```

**Legende**

| Darstellung | Bedeutung |
|---|---|
| durchgezogene Linie | AND-Zerlegung: Das Elternziel ist erreicht, wenn alle Teilziele erreicht sind. |
| gestrichelter Rahmen | Optionales Ziel: trägt positiv bei, ist aber nicht zwingend. |

## Zielbeschreibungen

| ID | Ziel | Zerlegung | Umgesetzt durch |
|---|---|---|---|
| G-00 | Studierende arbeiten effizienter mit ihren Stud.IP-Materialien. | AND (G-01, G-02, G-03), G-04 und G-05 optional | alle Epics, NFR-07 |
| G-01 | Materialien sind lokal und aktuell verfügbar. | AND (G-01.1, G-01.2), G-01.3 optional | EP-02, EP-05, NFR-06, NFR-08 |
| G-01.1 | Alle Dateien der Kurse des aktuellen Semesters werden einmalig heruntergeladen. | – | EP-02 |
| G-01.2 | Bei weiteren Starts werden nur neue oder geänderte Dateien nachgeladen. | – | EP-02, NFR-05 |
| G-01.3 | Neue Materialien sind auf einen Blick erkennbar. | optional | EP-05 |
| G-02 | Daten bleiben geschützt. | AND (G-02.1, G-02.2, G-02.3) | EP-01, EP-04 |
| G-02.1 | Zugangsdaten liegen nur im Schlüsselbund des Betriebssystems. | – | EP-01, NFR-01 |
| G-02.2 | Die Suchkomponente hat keinen Zugriff auf Zugangsdaten und keine Verbindung zu Stud.IP. | – | NFR-02 |
| G-02.3 | Kursinhalte und Nachrichten verlassen das Gerät nicht. | – | EP-04, NFR-03 |
| G-03 | Inhalte der Materialien sind auffindbar. | AND (G-03.1, G-03.2) | EP-03, EP-04 |
| G-03.1 | Die Materialien liegen als Markdown vor. | – | EP-03 |
| G-03.2 | Jeder Suchtreffer nennt Datei und Seite bzw. Folie. | – | EP-04, NFR-04 |
| G-04 | Termine sind im Blick. | optional, AND (G-04.1, G-04.2) | EP-08, EP-09 |
| G-04.1 | Anstehende Abgabefristen aller Module sind im Blick. | – | EP-08 |
| G-04.2 | Die Veranstaltungen des aktuellen Tages sind im Blick. | – | EP-09 |
| G-05 | Nachrichten der Lehrenden aus Stud.IP stehen beim passenden Modul. Nachrichten ohne Modul stehen unter „Mein Tag“. | optional | EP-10 |

## Entfallene Ziele

| ID | Ziel | Grund |
|---|---|---|
| G-03.3, G-03.3a, G-03.3b | Ein lokales oder Cloud-Sprachmodell steht zur Verfügung. | KI-Funktionen entfallen (10.11.2026). Damit entfällt auch der frühere Zielkonflikt zwischen Cloud-Modell und G-02.3. |
| G-04.3 | Der Tag ist in wenigen Sätzen zusammengefasst. | Das Tagesbriefing brauchte ein Sprachmodell (US-15). |
| G-06 | Der Tutor lässt sich pro Modul mit Agenten und eigenem Kontext anpassen. | Agenten entfallen. |
