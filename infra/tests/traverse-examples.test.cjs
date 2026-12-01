const { test, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const loadWeb = require("../scripts/web-runtime.cjs");
const testing = loadWeb("lib/db/testing-seed.ts");
const compute = loadWeb("lib/compute/run.ts");
const { TRAVERSE_CASES, traverseCaseBody } = loadWeb("lib/compute/traverse-cases.ts");
const { getCourse } = loadWeb("lib/data/learn.ts");
const { serializeBlock } = loadWeb("lib/db/seed.ts");
const { deserializeBlock } = loadWeb("lib/db/courses.ts");
const samples = require("../../apps/web/src/lib/compute/verified-testing-examples.json");
afterEach(() => mock.restoreAll());

test("all field cases preserve the authored observations and have current saved results", () => {
  for (const scenario of TRAVERSE_CASES) {
    const body = traverseCaseBody(scenario.id);
    assert.deepEqual(body.legs, scenario.inputs.legs);
    assert.equal(body.travMinPrecision, scenario.inputs.min_precision ?? null);
    const spec = testing.getTestingExamples().find((item) => item.exampleId === scenario.id);
    const saved = samples[testing.testingExampleKey(spec)];
    assert.equal(saved.example.title, scenario.title);
    assert.equal(saved.example.provenance.moduleVersion, spec.version);
    assert.deepEqual(saved.example.checks.filter((item) => !item.passed).map((item) => item.name), scenario.expectedFailures);
    assert.ok(saved.example.assumptions.includes(scenario.context));
  }
  const input = traverseCaseBody(TRAVERSE_CASES[0].id);
  input.legs[0].length = 999;
  assert.notEqual(traverseCaseBody(TRAVERSE_CASES[0].id).legs[0].length, 999);
});

test("saved anomaly examples must fail only their declared check", async () => {
  const spec = testing.getTestingExamples().find((item) => item.exampleId === "poor-closure");
  const example = structuredClone(samples[testing.testingExampleKey(spec)].example);
  example.checks.push({name: "polygon_simple_broken", passed: false, detail: "Unexpected failure"});
  mock.method(compute, "runCompute", async () => ({source: "engine", example}));
  await assert.rejects(testing.computeTestingExample(spec), /differ from the expected/);
});

test("a successful result cannot replace the deliberately rejected closure case", async () => {
  const spec = testing.getTestingExamples().find((item) => item.exampleId === "poor-closure");
  const example = structuredClone(samples[testing.testingExampleKey(spec)].example);
  example.status = "ok";
  example.checks.forEach((check) => { check.passed = true; });
  mock.method(compute, "runCompute", async () => ({source: "engine", example}));
  await assert.rejects(testing.computeTestingExample(spec), /differ from the expected/);
});

test("field lesson preserves the earlier lesson IDs and includes all generated cases", () => {
  const course = getCourse("traverse-surveying");
  assert.deepEqual(course.lessons.map((lesson) => lesson.id), ["traverse-closure", "bowditch-adjustment", "coordinates-area", "field-decisions"]);
  const worked = course.lessons[3].blocks.filter((block) => block.kind === "worked");
  assert.equal(worked.length, 3);
  assert.deepEqual(worked.map((block) => block.example.title), TRAVERSE_CASES.map((scenario) => scenario.title));
  assert.equal(course.quiz.filter((question) => question.topic === "field-decisions").length, 3);
  for (const [index, block] of worked.entries()) {
    const serialized = serializeBlock(block);
    assert.equal(serialized.content.exampleRef, `svy.traverse_bowditch:${TRAVERSE_CASES[index].id}`);
    const restored = deserializeBlock(serialized);
    assert.equal(restored.kind, "worked");
    assert.deepEqual(restored.example, block.example);
  }
});
