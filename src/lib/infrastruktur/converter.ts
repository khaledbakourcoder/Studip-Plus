/**
 * Umwandlung von Dateien in Text je Seite bzw. Folie (US-07, Adapter für IConverter).
 *
 * PDF liest `unpdf` (pdf.js) seitenweise; PPTX, DOCX und XLSX sind ZIP-Archive mit XML,
 * die `jszip` öffnet. So bleiben Seiten- und Foliengrenzen erhalten (US-07 AK2, ADR-10).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import fs from "node:fs";
import JSZip from "jszip";
import { endung } from "../domaene/modelle";
import type { Seite } from "../domaene/modelle";
import type { IConverter } from "../domaene/schnittstellen";

const ENTITAETEN: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/** Ersetzt XML-Entitäten durch ihre Zeichen. */
export function xmlEntschluesseln(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (_, e: string) => {
    if (e[0] === "#") return String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
    return ENTITAETEN[e.toLowerCase()] ?? "";
  });
}

/** Text aller `<tag>…</tag>` innerhalb eines Absatz-XML, z. B. `a:t` (Folien) oder `w:t` (Word). */
function texteIn(xml: string, tag: string): string {
  const muster = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, "g");
  return Array.from(xml.matchAll(muster), (m) => xmlEntschluesseln(m[1])).join("");
}

/** Absätze eines Office-XML-Dokuments, je Absatz eine Zeile. */
function absaetze(xml: string, absatzTag: string, textTag: string): string[] {
  const muster = new RegExp(`<${absatzTag}(?:\\s[^>]*)?>([\\s\\S]*?)</${absatzTag}>`, "g");
  return Array.from(xml.matchAll(muster), (m) => texteIn(m[1].replace(/<w:tab\/>/g, " "), textTag).trim()).filter(Boolean);
}

function nummerImNamen(name: string): number {
  return Number(/(\d+)\.xml$/.exec(name)?.[1] ?? 0);
}

/** PPTX: eine Seite je Folie, nummeriert wie in der Präsentation (US-07 AK2). */
export async function pptxZuSeiten(inhalt: Uint8Array): Promise<Seite[]> {
  const zip = await JSZip.loadAsync(inhalt);
  const folien = Object.keys(zip.files)
    .filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))
    .sort((a, b) => nummerImNamen(a) - nummerImNamen(b));
  const seiten: Seite[] = [];
  for (const [i, name] of folien.entries()) {
    const xml = await zip.file(name)!.async("string");
    seiten.push({ nummer: i + 1, text: absaetze(xml, "a:p", "a:t").join("\n") });
  }
  return seiten;
}

/** DOCX: der ganze Text ohne Seiten, Absätze durch Leerzeilen getrennt. */
export async function docxZuSeiten(inhalt: Uint8Array): Promise<Seite[]> {
  const zip = await JSZip.loadAsync(inhalt);
  const xml = (await zip.file("word/document.xml")?.async("string")) ?? "";
  return [{ nummer: null, text: absaetze(xml, "w:p", "w:t").join("\n\n") }];
}

/** XLSX: jede Tabelle als Abschnitt mit Überschrift, Zellen einer Zeile durch „|“ getrennt. */
export async function xlsxZuSeiten(inhalt: Uint8Array): Promise<Seite[]> {
  const zip = await JSZip.loadAsync(inhalt);
  const geteilt = (await zip.file("xl/sharedStrings.xml")?.async("string")) ?? "";
  const texte = Array.from(geteilt.matchAll(/<si>([\s\S]*?)<\/si>/g), (m) => texteIn(m[1], "t"));
  const blaetter = Object.keys(zip.files)
    .filter((n) => /^xl\/worksheets\/sheet\d+\.xml$/.test(n))
    .sort((a, b) => nummerImNamen(a) - nummerImNamen(b));
  const teile: string[] = [];
  for (const name of blaetter) {
    const xml = await zip.file(name)!.async("string");
    const zeilen: string[] = [];
    for (const zeile of xml.matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
      const zellen: string[] = [];
      for (const zelle of zeile[1].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
        const wert = /<v>([\s\S]*?)<\/v>/.exec(zelle[2])?.[1];
        if (/\bt="s"/.test(zelle[1]) && wert !== undefined) zellen.push(texte[Number(wert)] ?? "");
        else if (/\bt="inlineStr"/.test(zelle[1])) zellen.push(texteIn(zelle[2], "t"));
        else if (wert !== undefined) zellen.push(xmlEntschluesseln(wert));
      }
      if (zellen.some((z) => z.trim())) zeilen.push(zellen.join(" | "));
    }
    teile.push(`## Tabelle ${nummerImNamen(name)}\n\n${zeilen.join("\n")}`);
  }
  return [{ nummer: null, text: teile.join("\n\n") }];
}

/** PDF: eine Seite je PDF-Seite (US-07 AK2). Gescannte Seiten liefern leeren Text (US-07 AK4). */
export async function pdfZuSeiten(inhalt: Uint8Array): Promise<Seite[]> {
  const { extractText, getDocumentProxy } = await import("unpdf");
  // pdf.js übernimmt den Puffer; eine Kopie schützt den Aufrufer
  const pdf = await getDocumentProxy(new Uint8Array(inhalt));
  const { text } = await extractText(pdf, { mergePages: false });
  return text.map((t, i) => ({ nummer: i + 1, text: t }));
}

/** Adapter für `IConverter`: liest PDF mit `unpdf` und Office-Dateien mit `jszip` seitenweise (ADR-10). */
export class DateiConverter implements IConverter {
  async zuSeiten(pfad: string): Promise<Seite[]> {
    const typ = endung(pfad);
    if (typ === ".txt" || typ === ".csv") return [{ nummer: null, text: fs.readFileSync(pfad, "utf-8") }];
    const inhalt = new Uint8Array(fs.readFileSync(pfad));
    switch (typ) {
      case ".pdf":
        return pdfZuSeiten(inhalt);
      case ".pptx":
        return pptxZuSeiten(inhalt);
      case ".docx":
        return docxZuSeiten(inhalt);
      case ".xlsx":
        return xlsxZuSeiten(inhalt);
      default:
        return [];
    }
  }
}
