# Changelog

## Unveröffentlicht

### Entfernt (10.11.2026): alle KI-Funktionen

Auslöser: Entscheidung des Projektbearbeiters, die App ohne KI weiterzuführen. Die KI-Unterstützung bei der Erstellung von Entwurf und Code bleibt offengelegt (`ki-nutzung.md`).

**Code**
- Gelöscht: `infrastruktur/sprachmodell/` (Ollama, Embeddings, Schnittstelle), `infrastruktur/vektorsuche.py` (Hybridsuche), `anwendung/tutor.py` (Tutor mit Prompt und Nachbearbeitung), `demo/modell.py`.
- Neu: `anwendung/inhaltssuche.py` (`InhaltsSucheService`): Volltextsuche mit BM25, höchstens 20 Treffer, jeder mit Quelle und Ausschnitt.
- HTTP-API: `POST /api/fragen` entfernt. Neu ist `GET /api/inhaltssuche?q=&modul=`. `GET /api/status` enthält kein Feld `modell` mehr. In den Dateilisten heißt `fuer_tutor` jetzt `textstatus`.
- Start: Die Optionen `--modell` und `--ollama-url` sind entfernt.
- Datenbank: Die Tabelle `abschnitt_vektor` entfällt. Bestehende Datenbanken löschen sie beim Öffnen.
- Abhängigkeiten: `numpy` entfernt.
- Oberfläche: Der Chat im Modul ist eine Suche mit Trefferliste. Die Anzeige „KI lokal bereit“ ist entfernt.

**Anforderungen und Entwurf**
- Entfallen: US-10 (Cloud-Sprachmodell), US-15 (Tagesbriefing), US-18 (Arbeitsbereich), US-19 (Agenten), EP-06 (Knowledge Graph), Ziele G-03.3, G-04.3 und G-06.
- Umformuliert: US-09 (jetzt „Inhalte durchsuchen“), EP-04 (jetzt „Inhaltssuche“), NFR-02, NFR-03 und NFR-04, die Ziele G-02.2, G-02.3 und G-03.
- Verworfen: ADR-05 (Sprachmodell), ADR-07 (Agenten), ADR-08 (Hybridsuche). Überarbeitet: ADR-02, ADR-04, ADR-06.
- Aktualisiert: Architektur (Stil, Komponenten, Verteilung), Klassendiagramm, Sequenzdiagramme, Datenmodell, Datenbankschema, Entwurfsprinzipien, Oberfläche, README. Der Persona-Walkthrough und der Testbericht vom 02.11.2026 tragen einen Überholt-Hinweis.

**Tests**
- 154 Tests, alle bestanden (vorher 189). Gelöscht: Tests zu Ollama, Vektorsuche und Tutor. Neu oder angepasst: Inhaltssuche, API, Sync, Akzeptanz (20 Suchanfragen), Architektur.

**Nicht geprüft:** Sync und Suche gegen das echte Stud.IP, Auswirkung auf die Traceability-Matrix (noch nicht angelegt), Impact-Analyse in `docs/change-request.md` (für die Änderungsanforderung vom 13.11.2026 vorgesehen).
