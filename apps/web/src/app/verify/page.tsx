import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VerifyEnginePanel } from "@/components/verify/VerifyEnginePanel";
import { listPublishedExamples } from "@/lib/compute/verify-examples";

export const metadata: Metadata = {
  title: "Verify the engine",
  description:
    "Don't take our word for it: pick a published worked example, re-run it through the live OmniCiv engine, and compare every headline result against the published values.",
  alternates: { canonical: "/verify" },
  openGraph: {
    title: "Verify the OmniCiv engine",
    description:
      "Pick a published worked example, re-run it through the live engine, and compare every headline result against the published values — no account needed.",
    url: "/verify",
    type: "website",
  },
};

/**
 * /verify — the public engine-verification page. No sign-in, no project:
 * anyone can pick one of the 31 published worked examples, see its inputs
 * and published headline results, and re-run it through the live engine.
 * The verdict compares every headline result (±1e-6); the fresh worked
 * calculation is shown in full so the derivation can be followed by hand.
 *
 * The examples are the same golden set the wizard shows — generated from
 * the live engine, stored with their exact inputs and input hashes. If a
 * re-run ever disagrees with the published values, the page says so
 * plainly instead of hiding the drift.
 */
export default function VerifyEnginePage() {
  const examples = listPublishedExamples();
  return (
    <div className="min-h-dvh bg-bg text-text">
      <SiteHeader />

      <main>
        <section className="border-b border-border">
          <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">
              Don&apos;t take our word for it
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
              Verify the engine
            </h1>
            <p className="mt-3 max-w-2xl text-base text-muted">
              Every method on OmniCiv publishes a worked example with its inputs and headline
              results. Pick one, re-run it through the live engine, and see whether every number
              comes back the same. No account, no project — the verification is the point.
            </p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
          <VerifyEnginePanel examples={examples} />
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
