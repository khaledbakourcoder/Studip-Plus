# ADR-12 Lokale HTTP-API nur für den eigenen Rechner

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** akzeptiert · **Datum:** 30.11.2026 · **Bezug:** NFR-01, NFR-03, QS-02, ADR-09

## Kontext

Die Oberfläche spricht über HTTP mit dem lokalen Next.js-Server. Der Server lauscht nur auf `127.0.0.1` (ADR-09), andere Geräte im Netz erreichen ihn nicht. Eine **Webseite im selben Browser** könnte aber trotzdem Anfragen an `http://127.0.0.1:8765` schicken: als Formular-Absendung (Cross-Site Request Forgery) oder über eine eigene Domain, die auf `127.0.0.1` zeigt (DNS-Rebinding). So ließen sich Kursinhalte und Nachrichten auslesen (gegen NFR-03) oder Aktionen auslösen.

## Entscheidung

Jeder Route Handler läuft über `behandeln()` in `src/lib/steuerung/api.ts`. Diese Funktion

1. lehnt Anfragen ab, deren `Host`-Kopfzeile nicht `127.0.0.1`, `localhost` oder `[::1]` ist (Schutz vor DNS-Rebinding),
2. lehnt ändernde Anfragen (POST, PUT, DELETE) ab, deren `Origin` nicht zum eigenen Host passt (Schutz vor CSRF),
3. übersetzt Fachfehler in HTTP-Statuscodes und gibt nie Stacktraces oder Geheimnisse zurück.

Das Passwort verlässt den Server nie: Antworten enthalten höchstens den Anzeigenamen (NFR-01).

## Betrachtete Alternativen

- **Token im Seitenquelltext:** sicherer gegen weitere Angriffswege, aber mehr Aufwand in jeder Anfrage. Für eine Einzelplatz-App reicht die Host-/Origin-Prüfung.
- **Keine Prüfung, nur `127.0.0.1`:** schützt nur vor anderen Geräten, nicht vor fremden Webseiten im selben Browser.

## Konsequenzen

- **Positiv:** Fremde Webseiten können weder lesen noch ändern (Integrationstest TC-I38).
- **Negativ:** Ein Reverse-Proxy mit anderem Hostnamen würde abgelehnt. Das ist gewollt; die App ist kein Server für mehrere Personen.
