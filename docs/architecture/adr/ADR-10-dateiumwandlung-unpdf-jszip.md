# ADR-10 Dateiumwandlung mit unpdf und jszip statt officeparser

> Entwurf, erstellt mit KI-Unterstützung (Claude), siehe `ki-nutzung.md`. Geprüft und angepasst: am 04.12.2026 vom Projektbearbeiter.

**Status:** akzeptiert · **Datum:** 30.11.2026 · **Bezug:** US-07 AK2, NFR-03, NFR-04, ADR-06, ADR-09

> Präzisiert [ADR-09](ADR-09-nextjs-typescript.md), Zeile „Dateiumwandlung in Text“. ADR-09 hatte `officeparser` vorgesehen und als Risiko genannt, dass Seiten- und Foliengrenzen neu zu prüfen sind.

## Kontext

Die Volltextsuche nennt bei jedem Treffer Datei **und Seite bzw. Folie** (US-09 AK3, NFR-04). Dafür muss die Umwandlung den Text je Seite liefern (US-07 AK2). Beim Aufsetzen des Next.js-Projekts zeigte sich: `officeparser` liefert den Text eines Dokuments als einen einzigen String, ohne Seiten- oder Foliengrenzen. Damit wäre NFR-04 für PDF und PPTX nicht erfüllbar gewesen.

## Entscheidung

Die Komponente Converter (`src/lib/infrastruktur/converter.ts`) nutzt zwei kleine Bibliotheken:

| Typ | Bibliothek | Seitenbezug |
|---|---|---|
| PDF | `unpdf` (verpackt pdf.js von Mozilla, läuft ohne Browser) | eine Seite je PDF-Seite (`extractText` mit `mergePages: false`) |
| PPTX | `jszip`, liest `ppt/slides/slideN.xml` | eine Seite je Folie, nummeriert in Folienreihenfolge |
| DOCX | `jszip`, liest `word/document.xml` | keine Seiten (Word kennt sie erst beim Drucken) |
| XLSX | `jszip`, liest `xl/sharedStrings.xml` und die Tabellenblätter | ein Abschnitt je Tabellenblatt |
| TXT, CSV | Node.js `fs` | keine Seiten |

Der Converter bleibt hinter der Schnittstelle `IConverter` (`zuSeiten(pfad)`), der Rest der App merkt vom Wechsel nichts (QS-05).

## Betrachtete Alternativen

- **`officeparser` wie in ADR-09:** eine Bibliothek für alles, aber ohne Seitengrenzen (siehe Kontext). Verworfen.
- **`pdf-parse`:** liest PDFs, liefert Seiten nur über eigene Render-Callbacks und ist seit Jahren kaum gepflegt.
- **LibreOffice im Hintergrund:** sehr gute Umwandlung, aber eine große zweite Installation (widerspricht NFR-07 und dem Ziel von ADR-09, nur eine Laufzeitumgebung zu brauchen).

## Konsequenzen

- **Positiv:** Seitenmarken für PDF und PPTX (US-07 AK2, geprüft in `tests/unit/infrastruktur.test.ts` TC-U42 und `tests/akzeptanz/nfr.test.ts` AT-N03). Beide Bibliotheken sind rein JavaScript, es gibt kein natives Modul mehr für die Umwandlung.
- **Negativ:** Für DOCX und XLSX gibt es nur den Rohtext ohne Formatierung; eingebettete Bilder und Formeln fehlen. Gescannte PDFs bleiben ohne Text (OCR ist nicht Teil von v1.0, siehe Vision) und werden als „nicht lesbar“ markiert (US-07 AK4).
