/**
 * Smoke for the Phase 2 table-link matcher + the step-card wiring.
 *
 * Part 1 — the pure matcher in src/lib/orchestrator/table-links.ts
 * plus splitRichText's table segments. No DB, no network.
 *
 * Part 2 — the RENDER smoke (2026-12-05): the live failure was NOT
 * the matcher, it was the wiring — the pure-matcher smoke passed 57/57
 * while the owner's chat showed unclickable references, because it never
 * rendered a step. Real engine payloads (flexure + flexure-with-h +
 * shear, BS 8110 — the exact cases the owner tested) are fed through
 * the ACTUAL step cards (ChatResultCard + WorkedCalculation, rendered
 * with renderToString) and every Table/Fig mention the engine emits
 * must render as a link, once per field that mentions it; the engine's
 * limitations must render at all, with their mentions linked; and the
 * Phase 1 stated-conditions phrases must render in both surfaces.
 * Goldens are pinned too (flexure A_s 1247.9, shear A_sw/s 0.7019):
 * the fix is step text only and no number may move.
 *
 * The payloads are vendored fixtures (scripts/fixtures/table-links-*.json),
 * dumped fresh from the local engine by the coordinator's
 * dump_payloads.py (~/workspace/omniciv-diagnosis/table-links-repro/)
 * AFTER the engine half moved table references out of the KaTeX
 * expressions into notes. Refresh them the same way whenever the
 * engine changes these modules — the coordinator's harness re-dumps
 * fresh every run and is the authority on live engine output; this
 * smoke guards the web wiring against the vendored payloads.
 *
 * The render part needs two things plain tsx cannot do: the components
 * import a KaTeX stylesheet (Math.tsx imports katex.min.css) and
 * next/link (which needs the Next runtime), so a loader stubs both
 * (scripts/smoke-render-loader.mjs — CSS becomes an empty module,
 * next/link a plain anchor), and the app tsconfig's `jsx: preserve`
 * leaves JSX untransformed, so a smoke tsconfig switches it to
 * automatic (scripts/smoke-tsconfig.json). Run from apps/web:
 *   npx tsx --tsconfig ./scripts/smoke-tsconfig.json --import ./scripts/smoke-render-register.mjs scripts/smoke-table-links.mts
 */
import { renderToString } from "react-dom/server";
import React from "react";
import { ChatResultCard } from "../src/components/orchestrator/ChatResultCard.tsx";
import { WorkedCalculation } from "../src/components/compute/WorkedCalculation.tsx";
import {
  registryCoverage,
  resolveFigure,
  resolveTable,
  splitTableMentions,
  standardKeyFromProvenance,
} from "../src/lib/orchestrator/table-links.ts";
import { splitRichText } from "../src/lib/orchestrator/rich-text.ts";
import {
  citationCodeMatches,
  extractCitationCode,
  isNarrationCitation,
  normalizeNarrationCitations,
} from "../src/lib/orchestrator/standards-citations.ts";
import { getTable } from "../src/lib/data/tables.ts";
import type { WorkedExample } from "../src/lib/compute/types.ts";
import flexurePayload from "./fixtures/table-links-flexure.json";
import flexureHPayload from "./fixtures/table-links-flexure-h.json";
import shearPayload from "./fixtures/table-links-shear.json";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = Object.is(actual, expected);
  if (!ok) failures += 1;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`);
}

function linked(text: string, standardCode?: string | null): (string | undefined)[] {
  return splitTableMentions(text, standardCode).map((m) => m.table);
}

// Registry: every table page yields at least one key.
const cov = registryCoverage();
check("registry total", cov.total, 62);
check("registry covered", cov.covered, 62);
check("registry missing", cov.missing.join(","), "");

// Qualified mentions link anywhere, with no other context.
check("qualified BS 3.25", linked("BS 8110-1 Table 3.25")[0], "bs8110-table-3-25");
check("qualified ACI 22.5.5.1", linked("ACI 318 Table 22.5.5.1")[0], "aci-table-22-5-5-1");
check("qualified BS 4449 Table 7", linked("BS 4449 Table 7")[0], "bar-areas");
check("qualified EC2 4.4N", linked("EC2 Table 4.4N")[0], "ec2-table-4-4n");
check("qualified BS Fig 3.2", linked("BS 8110-1 Figure 3.2")[0], "bs8110-fire-resistance");

// Bare mentions link only with the right code context.
check(
  "bare 3.25 + BS context",
  linked("Table 3.25", "BS 8110-1:1997, §3.11")[0],
  "bs8110-table-3-25",
);
check(
  "bare 22.6.5.2 + ACI context",
  linked("Table 22.6.5.2", "ACI 318-19, §22.6")[0],
  "aci-table-22-6-5-2",
);
check(
  "bare 3.4 + BS context",
  linked("Table 3.4", "BS 8110-1:1997, §3.3.6")[0],
  "bs8110-fire-resistance",
);
check(
  "bare 4.4N + EC2 context",
  linked("Table 4.4N", "BS EN 1992-1-1:2004, §4.4")[0],
  "ec2-table-4-4n",
);
check("bare 3.25, no context", linked("Table 3.25")[0], undefined);

// Never a wrong link.
check("Table 7 + BS context (not BS 4449)", linked("Table 7", "BS 8110-1:1997")[0], undefined);
check("BS 5950 Table 11 (pass 2)", linked("BS 5950 Table 11")[0], "bs5950-table-11");
check("Table 3.99 (does not exist)", linked("Table 3.99", "BS 8110-1:1997")[0], undefined);

// Pass 2 — qualified mentions link anywhere.
check("qualified EC3 6.1", linked("EC3 Table 6.1")[0], "ec3-table-6-1");
check("qualified EC3 NA.1", linked("EN 1993-1-1 Table NA.1")[0], "ec3-table-na-1");
check("qualified AISC J3.2", linked("AISC 360 Table J3.2")[0], "aisc-table-j3-2");
check("qualified AISC C-A-7.1", linked("AISC Table C-A-7.1")[0], "aisc-table-c-a-7-1");
check("qualified AISC B4.1b", linked("AISC Table B4.1b")[0], "aisc-table-b4-1b");
check("qualified ASCE 11.4-1", linked("ASCE 7 Table 11.4-1")[0], "asce7-table-11-4-1");
check("qualified ASCE 11.4-2 distinct", linked("ASCE 7 Table 11.4-2")[0], "asce7-table-11-4-2");
check("qualified ASCE 12.8-1", linked("ASCE 7-10 Table 12.8-1")[0], "asce7-table-12-8-1");
check("qualified EN 1991 7.1", linked("EN 1991-1-4 Table 7.1")[0], "en1991-table-7-1");
check("qualified EN 1998 3.2", linked("EN 1998-1 Table 3.2")[0], "en1998-table-3-2");
check("qualified EN 1990 A1.1", linked("BS EN 1990 Table A1.1")[0], "en1990-table-a1-1");
check("qualified AASHTO 3-7", linked("AASHTO Table 3-7")[0], "aashto-table-3-7");
check("qualified IStructE 5.3", linked("IStructE Table 5.3")[0], "istructe-table-5-3");
check("qualified BS 3.12", linked("BS 8110-1 Table 3.12")[0], "bs8110-table-3-12");
check("qualified ACI 6.5.2", linked("ACI 318 Table 6.5.2")[0], "aci-table-6-5-2");
check("qualified BS Fig 2.1", linked("BS 8110-1 Figure 2.1")[0], "bs8110-fig-2-1");

// Pass 2 — bare mentions link only with the right code context.
check(
  "bare 11.4-1 + ASCE context",
  linked("Table 11.4-1", "ASCE 7-10, §11.4")[0],
  "asce7-table-11-4-1",
);
check(
  "bare 3.3 + EC3 context",
  linked("Table 3.3", "EN 1993-1-1:2005, §5.5")[0],
  "ec3-table-3-3",
);
check(
  "bare 3.3 + BS context (not EC3)",
  linked("Table 3.3", "BS 8110-1:1997, §3.3")[0],
  "bs8110-table-3-3",
);
check(
  "bare 3.4 + EC3 context (not BS fire)",
  linked("Table 3.4", "EN 1993-1-8:2005, §3.6")[0],
  "ec3-table-3-4",
);
check(
  "bare Fig 3.3 + BS context",
  linked("Figure 3.3", "BS 8110-1:1997, §3.4.4")[0],
  "bs8110-fig-3-3",
);

// "Fig" without a period — the form the engine actually writes (11
// occurrences, 0 with a period): "Fig 3.3", "Fig 2.1" in step labels
// and substituted lines. The matcher used to require "Fig.".
check(
  "bare Fig 3.3 no period + BS context",
  linked("Fig 3.3", "BS 8110-1:1997, §3.4.4")[0],
  "bs8110-fig-3-3",
);
check(
  "qualified BS Fig 3.3 no period",
  linked("BS 8110-1 Fig 3.3")[0],
  "bs8110-fig-3-3",
);
check(
  "bare Fig 2.1 no period + BS context",
  linked("Fig 2.1", "BS 8110-1:1997, §2.4.4")[0],
  "bs8110-fig-2-1",
);
check(
  "qualified BS Fig 2.1 no period",
  linked("BS 8110-1 Fig 2.1")[0],
  "bs8110-fig-2-1",
);
check("bare Fig 3.3, no context", linked("Fig 3.3")[0], undefined);
const figSegs = splitRichText(
  "Design concrete stress (BS 8110-1 §2.4.4.1, Fig 2.1)",
  "BS 8110-1:1997, §2.4.4",
);
check("richText Fig 2.1 segment", figSegs.find((s) => s.table)?.table, "bs8110-fig-2-1");

// Narration citations: old threads hold plain strings, new ones hold
// the resolved {text, href}. The render path accepts both; a plain
// string degrades to plain text, never a link.
check(
  "narration plain string normalises to href null",
  normalizeNarrationCitations(["BS 8110-1:1997, §3.4.4"])[0]?.href,
  null,
);
check(
  "narration resolved citation keeps its href",
  normalizeNarrationCitations([{ text: "BS 8110-1:1997, §3.4.4", href: "/knowledge/bs-8110-1" }])[0]
    ?.href,
  "/knowledge/bs-8110-1",
);
check("narration isNarrationCitation string", isNarrationCitation("BS 8110-1:1997"), true);
check(
  "narration isNarrationCitation object",
  isNarrationCitation({ text: "BS 8110-1:1997", href: null }),
  true,
);
check(
  "narration isNarrationCitation rejects junk",
  isNarrationCitation({ href: "/knowledge/bs-8110-1" }),
  false,
);
// Never a guessed slug: "EC2" names no catalogue page — the catalogue
// holds "BS EN 1992-1-1" — so it must not match.
check("EC2 does not match BS EN 1992-1-1", citationCodeMatches("EC2", "BS EN 1992-1-1"), false);
check(
  "BS 8110-1 extracts from a citation",
  extractCitationCode("BS 8110-1:1997, §3.4.4"),
  "BS 8110-1:1997",
);
check(
  "bare 6.1 + EC3 context",
  linked("Table 6.1", "EN 1993-1-1:2005, §6.3")[0],
  "ec3-table-6-1",
);
check("bare 11.4-1 + BS context (wrong code)", linked("Table 11.4-1", "BS 8110-1:1997")[0], undefined);
check("bare 3.3, no context", linked("Table 3.3")[0], undefined);

// Pass 2 — provenance normalisation.
check("prov BS 5950", standardKeyFromProvenance("BS 5950-1:2000, §4.7"), "bs5950");
check("prov EC3", standardKeyFromProvenance("EN 1993-1-1:2005, §6.3"), "ec3");
check("prov AISC", standardKeyFromProvenance("AISC 360-16, Table J3.2"), "aisc");
check("prov ASCE", standardKeyFromProvenance("ASCE 7-10, §11.4"), "asce7");
check("prov EN 1991", standardKeyFromProvenance("EN 1991-1-4:2005, §4.2"), "en1991");
check("prov EN 1998", standardKeyFromProvenance("EN 1998-1:2004, §3.2"), "en1998");
check("prov EN 1990", standardKeyFromProvenance("BS EN 1990:2002, Table A1.1"), "en1990");
check("prov AASHTO", standardKeyFromProvenance("AASHTO Green Book, Table 3-7"), "aashto");
check("prov IStructE", standardKeyFromProvenance("IStructE Manual, Table 5.3"), "istructe");

// Provenance normalisation.
check("prov BS 8110", standardKeyFromProvenance("BS 8110-1:1997, §3.11"), "bs8110");
check("prov EC2", standardKeyFromProvenance("BS EN 1992-1-1:2004, §6.1"), "ec2");
check("prov ACI", standardKeyFromProvenance("ACI 318-19, §22.6"), "aci318");
check("prov textbook", standardKeyFromProvenance("Ghilani — Elementary Surveying"), undefined);

// splitRichText: table segments ride alongside bold/clause segments.
const segs = splitRichText(
  "Design concrete shear stress (BS 8110-1 Table 3.8), §3.4.5.4",
  "BS 8110-1:1997, §3.4.5",
);
check(
  "richText table segment",
  segs.find((s) => s.table)?.table,
  "bs8110-table-3-8",
);
check("richText clause segment", segs.some((s) => s.clause && s.text.includes("§3.4.5.4")), true);
const boldSegs = splitRichText("**BS 8110-1 Table 3.25** governs", "BS 8110-1:1997");
check("richText bold table segment", boldSegs.find((s) => s.table)?.bold, true);

// Spot-check a computed grid value: ACI 22.5.5.1, rho 0.01, f'c 28 MPa.
const aci = getTable("aci-table-22-5-5-1");
const row = aci?.grids[0].rows.find((r) => r[0] === 0.01);
check("ACI 22.5.5.1 grid rho=0.01 f'c=28", row?.[2], "0.75");

// ── Render smoke: REAL engine payloads through the actual step cards ──

const LIVE_STANDARD = "BS 8110-1:1997, §3.4.4";
const RENDER_STANDARD_KEY = standardKeyFromProvenance(LIVE_STANDARD);

let rfailures = 0;
function rcheck(name: string, ok: boolean, extra = ""): void {
  if (!ok) {
    rfailures += 1;
    console.log(`FAIL ${name}${extra ? ` — ${extra}` : ""}`);
  } else {
    console.log(`PASS ${name}`);
  }
}

/** Build the WorkedExample the way mapEngine (run.ts) does, from the raw
 * engine response — field-for-field, with the live standard. */
function toExample(payload: any, title: string): WorkedExample {
  return {
    title,
    summary: "",
    status: payload.status,
    inputs: [],
    results: payload.results.map((r: any) => ({
      key: r.key,
      symbol: r.symbol ?? r.key,
      label: r.label ?? r.symbol ?? r.key,
      value: r.value,
      unit: r.unit,
      classification: r.classification ?? "result",
    })),
    assumptions: payload.assumptions ?? [],
    steps: payload.steps.map((s: any) => ({
      label: s.label,
      expression: s.expression,
      substituted: s.substituted ?? undefined,
      value: s.value ?? null,
      unit: s.unit ?? null,
      citation: s.citation ?? null,
      formulaId: s.formula_id ?? null,
      note: s.note ?? null,
    })),
    checks: (payload.checks ?? []).map((c: any) => ({
      name: c.name,
      passed: c.passed,
      detail: c.detail,
    })),
    limitations: payload.limitations ?? [],
    plot: null,
    provenance: {
      moduleKey: payload.provenance.module_key,
      moduleVersion: payload.provenance.module_version,
      formulaId: payload.provenance.formula_id ?? "",
      formulaLatex: "",
      standard: LIVE_STANDARD,
    },
  };
}

type Mention = {
  field: string;
  text: string;
  slug: string;
  /** True when the registry HAS a page for this mention but the matcher
   * left it plain — a matcher gap, not a by-design plain mention. */
  gap: boolean;
};

const LOOKS_LIKE_MENTION = /(?:Tables?\s+[A-Z]?\d|(?:Figure|Fig\.?)\s+\d)/;

/** Every Table/Fig-looking piece of text in one field, with the slug it
 * resolves to. A mention the registry has a page for but the matcher
 * misses is recorded with gap=true (the matcher is wrong); a mention
 * with no page at all is dropped — it stays plain text by design. */
function mentionsIn(field: string, text: string | null | undefined): Mention[] {
  if (!text) return [];
  const out: Mention[] = [];
  for (const seg of splitTableMentions(text, LIVE_STANDARD)) {
    if (!LOOKS_LIKE_MENTION.test(seg.text)) continue;
    if (seg.table) {
      out.push({ field, text: seg.text, slug: seg.table, gap: false });
      continue;
    }
    // Plain segment that looks like a table/figure mention: does the
    // registry have a page for it? Only the NUMBER is extracted here —
    // the matcher acceptance is exactly what is under test, so the
    // extraction must not re-implement the matcher's own pattern.
    const tableNo = /Tables?\s+([A-Z]?\d+(?:\.\d+)*[A-Z]?(?:-\d+)?)/.exec(seg.text)?.[1];
    const figNo = /(?:Figure|Fig\.?)\s+(\d+(?:\.\d+)*)/.exec(seg.text)?.[1];
    const slug = tableNo
      ? resolveTable(RENDER_STANDARD_KEY, tableNo)
      : figNo
        ? resolveFigure(RENDER_STANDARD_KEY, figNo)
        : undefined;
    if (slug) out.push({ field, text: seg.text, slug: "", gap: true });
  }
  return out;
}

function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, "");
}

function anchors(html: string): { href: string; text: string }[] {
  const found: { href: string; text: string }[] = [];
  for (const m of html.matchAll(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs)) {
    found.push({ href: m[1], text: stripTags(m[2]) });
  }
  return found;
}

/** The Phase 1 stated-conditions phrases — they live in the payload's
 * substituted lines, so they must survive rendering in both surfaces.
 * (The ductility number x/d = 0.4415 is NOT asserted here: the engine
 * half surfaces it in a step, and the coordinator adds that assertion
 * after the engine half lands.) */
const CONDITION_PHRASES: { name: string; payload: string; phrase: string }[] = [
  {
    name: "z cap",
    payload: "flexure",
    phrase:
      "0.95d cap checked: z uncapped = 360.596 mm ≤ 0.95d = 427.500 mm, so the calculated lever arm stands — the cap does not bite",
  },
  {
    name: "K vs K′",
    payload: "flexure",
    phrase:
      "K = 0.1422 ≤ K′ = 0.1558 (0.156, BS 8110-1 §3.4.4.4), so singly reinforced — no compression steel needed",
  },
  {
    name: "min does not govern",
    payload: "flexure-h",
    phrase: "the minimum does not govern",
  },
  {
    name: "max does not govern",
    payload: "flexure-h",
    phrase: "the maximum does not govern",
  },
  {
    name: "min not evaluated",
    payload: "flexure",
    phrase: "A_s,min not evaluated — overall depth h not supplied",
  },
];

function assertPayload(
  name: string,
  payload: any,
  title: string,
  cardHtml: string,
  workedHtml: string,
) {
  const ex = toExample(payload, title);
  // Goldens — the fix is step text only; no number may move.
  for (const r of ex.results) {
    if (r.key === "A_s_req") rcheck(`${name} golden A_s_req`, r.value === 1247.9, `got ${r.value}`);
    if (r.key === "asw_s" || r.key === "A_sw_s") {
      rcheck(`${name} golden A_sw/s`, Math.abs(r.value - 0.7019) < 1e-4, `got ${r.value}`);
    }
  }

  const stepFields: { field: string; texts: (string | null | undefined)[] }[] = [];
  payload.steps.forEach((s: any, i: number) => {
    stepFields.push({ field: `step ${i + 1} label`, texts: [s.label] });
    stepFields.push({ field: `step ${i + 1} expression`, texts: [s.expression] });
    stepFields.push({ field: `step ${i + 1} substituted`, texts: [s.substituted] });
    stepFields.push({ field: `step ${i + 1} note`, texts: [s.note] });
    stepFields.push({ field: `step ${i + 1} citation`, texts: [s.citation] });
  });
  const cardMentions: Mention[] = [];
  const workedMentions: Mention[] = [];
  for (const { field, texts } of stepFields) {
    for (const t of texts) {
      for (const m of mentionsIn(field, t)) {
        cardMentions.push(m);
        workedMentions.push(m);
      }
    }
  }
  (payload.assumptions ?? []).forEach((a: string, i: number) => {
    for (const m of mentionsIn(`assumption ${i + 1}`, a)) cardMentions.push(m);
  });
  (payload.checks ?? []).forEach((c: any, i: number) => {
    for (const m of mentionsIn(`check ${i + 1} detail`, c.detail)) cardMentions.push(m);
  });
  const limitationMentions: Mention[] = [];
  (payload.limitations ?? []).forEach((lim: string, i: number) => {
    for (const m of mentionsIn(`limitation ${i + 1}`, lim)) limitationMentions.push(m);
  });

  // (a) Resolution — every mention the registry covers must resolve.
  for (const m of [...cardMentions, ...limitationMentions]) {
    rcheck(
      `${name} resolves: ${m.field} "${m.text}"`,
      !m.gap,
      m.gap ? "matcher left it plain but the registry has a page" : "",
    );
  }

  // (b) Rendering — each resolved mention appears inside a link to its
  // page, once per field that mentions it. The anchor's inner text must
  // EQUAL the mention: a substring match would let one field's link
  // cover another field's identical bare mention (e.g. the label's
  // "BS 8110-1 Table 3.7" link covering the substituted line's bare
  // "Table 3.7").
  const assertRendered = (html: string, where: string, mentions: Mention[]) => {
    const plain = stripTags(html);
    const links = anchors(html);
    const bySlug = new Map<string, number>();
    for (const m of mentions) {
      if (m.gap || !m.slug) continue;
      bySlug.set(m.slug, (bySlug.get(m.slug) ?? 0) + 1);
    }
    for (const m of mentions) {
      rcheck(
        `${name} ${where} renders "${m.text}" at all (${m.field})`,
        plain.includes(m.text),
        "mention never rendered",
      );
      if (m.gap || !m.slug) continue;
      rcheck(
        `${name} ${where} links "${m.text}" (${m.field})`,
        links.some((a) => a.href === `/knowledge/tables/${m.slug}` && a.text.trim() === m.text),
        "renders as plain text, not a link",
      );
    }
    for (const [slug, expected] of bySlug) {
      const actual = links.filter((a) => a.href === `/knowledge/tables/${slug}`).length;
      rcheck(
        `${name} ${where} link count /knowledge/tables/${slug}`,
        actual >= expected,
        `got ${actual} links, ${expected} fields mention it`,
      );
    }
  };
  assertRendered(cardHtml, "chat card", [...cardMentions, ...limitationMentions]);
  assertRendered(workedHtml, "worked calculation", [...workedMentions, ...limitationMentions]);

  // (c) Limitations render at all, in both surfaces. The prefix is
  // 25 chars, not 40: ClauseText typesets symbols like v_c as KaTeX,
  // so a longer prefix containing one would not match the stripped
  // HTML even though the limitation renders in full.
  for (const lim of payload.limitations ?? []) {
    rcheck(
      `${name} chat card shows limitation`,
      stripTags(cardHtml).includes(lim.slice(0, 25)),
      "limitations dropped — never rendered",
    );
    rcheck(
      `${name} worked calculation shows limitation`,
      stripTags(workedHtml).includes(lim.slice(0, 25)),
      "limitations dropped — never rendered",
    );
  }

  // (d) Stated conditions render in both surfaces.
  for (const c of CONDITION_PHRASES.filter((p) => p.payload === name)) {
    rcheck(
      `${name} chat card states condition (${c.name})`,
      stripTags(cardHtml).includes(c.phrase),
      "condition phrase missing from the chat card",
    );
    rcheck(
      `${name} worked calculation states condition (${c.name})`,
      stripTags(workedHtml).includes(c.phrase),
      "condition phrase missing from the worked calculation",
    );
  }
}

const renderCases = [
  { name: "flexure", payload: flexurePayload, title: "RC beam in flexure" },
  { name: "flexure-h", payload: flexureHPayload, title: "RC beam in flexure" },
  { name: "shear", payload: shearPayload, title: "RC beam in shear" },
];

for (const { name, payload, title } of renderCases) {
  const ex = toExample(payload, title);
  const cardHtml = renderToString(React.createElement(ChatResultCard, { example: ex }));
  const workedHtml = renderToString(
    React.createElement(WorkedCalculation, {
      steps: ex.steps,
      standardCode: LIVE_STANDARD,
      title,
      limitations: ex.limitations,
    }),
  );
  assertPayload(name, payload, title, cardHtml, workedHtml);
}

// (e) Step citations: a citation naming a catalogued standard links to
// its Knowledge page in the chat card and in the worked calculation's
// references list. The fixture payloads carry no step citations (every
// step.citation is null in this flexure/shear result), so one step of
// the real flexure payload is given the citation the two-way slab
// example carries ("BS 8110-1:1997, §3.5.3") with the href the solve
// path resolves server-side — the wiring under test, not the resolver.
{
  const cited = toExample(flexurePayload, "RC beam in flexure");
  cited.steps[0] = {
    ...cited.steps[0],
    citation: "BS 8110-1:1997, §3.5.3",
    citationHref: "/knowledge/bs-8110-1",
  };
  const cardHtml = renderToString(React.createElement(ChatResultCard, { example: cited }));
  const workedHtml = renderToString(
    React.createElement(WorkedCalculation, {
      steps: cited.steps,
      standardCode: LIVE_STANDARD,
      title: "RC beam in flexure",
    }),
  );
  for (const [where, html] of [
    ["chat card", cardHtml],
    ["worked calculation", workedHtml],
  ] as const) {
    const links = anchors(html);
    rcheck(
      `step.citation links to its Knowledge page (${where})`,
      links.some(
        (a) => a.href === "/knowledge/bs-8110-1" && a.text.trim() === "BS 8110-1:1997, §3.5.3",
      ),
      "citation renders as plain text, not a link",
    );
  }
  rcheck(
    "worked calculation Ref. chip points at the references list",
    anchors(workedHtml).some((a) => a.href.endsWith("-ref-1")),
    "no Ref. chip anchor found",
  );
}

if (rfailures > 0) {
  failures += rfailures;
  console.error(`${rfailures} RENDER FAILURES — table mentions render as plain text, not links`);
}

if (failures > 0) {
  console.error(`${failures} FAILURES`);
  process.exit(1);
}
console.log("table-links smoke: all PASS");
