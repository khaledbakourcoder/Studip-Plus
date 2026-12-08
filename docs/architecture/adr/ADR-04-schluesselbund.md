# ADR-04 Zugangsdaten im Schlüsselbund des Betriebssystems

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** akzeptiert · **Datum:** 29.10.2026, überarbeitet 10.11.2026 und 26.11.2026 · **Bezug:** NFR-01, US-02, US-03

> Geändert am 10.11.2026: Der API-Schlüssel für ein Cloud-Sprachmodell und der EinstellungenService sind entfallen (KI-Funktionen entfernt).
>
> Geändert am 26.11.2026: Mit [ADR-09](ADR-09-nextjs-typescript.md) wechselt die Implementierung von Python auf Node/TypeScript. Die Entscheidung selbst (Schlüsselbund statt eigener Verschlüsselung) bleibt unverändert, nur die Bibliothek wechselt.

## Kontext

Die App braucht das Stud.IP-Passwort für jeden Sync. Das Passwort ist das Hochschulkonto der Studierenden. Es darf in keiner Datei, Datenbank oder Logdatei stehen (NFR-01).

## Entscheidung

Das Passwort wird über die Node-Bibliothek `@napi-rs/keyring` im Schlüsselbund des Betriebssystems gespeichert (Windows: Anmeldeinformationsverwaltung; macOS: Schlüsselbund; Linux: Secret Service). Nur die Komponente KeyringStore (`src/lib/infrastruktur/credentials.ts`, Schnittstelle `ICredentials`) greift darauf zu. Sie wird vom AnmeldeService genutzt und gibt Geheimnisse nie an die Steuerungs- oder Präsentationsschicht zurück.

## Betrachtete Alternativen

- **Verschlüsselte Datei mit eigenem Hauptpasswort:** plattformunabhängig, aber eigene Kryptografie ist fehleranfällig, und Studierende müssten sich ein weiteres Passwort merken.
- **Kein Speichern, Abfrage bei jedem Start:** am sichersten, aber der automatische Sync beim Start (US-05) wäre nicht möglich.
- **Umgebungsvariable:** einfach, aber Passwörter landen leicht in Shell-Verläufen und Logdateien.

## Konsequenzen

- **Positiv:** Das Betriebssystem schützt die Geheimnisse. NFR-01 ist mit einer Volltextsuche prüfbar.
- **Negativ:** Unter Linux braucht `keyring` einen laufenden Secret-Service-Dienst. Fehlt er, fragt die App das Passwort bei jedem Start ab.
