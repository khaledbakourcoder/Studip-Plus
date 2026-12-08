/**
 * Erzeugt kleine, echte PDF- und PPTX-Dateien für Demo und Tests (ohne Netz, ohne echte Inhalte).
 *
 * Autor: Khaled Bakour (mit KI-Unterstützung, siehe ki-nutzung.md)
 * Erstellt: 30.11.2026
 */

import JSZip from "jszip";

/** Text für einen PDF-String in WinAnsi-Kodierung (Helvetica), Sonderzeichen maskiert. */
function pdfText(zeile: string): Buffer {
  const ersatz: Record<string, number> = { "–": 0x96, "—": 0x97, "„": 0x84, "“": 0x93, "”": 0x94, "…": 0x85, "€": 0x80, "→": 0x3e, "·": 0xb7 };
  const bytes: number[] = [];
  for (const zeichen of zeile) {
    const code = zeichen.codePointAt(0)!;
    const b = ersatz[zeichen] ?? (code < 256 ? code : 0x3f);
    if (b === 0x5c || b === 0x28 || b === 0x29) bytes.push(0x5c); // \ ( ) maskieren
    bytes.push(b);
  }
  return Buffer.from(bytes);
}

/**
 * Baut ein PDF mit einer Seite je Eintrag, jede Seite mit den angegebenen Zeilen.
 * Eine leere Zeilenliste ergibt eine Seite ohne Text, wie bei einem Scan.
 */
export function pdfAusSeiten(seiten: string[][]): Uint8Array {
  const objekte: Buffer[] = [];
  const seitenIds: number[] = [];
  const ersteSeite = 4;
  seiten.forEach((zeilen, i) => {
    const seiteId = ersteSeite + 2 * i;
    seitenIds.push(seiteId);
    const strom = Buffer.concat([
      Buffer.from("BT /F1 12 Tf 50 780 Td 16 TL "),
      ...zeilen.map((z) => Buffer.concat([Buffer.from("("), pdfText(z), Buffer.from(") Tj T* ")])),
      Buffer.from("ET"),
    ]);
    objekte.push(
      Buffer.from(
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${seiteId + 1} 0 R >>`,
      ),
    );
    objekte.push(Buffer.concat([Buffer.from(`<< /Length ${strom.length} >>\nstream\n`), strom, Buffer.from("\nendstream")]));
  });
  const alle = [
    Buffer.from("<< /Type /Catalog /Pages 2 0 R >>"),
    Buffer.from(`<< /Type /Pages /Kids [${seitenIds.map((s) => `${s} 0 R`).join(" ")}] /Count ${seitenIds.length} >>`),
    Buffer.from("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"),
    ...objekte,
  ];
  const teile: Buffer[] = [Buffer.from("%PDF-1.4\n")];
  let laenge = teile[0].length;
  const positionen: number[] = [];
  alle.forEach((objekt, i) => {
    positionen.push(laenge);
    const teil = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), objekt, Buffer.from("\nendobj\n")]);
    teile.push(teil);
    laenge += teil.length;
  });
  const xref = [`xref\n0 ${alle.length + 1}\n0000000000 65535 f \n`, ...positionen.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`)].join("");
  teile.push(Buffer.from(`${xref}trailer\n<< /Size ${alle.length + 1} /Root 1 0 R >>\nstartxref\n${laenge}\n%%EOF\n`));
  return new Uint8Array(Buffer.concat(teile));
}

function xml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const NS_A = "http://schemas.openxmlformats.org/drawingml/2006/main";
const NS_P = "http://schemas.openxmlformats.org/presentationml/2006/main";
const NS_R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const KOPF = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

function textkoerper(absaetze: string[]): string {
  return `<p:txBody><a:bodyPr/><a:lstStyle/>${absaetze.map((t) => `<a:p><a:r><a:rPr lang="de-DE"/><a:t>${xml(t)}</a:t></a:r></a:p>`).join("")}</p:txBody>`;
}

function form(id: number, name: string, y: number, hoehe: number, absaetze: string[]): string {
  return (
    `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="${name}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>` +
    `<p:spPr><a:xfrm><a:off x="457200" y="${y}"/><a:ext cx="8229600" cy="${hoehe}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>` +
    `${textkoerper(absaetze)}</p:sp>`
  );
}

const LEERER_BAUM =
  '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';

/** Baut eine kleine, gültige PPTX-Datei mit Titel und Aufzählungspunkten je Folie. */
export async function pptxAusFolien(folien: { titel: string; punkte: string[] }[]): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "[Content_Types].xml",
    `${KOPF}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' +
      '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
      '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>' +
      '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
      folien
        .map((_, i) => `<Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`)
        .join("") +
      "</Types>",
  );
  zip.file(
    "_rels/.rels",
    `${KOPF}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="ppt/presentation.xml"/></Relationships>`,
  );
  zip.file(
    "ppt/presentation.xml",
    `${KOPF}<p:presentation xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}">` +
      '<p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>' +
      `<p:sldIdLst>${folien.map((_, i) => `<p:sldId id="${256 + i}" r:id="rId${i + 3}"/>`).join("")}</p:sldIdLst>` +
      '<p:sldSz cx="9144000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>',
  );
  zip.file(
    "ppt/_rels/presentation.xml.rels",
    `${KOPF}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="${REL}/slideMaster" Target="slideMasters/slideMaster1.xml"/>` +
      `<Relationship Id="rId2" Type="${REL}/theme" Target="theme/theme1.xml"/>` +
      folien.map((_, i) => `<Relationship Id="rId${i + 3}" Type="${REL}/slide" Target="slides/slide${i + 1}.xml"/>`).join("") +
      "</Relationships>",
  );
  zip.file(
    "ppt/slideMasters/slideMaster1.xml",
    `${KOPF}<p:sldMaster xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}"><p:cSld><p:spTree>${LEERER_BAUM}</p:spTree></p:cSld>` +
      '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
      '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>',
  );
  zip.file(
    "ppt/slideMasters/_rels/slideMaster1.xml.rels",
    `${KOPF}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="${REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>` +
      `<Relationship Id="rId2" Type="${REL}/theme" Target="../theme/theme1.xml"/></Relationships>`,
  );
  zip.file(
    "ppt/slideLayouts/slideLayout1.xml",
    `${KOPF}<p:sldLayout xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}" type="blank"><p:cSld name="Leer"><p:spTree>${LEERER_BAUM}</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>`,
  );
  zip.file(
    "ppt/slideLayouts/_rels/slideLayout1.xml.rels",
    `${KOPF}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slideMaster" Target="../slideMasters/slideMaster1.xml"/></Relationships>`,
  );
  const farbe = (name: string, wert: string) => `<a:${name}><a:srgbClr val="${wert}"/></a:${name}>`;
  zip.file(
    "ppt/theme/theme1.xml",
    `${KOPF}<a:theme xmlns:a="${NS_A}" name="Demo"><a:themeElements><a:clrScheme name="Demo">` +
      '<a:dk1><a:sysClr val="windowText" lastClr="000000"/></a:dk1><a:lt1><a:sysClr val="window" lastClr="FFFFFF"/></a:lt1>' +
      farbe("dk2", "1F2937") + farbe("lt2", "E5E7EB") + farbe("accent1", "2E3FD9") + farbe("accent2", "C2410C") +
      farbe("accent3", "15803D") + farbe("accent4", "7C3AED") + farbe("accent5", "0E7490") + farbe("accent6", "B45309") +
      farbe("hlink", "2E3FD9") + farbe("folHlink", "5B21B6") +
      '</a:clrScheme><a:fontScheme name="Demo"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont>' +
      '<a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>' +
      '<a:fmtScheme name="Demo"><a:fillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:fillStyleLst>' +
      '<a:lnStyleLst><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln><a:ln w="9525"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln></a:lnStyleLst>' +
      '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
      '<a:bgFillStyleLst><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:bgFillStyleLst>' +
      "</a:fmtScheme></a:themeElements></a:theme>",
  );
  folien.forEach((folie, i) => {
    zip.file(
      `ppt/slides/slide${i + 1}.xml`,
      `${KOPF}<p:sld xmlns:a="${NS_A}" xmlns:r="${NS_R}" xmlns:p="${NS_P}"><p:cSld><p:spTree>${LEERER_BAUM}` +
        form(2, "Titel", 457200, 914400, [folie.titel]) +
        form(3, "Inhalt", 1600200, 4525963, folie.punkte) +
        "</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>",
    );
    zip.file(
      `ppt/slides/_rels/slide${i + 1}.xml.rels`,
      `${KOPF}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${REL}/slideLayout" Target="../slideLayouts/slideLayout1.xml"/></Relationships>`,
    );
  });
  return zip.generateAsync({ type: "uint8array" });
}
