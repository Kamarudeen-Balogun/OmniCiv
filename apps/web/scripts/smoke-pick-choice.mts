/**
 * Smoke: method-picker choice normalisation (D1 — /chat page crash).
 *
 * The live crash, 2026-12-06 ~06:11 WAT: the flexure question took the
 * confident route, the orchestrator answered with the beam family
 * choice, and the first render threw straight into the "Something went
 * wrong" error page — the orchestrator's _build_choice sends each
 * option WITHOUT `fits`/`blurb` (only methodKey, name, recommended,
 * reason, code), and the choice renderer reads o.fits through
 * ClauseText, whose text.split throws on undefined. The retry took the
 * low-confidence path, whose locally built choice carries `fits`, and
 * passed. A live /pick-method call with the exact question confirmed
 * the shape (all three options: keys [methodKey,name,recommended,
 * reason,code], fits undefined).
 *
 * Part 1 — the pure normaliser in src/lib/orchestrator/pick-choice.ts:
 * the live crash shape normalises to options that always carry a
 * string `fits`; degenerate input never throws and degrades honestly.
 * Part 2 — the RENDER proof: the normalised fits render through the
 * REAL ClauseText (renderToString), and the pre-fix shape (fits
 * undefined) still throws there — the mechanism, pinned.
 *
 * Run from apps/web:
 *   npx tsx --import ./scripts/smoke-render-register.mjs --tsconfig ./scripts/smoke-tsconfig.json scripts/smoke-pick-choice.mts
 * Exit 1 on any failed case.
 */
import React from "react";
import { renderToString } from "react-dom/server";
import {
  normalizeChoice,
  sortChoiceRecommendedFirst,
  type PickChoice,
} from "../src/lib/orchestrator/pick-choice";
import { ClauseText } from "../src/components/orchestrator/ClauseText";

let failures = 0;
function check(name: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (!ok) failures += 1;
  console.log(
    `${ok ? "PASS" : "FAIL"} ${name}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`,
  );
}

// ── The live crash shape, verbatim ──────────────────────────────────────────
// /pick-method's answer to "Design the tension steel for a singly
// reinforced concrete beam, b = 250 mm, d = 450 mm, f_cu = 25 MPa,
// f_y = 460 MPa, design moment M_Ed = 180 kN m, to BS 8110." —
// methodKey null, family "beam". Reasons are the family fits text,
// which is what _build_choice fills in when the model gives none.
const LIVE_CRASH_CHOICE = {
  family: "beam",
  question: "Analyse the beam, design its reinforcement, or check it in shear?",
  options: [
    {
      methodKey: "beam",
      name: "Beam analysis — reactions, SFD & BMD",
      recommended: false,
      reason: "Analyse — reactions, shear and moment diagrams, deflection.",
      code: "BS8110",
    },
    {
      methodKey: "rc-beam-flexure",
      name: "RC beam — flexural analysis & design",
      recommended: false,
      reason: "Design — moment capacity of the reinforced section.",
      code: "BS8110",
    },
    {
      methodKey: "rc-beam-shear",
      name: "RC beam — shear analysis & design",
      recommended: false,
      reason: "Check shear — the links/stirrups this section needs for the design shear.",
      code: "BS8110",
    },
  ],
  factors: [
    { name: "span", label: "Span", unit: "m", value: null },
    { name: "loads", label: "Loads", unit: "", value: null },
  ],
};

const fixed = normalizeChoice(LIVE_CRASH_CHOICE, "BS8110");
check("live shape normalises (not null)", fixed !== null, true);
check(
  "live shape keeps all 3 options",
  fixed?.options.map((o) => o.methodKey),
  ["beam", "rc-beam-flexure", "rc-beam-shear"],
);
// The crash field: every option now carries a string `fits`, so the
// renderer's <ClauseText text={o.fits} /> can never throw on it.
check(
  "live shape: every fits is a non-empty string",
  fixed?.options.map((o) => typeof o.fits === "string" && o.fits.length > 0),
  [true, true, true],
);
check(
  "live shape: fits falls back to the reason (family text)",
  fixed?.options.map((o) => o.fits),
  [
    "Analyse — reactions, shear and moment diagrams, deflection.",
    "Design — moment capacity of the reinforced section.",
    "Check shear — the links/stirrups this section needs for the design shear.",
  ],
);
check(
  "live shape: codes kept",
  fixed?.options.map((o) => o.code),
  ["BS8110", "BS8110", "BS8110"],
);
check("live shape: family + question kept", [fixed?.family, fixed?.question], [
  "beam",
  "Analyse the beam, design its reinforcement, or check it in shear?",
]);
check(
  "live shape: factors kept, null values dropped",
  fixed?.factors,
  [
    { name: "span", label: "Span", unit: "m" },
    { name: "loads", label: "Loads", unit: "" },
  ],
);

// ── Degenerate input never throws, degrades honestly ────────────────────────
check("choice null", normalizeChoice(null, "BS8110"), null);
check("choice string", normalizeChoice("beam", "BS8110"), null);
check("choice array", normalizeChoice([], "BS8110"), null);
check("options not an array", normalizeChoice({ options: "beam" }, "BS8110"), null);
check("options empty", normalizeChoice({ options: [] }, "BS8110"), null);
check(
  "option without methodKey is dropped, choice survives on the rest",
  normalizeChoice(
    {
      family: "beam",
      question: "Which?",
      options: [
        { name: "Nameless", reason: "no key" },
        { methodKey: "beam", name: "Beam", reason: "Analyse.", code: "BS8110" },
      ],
      factors: [],
    },
    "BS8110",
  )?.options.map((o) => o.methodKey),
  ["beam"],
);
check(
  "all options keyless -> choice dropped (caller declines honestly)",
  normalizeChoice({ options: [{ name: "Nameless" }] }, "BS8110"),
  null,
);
check(
  "fits present is kept, not clobbered by reason",
  normalizeChoice(
    {
      options: [
        {
          methodKey: "beam",
          name: "Beam",
          fits: "The fits line.",
          blurb: "The blurb.",
          reason: "The reason.",
          code: "BS8110",
        },
      ],
    },
    "EC2",
  )?.options[0].fits,
  "The fits line.",
);
check(
  "blurb beats reason for fits",
  normalizeChoice(
    {
      options: [
        { methodKey: "beam", name: "Beam", blurb: "The blurb.", reason: "The reason." },
      ],
    },
    "EC2",
  )?.options[0].fits,
  "The blurb.",
);
check(
  "option code null falls back to the request code",
  normalizeChoice(
    { options: [{ methodKey: "beam", name: "Beam", reason: "Analyse.", code: null }] },
    "BS8110",
  )?.options[0].code,
  "BS8110",
);
check(
  "option name missing falls back to methodKey",
  normalizeChoice({ options: [{ methodKey: "beam", reason: "Analyse." }] }, "BS8110")
    ?.options[0].name,
  "beam",
);
check(
  "factors missing -> []",
  normalizeChoice({ options: [{ methodKey: "beam", reason: "Analyse." }] }, "BS8110")
    ?.factors,
  [],
);
check(
  "question missing -> default question",
  normalizeChoice({ options: [{ methodKey: "beam", reason: "Analyse." }] }, "BS8110")
    ?.question,
  "Which calculation did you mean?",
);

// ── Ranking ─────────────────────────────────────────────────────────────────
const ranked = sortChoiceRecommendedFirst({
  family: "beam",
  question: "Which?",
  options: [
    {
      methodKey: "beam",
      name: "Beam",
      blurb: "",
      fits: "Analyse.",
      code: "BS8110",
      recommended: false,
      reason: "Analyse.",
    },
    {
      methodKey: "rc-beam-flexure",
      name: "Flexure",
      blurb: "",
      fits: "Design.",
      code: "BS8110",
      recommended: true,
      reason: "Design.",
    },
  ],
  factors: [],
} satisfies PickChoice);
check(
  "recommendation moves first",
  ranked.options.map((o) => o.methodKey),
  ["rc-beam-flexure", "beam"],
);
check(
  "non-array options sorts to [] (never throws)",
  sortChoiceRecommendedFirst({
    family: "",
    question: "",
    options: "beam" as unknown as PickChoice["options"],
    factors: [],
  }).options,
  [],
);

// ── Part 2 — the render proof ───────────────────────────────────────────────
// The normalised fits render through the REAL ClauseText without throwing.
for (const o of fixed?.options ?? []) {
  let html = "";
  let threw: unknown = null;
  try {
    html = renderToString(React.createElement(ClauseText, { text: o.fits }));
  } catch (e) {
    threw = e;
  }
  check(`renders: ${o.methodKey} fits through ClauseText`, threw, null);
  check(`renders: ${o.methodKey} fits text present`, html.includes(o.fits.split("—")[0].trim()), true);
}
// And the pre-fix shape still throws there — the mechanism, pinned:
// ClauseText with fits undefined does text.split("\n") on undefined.
let preFixThrew = false;
try {
  renderToString(
    React.createElement(ClauseText, { text: undefined as unknown as string }),
  );
} catch {
  preFixThrew = true;
}
check("pre-fix shape (fits undefined) throws in ClauseText", preFixThrew, true);

if (failures > 0) {
  console.log(`\n${failures} FAILURES`);
  process.exit(1);
}
console.log("\nAll pick-choice checks passed.");
