/** Generate the platform's fallback examples from the running Python engine.
 * Set COMPUTE_URL; use --check in verification to detect stale checked-in data. */
const fs = require("node:fs");
const path = require("node:path");
const loadWeb = require("./web-runtime.cjs");
const { getTestingExamples, computeTestingExample, testingExampleKey } = loadWeb("lib/db/testing-seed.ts");

(async () => {
  const examples = {};
  for (const spec of getTestingExamples()) {
    const outcome = await computeTestingExample(spec);
    examples[testingExampleKey(spec)] = {
      example: outcome.example,
      inputPayload: outcome.inputPayload,
      inputHash: outcome.inputHash,
      slugBasis: outcome.slugBasis,
      engineVersion: outcome.engineVersion,
    };
  }
  const file = path.resolve(
    __dirname,
    "../../apps/web/src/lib/compute/verified-testing-examples.json",
  );
  // One module per line keeps generated diffs localized and avoids thousands of plot lines.
  const content =
    "{\n" +
    Object.entries(examples)
      .map(
        ([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`,
      )
      .join(",\n") +
    "\n}\n";
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== content)
      throw new Error(
        "Fallback examples are stale. Regenerate them from the current engine.",
      );
    console.log(
      `Verified ${Object.keys(examples).length} reproducible fallback examples.`,
    );
  } else {
    fs.writeFileSync(file, content);
    console.log(
      `Generated ${Object.keys(examples).length} fallback examples (${Buffer.byteLength(content)} bytes).`,
    );
  }
})().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
