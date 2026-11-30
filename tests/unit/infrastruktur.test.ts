/**
 * Unit-Tests der Adapter ohne Netz: Dateiablage, Converter, HTML-Umwandlung, Begrenzer (TC-U40 bis TC-U46).
 */

import fs from "node:fs";
import path from "node:path";
import JSZip from "jszip";
import { afterEach, describe, expect, it } from "vitest";
import { pdfAusSeiten, pptxAusFolien } from "@/lib/demo/dokumente";
import { DateiConverter, docxZuSeiten, pdfZuSeiten, pptxZuSeiten, xlsxZuSeiten, xmlEntschluesseln } from "@/lib/infrastruktur/converter";
import { LokaleDateiablage, bereinigterName } from "@/lib/infrastruktur/dateiablage";
import { Begrenzer, htmlZuText } from "@/lib/infrastruktur/studip-client";
import { tempOrdner } from "../hilfen";

const ordner: string[] = [];
afterEach(() => {
  for (const o of ordner.splice(0)) fs.rmSync(o, { recursive: true, force: true });
});

describe("TC-U40 bereinigter Dateiname unter Windows (US-04 AK5)", () => {
  it.each([
    ['Blatt 1: "Einführung"?.pdf', "Blatt 1_ _Einführung__.pdf"],
    ["a/b\\c|d*e", "a_b_c_d_e"],
    ["Ende mit Punkt. ", "Ende mit Punkt"],
    ["CON.txt", "_CON.txt"],
    ["lpt1", "_lpt1"],
    ["..", "_"],
    ["", "_"],
  ])("%s → %s", (ein, aus) => expect(bereinigterName(ein)).toBe(aus));
  it("höchstens 150 Zeichen", () => expect(bereinigterName("x".repeat(300))).toHaveLength(150));
});

describe("TC-U41 Dateiablage (US-04 AK1, NFR-06)", () => {
  it("speichert unter Kurs/Ordner/Datei und legt Markdown daneben", () => {
    const wurzel = tempOrdner();
    ordner.push(wurzel);
    const ablage = new LokaleDateiablage(wurzel, () => undefined);
    const pfad = ablage.dateiSpeichern("Datenbanken", ["Übungen", "Blatt?"], "a:b.pdf", new Uint8Array([1, 2, 3]));
    expect(path.relative(wurzel, pfad)).toBe(path.join("Datenbanken", "Übungen", "Blatt_", "a_b.pdf"));
    expect(fs.readFileSync(pfad)).toEqual(Buffer.from([1, 2, 3]));
    expect(fs.existsSync(`${pfad}.teil`)).toBe(false);
    expect(fs.readFileSync(ablage.markdownSpeichern(pfad, "# Text"), "utf-8")).toBe("# Text");
  });
  it("öffnet nichts außerhalb der Ablage", () => {
    const wurzel = tempOrdner();
    ordner.push(wurzel);
    const geoeffnet: string[] = [];
    const ablage = new LokaleDateiablage(wurzel, (p) => geoeffnet.push(p));
    expect(() => ablage.oeffnen(path.join(wurzel, "..", "fremd.txt"))).toThrow("außerhalb");
    ablage.oeffnen(path.join(wurzel, "Kurs"));
    expect(geoeffnet).toEqual([path.join(wurzel, "Kurs")]);
  });
});

describe("TC-U42 Converter mit Seiten- und Folienmarken (US-07 AK2, AK4)", () => {
  it("PDF: eine Seite je PDF-Seite, Umlaute bleiben", async () => {
    const seiten = await pdfZuSeiten(pdfAusSeiten([["Übung Größe"], ["Zweite Seite"]]));
    expect(seiten.map((s) => s.nummer)).toEqual([1, 2]);
    expect(seiten[0].text).toContain("Übung Größe");
    expect(seiten[1].text).toContain("Zweite Seite");
  });
  it("PDF ohne Text (Scan) liefert leere Seiten", async () => {
    const seiten = await pdfZuSeiten(pdfAusSeiten([[], []]));
    expect(seiten.every((s) => !s.text.trim())).toBe(true);
  });
  it("PPTX: eine Seite je Folie in richtiger Reihenfolge", async () => {
    const folien = Array.from({ length: 11 }, (_, i) => ({ titel: `Folie ${i + 1}`, punkte: ["A & B"] }));
    const seiten = await pptxZuSeiten(await pptxAusFolien(folien));
    expect(seiten).toHaveLength(11);
    expect(seiten[9]).toEqual({ nummer: 10, text: "Folie 10\nA & B" });
  });
  it("DOCX: Absätze ohne Seiten", async () => {
    const zip = new JSZip();
    zip.file("word/document.xml", '<w:document><w:body><w:p><w:r><w:t>Hallo</w:t></w:r><w:r><w:t xml:space="preserve"> Welt</w:t></w:r></w:p><w:p><w:r><w:t>Zwei</w:t></w:r></w:p></w:body></w:document>');
    expect(await docxZuSeiten(await zip.generateAsync({ type: "uint8array" }))).toEqual([{ nummer: null, text: "Hallo Welt\n\nZwei" }]);
  });
  it("XLSX: Tabellen mit geteilten und direkten Werten", async () => {
    const zip = new JSZip();
    zip.file("xl/sharedStrings.xml", "<sst><si><t>Name</t></si><si><t>Note</t></si></sst>");
    zip.file("xl/worksheets/sheet1.xml", '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c t="inlineStr"><is><t>Alex</t></is></c><c><v>1.7</v></c></row></sheetData></worksheet>');
    const [seite] = await xlsxZuSeiten(await zip.generateAsync({ type: "uint8array" }));
    expect(seite.text).toBe("## Tabelle 1\n\nName | Note\nAlex | 1.7");
  });
  it("TXT über den Converter, unbekannte Endung ergibt nichts", async () => {
    const o = tempOrdner();
    ordner.push(o);
    fs.writeFileSync(path.join(o, "a.txt"), "Text äöü");
    fs.writeFileSync(path.join(o, "a.zip"), "x");
    const c = new DateiConverter();
    expect(await c.zuSeiten(path.join(o, "a.txt"))).toEqual([{ nummer: null, text: "Text äöü" }]);
    expect(await c.zuSeiten(path.join(o, "a.zip"))).toEqual([]);
  });
  it("XML-Entitäten", () => expect(xmlEntschluesseln("&lt;a&gt; &amp; &#228;&#x00FC;")).toBe("<a> & äü"));
});

describe("TC-U43 HTML aus Stud.IP zu Text", () => {
  it("Absätze, Listen, Entitäten, Skripte", () => {
    expect(htmlZuText("<p>Hallo&nbsp;Welt</p><ul><li>eins</li><li>zwei</li></ul><script>alert(1)</script>")).toBe("Hallo Welt\n\n• eins\n• zwei");
  });
  it("leer", () => expect(htmlZuText(null)).toBe(""));
});

describe("TC-U44 Begrenzer (NFR-08)", () => {
  it("höchstens 4 Aufgaben gleichzeitig", async () => {
    const b = new Begrenzer(4);
    let laufend = 0;
    let hoechstens = 0;
    await Promise.all(
      Array.from({ length: 20 }, () =>
        b.ausfuehren(async () => {
          laufend += 1;
          hoechstens = Math.max(hoechstens, laufend);
          await new Promise((r) => setTimeout(r, 5));
          laufend -= 1;
        }),
      ),
    );
    expect(hoechstens).toBe(4);
  });
});
