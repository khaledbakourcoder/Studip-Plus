# ADR-05 Sprachmodell hinter einer Schnittstelle, Ollama als Standard

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** verworfen am 10.11.2026 · ursprünglich vorgeschlagen am 29.10.2026

> **Verworfen:** Die KI-Funktionen der App sind am 10.11.2026 entfallen. Der Code zu dieser Entscheidung ist gelöscht. Die Entscheidung bleibt als Verlauf stehen und gilt nicht mehr. Siehe [ADR-06](ADR-06-volltextsuche.md) und `CHANGELOG.md`.

**Bezug (früher):** NFR-02, NFR-03, QS-02, QS-05, US-09, US-10, US-15

## Kontext

Tutor und Tagesbriefing brauchen ein Sprachmodell. Standardmäßig dürfen Kursinhalte das Gerät nicht verlassen (NFR-03). Studierende sollen optional einen Cloud-Anbieter wählen können (US-10). Weitere Anbieter sollen ohne Umbau hinzukommen (QS-05).

## Entscheidung

TutorService und BriefingService nutzen nur die Schnittstelle `ILanguageModel`. Dahinter liegen austauschbare Adapter (Entwurfsmuster Strategie): `OllamaModel` als Standard und `OpenAIModel` als Beispiel für einen Cloud-Anbieter. Welcher Adapter aktiv ist, entscheidet die Konfiguration beim Start der App. Dort wird ein nötiger API-Schlüssel aus dem CredentialStore gelesen und dem Adapter übergeben. Die Dienste selbst sehen den Schlüssel nie. Jeder Adapter meldet über `ist_lokal()`, ob Daten das Gerät verlassen. Davon hängt ab, ob der Tutor Nachrichten als Quelle nutzt (US-16 AK6).

## Betrachtete Alternativen

- **Nur Ollama:** am einfachsten, aber US-10 entfällt, und kleine lokale Modelle antworten teils schwächer.
- **Fremdbibliothek für viele Anbieter (z. B. LiteLLM):** viele Anbieter sofort verfügbar, aber eine große Abhängigkeit mit eigener Telemetrie-Einstellung, die für NFR-03 geprüft werden müsste.

## Konsequenzen

- **Positiv:** Ein neuer Anbieter ist ein neuer Adapter (QS-05). Im Test ersetzt ein Test-Adapter das echte Modell, sodass Tests ohne Ollama laufen.
- **Negativ:** Jeder Adapter muss Fehlerfälle (Modell nicht erreichbar, Zeitüberschreitung) selbst einheitlich melden (US-15 AK7).
