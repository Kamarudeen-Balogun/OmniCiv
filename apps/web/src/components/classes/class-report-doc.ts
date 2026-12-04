/**
 * Class report → Word (.doc): the report as HTML tables, downloaded with
 * the same helper the project reports use (downloadWordDoc in
 * components/compute/report-doc.ts — HTML with an msword MIME type, opens
 * natively in Word, LibreOffice and Google Docs).
 *
 * This is a plain HTML document, not the project report builder: the
 * project report's sections are saved analyses (or a bill), and a class
 * report's sections are roster rows — the shapes do not fit each other,
 * so the class report builds its own document here instead of forcing
 * class data into analysis sections.
 */

import type { ClassReportData } from "@/lib/db/classes";
import { isOverdueAtEndOfDay } from "@/lib/dates";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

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

const TABLE_STYLE =
  "border-collapse:collapse;width:100%;margin:12px 0;font-family:Calibri,Arial,sans-serif;font-size:11pt;";
const TH_STYLE =
  "border:1px solid #cbd5e1;background:#0f766e;color:#ffffff;padding:6px 8px;text-align:left;";
const TD_STYLE = "border:1px solid #cbd5e1;padding:6px 8px;";

function table(headers: string[], rows: string[][]): string {
  const head = headers.map((h) => `<th style="${TH_STYLE}">${esc(h)}</th>`).join("");
  const body = rows
    .map(
      (row) =>
        `<tr>${row.map((c) => `<td style="${TD_STYLE}">${esc(c)}</td>`).join("")}</tr>`,
    )
    .join("");
  return `<table style="${TABLE_STYLE}"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

/**
 * The class report as a Word-compatible HTML document: cover lines, the
 * roster, the per-course results, the per-class leaderboard, and each
 * pupil's overall-best standing across the lecturer's classes.
 */
export function buildClassReportHtml(report: ClassReportData): string {
  const students = report.members.filter((m) => m.role === "student");
  const progressByStudent = new Map<string, typeof report.progress>();
  for (const row of report.progress) {
    const arr = progressByStudent.get(row.userId) ?? [];
    arr.push(row);
    progressByStudent.set(row.userId, arr);
  }
  const nameOf = (userId: string): string =>
    report.members.find((m) => m.userId === userId)?.name ??
    report.members.find((m) => m.userId === userId)?.email ??
    "Student";
  const matricOf = (userId: string): string =>
    report.members.find((m) => m.userId === userId)?.matricNumber ?? "—";

  const sections: string[] = [];
  sections.push(
    `<h1 style="font-family:Calibri,Arial,sans-serif;">${esc(report.className)} — class report</h1>`,
    `<p style="font-family:Calibri,Arial,sans-serif;">${esc(
      [report.institution, report.term].filter(Boolean).join(" · ") || "OmniCiv class",
    )} · Generated ${fmtDate(report.generatedISO)}</p>`,
    `<p style="font-family:Calibri,Arial,sans-serif;">${students.length} student${students.length === 1 ? "" : "s"} · ${report.assignments.length} assigned course${report.assignments.length === 1 ? "" : "s"}. Class tests are separate from personal Learn progress: the score and the pass shown here come from the class tests only. A course counts as passed only when the class score meets the pass mark and every checkpoint in it is passed.</p>`,
  );

  // Roster.
  sections.push(`<h2 style="font-family:Calibri,Arial,sans-serif;">Roster</h2>`);
  if (students.length === 0) {
    sections.push(`<p style="font-family:Calibri,Arial,sans-serif;">No students yet.</p>`);
  } else {
    sections.push(
      table(
        ["Student", "Matric", "Lessons done", "Best scores", "Passed"],
        students.map((s) => {
          const rows = progressByStudent.get(s.userId) ?? [];
          const lessonsDone = rows.reduce((a, r) => a + r.lessonsDone, 0);
          const lessonsTotal = rows.reduce((a, r) => a + r.lessonsTotal, 0);
          const bests = rows
            .map((r) => (r.bestScorePct != null ? `${r.bestScorePct}%` : "—"))
            .join(", ");
          const passed = rows.filter((r) => r.passed).length;
          return [
            s.name ?? s.email ?? "Student",
            s.matricNumber ?? "—",
            `${lessonsDone}/${lessonsTotal}`,
            bests || "—",
            `${passed}/${rows.length}`,
          ];
        }),
      ),
    );
  }

  // Per-course results.
  for (const a of report.assignments) {
    sections.push(`<h2 style="font-family:Calibri,Arial,sans-serif;">${esc(a.title)}</h2>`);
    sections.push(
      `<p style="font-family:Calibri,Arial,sans-serif;">${a.lessonsTotal} lessons · Pass mark ${a.passPct}% · ${a.maxTrials} trials · Due ${fmtDue(a.dueAt)}</p>`,
    );
    sections.push(
      table(
        ["Student", "Matric", "Lessons", "Best score", "Best trial", "Trials", "Passed"],
        students.map((s) => {
          const row = (progressByStudent.get(s.userId) ?? []).find(
            (r) => r.courseSlug === a.courseSlug,
          );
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
      ),
    );
  }

  // Per-class leaderboard (one board per assigned course).
  sections.push(`<h2 style="font-family:Calibri,Arial,sans-serif;">Class leaderboard</h2>`);
  if (report.boards.length === 0) {
    sections.push(`<p style="font-family:Calibri,Arial,sans-serif;">Nothing assigned yet.</p>`);
  } else {
    for (const b of report.boards) {
      sections.push(
        `<h3 style="font-family:Calibri,Arial,sans-serif;">${esc(b.title)} (pass mark ${b.passPct}%)</h3>`,
      );
      if (b.ranked.length === 0) {
        sections.push(`<p style="font-family:Calibri,Arial,sans-serif;">No class attempts yet.</p>`);
      } else {
        sections.push(
          table(
            ["Rank", "Student", "Best score", "Best trial", "Trials", "Passed"],
            b.ranked.map((r) => [
              String(r.rank),
              r.name,
              `${r.bestScorePct}%`,
              r.bestAttempt != null ? `Trial ${r.bestAttempt}` : "—",
              `${r.attempts}/${b.maxTrials}`,
              r.passed ? "Passed" : "Not passed",
            ]),
          ),
        );
      }
    }
  }

  // Overall-best standing across the lecturer's classes.
  sections.push(`<h2 style="font-family:Calibri,Arial,sans-serif;">Overall-best standing</h2>`);
  sections.push(
    `<p style="font-family:Calibri,Arial,sans-serif;">Overall score = the average of each student's best class-test scores across the courses they have attempted in your classes. A course never attempted does not count. Ties go to more lessons completed, then fewer trials used, then name.</p>`,
  );
  const withOverall = students
    .map((s) => ({ s, o: report.overallByUser[s.userId] }))
    .filter((x): x is { s: (typeof students)[number]; o: { rank: number; overallScore: number } } => x.o != null)
    .sort((a, b) => a.o.rank - b.o.rank);
  if (withOverall.length === 0) {
    sections.push(`<p style="font-family:Calibri,Arial,sans-serif;">No class attempts yet — no overall standing.</p>`);
  } else {
    sections.push(
      table(
        ["Overall rank", "Student", "Matric", "Overall score"],
        withOverall.map(({ s, o }) => [
          String(o.rank),
          nameOf(s.userId),
          matricOf(s.userId),
          `${o.overallScore}%`,
        ]),
      ),
    );
  }

  return (
    `<!DOCTYPE html><html><head><meta charset="utf-8">` +
    `<title>${esc(report.className)} — class report</title></head><body>` +
    sections.join("") +
    `</body></html>`
  );
}
