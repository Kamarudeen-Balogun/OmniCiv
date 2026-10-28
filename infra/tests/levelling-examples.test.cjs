const { test, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const loadWeb = require("../scripts/web-runtime.cjs");
const testing = loadWeb("lib/db/testing-seed.ts");
const compute = loadWeb("lib/compute/run.ts");
const { LEVELLING_CASES, levellingCaseBody } = loadWeb("lib/compute/levelling-cases.ts");
const { getCourse } = loadWeb("lib/data/learn.ts");
const { serializeBlock } = loadWeb("lib/db/seed.ts");
const { deserializeBlock } = loadWeb("lib/db/courses.ts");
const samples = require("../../apps/web/src/lib/compute/verified-testing-examples.json");
afterEach(() => mock.restoreAll());

test("all field cases preserve the authored observations and have current saved results", () => {
  for (const scenario of LEVELLING_CASES) {
    const body = levellingCaseBody(scenario.id);
    assert.deepEqual(body.lvlStations, scenario.inputs.stations);
    const spec = testing.getTestingExamples().find((item) => item.exampleId === scenario.id);
    const saved = samples[testing.testingExampleKey(spec)];
    assert.equal(saved.example.title, scenario.title);
    assert.equal(saved.example.provenance.moduleVersion, spec.version);
    assert.deepEqual(saved.example.checks.filter((item) => !item.passed).map((item) => item.name), scenario.expectedFailures);
    assert.ok(saved.example.assumptions.includes(scenario.context));
  }
  const input = levellingCaseBody(LEVELLING_CASES[0].id);
  input.lvlStations[0].bs = 99;
  assert.notEqual(levellingCaseBody(LEVELLING_CASES[0].id).lvlStations[0].bs, 99);
});

test("saved anomaly examples must fail only their declared check", async () => {
  const spec = testing.getTestingExamples().find((item) => item.exampleId === "closure-failure");
  const example = structuredClone(samples[testing.testingExampleKey(spec)].example);
  example.checks.push({name: "arithmetic_check_broken", passed: false, detail: "Unexpected failure"});
  mock.method(compute, "runCompute", async () => ({source: "engine", example}));
  await assert.rejects(testing.computeTestingExample(spec), /differ from the expected/);
});

test("a successful result cannot replace the deliberately rejected closure case", async () => {
  const spec = testing.getTestingExamples().find((item) => item.exampleId === "closure-failure");
  const example = structuredClone(samples[testing.testingExampleKey(spec)].example);
  example.status = "ok";
  example.checks.forEach((check) => { check.passed = true; });
  mock.method(compute, "runCompute", async () => ({source: "engine", example}));
  await assert.rejects(testing.computeTestingExample(spec), /differ from the expected/);
});

test("field lesson preserves the earlier lesson IDs and includes all generated cases", () => {
  const course = getCourse("levelling-reduction");
  assert.deepEqual(course.lessons.map((lesson) => lesson.id), ["reduced-level", "collimation-checks", "misclosure-adjust", "field-decisions"]);
  const worked = course.lessons[3].blocks.filter((block) => block.kind === "worked");
  assert.equal(worked.length, 3);
  assert.deepEqual(worked.map((block) => block.example.title), LEVELLING_CASES.map((scenario) => scenario.title));
  assert.equal(course.quiz.filter((question) => question.topic === "field-decisions").length, 3);
  for (const [index, block] of worked.entries()) {
    const serialized = serializeBlock(block);
    assert.equal(serialized.content.exampleRef, `svy.levelling:${LEVELLING_CASES[index].id}`);
    const restored = deserializeBlock(serialized);
    assert.equal(restored.kind, "worked");
    assert.deepEqual(restored.example, block.example);
  }
});
