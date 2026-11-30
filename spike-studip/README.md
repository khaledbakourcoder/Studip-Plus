# Spike: Stud.IP-API-Endpunkte (Rechercheergebnis)

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `../ki-nutzung.md`.

Machbarkeitsprüfung für EP-02, EP-09, EP-10 und US-11. Ursprünglich lief diese Prüfung über ein Python-Skript, das die Stud.IP-JSON:API der HS Flensburg live abfragte und als HTML ausgab. Das Skript ist mit dem Stack-Wechsel auf Next.js/TypeScript ([ADR-09](../docs/architecture/adr/ADR-09-nextjs-typescript.md)) entfernt, weil es Python brauchte. Die **Rechercheergebnisse zur API bleiben gültig** und stackunabhängig — sie gelten für den Stud.IP-Client in `src/lib/infrastruktur/studip-client.ts`.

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

Jeder Kurs ist ein eigenes Modul (US-08, AK1). Die Formate von Terminen, Ankündigungen, Nachrichten und Teilnehmenden sind gegen das echte Stud.IP noch nicht geprüft; der TypeScript-Client ist gegen einen simulierten Server getestet (TC-I20 bis TC-I25, offener Punkt OFF-01).

**Offener Punkt (übernommen aus US-12, US-13):** ob und wo die API Abgabefristen liefert (z. B. über `GET courses/{id}/events` oder an Abgabeordnern), und welche Felder `GET users/{id}/schedule` für Uhrzeit, Raum, Art und ausgefallene Termine liefert.
