# Reflexion

> **Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`.** Die Reflexion soll die eigenen Erfahrungen des Projektbearbeiters wiedergeben. Dieser Entwurf sammelt nur, was sich aus der Projekthistorie (Commits, CHANGELOG, Dokumente) belegen lässt, und markiert mit **[eigene Sicht]**, wo persönliche Einschätzungen einzusetzen sind. Vor der Abgabe in eigenen Worten überarbeiten.

## Verlauf in Kürze

Das Projekt begann am 29.10.2026 als „StudIP-Tutor“: eine lokale App, die Stud.IP-Material synchronisiert und mit einem Sprachmodell Fragen dazu beantwortet. Am 10.11.2026 fiel die Entscheidung, alle KI-Funktionen zu entfernen und durch eine Volltextsuche zu ersetzen (CR-01). Am 26.11.2026 folgten die Umbenennung zu „studip-plus“, der Fristen-Tracker als dritte Kernfunktion (CR-02) und der Wechsel von Python/FastAPI zu Next.js/TypeScript (CR-03, ADR-09). Die Implementierung in TypeScript entstand danach neu; Stand 0.9.0 am 30.11.2026 mit 162 automatisierten Tests.

## Was gut lief

- **Schichten und Schnittstellen zahlten sich aus.** Beim Wegfall der KI (CR-01) und beim Stack-Wechsel (CR-03) blieben Anforderungen, Komponentenschnitt und Fachregeln fast unverändert; ersetzt wurden vor allem Adapter und Technik. Der Architekturtest machte sichtbar, ob die Schichtenregeln nach dem Umbau noch gelten.
- **Akzeptanzkriterien als Gegeben–Wenn–Dann** ließen sich fast eins zu eins in Tests übersetzen (AT-01 bis AT-26). Dadurch war bei jeder Änderung klar, welches Kriterium noch erfüllt ist.
- **Demo-Stud.IP:** Ein erfundenes Stud.IP, das sich beim zweiten Sync ändert, machte Delta-Sync, Neuigkeiten und Fristen ohne echtes Konto testbar und vorführbar.
- **ADRs mit Status:** Verworfene und ersetzte Entscheidungen (ADR-02, ADR-05, ADR-07, ADR-08) stehen weiter im Repository; die Evolution ist nachvollziehbar.
- **[eigene Sicht]**

## Was ich anders machen würde

- **Technologieentscheidung früher absichern.** Der Wechsel auf Next.js kam spät (26.11.); ein kleiner Prototyp mit beiden Stacks in Woche 4 hätte die Entscheidung früher klären können. ADR-09 nannte das Risiko „Seitengrenzen bei `officeparser`“ – geprüft wurde es erst beim Umsetzen (ADR-10).
- **Scope-Entscheidungen bewusster terminieren.** Die KI-Funktionen wurden entworfen, implementiert und wieder entfernt. Eine frühere Abwägung (Datenschutz, Urheberrecht der Folien) hätte Aufwand gespart.
- **Echte Daten früher testen.** Offene Punkte wie die Feldnamen der Termine und die Quelle der Fristen (US-12, US-13) hängen am echten Stud.IP; ein Spike dazu hätte vor dem Entwurf liegen sollen.
- **Issues und Branches von Anfang an auf GitHub.** Die Arbeit lief lange nur lokal; Issues, Pull Requests und ein Board hätten die Planung sichtbarer gemacht.
- **[eigene Sicht]**

## Welche Artefakte am meisten geholfen haben

| Artefakt | Warum |
|---|---|
| User Stories mit Akzeptanzkriterien | direkte Vorlage für Akzeptanztests; klare Grenze, wann eine Story fertig ist |
| ADRs | halfen, Entscheidungen bei Scope- und Stack-Wechsel bewusst zu revidieren statt stillschweigend zu überschreiben |
| Komponentendiagramm mit verbotenen Abhängigkeiten | wurde zum automatischen Architekturtest |
| Traceability-Matrix | zeigt bei einer Änderung sofort, welche Dokumente, Dateien und Tests betroffen sind (Impact-Analyse CR-02) |
| **[eigene Sicht]** | |

## Einsatz generativer KI

Entwurf und Code sind mit Claude entstanden (`ki-nutzung.md`). **[eigene Sicht: Wo hat die KI geholfen, wo musste ich korrigieren, was habe ich dabei gelernt? Welche Artefakte kann ich ohne Nachlesen erklären, welche muss ich noch durcharbeiten?]**
