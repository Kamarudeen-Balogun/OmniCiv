/**
 * Class report → PDF, built with pdfme (already a dependency — the
 * project reports use it in components/compute/branded-pdf.ts).
 *
 * Why a standalone builder: the project report PDF is built from
 * ReportDocSection shapes — saved analyses (or a bill). A class report's
 * sections are roster rows, and forcing class data into analysis sections
 * would be the wrong shape. This builder uses the same pdfme plugins
 * (text + table) and the same A4 geometry, with its own small page
 * builder, so the class report reads like the project reports without
 * sharing their section types. pdfme's generate() reflows tables that
 * overflow a page (headers repeat), so long rosters flow across pages.
 *
 * Pure construction + one generate() call. The caller
 * (ClassReportExport) owns the dynamic import and the download.
 */

import { generate } from "@pdfme/generator";
import { table, text } from "@pdfme/schemas";
import type { Schema, Template } from "@pdfme/common";
import type { ClassReportData } from "@/lib/db/classes";
import { isOverdueAtEndOfDay } from "@/lib/dates";

const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 15;
const MARGIN_TOP = 14;
const MARGIN_BOTTOM = 16;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_Y = 286;

const INK = "#0f172a";
const MUTED = "#475569";
const FAINT = "#94a3b8";
const ZEBRA = "#f8fafc";
const BORDER = "#e2e8f0";
const WHITE = "#ffffff";
const ACCENT = "#0f766e";

function fmtDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function fmtDue(dueAt: string | null): string {
  if (!dueAt) return "No due date";
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return "No due date";
  // A report is a snapshot: mark a passed due date as overdue, the way
  // the class page does, so the printed date never reads as still open.
  return isOverdueAtEndOfDay(dueAt) ? `${fmtDate(dueAt)} (overdue)` : fmtDate(dueAt);
}

function estimateTextHeight(textValue: string, fontSize: number, widthMm: number, lineHeight: number): number {
  const charW = fontSize * 0.52 * 0.3528;
  const perLine = Math.max(8, Math.floor(widthMm / charW));
  let lines = 0;
  for (const para of textValue.split("\n")) {
    lines += Math.max(1, Math.ceil(para.length / perLine));
  }
  return lines * fontSize * lineHeight * 0.3528;
}

type AnySchema = Record<string, unknown>;

/** One logical page under construction: schemas in flow order + values. */
class PageBuilder {
  schemas: AnySchema[] = [];
  input: Record<string, string | string[][]> = {};
  private y = MARGIN_TOP;
  constructor(private prefix: string) {}

  private gap(mm: number): void {
    this.y += mm;
  }

  addText(
    name: string,
    textValue: string,
    opts: { fontSize: number; lineHeight?: number; color?: string },
  ): void {
    if (textValue === "") return;
    // Schema names are keys into the page's flat input map — two schemas
    // sharing a name silently overwrite each other's value, and pdfme then
    // lays out the wrong type (a table's rows fed to a text schema throws
    // deep inside fontkit). Fail loudly here instead: that is what the
    // class-report leaderboard did (heading + table both named `board${i}`),
    // which broke every class PDF that had a ranked board.
    if (`${this.prefix}_${name}` in this.input) {
      throw new Error(`class-report-pdf: duplicate schema name "${this.prefix}_${name}" on one page`);
    }
    const lineHeight = opts.lineHeight ?? 1.45;
    const height = Math.max(
      opts.fontSize * lineHeight * 0.3528 + 1,
      estimateTextHeight(textValue, opts.fontSize, CONTENT_W, lineHeight) + 1,
    );
    this.schemas.push({
      name: `${this.prefix}_${name}`,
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
    this.input[`${this.prefix}_${name}`] = textValue;
    this.y += height + 2;
  }

  addHeading(name: string, textValue: string, size = 12): void {
    this.gap(2);
    this.addText(name, textValue, { fontSize: size, lineHeight: 1.3, color: ACCENT });
    this.gap(1);
  }

  addTable(
    name: string,
    head: string[],
    widths: number[],
    rows: string[][],
    opts: { align?: Record<number, "left" | "center" | "right" | "justify">; fontSize?: number } = {},
  ): void {
    const fontSize = opts.fontSize ?? 9.5;
    const headH = 8;
    const rowH = fontSize * 1.35 * 0.3528 + 3.5;
    const height = headH + Math.max(1, rows.length) * rowH + 2;
    // See addText: schema names are keys into the flat input map.
    if (`${this.prefix}_${name}` in this.input) {
      throw new Error(`class-report-pdf: duplicate schema name "${this.prefix}_${name}" on one page`);
    }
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
      name: `${this.prefix}_${name}`,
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
      columnStyles: {
        alignment: Object.fromEntries(
          Object.entries(opts.align ?? {}).map(([k, v]) => [Number(k), v]),
        ) as Record<number, "left" | "center" | "right" | "justify">,
      },
    });
    this.input[`${this.prefix}_${name}`] = rows;
    this.y += height + 3;
  }
}

type Page = { schemas: AnySchema[]; input: Record<string, string | string[][]> };

function buildCoverPage(report: ClassReportData): Page {
  const b = new PageBuilder("c");
  b.addText("wordmark", "OmniCiv", { fontSize: 13, lineHeight: 1.3, color: ACCENT });
  b.addText("title", `${report.className} — class report`, { fontSize: 20, lineHeight: 1.3, color: INK });
  const meta = [
    [report.institution, report.term].filter(Boolean).join(" · ") || "OmniCiv class",
    `Generated ${fmtDate(report.generatedISO)}`,
    `${report.members.filter((m) => m.role === "student").length} students · ${
      report.assignments.length
    } assigned courses`,
  ].join("\n");
  b.addText("meta", meta, { fontSize: 11, lineHeight: 1.6 });
  b.addText(
    "rule",
    "Class tests are separate from personal Learn progress: the score and the pass shown here come from the class tests only. A course counts as passed only when the class score meets the pass mark and every checkpoint in it is passed.",
    { fontSize: 10, lineHeight: 1.5, color: MUTED },
  );
  return { schemas: b.schemas, input: b.input };
}

function buildRosterPage(report: ClassReportData): Page {
  const b = new PageBuilder("r");
  b.addText("heading", "Roster", { fontSize: 15, lineHeight: 1.3, color: ACCENT });
  const students = report.members.filter((m) => m.role === "student");
  const progressByStudent = new Map<string, typeof report.progress>();
  for (const row of report.progress) {
    const arr = progressByStudent.get(row.userId) ?? [];
    arr.push(row);
    progressByStudent.set(row.userId, arr);
  }
  if (students.length === 0) {
    b.addText("empty", "No students yet.", { fontSize: 10.5, lineHeight: 1.5, color: INK });
  } else {
    b.addTable(
      "roster",
      ["Student", "Matric", "Lessons", "Best scores", "Passed"],
      [30, 18, 14, 22, 16],
      students.map((s) => {
        const rows = progressByStudent.get(s.userId) ?? [];
        const lessonsDone = rows.reduce((a, r) => a + r.lessonsDone, 0);
        const lessonsTotal = rows.reduce((a, r) => a + r.lessonsTotal, 0);
        const bests = rows.map((r) => (r.bestScorePct != null ? `${r.bestScorePct}%` : "—")).join(", ");
        return [
          s.name ?? s.email ?? "Student",
          s.matricNumber ?? "—",
          `${lessonsDone}/${lessonsTotal}`,
          bests || "—",
          `${rows.filter((r) => r.passed).length}/${rows.length}`,
        ];
      }),
      { align: { 2: "center", 4: "center" } },
    );
  }
  return { schemas: b.schemas, input: b.input };
}

function buildCoursePages(report: ClassReportData): Page[] {
  const students = report.members.filter((m) => m.role === "student");
  const progressByStudent = new Map<string, typeof report.progress>();
  for (const row of report.progress) {
    const arr = progressByStudent.get(row.userId) ?? [];
    arr.push(row);
    progressByStudent.set(row.userId, arr);
  }
  return report.assignments.map((a, i) => {
    const b = new PageBuilder(`a${i}`);
    b.addText("heading", `${i + 1}. ${a.title}`, { fontSize: 15, lineHeight: 1.3, color: ACCENT });
    b.addText(
      "tags",
      `${a.lessonsTotal} lessons  ·  Pass mark ${a.passPct}%  ·  ${a.maxTrials} trials  ·  Due ${fmtDue(a.dueAt)}`,
      { fontSize: 9.5, lineHeight: 1.4, color: MUTED },
    );
    b.addTable(
      "results",
      ["Student", "Matric", "Lessons", "Best", "Best trial", "Trials", "Passed"],
      [26, 14, 11, 10, 12, 10, 17],
      students.map((s) => {
        const row = (progressByStudent.get(s.userId) ?? []).find((r) => r.courseSlug === a.courseSlug);
        return [
          s.name ?? s.email ?? "Student",
          s.matricNumber ?? "—",
          row ? `${row.lessonsDone}/${row.lessonsTotal}` : `0/${a.lessonsTotal}`,
          row?.bestScorePct != null ? `${row.bestScorePct}%` : "No test yet",
          row?.bestAttempt != null ? `Trial ${row.bestAttempt}` : "—",
          row ? `${row.classAttempts}/${row.maxTrials}` : `0/${a.maxTrials}`,
          row?.passed ? "Passed" : "Not passed",
        ];
      }),
      { align: { 2: "center", 3: "center", 4: "center", 5: "center" } },
    );
    return { schemas: b.schemas, input: b.input };
  });
}

function buildLeaderboardPage(report: ClassReportData): Page {
  const b = new PageBuilder("l");
  b.addText("heading", "Class leaderboard", { fontSize: 15, lineHeight: 1.3, color: ACCENT });
  b.addText(
    "rule",
    "Ranked by best score. Ties go to fewer trials used, then the earliest best trial, then name.",
    { fontSize: 9.5, lineHeight: 1.4, color: MUTED },
  );
  if (report.boards.length === 0) {
    b.addText("empty", "Nothing assigned yet.", { fontSize: 10.5, lineHeight: 1.5, color: INK });
    return { schemas: b.schemas, input: b.input };
  }
  report.boards.forEach((board, i) => {
    // NOTE: the heading is `board${i}h`, NOT `board${i}` — the table below
    // is named `board${i}`, and sharing the name overwrote the heading's
    // text with the table rows in the input map, which made pdfme throw
    // inside fontkit for every class with a ranked board (FAIL 3, 2026-12-01).
    b.addHeading(`board${i}h`, `${board.title} (pass mark ${board.passPct}%)`, 12);
    if (board.ranked.length === 0) {
      b.addText(`board${i}empty`, "No class attempts yet.", { fontSize: 10.5, lineHeight: 1.5, color: INK });
    } else {
      b.addTable(
        `board${i}`,
        ["Rank", "Student", "Best", "Best trial", "Trials", "Passed"],
        [10, 34, 12, 14, 12, 18],
        board.ranked.map((r) => [
          String(r.rank),
          r.name,
          `${r.bestScorePct}%`,
          r.bestAttempt != null ? `Trial ${r.bestAttempt}` : "—",
          `${r.attempts}/${board.maxTrials}`,
          r.passed ? "Passed" : "Not passed",
        ]),
        { align: { 0: "center", 2: "center", 3: "center", 4: "center" } },
      );
    }
  });
  return { schemas: b.schemas, input: b.input };
}

function buildOverallPage(report: ClassReportData): Page {
  const b = new PageBuilder("o");
  b.addText("heading", "Overall-best standing", { fontSize: 15, lineHeight: 1.3, color: ACCENT });
  b.addText(
    "rule",
    "Overall score = the average of each student's best class-test scores across the courses they have attempted in your classes. A course never attempted does not count. Ties go to more lessons completed, then fewer trials used, then name.",
    { fontSize: 9.5, lineHeight: 1.4, color: MUTED },
  );
  const students = report.members.filter((m) => m.role === "student");
  const withOverall = students
    .map((s) => ({ s, o: report.overallByUser[s.userId] }))
    .filter((x): x is { s: (typeof students)[number]; o: { rank: number; overallScore: number } } => x.o != null)
    .sort((a, z) => a.o.rank - z.o.rank);
  if (withOverall.length === 0) {
    b.addText("empty", "No class attempts yet — no overall standing.", { fontSize: 10.5, lineHeight: 1.5, color: INK });
  } else {
    b.addTable(
      "overall",
      ["Overall rank", "Student", "Matric", "Overall score"],
      [18, 40, 20, 22],
      withOverall.map(({ s, o }) => [
        String(o.rank),
        s.name ?? s.email ?? "Student",
        s.matricNumber ?? "—",
        `${o.overallScore}%`,
      ]),
      { align: { 0: "center", 3: "center" } },
    );
  }
  return { schemas: b.schemas, input: b.input };
}

/**
 * Build the class report PDF. Returns the PDF bytes; the caller downloads
 * them. Throws only when pdfme itself fails — the caller turns that into
 * an honest "could not build the PDF" error.
 */
export async function buildClassReportPdf(report: ClassReportData): Promise<Uint8Array> {
  const footerLine = `${report.className} — class report  ·  OmniCiv — Verified engineering`;
  const pages: Page[] = [
    buildCoverPage(report),
    buildRosterPage(report),
    ...buildCoursePages(report),
    buildLeaderboardPage(report),
    buildOverallPage(report),
  ];
  const template: Template = {
    basePdf: {
      width: PAGE_W,
      height: PAGE_H,
      padding: [MARGIN_TOP, MARGIN_X, MARGIN_BOTTOM, MARGIN_X],
      staticSchema: [
        {
          name: "footer",
          type: "text",
          content: footerLine,
          position: { x: MARGIN_X, y: FOOTER_Y },
          width: CONTENT_W,
          height: 7,
          fontSize: 8,
          lineHeight: 1.2,
          alignment: "center",
          verticalAlignment: "top",
          characterSpacing: 0,
          fontColor: FAINT,
          backgroundColor: "",
        },
      ],
    },
    schemas: pages.map((p) => p.schemas) as unknown as Schema[][],
  };
  const inputs = pages.map((p) => ({ ...p.input, footer: footerLine }));
  return generate({ template, inputs, plugins: { Text: text, Table: table } });
}
