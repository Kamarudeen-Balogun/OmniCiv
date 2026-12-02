import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { TryItDemo } from "@/components/landing/TryItDemo";

export const metadata: Metadata = {
  title: "Try it — run one real calculation",
  description:
    "A beam of your choice — simply supported, cantilever or custom supports, with your own loads. Change the numbers, run it live on the OmniCiv engine — no account needed.",
  alternates: { canonical: "/try" },
  openGraph: {
    title: "Try OmniCiv — run one real calculation",
    description:
      "Build a beam — pick the supports, add your own loads — run it live on the engine, and check the full working, 2D diagrams and 3D view — no account needed.",
    url: "/try",
    type: "website",
  },
};

/**
 * /try — the public try-it page. The landing page's interactive practice
 * calculation lives here now, so the homepage stays compact: the same
 * live-engine beam demo, nothing saved, no account needed. Listed in the
 * middleware public paths and the footer Product column, like /verify.
 *
 * `?highlight=run` (linked from the homepage's guided first step) rings the
 * Run button and scrolls it into view. The demo is always prefilled with
 * the standard 8 m beam, so no example parameter is needed.
 */
export default function TryItPage({
  searchParams,
}: {
  searchParams?: { highlight?: string };
}) {
  return (
    <div className="min-h-dvh bg-bg text-text">
      <SiteHeader />

      <main>
        <section className="border-b border-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
            <div className="mb-8 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">Try it now</p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                Run one real calculation — no account needed
              </h2>
              <p className="mx-auto mt-2 max-w-xl text-sm text-muted">
              A beam of your choice — simply supported, cantilever or custom supports, with your own
              loads — prefilled with the verified worked example. Change the numbers, run it, and
              check the full working, 2D diagrams and 3D view — computed live by the engine, not a
              screenshot.
            </p>
            </div>
            <TryItDemo highlightRun={searchParams?.highlight === "run"} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
