# Nichtfunktionale Anforderungen

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

Jede nichtfunktionale Anforderung ist messbar formuliert und nennt, wie sie geprüft wird. Die Priorisierung folgt MoSCoW.

## Übersicht

| ID | Kategorie | Kurztitel | Priorität | Ziel |
|---|---|---|---|---|
| NFR-01 | Sicherheit | Zugangsdaten nur im Schlüsselbund | Must | G-02.1 |
| NFR-02 | Sicherheit | Suchkomponente isoliert | Must | G-02.2 |
| NFR-03 | Datenschutz | Kursinhalte bleiben lokal | Must | G-02.3 |
| NFR-04 | Nachvollziehbarkeit | Quellenangabe bei Suchtreffern | Must | G-03.2 |
| NFR-05 | Performance | Schneller Delta-Sync | Should | G-01.2 |
| NFR-06 | Robustheit | Konsistenz bei Sync-Abbruch | Should | G-01 |
| NFR-07 | Bedienbarkeit | Erster Sync in wenigen Schritten | Should | G-00 |
| NFR-08 | Betrieb | Begrenzte Last auf Stud.IP | Should | G-01 |

---

### NFR-01 Zugangsdaten nur im Schlüsselbund

**Anforderung:** Das Stud.IP-Passwort wird ausschließlich im Schlüsselbund des Betriebssystems gespeichert.

**Messung:** Nach Anmeldung mit einem Testpasswort ergibt eine Volltextsuche nach dem Wert im Datenverzeichnis und in den Logdateien der App 0 Treffer.

**Priorität:** Must. **Begründung:** Die Zugangsdaten sind das Hochschulkonto der Nutzerin bzw. des Nutzers. Ein Leck betrifft weit mehr als diese App.

### NFR-02 Suchkomponente isoliert

**Anforderung:** Die Suchkomponente (`InhaltsSucheService`) hat keinen Zugriff auf Zugangsdaten und baut keine Verbindung zu Stud.IP auf. Sie liest ausschließlich aufbereitete Textabschnitte aus dem lokalen Suchindex.

**Messung:**
- Ein automatisierter Architekturtest prüft, dass die Suchkomponente weder den Stud.IP-Client noch den Schlüsselbund noch den Nachrichtendienst importiert.
- Ein Netzwerkmitschnitt während 20 Suchanfragen zeigt 0 Verbindungen.

**Priorität:** Must. **Begründung:** Die Suche braucht nur den lokalen Index. Je weniger Zugriffe sie hat, desto kleiner ist die Angriffsfläche, falls ein Fehler in der Suche steckt.

*Früher „KI-Komponente isoliert“. Der Grund war manipulierter Text in Kursdateien, der ein Sprachmodell steuern könnte. Die KI ist am 10.11.2026 entfallen. Die Regel bleibt als Entwurfsprinzip.*

### NFR-03 Kursinhalte bleiben lokal

**Anforderung:** Die App sendet keine Kursinhalte und keine Stud.IP-Nachrichten an Hosts außer Stud.IP und `localhost`.

**Messung:** Ein Netzwerkmitschnitt während eines vollständigen Syncs und 20 Suchanfragen zeigt 0 Verbindungen zu anderen Hosts. Automatisch geprüft sind in `tests/akzeptanz/nfr.test.ts` (AT-N02) die 20 Suchanfragen: Während der Suche wird `fetch` kein einziges Mal aufgerufen. Dass der Stud.IP-Client nur die konfigurierte Stud.IP-Adresse anspricht, prüft TC-I24. Ein Mitschnitt des Syncs gegen das echte Stud.IP steht noch aus.

**Priorität:** Must. **Begründung:** Kursmaterialien sind urheberrechtlich geschützt und dürfen nicht ohne Weiteres an Dritte gehen. Seit dem Wegfall der KI-Funktionen gibt es keinen Anlass mehr, Inhalte an andere Dienste zu senden. Der frühere Zielkonflikt mit einem Cloud-Modell entfällt.

### NFR-04 Quellenangabe bei Suchtreffern

**Anforderung:** Jeder Suchtreffer nennt seine Quelle: bei Dateien Dateiname und Seite bzw. Folie, bei Ankündigungen und Nachrichten Titel bzw. Betreff und Datum.

**Messung:** Akzeptanztest mit einem festen Satz von 20 Suchanfragen zu einem Testmodul. Bei 100 % der Treffer ist eine Quelle vorhanden, und die genannte Stelle existiert in den Materialien.

**Priorität:** Must. **Begründung:** Die Quelle macht jeden Treffer überprüfbar und führt direkt zur Stelle im Material.

### NFR-05 Schneller Delta-Sync

**Anforderung:** Ein Sync ohne Änderungen auf Stud.IP ist für 8 Kurse in weniger als 30 Sekunden abgeschlossen.

**Messung:** Zeitmessung von Start bis Ende des Syncs, Mittelwert aus 5 Läufen im Hochschulnetz oder über einen Heimanschluss mit mindestens 50 Mbit/s.

**Priorität:** Should. **Begründung:** Der Sync läuft bei jedem Start. Dauert er zu lange, wird die App nicht genutzt.

### NFR-06 Konsistenz bei Sync-Abbruch

**Anforderung:** Bricht der Sync ab (z. B. Verbindungsverlust), bleiben bereits geladene Dateien und der lokale Datenbestand konsistent. Der nächste Sync setzt fort, ohne bereits geladene Dateien erneut herunterzuladen.

**Messung:** Integrationstest mit einem simulierten Stud.IP-Server, der die Verbindung nach n Dateien abbricht. Danach lädt ein zweiter Sync genau die fehlenden Dateien.

**Priorität:** Should. **Begründung:** Unterbrechungen sind im Alltag häufig, etwa bei WLAN-Wechsel.

### NFR-07 Erster Sync in wenigen Schritten

**Anforderung:** Erstnutzende starten den ersten Sync in höchstens 3 Bedienschritten ab dem ersten App-Start.

**Messung:** Test mit 3 Personen ohne Vorkenntnisse der App. Alle 3 starten den ersten Sync ohne Hilfe in höchstens 3 Schritten.

**Priorität:** Should. **Begründung:** Die App soll den Umgang mit Materialien vereinfachen und nicht selbst Einarbeitung erfordern.

### NFR-08 Begrenzte Last auf Stud.IP

**Anforderung:** Die App sendet höchstens 4 Anfragen gleichzeitig an Stud.IP.

**Messung:** Integrationstest mit einem simulierten Stud.IP-Server, der die Zahl gleichzeitiger Verbindungen zählt. Der Höchstwert beträgt 4.

**Priorität:** Should. **Begründung:** Die App soll den Hochschulserver nicht stärker belasten als ein normaler Browser.
