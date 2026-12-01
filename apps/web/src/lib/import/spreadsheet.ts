/**
 * Dependency-free spreadsheet reader → a plain string grid (`string[][]`).
 *
 * Why no library: the popular `xlsx` (SheetJS) npm build is stale and carries
 * known prototype-pollution / ReDoS advisories; `exceljs` is heavy. Lab import
 * data is small and tabular, so we parse in the browser with primitives that
 * already exist there:
 *   • CSV / TSV / semicolon-delimited text  → a small RFC-4180 state machine.
 *   • .xlsx  → it's a ZIP of XML. We read the ZIP central directory by hand,
 *     inflate the entries we need with the native `DecompressionStream`
 *     ("deflate-raw", which is exactly how XLSX stores its parts), and pull the
 *     cell values out with `DOMParser`.
 *
 * The output is intentionally dumb — a rectangular grid of trimmed strings.
 * All meaning (which column is which) is decided later by the resolver, so this
 * file has no knowledge of triaxial/atterberg/etc. It only turns a file into a
 * grid, or throws a human-readable error.
 *
 * Size caps (DoS guard — the file comes from the user, and a hostile or
 * accidental giant/zip-bomb file must not hang the tab): 5 MB on the file
 * itself, 10 MB on any single inflated .xlsx entry (a zip bomb expands to
 * far more than its compressed size), 500 ZIP entries, and 20,000 rows ×
 * 100 columns on the grid. Lab import data is small and tabular, so real
 * files never come near these.
 */

/** Largest file accepted — 5 MB of CSV/xlsx is already tens of thousands of rows. */
const MAX_FILE_BYTES = 5 * 1024 * 1024;
/** Largest grid the resolver ever sees. */
const MAX_GRID_ROWS = 20_000;
const MAX_GRID_COLS = 100;
/** Largest single inflated .xlsx entry (zip-bomb guard). */
const MAX_INFLATED_BYTES = 10 * 1024 * 1024;
/** Largest ZIP central directory. */
const MAX_ZIP_ENTRIES = 500;

export type Grid = string[][];

export type ParsedSheet = {
  grid: Grid;
  /** How the file was read, for the UI to show ("CSV", "Excel (.xlsx)"…). */
  kind: "csv" | "tsv" | "xlsx";
  /** Sheet name for xlsx (first sheet), else the file name. */
  sourceName: string;
};

/** Public entry point. Detects the format from extension + content. */
export async function parseSpreadsheet(file: File): Promise<ParsedSheet> {
  const name = file.name || "upload";
  if (file.size > MAX_FILE_BYTES) {
    throw new Error("That file is too large — keep imports under 5 MB.");
  }
  const lower = name.toLowerCase();

  if (lower.endsWith(".xlsx")) {
    const { grid, sheetName } = await parseXlsx(file);
    return { grid, kind: "xlsx", sourceName: sheetName || name };
  }
  if (lower.endsWith(".xls")) {
    throw new Error(
      "The old binary .xls format isn't supported — re-save as .xlsx or export to .csv and try again.",
    );
  }

  // Everything else is treated as delimited text (.csv, .tsv, .txt, or no ext).
  const text = await file.text();
  const delimiter = sniffDelimiter(text);
  const grid = parseDelimited(text, delimiter);
  return { grid, kind: delimiter === "\t" ? "tsv" : "csv", sourceName: name };
}

/* ------------------------------------------------------------------ */
/* Delimited text (CSV / TSV / semicolon)                              */
/* ------------------------------------------------------------------ */

/** Pick the delimiter that appears most on the first non-empty line. */
function sniffDelimiter(text: string): "," | "\t" | ";" {
  const firstLine = text.split(/\r\n|\r|\n/).find((l) => l.trim().length > 0) ?? "";
  const counts: Record<string, number> = {
    ",": (firstLine.match(/,/g) ?? []).length,
    "\t": (firstLine.match(/\t/g) ?? []).length,
    ";": (firstLine.match(/;/g) ?? []).length,
  };
  let best: "," | "\t" | ";" = ",";
  let bestN = -1;
  for (const d of [",", "\t", ";"] as const) {
    if (counts[d] > bestN) {
      bestN = counts[d];
      best = d;
    }
  }
  return best;
}

/**
 * A minimal RFC-4180 parser: handles quoted fields, escaped `""` quotes, and
 * newlines inside quotes. Trailing all-empty rows are dropped.
 */
function parseDelimited(text: string, delimiter: string): Grid {
  const rows: Grid = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;
  const n = text.length;

  const pushField = () => {
    row.push(field.trim());
    field = "";
    if (row.length > MAX_GRID_COLS) {
      throw new Error(`Too many columns — imports are limited to ${MAX_GRID_COLS} columns.`);
    }
  };
  const pushRow = () => {
    pushField();
    rows.push(row);
    row = [];
    if (rows.length > MAX_GRID_ROWS) {
      throw new Error(`Too many rows — imports are limited to ${MAX_GRID_ROWS.toLocaleString()} rows.`);
    }
  };

  while (i < n) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += ch;
      i++;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (ch === delimiter) {
      pushField();
      i++;
      continue;
    }
    if (ch === "\n") {
      pushRow();
      i++;
      continue;
    }
    if (ch === "\r") {
      // Handle CRLF and lone CR as one line break.
      pushRow();
      if (text[i + 1] === "\n") i++;
      i++;
      continue;
    }
    field += ch;
    i++;
  }
  // Flush the last field/row if the file didn't end with a newline.
  if (field.length > 0 || row.length > 0) pushRow();

  return dropTrailingEmptyRows(rows);
}

function dropTrailingEmptyRows(rows: Grid): Grid {
  let end = rows.length;
  while (end > 0 && rows[end - 1].every((c) => c === "")) end--;
  return rows.slice(0, end);
}

/* ------------------------------------------------------------------ */
/* XLSX  (ZIP → deflate-raw → XML)                                     */
/* ------------------------------------------------------------------ */

async function parseXlsx(file: File): Promise<{ grid: Grid; sheetName: string }> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const entries = readZipCentralDirectory(buf);

  const findEntry = (re: RegExp) =>
    entries.find((e) => re.test(e.name)) ?? null;

  // First worksheet part — sheet1.xml in the common case.
  const sheetEntry =
    entries
      .filter((e) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(e.name))
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }))[0] ??
    findEntry(/^xl\/worksheets\/.+\.xml$/i);

  if (!sheetEntry) {
    throw new Error("Couldn't find a worksheet inside the .xlsx file — is it a valid Excel workbook?");
  }

  const sharedEntry = findEntry(/^xl\/sharedStrings\.xml$/i);
  const sharedStrings = sharedEntry
    ? parseSharedStrings(await inflateEntry(buf, sharedEntry))
    : [];

  const sheetXml = await inflateEntry(buf, sheetEntry);
  const grid = parseWorksheet(sheetXml, sharedStrings);

  // Try to recover the human sheet name from workbook.xml (best-effort).
  let sheetName = "Sheet1";
  const wbEntry = findEntry(/^xl\/workbook\.xml$/i);
  if (wbEntry) {
    try {
      const wbXml = decodeUtf8(await inflateEntry(buf, wbEntry));
      const m = wbXml.match(/<sheet[^>]*\bname="([^"]*)"/i);
      if (m) sheetName = decodeXmlEntities(m[1]);
    } catch {
      /* non-fatal: fall back to Sheet1 */
    }
  }

  return { grid: dropTrailingEmptyRows(grid), sheetName };
}

type ZipEntry = {
  name: string;
  method: number; // 0 = stored, 8 = deflate
  compSize: number;
  localHeaderOffset: number;
};

/** Locate the End-Of-Central-Directory record and walk its entries. */
function readZipCentralDirectory(buf: Uint8Array): ZipEntry[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const EOCD_SIG = 0x06054b50;
  const CDH_SIG = 0x02014b50;

  // EOCD is at the very end (+ up to 65535 bytes of comment). Scan backwards.
  let eocd = -1;
  const minPos = Math.max(0, buf.length - (22 + 65535));
  for (let p = buf.length - 22; p >= minPos; p--) {
    if (dv.getUint32(p, true) === EOCD_SIG) {
      eocd = p;
      break;
    }
  }
  if (eocd < 0) throw new Error("Not a valid .xlsx file (no ZIP directory found).");

  const entryCount = dv.getUint16(eocd + 10, true);
  if (entryCount > MAX_ZIP_ENTRIES) {
    throw new Error("That .xlsx file has too many entries to open safely.");
  }
  let p = dv.getUint32(eocd + 16, true); // central directory offset

  const entries: ZipEntry[] = [];
  for (let i = 0; i < entryCount && p + 46 <= buf.length; i++) {
    if (dv.getUint32(p, true) !== CDH_SIG) break;
    const method = dv.getUint16(p + 10, true);
    const compSize = dv.getUint32(p + 20, true);
    const nameLen = dv.getUint16(p + 28, true);
    const extraLen = dv.getUint16(p + 30, true);
    const commentLen = dv.getUint16(p + 32, true);
    const localHeaderOffset = dv.getUint32(p + 42, true);
    const name = decodeUtf8(buf.subarray(p + 46, p + 46 + nameLen));
    entries.push({ name, method, compSize, localHeaderOffset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

/** Read one entry's bytes from its local header offset and inflate if needed. */
async function inflateEntry(buf: Uint8Array, entry: ZipEntry): Promise<Uint8Array> {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const LFH_SIG = 0x04034b50;
  const lo = entry.localHeaderOffset;
  if (lo < 0 || lo + 30 > buf.length || dv.getUint32(lo, true) !== LFH_SIG) {
    throw new Error("Corrupt .xlsx (bad local file header).");
  }
  const nameLen = dv.getUint16(lo + 26, true);
  const extraLen = dv.getUint16(lo + 28, true);
  const dataStart = lo + 30 + nameLen + extraLen;
  const data = buf.subarray(dataStart, dataStart + entry.compSize);

  if (entry.method === 0) return data; // stored
  if (entry.method === 8) return inflateRaw(data); // deflate
  throw new Error(`Unsupported compression in .xlsx (method ${entry.method}).`);
}

/** Native raw-DEFLATE inflate via DecompressionStream, with a byte budget:
 *  a zip bomb's entry inflates to far more than its compressed size, so the
 *  stream is read chunk by chunk and aborted past the cap instead of being
 *  collected blindly into one ArrayBuffer. */
async function inflateRaw(bytes: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === "undefined") {
    throw new Error(
      "This browser can't decompress .xlsx here — please export the sheet to .csv and import that instead.",
    );
  }
  const ds = new DecompressionStream("deflate-raw");
  const writer = ds.writable.getWriter();
  // Copy into a fresh ArrayBuffer so we hand the stream a clean, standalone view.
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  // The write/close promises must be caught: cancelling the reader below
  // errors the writable side too, and an uncaught rejection there would
  // surface as a crash after the caller already got its error.
  const writing = writer.write(copy).then(() => writer.close()).catch(() => undefined);
  const reader = ds.readable.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      total += value.byteLength;
      if (total > MAX_INFLATED_BYTES) {
        await reader.cancel().catch(() => undefined);
        await writing;
        throw new Error("That .xlsx file expands too large — keep imports under 5 MB.");
      }
      chunks.push(value);
    }
  }
  await writing;
  const out = new Uint8Array(total);
  let off = 0;
  for (const c of chunks) {
    out.set(c, off);
    off += c.byteLength;
  }
  return out;
}

function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder("utf-8").decode(bytes);
}

/** sharedStrings.xml → array of plain strings (rich-text runs concatenated). */
function parseSharedStrings(bytes: Uint8Array): string[] {
  const xml = decodeUtf8(bytes);
  const doc = new DOMParser().parseFromString(xml, "application/xml");
  const out: string[] = [];
  const items = doc.getElementsByTagName("si");
  for (let i = 0; i < items.length; i++) {
    const ts = items[i].getElementsByTagName("t");
    let s = "";
    for (let j = 0; j < ts.length; j++) s += ts[j].textContent ?? "";
    out.push(s);
  }
  return out;
}

/** Worksheet XML → grid, resolving shared-string and inline-string cells. */
function parseWorksheet(bytes: Uint8Array, shared: string[]): Grid {
  const xml = decodeUtf8(bytes);
  const doc = new DOMParser().parseFromString(xml, "application/xml");

  const rowsEl = doc.getElementsByTagName("row");
  const grid: Grid = [];
  let maxCols = 0;

  for (let r = 0; r < rowsEl.length; r++) {
    const rowEl = rowsEl[r];
    const rowIndex = parseInt(rowEl.getAttribute("r") ?? `${r + 1}`, 10) - 1;
    // A crafted sheet can claim row r="999999999" — without this, the
    // dense-normalize loop below would iterate a billion empty rows.
    if (!Number.isFinite(rowIndex) || rowIndex < 0 || rowIndex >= MAX_GRID_ROWS) {
      throw new Error(`Too many rows — imports are limited to ${MAX_GRID_ROWS.toLocaleString()} rows.`);
    }
    const cells = rowEl.getElementsByTagName("c");
    const rowArr: string[] = [];

    for (let c = 0; c < cells.length; c++) {
      const cell = cells[c];
      const ref = cell.getAttribute("r") ?? "";
      const col = ref ? colToIndex(ref) : c;
      if (col < 0 || col >= MAX_GRID_COLS) {
        throw new Error(`Too many columns — imports are limited to ${MAX_GRID_COLS} columns.`);
      }
      const type = cell.getAttribute("t"); // s, inlineStr, str, b, or null (number)

      let value = "";
      if (type === "inlineStr") {
        const ts = cell.getElementsByTagName("t");
        for (let j = 0; j < ts.length; j++) value += ts[j].textContent ?? "";
      } else {
        const vEl = cell.getElementsByTagName("v")[0];
        const raw = vEl?.textContent ?? "";
        if (type === "s") {
          const idx = parseInt(raw, 10);
          value = Number.isFinite(idx) ? shared[idx] ?? "" : "";
        } else if (type === "b") {
          value = raw === "1" ? "TRUE" : "FALSE";
        } else {
          value = raw;
        }
      }
      rowArr[col] = decodeXmlEntities(value).trim();
    }

    // Fill holes so the row is dense up to its widest cell.
    for (let k = 0; k < rowArr.length; k++) if (rowArr[k] === undefined) rowArr[k] = "";
    maxCols = Math.max(maxCols, rowArr.length);
    grid[rowIndex] = rowArr;
  }

  // Normalize: dense rows, uniform width, no undefined holes.
  const dense: Grid = [];
  for (let i = 0; i < grid.length; i++) {
    const src = grid[i] ?? [];
    const out: string[] = [];
    for (let j = 0; j < maxCols; j++) out.push(src[j] ?? "");
    dense.push(out);
  }
  return dense;
}

/** "AB12" → 27 (zero-based column index). */
function colToIndex(ref: string): number {
  const letters = ref.replace(/[0-9]+$/, "").toUpperCase();
  let n = 0;
  for (let i = 0; i < letters.length; i++) {
    n = n * 26 + (letters.charCodeAt(i) - 64);
  }
  return n - 1;
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, "&");
}
