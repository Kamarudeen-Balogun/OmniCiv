import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CryptoDonations } from "@/components/site/CryptoDonations";
import {
  DONATE_URL,
  fetchDonationSummary,
} from "@/lib/db/donations";
import {
  DONATIONS_OPEN,
  MONTHLY_GOAL_USD_CENTS,
  formatDonationAmount,
  type DonationRow,
} from "@/lib/donations";

// Live totals — the wall and the month's progress must reflect the DB.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Donate — Keep OmniCiv always-on",
  description:
    "OmniCiv is free and runs on Render's free tier, which sleeps after 15 minutes idle. Donations pay for always-on hosting — $21 a month keeps all three services awake.",
  alternates: { canonical: "/donate" },
};

/** What the monthly goal pays for, line by line (Render's published prices,
 *  checked late November 2026). */
const GOAL_LINES = [
  { service: "Web app", plan: "Starter — 0.5 CPU, 512 MB, always-on", cost: 7 },
  { service: "Compute engine", plan: "Starter — 0.5 CPU, 512 MB, always-on", cost: 7 },
  { service: "Orchestrator", plan: "Starter — 0.5 CPU, 512 MB, always-on", cost: 7 },
];

function donorDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

function Wall({ donations }: { donations: DonationRow[] }) {
  if (donations.length === 0) {
    return (
      <p className="text-sm text-muted">
        No donations yet — be the first. Every gift, whatever the size, is listed here (or as Anonymous, if
        you prefer).
      </p>
    );
  }
  return (
    <ul className="divide-y divide-border">
      {donations.map((d) => (
        <li key={d.id} className="py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-medium">
              {d.donor_name ?? "Anonymous"}{" "}
              <span className="font-normal text-muted">gave {formatDonationAmount(d.amount_minor, d.currency)}</span>
            </p>
            <p className="text-xs text-faint">{donorDate(d.created_at)}</p>
          </div>
          {d.message ? <p className="mt-1 text-sm text-muted">&ldquo;{d.message}&rdquo;</p> : null}
        </li>
      ))}
    </ul>
  );
}

export default async function DonatePage() {
  const summary = await fetchDonationSummary();
  const goalDollars = MONTHLY_GOAL_USD_CENTS / 100;
  const raisedDollars = summary.monthTotalCents / 100;
  const pct = Math.min(100, Math.round((summary.monthTotalCents / MONTHLY_GOAL_USD_CENTS) * 100));
  const reached = summary.monthTotalCents >= MONTHLY_GOAL_USD_CENTS;

  return (
    <div className="min-h-dvh">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-10 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-faint">Support OmniCiv</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Keep OmniCiv always-on</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          OmniCiv is free to use and runs on Render&apos;s free tier — which puts every service to sleep after
          15 minutes idle. The first visit after a sleep waits on a cold start, and the platform cannot hold
          many people at once. Donations pay for always-on hosting, so the app answers straight away, for
          everyone. Nothing on OmniCiv is paywalled, and donations change nothing about what you can use.
        </p>

        {/* Coming soon — donations are not open yet (DONATIONS_OPEN). */}
        {!DONATIONS_OPEN ? (
          <div className="card mt-6 border-accent bg-accent-soft/50 p-5" role="status">
            <h2 className="font-semibold">Donations coming soon</h2>
            <p className="mt-2 text-sm text-muted">
              We&apos;re setting up payment options — donations open soon.
            </p>
          </div>
        ) : null}

        {/* Monthly goal */}
        <section className="card mt-8 p-5" aria-label="Monthly hosting goal">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-semibold">
              {summary.monthLabel}: ${raisedDollars.toFixed(raisedDollars % 1 === 0 ? 0 : 2)} of ${goalDollars} raised
            </h2>
            <p className="text-sm text-muted">{reached ? "Goal reached — thank you." : `${pct}% of the month`}</p>
          </div>
          <p className="mt-1 text-sm font-medium">$21 = one month of always-on hosting</p>
          <div
            className="mt-3 h-3 overflow-hidden rounded-full bg-surface-2"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`$${raisedDollars} of $${goalDollars} raised in ${summary.monthLabel}`}
          >
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          <p className="mt-3 text-sm text-muted">
            ${goalDollars} covers one month of always-on hosting for all three services. If the month&apos;s
            goal is met, extra gifts roll to the next month — or to bigger instances when the load needs
            them.
          </p>
          <ul className="mt-4 divide-y divide-border border-t border-border">
            {GOAL_LINES.map((l) => (
              <li key={l.service} className="flex items-baseline justify-between gap-4 py-2 text-sm">
                <span>
                  <span className="font-medium">{l.service}</span>{" "}
                  <span className="text-muted">{l.plan}</span>
                </span>
                <span className="shrink-0 font-medium">${l.cost}/mo</span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            Next step up: <strong className="font-semibold text-text">$39 a month</strong> — the web app on
            the Standard instance (1 CPU, 2 GB) with the compute engine and orchestrator on Starter. That is
            the headroom for a hundred people using the platform at once.
          </p>
        </section>

        {/* Give — gated by DONATIONS_OPEN: while donations are closed this
            section is only a short coming-soon note (no Donate button, no
            donate-by-email link). The "Sponsor one month" button names the
            month it covers (shutdown re-run improvement, Tunde: one tap,
            $21 = one month of always-on hosting). While donations are
            closed the button is disabled and says so honestly — it names
            the month it WILL cover and takes no money. */}
        <section className="card mt-6 p-5" aria-label="How to donate">
          <h2 className="font-semibold">Give</h2>
          <div className="mt-3">
            <p className="text-sm font-medium">Sponsor one month — {summary.monthLabel} · $21</p>
            <p className="mt-1 text-sm text-muted">
              One tap covers {summary.monthLabel} of always-on hosting for all three services.
            </p>
            {!DONATIONS_OPEN ? (
              <>
                <button type="button" disabled className="btn btn-primary mt-4 h-11 px-5 disabled:cursor-not-allowed disabled:opacity-50">
                  Sponsor {summary.monthLabel} — $21 · Coming soon
                </button>
                <p className="mt-2 text-xs text-faint">
                  Donations are not open yet — this will cover {summary.monthLabel} once they open.
                  No payment is taken.
                </p>
              </>
            ) : DONATE_URL ? (
              <a href={DONATE_URL} target="_blank" rel="noreferrer" className="btn btn-primary mt-4 h-11 px-5">
                Sponsor {summary.monthLabel} — $21
              </a>
            ) : (
              <a
                href={`mailto:kamarudeen@codeflowx.dev?subject=${encodeURIComponent(`Sponsor ${summary.monthLabel} — OmniCiv hosting ($21)`)}`}
                className="btn btn-primary mt-4 h-11 px-5"
              >
                Sponsor {summary.monthLabel} — $21
              </a>
            )}
          </div>
          {!DONATIONS_OPEN ? (
            <p className="mt-4 text-sm text-muted">
              Donations are not open yet — check back soon.
            </p>
          ) : DONATE_URL ? (
            <>
              <p className="mt-4 text-sm text-muted">
                Donations go through the payment link below. The gift is recorded on this page once it is
                received.
              </p>
              <a href={DONATE_URL} target="_blank" rel="noreferrer" className="btn btn-primary mt-4 h-11 px-5">
                Donate
              </a>
              <p className="mt-3 text-xs text-faint">
                Prices are Render&apos;s published rates, checked late November 2026. Questions about a
                donation?{" "}
                <a href="mailto:kamarudeen@codeflowx.dev" className="underline">
                  kamarudeen@codeflowx.dev
                </a>
              </p>
            </>
          ) : (
            <>
              <p className="mt-4 text-sm text-muted">
                The online donation link is being set up. To give in the meantime, write to the project
                owner — every gift is recorded on this page once it is received, under your name or as
                Anonymous, whichever you prefer.
              </p>
              <a
                href="mailto:kamarudeen@codeflowx.dev?subject=OmniCiv%20donation"
                className="btn btn-primary mt-4 h-11 px-5"
              >
                Donate by email
              </a>
              <p className="mt-3 text-xs text-faint">
                Prices are Render&apos;s published rates, checked late November 2026. Questions about a
                donation?{" "}
                <a href="mailto:kamarudeen@codeflowx.dev" className="underline">
                  kamarudeen@codeflowx.dev
                </a>
              </p>
            </>
          )}
        </section>

        {/* Donate with crypto — gated by DONATIONS_OPEN: while donations
            are closed this is only a short coming-soon note (no addresses
            displayed). The full section is built and appears on the flip. */}
        {DONATIONS_OPEN ? (
          <CryptoDonations />
        ) : (
          <section className="card mt-6 p-5" aria-label="Donate with crypto">
            <h2 className="font-semibold">Donate with crypto</h2>
            <p className="mt-2 text-sm text-muted">
              Crypto donations are not open yet — check back soon.
            </p>
          </section>
        )}

        {/* Donor wall */}
        <section className="mt-10" aria-label="Donors">
          <h2 className="text-lg font-semibold">Thank you</h2>
          <div className="mt-3">
            <Wall donations={summary.donations} />
          </div>
          {!summary.ready ? (
            <p className="mt-3 text-xs text-faint">Donation records are being set up.</p>
          ) : null}
        </section>

        {/* Where the money goes */}
        <section className="mt-10" aria-label="Where the money goes">
          <h2 className="text-lg font-semibold">Where the money goes</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-muted">
            <li>Hosting only — Render instances for the web app, the compute engine and the orchestrator.</li>
            <li>No salaries, no ads, no paywall. OmniCiv stays free for every student and engineer.</li>
            <li>
              Amounts are shown exactly as given, in the currency given. Nothing is converted — a $21 gift
              is $21 of hosting, not an estimate.
            </li>
            <li>
              Refunded gifts leave the wall and the monthly total; the record itself is kept, marked
              refunded.
            </li>
          </ul>
          <p className="mt-6 text-sm">
            <Link href="/docs" className="underline">
              Read how OmniCiv works
            </Link>{" "}
            <span className="text-faint">·</span>{" "}
            <Link href="/learn" className="underline">
              Start learning
            </Link>
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
