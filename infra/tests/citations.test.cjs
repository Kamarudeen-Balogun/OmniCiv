const { test } = require("node:test");
const assert = require("node:assert/strict");
const loadWeb = require("../scripts/web-runtime.cjs");
const { calculationSources, sourceNumber, sourcesText } = loadWeb(
  "lib/compute/citations.ts",
);
const { buildReportHtml } = loadWeb("components/compute/report-doc.ts");
const example =
  require("../../apps/web/src/lib/compute/verified-testing-examples.json")[
    "svy.levelling"
  ].example;

test("identical citations share a label while different clauses remain distinct", () => {
  const steps = [
    { citation: "Reference, §1" },
    { citation: " Reference, §1 " },
    { citation: "Reference, §2" },
    { citation: null },
  ];
  const sources = calculationSources(steps, "Reference, §1");
  assert.deepEqual(sources, ["Reference, §1", "Reference, §2"]);
  assert.equal(sourceNumber(sources, steps[1].citation), 1);
  assert.equal(sourceNumber(sources, steps[2].citation), 2);
  assert.equal(sourceNumber(sources, null), null);
  assert.equal(
    sourcesText(sources),
    "References\n[1] Reference, §1\n[2] Reference, §2",
  );
});

test("PDF/Word report sections keep the complete source once and link every cited step", () => {
  const before = JSON.stringify(example);
  const meta = {
    reportTitle: "Level book",
    projectName: "Example",
    statusLabel: "Draft",
    generatedISO: "2026-10-28T00:00:00Z",
    standards: [],
    testTypes: [],
  };
  for (const forWord of [false, true]) {
    const html = buildReportHtml(
      meta,
      [{ label: "Levelling", example, figures: [] }],
      { forWord },
    );
    const citation = example.provenance.standard.replace(/&/g, "&amp;");
    assert.equal(html.split(citation).length - 1, 1);
    assert.equal(
      (html.match(/href="#analysis-1-ref-1"/g) ?? []).length,
      example.steps.filter((s) => s.citation).length,
    );
    assert.ok(html.includes('id="analysis-1-ref-1"'));
  }
  assert.equal(JSON.stringify(example), before);
});

test("separate report calculations have independent reference anchors", () => {
  const meta = {
    reportTitle: "Comparison",
    projectName: "Example",
    statusLabel: "Draft",
    generatedISO: "2026-10-28T00:00:00Z",
    standards: [],
    testTypes: [],
  };
  const html = buildReportHtml(
    meta,
    [1, 2].map((i) => ({ label: `Calculation ${i}`, example, figures: [] })),
  );
  assert.ok(html.includes('href="#analysis-1-ref-1"'));
  assert.ok(html.includes('href="#analysis-2-ref-1"'));
});
