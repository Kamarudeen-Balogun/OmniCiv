// Picker/catalog coverage: the wizard picker (METHOD_CONFIGS) must list every
// live catalog method, and every wizard config must have a live catalog entry.
// Regression guard for the 2026-12-03 picker report (live check saw only the
// pre-wiring methods): the picker and the catalog are two different lists
// (bundle vs DB-backed code list), so a wiring gap used to be invisible
// until a live check. Pure source parse — no app boot needed.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const webRoot = path.resolve(__dirname, "../../apps/web");
const wizardSrc = fs.readFileSync(
  path.join(webRoot, "src/components/analyses/NewAnalysisWizard.tsx"),
  "utf8",
);
const methodsSrc = fs.readFileSync(path.join(webRoot, "src/lib/data/methods.ts"), "utf8");

function parseConfigs(src) {
  const start = src.indexOf("const METHOD_CONFIGS");
  let depth = 0;
  const i = src.indexOf("{", start);
  let end = -1;
  for (let j = i; j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}") {
      depth--;
      if (depth === 0) {
        end = j;
        break;
      }
    }
  }
  const body = src.slice(i, end);
  const re = /^  "?([a-z0-9-]+)"?: \{/gm;
  const starts = [];
  let m;
  while ((m = re.exec(body)) !== null) starts.push({ key: m[1], idx: m.index });
  const configs = new Map();
  for (let k = 0; k < starts.length; k++) {
    const seg = body.slice(starts[k].idx, k + 1 < starts.length ? starts[k + 1].idx : body.length);
    configs.set(starts[k].key, {
      moduleKey: (seg.match(/moduleKey: "([^"]+)"/) || [])[1] ?? "",
      domainKey: (seg.match(/domainKey: "([^"]+)"/) || [])[1] ?? "",
      name: (seg.match(/name: "([^"]+)"/) || [])[1] ?? "",
    });
  }
  return configs;
}

function parseCatalog(src) {
  const arrBody = src.slice(src.indexOf("export const METHODS"));
  const blocks = [];
  let d = 0;
  let cur = "";
  let inEntry = false;
  for (const line of arrBody.split("\n")) {
    if (!inEntry) {
      if (/^\s*\{/.test(line)) {
        inEntry = true;
        cur = line + "\n";
        d = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
        if (d === 0) {
          blocks.push(cur);
          inEntry = false;
        }
      }
      continue;
    }
    cur += line + "\n";
    d += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    if (d === 0) {
      blocks.push(cur);
      inEntry = false;
    }
  }
  const catalog = [];
  for (const b of blocks) {
    const id = (b.match(/id: "([^"]+)"/) || [])[1];
    if (!id) continue;
    catalog.push({
      id,
      domain: (b.match(/domain: "([^"]+)"/) || [])[1] ?? "?",
      status: (b.match(/status: "([^"]+)"/) || [])[1] ?? "?",
      moduleKey: (b.match(/moduleKey: "([^"]+)"/) || [])[1],
      hrefMethod: (b.match(/href: "\/analyses\/new\?method=([^"&]+)/) || [])[1],
    });
  }
  return catalog;
}

const configs = parseConfigs(wizardSrc);
const catalog = parseCatalog(methodsSrc);
const live = catalog.filter((c) => c.status === "live");

test("every live catalog method has a wizard config (picker can list it)", () => {
  const missing = live.filter((c) => !configs.has(c.hrefMethod ?? c.id));
  assert.deepEqual(
    missing.map((c) => `${c.id} (${c.domain}, ${c.moduleKey ?? "no module"})`),
    [],
    "live catalog methods with no wizard config — the picker hides them",
  );
});

test("every wizard config has a live catalog entry", () => {
  const liveModuleKeys = new Set(live.map((c) => c.moduleKey).filter(Boolean));
  const orphaned = [...configs.entries()]
    .filter(([, c]) => c.moduleKey && !liveModuleKeys.has(c.moduleKey))
    .map(([alias, c]) => `${alias} (${c.moduleKey})`);
  assert.deepEqual(orphaned, [], "wizard configs with no live catalog entry");
});

test("picker search finds the methods the live check searched for", () => {
  const hay = (c) => [c.name, c.moduleKey, c.domainKey].join(" ").toLowerCase();
  for (const [q, want] of [
    ["pavement", ["pavement-traffic", "pavement-flexible", "pavement-rigid"]],
    ["esal", ["pavement-traffic"]],
    ["rapid", ["rapid-sand-filter"]],
    ["disinfection", ["disinfection-ct"]],
  ]) {
    const hits = [...configs.entries()].filter(([, c]) => hay(c).includes(q)).map(([a]) => a);
    assert.deepEqual(hits.sort(), want.sort(), `search "${q}"`);
  }
});

test("picker browse lists cover every domain's live methods", () => {
  const byDomain = new Map();
  for (const [alias, c] of configs) {
    const list = byDomain.get(c.domainKey) ?? [];
    list.push(alias);
    byDomain.set(c.domainKey, list);
  }
  for (const [domain, list] of byDomain) {
    assert.ok(list.length > 0, `${domain} has no picker methods`);
  }
  assert.deepEqual(
    [...byDomain.get("transportation")].sort(),
    ["highway-capacity", "horizontal-curve", "pavement-flexible", "pavement-rigid", "pavement-traffic", "sight-distance", "signal-timing", "vertical-curve"],
  );
  assert.deepEqual(
    [...byDomain.get("environmental")].sort(),
    ["disinfection-ct", "do-sag", "rapid-sand-filter", "sedimentation"],
  );
});

test("every wizard config domainKey is an offered DOMAINS key (no orphan department)", () => {
  // A config whose domainKey matches no DOMAINS entry would be counted
  // by the grouping above yet never rendered under any department —
  // exactly the silent-hide failure the 2026-12-03 picker report
  // looked like. Parse the offered keys from methods.ts.
  const domainKeys = new Set(
    [...methodsSrc.matchAll(/\{ key: "([a-z]+)"/g)].map((m) => m[1]),
  );
  assert.ok(domainKeys.size > 0, "no DOMAINS keys parsed");
  const orphans = [...configs.entries()]
    .filter(([, c]) => !domainKeys.has(c.domainKey))
    .map(([alias, c]) => `${alias} (${c.domainKey})`);
  assert.deepEqual(orphans, [], "configs with a domainKey no department offers");
  for (const key of domainKeys) {
    assert.ok(
      [...configs.values()].some((c) => c.domainKey === key),
      `department ${key} has no picker methods`,
    );
  }
});

test("per-domain picker counts match the live catalog (known cross-domain rows excepted)", () => {
  // The picker groups METHOD_CONFIGS by domainKey; the catalog counts
  // live METHODS rows. They agree everywhere except:
  // (a) Geotech, where three live catalog rows are modes inside one wizard
  // method (retaining-wall-stability → lateral-earth-pressure,
  // consolidation-rate → consolidation, spt-correlation +
  // cpt-interpretation → spt-cpt-correlation) and share its href;
  // (b) water-demand + sewer-design, whose catalog domain is
  // "environmental" (the catalog's Water supply / Wastewater categories)
  // while the wizard picks them under the hydraulics department — a
  // deliberate split from the G4 wiring spec §3, not a wiring gap.
  const pickerCounts = new Map();
  for (const [, c] of configs) pickerCounts.set(c.domainKey, (pickerCounts.get(c.domainKey) ?? 0) + 1);
  const catalogCounts = new Map();
  for (const c of live) catalogCounts.set(c.domain, (catalogCounts.get(c.domain) ?? 0) + 1);
  const expected = {
    geotechnical: [16, 19],
    structural: [28, 28],
    hydraulics: [12, 10],
    transportation: [8, 8],
    materials: [6, 6],
    surveying: [4, 4],
    environmental: [4, 6],
    mathematics: [3, 3],
  };
  for (const [domain, [picker, catalog]] of Object.entries(expected)) {
    assert.equal(pickerCounts.get(domain), picker, `${domain} picker count`);
    assert.equal(catalogCounts.get(domain), catalog, `${domain} live catalog count`);
  }
});
