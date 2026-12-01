const { test, afterEach, mock } = require("node:test");
const assert = require("node:assert/strict");
const loadWeb = require("../scripts/web-runtime.cjs");
const context = loadWeb("lib/db/context.ts");
const compute = loadWeb("lib/compute/run.ts");
const testing = loadWeb("lib/db/testing-seed.ts");
const catalog = loadWeb("lib/db/catalog-sync.ts");
const analyses = loadWeb("lib/db/analyses.ts");
const route = loadWeb("app/api/dev/seed/route.ts");
const samples = require("../../apps/web/src/lib/compute/verified-testing-examples.json");
const originalToken = process.env.SEED_TOKEN;
afterEach(() => {
  mock.restoreAll();
  if (originalToken === undefined) delete process.env.SEED_TOKEN;
  else process.env.SEED_TOKEN = originalToken;
});

function session(role = "admin") {
  const ctx = {
    userId: "session-user",
    workspaceId: "session-workspace",
    isDemo: false,
    db: {
      from: () => ({
        select: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: { role_global: role } }),
          }),
        }),
      }),
    },
  };
  mock.method(context, "getDbContext", async () => ctx);
  return ctx;
}
const request = (query = "") =>
  new Request(`http://localhost/api/dev/seed${query}`);

test("every registered module has a current saved fallback, trace and matching provenance", () => {
  const modules = testing.getTestingExamples();
  assert.equal(Object.keys(samples).length, modules.length);
  for (const spec of modules) {
    const sample = samples[testing.testingExampleKey(spec)];
    assert.equal(sample.example.provenance.moduleKey, spec.key);
    assert.equal(sample.example.provenance.moduleVersion, spec.version);
    assert.equal(sample.example.status, ["closure-failure", "poor-closure"].includes(spec.exampleId) ? "anomaly" : "ok");
    assert.ok(sample.example.results.length && sample.example.steps.length);
    assert.ok(sample.inputHash && sample.engineVersion && sample.inputPayload);
  }
});

test("GET is read-only even with a seed token configured for ops", async () => {
  process.env.SEED_TOKEN = "test-only-token";
  session();
  const writes = mock.method(catalog, "syncReferenceCatalog", () => {
    throw Error("Unexpected write");
  });
  const response = await route.GET(request());
  assert.equal(response.status, 200);
  assert.equal(
    (await response.json()).examples.length,
    testing.getTestingExamples().length,
  );
  assert.equal(writes.mock.callCount(), 0);
});

test("non-admin and unauthenticated callers cannot seed", async () => {
  session("user");
  assert.equal((await route.POST(request("?scope=catalog"))).status, 403);
  mock.restoreAll();
  mock.method(context, "getDbContext", async () => {
    throw Error("No session");
  });
  assert.equal((await route.GET(request())).status, 403);
});

test("example refresh targets the signed-in workspace, never a submitted identity", async () => {
  const ctx = session();
  const refresh = mock.method(
    testing,
    "refreshTestingExample",
    async (received, key) => {
      assert.equal(received, ctx);
      assert.equal(key, "struct.truss");
      return { key, changed: true };
    },
  );
  const response = await route.POST(
    request("?scope=examples&module=struct.truss&userId=another-user"),
  );
  assert.equal(response.status, 200);
  assert.equal(refresh.mock.callCount(), 1);
});

test("invalid scopes/modules/courses do not invoke catalog writes", async () => {
  session();
  const writes = mock.method(catalog, "syncReferenceCatalog", () => {
    throw Error("Unexpected write");
  });
  for (const query of [
    "?scope=full",
    "?scope=examples&module=unknown",
    "?scope=examples&module=svy.levelling&example=unknown",
    "?scope=examples&module=struct.truss&example=road-control",
    "?scope=catalog&part=course&course=unknown",
    "?scope=catalog&part=unknown",
  ]) {
    assert.equal((await route.POST(request(query))).status, 400);
  }
  assert.equal(writes.mock.callCount(), 0);
});

test("course publishing is confined to the selected reference course", async () => {
  session();
  mock.method(catalog, "syncReferenceCatalog", async (options) => {
    assert.deepEqual(options, { courseIds: ["truss-analysis"] });
    return { learning_paths: 1, lessons: 3 };
  });
  assert.equal(
    (
      await route.POST(
        request("?scope=catalog&part=course&course=truss-analysis"),
      )
    ).status,
    200,
  );
});

test("engine failures never save a fallback as a refreshed calculation", async () => {
  mock.method(compute, "runCompute", async () => ({
    source: "verified-example",
    unavailable: { message: "Engine offline" },
  }));
  const ctx = {
    db: {
      from: () => {
        throw Error("Unexpected database access");
      },
    },
  };
  await assert.rejects(
    testing.refreshTestingExample(ctx, "struct.truss"),
    /Engine offline/,
  );
});

test("stale engine versions are rejected before database writes", async () => {
  const example = structuredClone(samples["struct.truss"].example);
  example.provenance.moduleVersion = "old-version";
  mock.method(compute, "runCompute", async () => ({
    source: "engine",
    example,
  }));
  const ctx = {
    db: {
      from: () => {
        throw Error("Unexpected database access");
      },
    },
  };
  await assert.rejects(
    testing.refreshTestingExample(ctx, "struct.truss"),
    /Deploy the matching engine/,
  );
});

test("identical complete snapshots keep their IDs and are not rewritten", async () => {
  const sample = structuredClone(samples["struct.truss"]);
  mock.method(compute, "runCompute", async () => ({
    ...structuredClone(sample),
    source: "engine",
    moduleKey: "struct.truss",
    domain: "structural",
  }));
  const writes = mock.method(analyses, "persistAnalysis", () => {
    throw Error("Existing snapshot must not be rewritten");
  });
  const rows = {
    compute_modules: { version: "0.1.0" },
    projects: { id: "project", workspace_id: "workspace" },
    analyses: {
      id: "stable-id",
      analysis_results: sample.example.results.map((_, i) => ({
        id: i,
        calculation_steps: i
          ? []
          : sample.example.steps.map((_, j) => ({ id: j })),
      })),
      provenance_records: [{ id: "provenance" }],
      plots: [{ id: "plot" }],
    },
  };
  const ctx = {
    userId: "user",
    workspaceId: "workspace",
    db: {
      from: (table) => {
        const query = {
          select: () => query,
          eq: () => query,
          maybeSingle: async () => ({ data: rows[table] }),
        };
        return query;
      },
    },
  };
  const first = await testing.refreshTestingExample(ctx, "struct.truss");
  const second = await testing.refreshTestingExample(ctx, "struct.truss");
  assert.equal(first.changed, false);
  assert.equal(second.slug, first.slug);
  assert.equal(writes.mock.callCount(), 0);
});

test("fallback carries the example's inputs and hash, not rejected user inputs", async () => {
  const engine =
    require("../../apps/web/src/lib/compute/verified-testing-examples.json")[
      "struct.beam_simply_supported"
    ];
  const outcome = await compute.runCompute({ module: "beam", span: -99 });
  assert.equal(outcome.source, "verified-example");
  assert.equal(outcome.inputHash, engine.inputHash);
  assert.deepEqual(outcome.inputPayload, engine.inputPayload);
  assert.deepEqual(outcome.example, engine.example);
});
