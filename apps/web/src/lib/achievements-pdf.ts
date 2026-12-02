/**
 * Achievements PDF — one page for a CV (shutdown re-run improvement,
 * Fatima): the learner's track certificates, earlier course certificates
 * and best track-exam scores, in one downloadable page.
 *
 * Built with pdfme like the branded report PDF (components/compute/
 * branded-pdf.ts), but deliberately small and self-contained: one A4
 * page, text + tables, no figures. Accomplishment-only wording — the
 * "not accredited" disclaimer is printed on the page itself, matching
 * the certificates hub. Overflow: the page holds a realistic number of
 * rows; if a learner somehow has more than fit, the tables are capped
 * and the footer says how many were left out rather than overflowing
 * the page.
 */
import { generate } from "@pdfme/generator";
import { table, text } from "@pdfme/schemas";
import type { Schema, Template } from "@pdfme/common";

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 15;
const MARGIN_TOP = 14;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const INK = "#0f172a";
const MUTED = "#475569";
const FAINT = "#94a3b8";
const ACCENT = "#0f766e";
const BORDER = "#e2e8f0";
const ZEBRA = "#f8fafc";
const WHITE = "#ffffff";

export type AchievementRow = { title: string; detail: string; date: string };
export type BestScoreRow = { track: string; best: string; attemptsLeft: number };

export type AchievementsData = {
  trackCerts: AchievementRow[];
  courseCerts: AchievementRow[];
  bestScores: BestScoreRow[];
};

type AnySchema = Record<string, unknown>;

function estimateTextHeight(text: string, fontSize: number, widthMm: number, lineHeight: number): number {
  const charW = fontSize * 0.52 * 0.3528;
  const perLine = Math.max(8, Math.floor(widthMm / charW));
  let lines = 0;
  for (const para of text.split("\n")) {
    lines += Math.max(1, Math.ceil(para.length / perLine));
  }
  return lines * fontSize * lineHeight * 0.3528;
}

/** One A4 page under construction: schemas in flow order + their values. */
class Page {
  schemas: AnySchema[] = [];
  input: Record<string, string | string[][]> = {};
  private y = MARGIN_TOP;
  private count = 0;

  addText(text: string, opts: { fontSize: number; lineHeight?: number; color?: string }): void {
    if (text === "") return;
    this.count += 1;
    const lineHeight = opts.lineHeight ?? 1.45;
    const height = Math.max(
      opts.fontSize * lineHeight * 0.3528 + 1,
      estimateTextHeight(text, opts.fontSize, CONTENT_W, lineHeight) + 1,
    );
    this.schemas.push({
      name: `t${this.count}`,
      type: "text",
      position: { x: MARGIN_X, y: this.y },
      width: CONTENT_W,
      height,
      fontSize: opts.fontSize,
      lineHeight,
      alignment: "left",
      verticalAlignment: "top",
      characterSpacing: 0,
      fontColor: opts.color ?? INK,
      backgroundColor: "",
    });
    this.input[`t${this.count}`] = text;
    this.y += height + 2;
  }

  addHeading(text: string): void {
    this.y += 3;
    this.addText(text, { fontSize: 12, lineHeight: 1.3, color: ACCENT });
  }

  addTable(head: string[], widths: number[], rows: string[][]): void {
    this.count += 1;
    const fontSize = 9.5;
    const headH = 8;
    const rowH = fontSize * 1.35 * 0.3528 + 3.5;
    const height = headH + Math.max(1, rows.length) * rowH + 2;
    const cell = (fontColor: string, backgroundColor: string): Record<string, unknown> => ({
      alignment: "left",
      verticalAlignment: "middle",
      fontSize,
      lineHeight: 1.35,
      characterSpacing: 0,
      fontColor,
      backgroundColor,
      borderColor: BORDER,
      borderWidth: { top: 0.25, right: 0.25, bottom: 0.25, left: 0.25 },
      padding: { top: 1.5, right: 2, bottom: 1.5, left: 2 },
    });
    this.schemas.push({
      name: `t${this.count}`,
      type: "table",
      position: { x: MARGIN_X, y: this.y },
      width: CONTENT_W,
      height,
      showHead: true,
      head,
      headWidthPercentages: widths,
      repeatHead: true,
      tableStyles: { borderColor: BORDER, borderWidth: 0.25 },
      headStyles: cell(WHITE, ACCENT),
      bodyStyles: { ...cell(INK, WHITE), alternateBackgroundColor: ZEBRA },
      columnStyles: { alignment: {} },
    });
    this.input[`t${this.count}`] = rows;
    this.y += height + 3;
  }

  /** Remaining vertical room before the footer zone. */
  get remaining(): number {
    return PAGE_H - 16 - this.y;
  }
}

/** Rows that fit in the room left on the one page (row ≈ 8 mm). */
function fitRows<T>(rows: T[], page: Page): { shown: T[]; omitted: number } {
  const rowH = 8;
  const n = Math.max(0, Math.floor(page.remaining / rowH));
  return { shown: rows.slice(0, n), omitted: Math.max(0, rows.length - n) };
}

export async function buildAchievementsPdf(data: AchievementsData): Promise<Uint8Array> {
  const page = new Page();
  const today = new Date().toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });
  page.addText("My achievements — OmniCiv", { fontSize: 20, lineHeight: 1.25, color: ACCENT });
  page.addText(`Generated ${today} · Verified engineering learning on OmniCiv`, {
    fontSize: 10,
    color: MUTED,
  });

  let omittedTotal = 0;
  if (data.trackCerts.length > 0) {
    page.addHeading("Track certificates");
    const { shown, omitted } = fitRows(data.trackCerts, page);
    omittedTotal += omitted;
    page.addTable(
      ["Track", "Exam", "Issued"],
      [52, 18, 30],
      shown.map((c) => [c.title, c.detail, c.date]),
    );
  }
  if (data.courseCerts.length > 0) {
    page.addHeading("Earlier course certificates");
    const { shown, omitted } = fitRows(data.courseCerts, page);
    omittedTotal += omitted;
    page.addTable(
      ["Course", "Evidence", "Issued"],
      [40, 30, 30],
      shown.map((c) => [c.title, c.detail, c.date]),
    );
  }
  if (data.bestScores.length > 0) {
    page.addHeading("Best track-exam scores");
    const { shown, omitted } = fitRows(data.bestScores, page);
    omittedTotal += omitted;
    page.addTable(
      ["Track", "Best score", "Attempts left"],
      [52, 18, 30],
      shown.map((s) => [s.track, s.best, String(s.attemptsLeft)]),
    );
  }
  if (data.trackCerts.length === 0 && data.courseCerts.length === 0 && data.bestScores.length === 0) {
    page.addText("No certificates earned yet — complete a track to earn one.", {
      fontSize: 10,
      color: MUTED,
    });
  }
  if (omittedTotal > 0) {
    page.addText(`${omittedTotal} more ${omittedTotal === 1 ? "row" : "rows"} on the certificates page — this one-page summary shows the first ones.`, {
      fontSize: 9,
      color: MUTED,
    });
  }
  page.addText(
    "Accomplishment only: a certificate records work done on OmniCiv. It is not an accredited qualification.",
    { fontSize: 9, color: FAINT },
  );

  const template: Template = {
    basePdf: { width: PAGE_W, height: PAGE_H, padding: [0, 0, 0, 0] },
    // Same cast as branded-pdf.ts: the schemas are built as plain
    // objects and pdfme accepts them at runtime.
    schemas: [page.schemas] as unknown as Schema[][],
  };
  return generate({
    template,
    inputs: [page.input],
    plugins: { text, table },
  });
}
