import type { Metadata } from "next";
import Link from "next/link";
import type { Route } from "next";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";

export const metadata: Metadata = {
  title: "Contact OmniCiv",
  description:
    "Contact OmniCiv — report a wrong calculation, ask about a course, bring OmniCiv to your school or class, or suggest a method or standard.",
  alternates: { canonical: "/contact" },
};

const TOPICS = [
  {
    title: "Report a wrong calculation",
    body: "Found a number that looks off? Send the analysis link (or the method, inputs and the value you expected) and it will be checked against the engine. Every report is reviewed — the flag on a saved analysis does the same thing from inside the app.",
  },
  {
    title: "Ask about a course or certificate",
    body: "Questions about a Learn course, a class test, a track exam or a certificate — including a certificate that will not verify.",
  },
  {
    title: "Bring OmniCiv to your school or class",
    body: "Lecturers and departments can run classes, set class tests and follow the leaderboard. Say which institution and which courses you teach.",
  },
  {
    title: "Suggest a method or standard",
    body: "A calculation, a code or a standard OmniCiv does not cover yet — name it, and say which clause or table it lives in so it can be built honestly, with a citation.",
  },
  {
    title: "Anything else",
    body: "Partnerships, press, or a bug that is not a calculation — write in and say what you ran into.",
  },
];

/**
 * /contact — a plain contact page. Email is the channel: the footer keeps
 * its mailto link, and this page gives the address, what to write about,
 * and what happens next.
 */
export default function ContactPage() {
  return (
    <div className="min-h-dvh bg-bg text-text">
      <SiteHeader />

      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 lg:py-14">
        <header className="mt-8 border-b border-border pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-faint">Contact</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Contact OmniCiv</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-muted">
            Every message is read by the person who builds OmniCiv. Write in with as much
            detail as you have — for a calculation, the analysis link and the value you
            expected are what make a fix fast.
          </p>
        </header>

        <div className="py-8">
          <section className="card mb-8 p-5">
            <h2 className="text-base font-semibold">Email</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">
              The fastest way to reach us — for a wrong number, a course question, or
              bringing OmniCiv to your class.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <a
                href="mailto:kamarudeen@codeflowx.dev?subject=OmniCiv%20—%20contact"
                className="btn btn-primary h-11 whitespace-nowrap"
              >
                Email kamarudeen@codeflowx.dev
              </a>
              <span className="break-all text-sm text-muted">kamarudeen@codeflowx.dev</span>
            </div>
          </section>

          <section>
            <h2 className="text-base font-semibold">What to contact about</h2>
            <ul className="mt-4 space-y-4">
              {TOPICS.map((t) => (
                <li key={t.title} className="rounded-xl border border-border bg-surface p-4">
                  <h3 className="text-sm font-semibold">{t.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{t.body}</p>
                </li>
              ))}
            </ul>
          </section>

          <p className="mt-8 text-sm leading-relaxed text-muted">
            Prefer to stay inside the app? A saved analysis has a &ldquo;Think a number is
            wrong?&rdquo; report card, and your reports are listed under{" "}
            <Link
              href={"/settings" as Route}
              className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary"
            >
              Settings
            </Link>
            .
          </p>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
