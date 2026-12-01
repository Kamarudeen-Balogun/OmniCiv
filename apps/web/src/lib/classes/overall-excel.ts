/**
 * Overall-best board → a real .xlsx, built by hand — no new dependency.
 *
 * Why hand-built: the app has no spreadsheet-writing library in
 * package.json (the only .xlsx path is the analysis export, which proxies
 * to the Python engine's /export/xlsx/{module} — that re-runs a compute
 * module, which a roster table is not). A minimal .xlsx is a zip of small
 * XML parts; Node's built-in zlib deflates, and the CRC32 below is the
 * only other thing the format needs. The import side already hand-parses
 * the same format (lib/import/spreadsheet.ts reads local zip headers), so
 * this is the established pattern in this codebase, not a new one.
 *
 * Two sheets: "Overall" (one row per ranked student) and "Per course"
 * (one row per student × course, with the best score, best trial, trials
 * used and lessons done). Strings are inline (no sharedStrings part),
 * numbers are numeric cells. Any spreadsheet app (Excel, Sheets,
 * LibreOffice) opens it.
 *
 * Pure + server-only (node:zlib): the API route calls it, the smoke test
 * unzips it and checks the sheet XML.
 */

import { deflateRawSync } from "node:zlib";
import type { OverallStudentRow } from "./overall";

export type OverallExcelInput = {
  /** Lecturer-facing title, e.g. "Overall best — classes you teach". */
  title: string;
  generatedISO: string;
  ranked: OverallStudentRow[];
};

const CRC_TABLE: Uint32Array = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function colLetter(n: number): string {
  let out = "";
  let i = n;
  while (i > 0) {
    const rem = (i - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    i = Math.floor((i - 1) / 26);
  }
  return out;
}

type Cell = { v: string | number };

function sheetXml(
  name: string,
  headers: string[],
  rows: Cell[][],
  widths: number[],
  title?: string,
): string {
  const cols = widths
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join("");
  const lastCol = colLetter(headers.length);
  const titleRow = title
    ? `<row r="1"><c r="A1" t="inlineStr" s="1"><is><t>${xmlEscape(title)}</t></is></c></row>`
    : "";
  const headerR = title ? 2 : 1;
  const headerRow = `<row r="${headerR}">${headers
    .map(
      (h, i) =>
        `<c r="${colLetter(i + 1)}${headerR}" t="inlineStr" s="1"><is><t>${xmlEscape(h)}</t></is></c>`,
    )
    .join("")}</row>`;
  const bodyRows = rows
    .map((row, ri) => {
      const r = headerR + 1 + ri;
      const cells = row
        .map((cell, ci) => {
          const ref = `${colLetter(ci + 1)}${r}`;
          if (typeof cell.v === "number") {
            return `<c r="${ref}"><v>${cell.v}</v></c>`;
          }
          return `<c r="${ref}" t="inlineStr"><is><t>${xmlEscape(cell.v)}</t></is></c>`;
        })
        .join("");
      return `<row r="${r}">${cells}</row>`;
    })
    .join("");
  const merges = title
    ? `<mergeCells count="1"><mergeCell ref="A1:${lastCol}1"/></mergeCells>`
    : "";
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<cols>${cols}</cols>` +
    `<sheetData>${titleRow}${headerRow}${bodyRows}</sheetData>${merges}</worksheet>`
  );
}

const CONTENT_TYPES =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
  `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
  `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
  `<Default Extension="xml" ContentType="application/xml"/>` +
  `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
  `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
  `<Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
  `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
  `</Types>`;

const RELS =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
  `</Relationships>`;

const WORKBOOK_RELS =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
  `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
  `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
  `<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/>` +
  `<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
  `</Relationships>`;

const STYLES =
  `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
  `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
  `<fonts><font><sz val="11"/><color theme="1"/></font>` +
  `<font><b/><sz val="11"/><color theme="1"/></font></fonts>` +
  `<fills><fill><patternFill patternType="none"/></fill>` +
  `<fill><patternFill patternType="gray125"/></fill></fills>` +
  `<borders><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
  `<cellStyleXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
  `<cellXfs><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/>` +
  `<xf numFmtId="0" fontId="1" fillId="0" borderId="0"/></cellXfs>` +
  `<cellStyles><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>` +
  `</styleSheet>`;

function workbookXml(): string {
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>` +
    `<sheet name="Overall" sheetId="1" r:id="rId1"/>` +
    `<sheet name="Per course" sheetId="2" r:id="rId2"/>` +
    `</sheets></workbook>`
  );
}

function zipFile(parts: { name: string; data: Buffer }[]): Buffer {
  const local: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const part of parts) {
    const compressed = deflateRawSync(part.data);
    const crc = crc32(part.data);
    const nameBuf = Buffer.from(part.name, "utf8");
    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4); // version needed
    localHeader.writeUInt16LE(0x0800, 6); // UTF-8 names
    localHeader.writeUInt16LE(8, 8); // deflate
    localHeader.writeUInt16LE(0, 10); // mod time
    localHeader.writeUInt16LE(0, 12); // mod date
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(part.data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);
    local.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4); // version made by
    centralHeader.writeUInt16LE(20, 6); // version needed
    centralHeader.writeUInt16LE(0x0800, 8); // UTF-8 names
    centralHeader.writeUInt16LE(8, 10); // deflate
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(part.data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30); // extra
    centralHeader.writeUInt16LE(0, 32); // comment
    centralHeader.writeUInt16LE(0, 34); // disk
    centralHeader.writeUInt16LE(0, 36); // internal attrs
    centralHeader.writeUInt32LE(0, 38); // external attrs
    centralHeader.writeUInt32LE(offset, 42);
    central.push(centralHeader, nameBuf);

    offset += localHeader.length + nameBuf.length + compressed.length;
  }
  const centralSize = central.reduce((a, b) => a + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(parts.length, 8);
  eocd.writeUInt16LE(parts.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...local, ...central, eocd]);
}

/** Format a date the way the sheet shows it ("1 Dec 2026"). */
function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Build the overall-best workbook. The title + generated date go in the
 * first row of the Overall sheet so the file stands alone; the Per course
 * sheet carries the detail behind each overall score.
 */
export function buildOverallExcel(input: OverallExcelInput): Buffer {
  const { ranked, title, generatedISO } = input;
  const overallRows: Cell[][] = ranked.map((r) => [
    { v: r.rank },
    { v: r.name },
    { v: r.matricNumber ?? "—" },
    { v: r.classNames.join(", ") || "—" },
    { v: r.overallScore },
    { v: `${r.lessonsDone}/${r.lessonsTotal}` },
    { v: r.firstTryPasses },
    { v: r.totalTrials },
  ]);
  const overallSheet = sheetXml(
    "Overall",
    ["Rank", "Name", "Matric", "Class(es)", "Overall %", "Lessons done", "First-try passes", "Trials used"],
    overallRows,
    [8, 28, 16, 30, 12, 14, 16, 12],
    `${title} — generated ${fmtDate(generatedISO)}`,
  );
  // Every course the student was assigned, attempted or not — an
  // unattempted course reads "No test yet" instead of a score, so the
  // sheet is a complete per-student, per-course record, not just the
  // attempted subset. (The overall score itself never counts it.)
  const perCourseRows: Cell[][] = ranked.flatMap((r) =>
    r.courses.map((c) => [
      { v: r.name },
      { v: r.matricNumber ?? "—" },
      { v: c.className },
      { v: c.title },
      c.bestScorePct != null ? { v: c.bestScorePct } : { v: "No test yet" },
      { v: c.bestAttempt != null ? `Trial ${c.bestAttempt}` : "—" },
      { v: c.attempts },
      { v: `${c.lessonsDone}/${c.lessonsTotal}` },
      { v: c.passed ? "Passed" : "Not passed" },
    ]),
  );
  const perCourseSheet = sheetXml(
    "Per course",
    ["Name", "Matric", "Class", "Course", "Best %", "Best trial", "Trials used", "Lessons done", "Passed"],
    perCourseRows,
    [28, 16, 24, 40, 10, 12, 12, 14, 12],
  );
  return zipFile([
    { name: "[Content_Types].xml", data: Buffer.from(CONTENT_TYPES, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(RELS, "utf8") },
    { name: "xl/workbook.xml", data: Buffer.from(workbookXml(), "utf8") },
    { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(WORKBOOK_RELS, "utf8") },
    { name: "xl/worksheets/sheet1.xml", data: Buffer.from(overallSheet, "utf8") },
    { name: "xl/worksheets/sheet2.xml", data: Buffer.from(perCourseSheet, "utf8") },
    { name: "xl/styles.xml", data: Buffer.from(STYLES, "utf8") },
  ]);
}
