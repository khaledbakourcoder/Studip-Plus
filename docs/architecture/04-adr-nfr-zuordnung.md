# Zuordnung Architekturentscheidungen zu nichtfunktionalen Anforderungen

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.
>
> Geändert am 10.11.2026: ADR-05, ADR-07 und ADR-08 sind verworfen (KI-Funktionen entfernt) und stehen nicht mehr in der Tabelle. ADR-01, ADR-02 und ADR-06 sind auf die Suche ohne KI umgestellt.
>
> Geändert am 30.11.2026: ADR-02 ist durch ADR-09 ersetzt. Neu: ADR-10, ADR-11, ADR-12.

Die Tabelle zeigt, welche Architekturentscheidung welche nichtfunktionale Anforderung aus [05-nfr.md](../requirements/05-nfr.md) unterstützt.

| | NFR-01 | NFR-02 | NFR-03 | NFR-04 | NFR-05 | NFR-06 | NFR-07 | NFR-08 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| [ADR-01](adr/ADR-01-schichtenarchitektur.md) Schichtenarchitektur | | x | | | | | | |
| [ADR-09](adr/ADR-09-nextjs-typescript.md) Lokale Web-App mit Next.js (ersetzt ADR-02) | | | x | | | | x | |
| [ADR-03](adr/ADR-03-sqlite-und-dateiablage.md) SQLite und Dateiablage | | | | | x | x | | |
| [ADR-04](adr/ADR-04-schluesselbund.md) Schlüsselbund | x | | | | | | | |
| [ADR-06](adr/ADR-06-volltextsuche.md) Volltextsuche FTS5 | | | x | x | | | | |
| [ADR-10](adr/ADR-10-dateiumwandlung-unpdf-jszip.md) Dateiumwandlung mit Seitenmarken | | | x | x | | | | |
| [ADR-11](adr/ADR-11-fristenquelle.md) Fristenquelle | | | x | | | | | |
| [ADR-12](adr/ADR-12-lokale-api-absichern.md) Lokale API absichern | x | | x | | | | | |

Ersetzt am 26.11.2026: [ADR-02](adr/ADR-02-lokale-web-app-python.md) Python/FastAPI. Verworfen am 10.11.2026: [ADR-05](adr/ADR-05-sprachmodell-schnittstelle.md) Sprachmodell-Schnittstelle, [ADR-07](adr/ADR-07-agenten-als-lokale-dateien.md) Agenten, [ADR-08](adr/ADR-08-hybridsuche.md) Hybridsuche.

## Begründung je Anforderung

| NFR | Unterstützt durch | Wie |
|---|---|---|
| NFR-01 | ADR-04, ADR-12 | Das Passwort liegt nur im Schlüsselbund, Zugriff nur über den KeyringStore. Die API gibt nie Zugangsdaten zurück und nimmt keine fremden Anfragen an. |
| NFR-02 | ADR-01 | Die Schichten und der Architekturtest verbieten der Inhaltssuche den Zugriff auf Stud.IP-Client, Schlüsselbund und Nachrichtendienst. |
| NFR-03 | ADR-09, ADR-06, ADR-10, ADR-11, ADR-12 | Server, Umwandlung und Suche laufen lokal. Die Oberfläche lädt nichts aus dem Internet. Index und Suche liegen in derselben SQLite-Datei. Eigene Fristen gehen nicht an Stud.IP. Fremde Webseiten können die lokale API nicht auslesen. |
| NFR-04 | ADR-06, ADR-10 | Die Umwandlung liefert Text je Seite bzw. Folie; jeder Suchtreffer trägt Datei und Seite, die die Trefferliste als Quelle ausgibt. |
| NFR-05 | ADR-03 | Der Delta-Vergleich läuft über indizierte Metadaten in SQLite. |
| NFR-06 | ADR-03 | Download und Datenbankeintrag werden gemeinsam abgeschlossen. Ein abgebrochener Sync setzt beim nächsten Mal fort. |
| NFR-07 | ADR-09 | Ein Startbefehl (`npm start`) startet den Server und öffnet die Oberfläche; nach der Anmeldung startet der erste Sync von selbst. |
| NFR-08 | keine eigene ADR | Taktik im StudIPClient: höchstens 4 gleichzeitige Anfragen (siehe [02-komponenten.md](02-komponenten.md)). |
