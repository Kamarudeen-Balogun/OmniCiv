import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { fetchSharedReport } from "@/lib/db/reports";
import { VerifiablePanel } from "@/components/compute/VerifiablePanel";
import { ReportExport } from "@/components/compute/ReportExport";
import type { ReportExportSection } from "@/components/compute/report-doc";
import { BoqSection } from "@/components/reports/BoqSection";
import { VerifyReportControl } from "@/components/reports/VerifyReportControl";
import { normalizeAccent } from "@/components/compute/report-doc";
import { publicAppUrl } from "@/lib/app-url";

/**
 * Public, read-only shared report at /r/<token>.
 *
 * This route sits OUTSIDE the (app) group, so it renders on the bare root layout
 * with NO app shell (no sidebar, no nav) — a clean document a recipient opens
 * without a login. The unguessable token is the whole authorization: middleware
 * lets /r/ through, and `fetchSharedReport` resolves the report via the
 * service-role client with no workspace scoping.
 *
 * It shows the SAME verified snapshot the private detail page does — every value
 * still comes straight from the analysis's stored result, rendered by the same
 * VerifiablePanel, and downloadable via the same exporter. Nothing recomputes and
 * there are NO edit controls (add/remove/rename/share). A revoked or unknown
 * token has no row, so the page 404s.
 */
export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: { token: string };
}): Promise<Metadata> {
  // A shared link is unguessable, not secret-forever — keep it out of indexes.
  // (We do NOT block it in robots.txt, so social unfurlers can still read these
  // tags and the sibling opengraph-image/twitter-image to build a rich preview.)
  const base: Metadata = { robots: { index: false, follow: false } };
  const report = await fetchSharedReport(params.token);
  if (!report) return { ...base, title: "Shared report" };
  const title = `${report.title} · ${report.projectName}`;
  const description =
    "A verified engineering report shared via OmniCiv — every value is cross-checkable from its worked steps.";
  return {
    ...base,
    title,
    description,
    openGraph: { title, description, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function SharedReportPage({ params }: { params: { token: string } }) {
  const report = await fetchSharedReport(params.token);
  if (!report) notFound();

  const orderedSections = report.sections.filter(
    (s) => (s.kind === "analysis" && s.example) || (s.kind === "boq" && s.boq),
  );
  // Export keeps section order: analysis sections carry their snapshot, the
  // bill carries its resolved lines. No edit controls here — read-only.
  const exportSections: ReportExportSection[] = report.sections.flatMap((s): ReportExportSection[] => {
    if (s.kind === "boq") return s.boq ? [{ label: s.label, boq: s.boq }] : [];
    return s.example ? [{ label: s.label, example: s.example }] : [];
  });

  const accent = normalizeAccent(report.branding.accent);
  const orgName = report.branding.orgName?.trim() || "OmniCiv";
  const tagline = report.branding.tagline?.trim() || "Verified engineering";
  const logo = report.branding.logoDataUrl;

  return (
    <div className="min-h-screen bg-bg">
      {/* Branded, read-only top bar — accent rule mirrors the exported cover */}
      <header
        className="border-b border-border bg-surface"
        style={{ borderTopColor: accent, borderTopWidth: 3 }}
      >
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {logo ? (
              // Sanitized data:image URL from workspace branding (never a remote href).
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logo}
                alt={`${orgName} logo`}
                className="h-9 w-auto max-w-[160px] object-contain"
              />
            ) : (
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white"
                style={{ background: accent }}
              >
                <Icon name="shield" size={18} />
              </span>
            )}
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-semibold" style={{ color: accent }}>
                {orgName}
              </p>
              <p className="truncate text-xs text-faint">{tagline}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-surface-2 px-2.5 py-1 text-xs text-muted">
              <Icon name="lock" size={13} className="text-faint" /> Shared · read-only
            </span>
            <ReportExport
              meta={{
                reportTitle: report.title,
                projectName: report.projectName,
                statusLabel: report.status,
                standards: report.standards,
                signOff: report.signOff,
                verifyUrl: `${publicAppUrl()}/r/${params.token}`,
              }}
              sections={exportSections}
              branding={report.branding}
              templateKey={report.templateKey}
              buttonLabel="Download"
              size="sm"
            />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        {/* Report label block — comprehensive, but with no edit controls */}
        <div className="card p-5">
          <h1 className="text-xl font-semibold tracking-tight">{report.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <Icon name="projects" size={13} className="text-faint" /> {report.projectName}
            </span>
            <Chip variant={report.status === "Final" ? "verified" : "assumption"}>
              {report.status}
            </Chip>
            {report.archived ? <Chip variant="neutral">Archived</Chip> : null}
            <span className="mono">
              {orderedSections.length} {orderedSections.length === 1 ? "section" : "sections"}
            </span>
            <span className="text-faint">Updated {report.updated}</span>
          </div>
          {report.standards.length > 0 || report.testTypes.length > 0 ? (
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
              {report.standards.map((s) => (
                <span key={s} className="inline-flex items-center gap-1.5">
                  <Icon name="book" size={13} className="text-faint" /> {s}
                </span>
              ))}
              {report.testTypes.length > 0 ? (
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="beaker" size={13} className="text-faint" /> {report.testTypes.join(", ")}
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        {/* What this link grants — stated plainly, so a visitor knows exactly
            what they're looking at and what they can't do */}
        <div className="card p-4 sm:p-5">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Icon name="lock" size={15} className="text-primary" /> What this link grants
          </p>
          <p className="mt-1.5 text-sm text-muted">
            This link opens a read-only view of this report only — its calculations, worked steps
            and downloads. It does not sign you in, does not open the project or any other report,
            and it lets you change nothing. The link stops working if the owner revokes it.
          </p>
        </div>

        {/* Verification — anyone with the link can check the numbers against the engine */}
        <VerifyReportControl token={params.token} />

        {/* Sections — the SAME VerifiablePanel as the private view; nothing recomputes.
            The bill renders its own table, without links (read-only). */}
        {orderedSections.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-16 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-xl bg-info-soft text-info">
              <Icon name="reports" size={22} />
            </span>
            <div>
              <p className="font-medium">This report has no sections yet</p>
              <p className="mt-1 text-sm text-muted">
                There are no verified analyses to show in this report.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {orderedSections.map((s, i) => {
              if (s.kind === "boq" && s.boq) {
                return (
                  <section key={s.sectionId} className="space-y-2">
                    <h2 className="flex items-center gap-2 text-sm font-medium text-muted">
                      <span className="mono text-faint">{i + 1}.</span>
                      {s.label}
                    </h2>
                    <div className="card p-4 sm:p-5">
                      <BoqSection boq={s.boq} />
                    </div>
                  </section>
                );
              }
              if (s.kind === "analysis" && s.example) {
                return (
                  <section key={s.sectionId} className="space-y-2">
                    <h2 className="flex items-center gap-2 text-sm font-medium text-muted">
                      <span className="mono text-faint">{i + 1}.</span>
                      {s.label}
                      {/* A section added without a custom label defaults its label
                          to the test type, so showing both would print the same
                          title twice ("1. Beam analysis … · Beam analysis …").
                          Show the test type only when it adds information. */}
                      {s.testType !== s.label ? (
                        <>
                          <span className="text-faint">·</span>
                          <span className="text-faint">{s.testType}</span>
                        </>
                      ) : null}
                    </h2>
                    <VerifiablePanel example={s.example!} />
                  </section>
                );
              }
              return null;
            })}
          </div>
        )}

        {/* Provenance footer — the honesty promise, restated for an outside reader */}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-faint">
          <span className="inline-flex items-center gap-1.5">
            <Icon name="shield" size={13} /> {orgName} · Verified by OmniCiv
          </span>
          <span>Every value is derived by the compute engine and cross-checkable from the worked steps.</span>
        </footer>
      </main>
    </div>
  );
}
