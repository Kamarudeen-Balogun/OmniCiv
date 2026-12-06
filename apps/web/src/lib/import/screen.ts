/**
 * Upload screening — the gate every dataset file or paste passes through
 * BEFORE anything is stored.
 *
 * A dataset upload is untrusted input by definition: a file a user picked
 * (or a paste) could be a spreadsheet, or it could be markup, a script, a
 * formula that executes when the grid is opened in Excel, or a dump meant
 * to exhaust storage. So the screener treats the upload as plain text and
 * nothing else:
 *
 * - size caps (1 MB, 5,000 data rows, 50 columns, 200 chars per cell) —
 *   lab data is small; anything bigger is refused, not truncated;
 * - binary content is refused (NUL bytes, control characters other than
 *   tab / CR / LF);
 * - markup and executable content is refused (text starting with `<`,
 *   `<script`, `javascript:`, `<?`, `<%` anywhere);
 * - spreadsheet-formula cells are refused (`=…`, `@…`, `+…`/`-…` that
 *   are not plain numbers) — a formula can execute when the grid is
 *   exported and opened elsewhere, and lab data never legitimately starts
 *   a cell with `=`;
 * - nothing here ever executes, evaluates or imports the content — the
 *   upload is parsed as delimited text only.
 *
 * On pass the screener also mints the stored name: a random object key
 * (`datasets/<uuid>.csv`). The user's filename is never used as a path —
 * no traversal, no executable extension, no overwrite of another file.
 * The name the user sees stays theirs; the stored name is random.
 *
 * Pure, no I/O — the same checks run in the browser preview and
 * authoritatively on the server at save time.
 */

export const UPLOAD_MAX_BYTES = 1_000_000;
/** Matches DATASET_STORED_ROWS_MAX in lib/db/projects.ts — what we accept
 *  is what we store; nothing is silently dropped. */
export const UPLOAD_MAX_ROWS = 500;
export const UPLOAD_MAX_COLUMNS = 50;
export const UPLOAD_MAX_CELL_CHARS = 200;

export type ScreenResult =
  | {
      ok: true;
      /** The upload as received, unchanged when it passes. */
      text: string;
      /** Random stored name, e.g. `datasets/3f9a…-…​.csv`. */
      storedAs: string;
      /** Human-readable screening notes (empty when nothing was notable). */
      notes: string[];
    }
  | { ok: false; error: string };

/** True when a cell would execute as a spreadsheet formula on export. */
export function isFormulaCell(cell: string): boolean {
  const t = cell.trim();
  if (!t) return false;
  // A plain number (including a negative one) is data, never a formula.
  if (/^[+-]?\d+(?:\.\d+)?$/.test(t)) return false;
  if (t.startsWith("=") || t.startsWith("@")) return true;
  // Leading + / - / tab / CR that introduces =, +, -, @ or a letter.
  const m = t.match(/^[+\-\t\r]+([=+@A-Za-z])/);
  return Boolean(m);
}

/** Mint the random stored name for an upload. Never the user's filename. */
export function randomStorageName(): string {
  const id =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `u${Date.now().toString(36)}${Math.floor(Math.random() * 1e9).toString(36)}`;
  return `datasets/${id}.csv`;
}

/** Screen raw upload text. Returns the text unchanged on pass. */
export function screenUploadText(text: string): ScreenResult {
  if (!text || !text.trim()) {
    return { ok: false, error: "The file is empty." };
  }
  if (text.length > UPLOAD_MAX_BYTES) {
    return {
      ok: false,
      error: `File too large — ${(text.length / 1_000_000).toFixed(1)} MB; the limit is 1 MB. Split the data or paste fewer rows.`,
    };
  }
  // Binary / control characters (tab, CR, LF excepted) — not a text table.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(text)) {
    return { ok: false, error: "The file isn't plain text — it contains binary or control characters." };
  }
  const trimmed = text.trimStart();
  if (
    trimmed.startsWith("<") ||
    /<script[\s>]/i.test(text) ||
    /javascript:/i.test(text) ||
    trimmed.startsWith("<?") ||
    trimmed.startsWith("<%")
  ) {
    return {
      ok: false,
      error: "The file looks like markup or code, not a data table — only CSV / TSV text is accepted.",
    };
  }

  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length - 1 > UPLOAD_MAX_ROWS) {
    return {
      ok: false,
      error: `Too many rows — ${lines.length - 1} data rows; the limit is ${UPLOAD_MAX_ROWS}. Split the file.`,
    };
  }
  const delim = lines[0].includes("\t") ? "\t" : lines[0].includes(",") ? "," : lines[0].includes(";") ? ";" : ",";
  const columns = lines[0].split(delim).map((c) => c.trim()).filter(Boolean);
  if (columns.length > UPLOAD_MAX_COLUMNS) {
    return { ok: false, error: `Too many columns — ${columns.length}; the limit is ${UPLOAD_MAX_COLUMNS}.` };
  }
  for (let r = 0; r < lines.length; r++) {
    const cells = lines[r].split(delim);
    for (let c = 0; c < cells.length; c++) {
      const cell = cells[c].trim();
      if (cell.length > UPLOAD_MAX_CELL_CHARS) {
        return {
          ok: false,
          error: `Row ${r + 1}, column ${c + 1} is ${cell.length} characters — the limit is ${UPLOAD_MAX_CELL_CHARS} per cell.`,
        };
      }
      if (r > 0 && isFormulaCell(cell)) {
        return {
          ok: false,
          error: `Row ${r + 1}, column ${c + 1} starts with “${cell.slice(0, 12)}” — cells that look like spreadsheet formulas are refused.`,
        };
      }
    }
  }

  return { ok: true, text, storedAs: randomStorageName(), notes: [] };
}
