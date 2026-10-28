/** Run from the repo root with Node's --env-file=apps/web/.env.local.
 * Defaults to a read-only plan; --apply refreshes the verified testing account.
 * --method and --course optionally publish only the changed reference content. */
const loadWeb = require("./web-runtime.cjs");
const { getAdminClient } = loadWeb("lib/supabase/admin.ts");
const { DEMO_USER_ID, DEMO_WORKSPACE_ID } = loadWeb("lib/demo.ts");
const { getTestingExamples, refreshTestingExample } = loadWeb(
  "lib/db/testing-seed.ts",
);
const { syncReferenceCatalog } = loadWeb("lib/db/catalog-sync.ts");
const args = process.argv.slice(2);
const value = (flag) => args[args.indexOf(flag) + 1];

(async () => {
  const expectedEmail = args.includes("--email") ? value("--email") : null;
  if (!expectedEmail || expectedEmail.startsWith("--"))
    throw new Error(
      "Pass --email to verify the testing account before proceeding.",
    );
  const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (url.hostname !== "fdphksquwusmblpiumwp.supabase.co")
    throw new Error("This script targets the OmniCiv project only.");
  const db = getAdminClient();
  const { data, error } = await db.auth.admin.getUserById(DEMO_USER_ID);
  if (error || data.user.email?.toLowerCase() !== expectedEmail.toLowerCase())
    throw new Error("Testing identity/email mismatch.");
  const { data: membership, error: memberError } = await db
    .from("memberships")
    .select("role")
    .eq("user_id", DEMO_USER_ID)
    .eq("workspace_id", DEMO_WORKSPACE_ID)
    .maybeSingle();
  if (memberError || membership?.role !== "owner")
    throw new Error("Testing workspace ownership mismatch.");
  const examples = getTestingExamples().filter(
    (m) => !args.includes("--module") || m.key === value("--module"),
  );
  if (!examples.length) throw new Error("No matching testing module.");
  console.log(
    JSON.stringify({
      project: url.hostname,
      account: expectedEmail,
      examples: examples.length,
      apply: args.includes("--apply"),
    }),
  );
  if (!args.includes("--apply")) return;
  if (args.includes("--method") || args.includes("--course")) {
    const report = await syncReferenceCatalog({
      methodIds: args.includes("--method") ? [value("--method")] : [],
      courseIds: args.includes("--course") ? [value("--course")] : [],
    });
    console.log(JSON.stringify({ catalog: report }));
  }
  let failures = 0;
  const ctx = {
    db,
    userId: DEMO_USER_ID,
    workspaceId: DEMO_WORKSPACE_ID,
    isDemo: true,
  };
  for (const example of examples) {
    try {
      console.log(
        JSON.stringify(await refreshTestingExample(ctx, example.key, example.exampleId)),
      );
    } catch (err) {
      failures++;
      console.error(
        JSON.stringify({ module: example.key, error: err.message }),
      );
    }
  }
  if (failures) process.exitCode = 1;
})().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});
