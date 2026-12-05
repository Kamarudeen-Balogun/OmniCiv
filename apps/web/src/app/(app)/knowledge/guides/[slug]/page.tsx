import { notFound } from "next/navigation";
import Link from "next/link";
import type { Route } from "next";
import type { Metadata } from "next";
import { Icon } from "@/components/ui/Icon";
import { Chip } from "@/components/ui/Chip";
import { GuideArticle } from "@/components/knowledge/GuideArticle";
import { GuideTOC } from "@/components/knowledge/GuideTOC";
import { GuideFooterNav } from "@/components/knowledge/GuideFooterNav";
import { GuideReadingControls } from "@/components/knowledge/GuideReadingControls";
import { GuidePdfButton } from "@/components/knowledge/GuidePdfButton";
import { ReadingProgress } from "@/components/knowledge/ReadingProgress";
import { ScrollReveal } from "@/components/knowledge/ScrollReveal";
import { GUIDES, getGuide, guideHeadings } from "@/lib/data/guides";
import { DOMAINS } from "@/lib/data/methods";
import { slugify } from "@/lib/knowledge-slug";

/**
 * A single OmniCiv Guide chapter — the on-site textbook reader. Fully static
 * (no DB read): the content is typed data, so every chapter is generated at
 * build time. Opens like a book — a chapter hero, a reading column with
 * typeset math / real figures / a live worked example, a sticky table of
 * contents that tracks the active section, a reading-progress bar, tasteful
 * scroll-reveal (progressive enhancement), and prev/next chapter navigation.
 */
export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const guide = getGuide(params.slug);
  if (!guide) return { title: "Guide not found — OmniCiv" };
  return { title: `${guide.title} — OmniCiv Guides`, description: guide.summary };
}

export default function GuidePage({ params }: { params: { slug: string } }) {
  const guide = getGuide(params.slug);
  if (!guide) notFound();

  const headings = guideHeadings(guide.blocks);
  const domain = DOMAINS.find((d) => d.key === guide.domain);
  const idx = GUIDES.findIndex((g) => g.slug === guide.slug);
  const prev = idx > 0 ? GUIDES[idx - 1] : null;
  const next = idx >= 0 && idx < GUIDES.length - 1 ? GUIDES[idx + 1] : null;
  const lessonHref = guide.lessonRef
    ? (`/learn/${guide.lessonRef.courseId}/lessons/${guide.lessonRef.lessonId}` as Route)
    : null;

  // The direct-download button captures this region (hero + article) as it
  // looks on screen — see lib/knowledge/download-pdf.ts.
  return (
    <div id="guide-pdf-root">
      <ReadingProgress slug={guide.slug} />

      <Link
        href="/knowledge"
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text print:hidden"
      >
        <Icon name="arrow-left" size={14} /> Knowledge
      </Link>

      {/* ── Chapter hero ─────────────────────────────────────────────────── */}
      <header className="fade-in mb-8">
        <div className="flex flex-wrap items-center gap-2">
          {domain ? (
            <Chip variant="citation" icon={domain.icon}>
              {domain.name}
            </Chip>
          ) : null}
          {guide.status === "grounded" ? (
            <Chip variant="verified" icon="cpu">
              Grounded in a live method
            </Chip>
          ) : (
            <Chip variant="info" icon="layers">
              Foundational concept
            </Chip>
          )}
          <span className="inline-flex items-center gap-1 text-xs text-faint">
            <Icon name="clock" size={13} /> ~{guide.minutes} min read
          </span>
        </div>

        <h1 className="mt-3 text-3xl font-semibold tracking-tight">{guide.title}</h1>
        <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-muted">{guide.summary}</p>

        <div className="mt-5 flex flex-wrap items-center gap-2 print:hidden">
          {guide.methodHref ? (
            <Link href={guide.methodHref as Route} className="btn btn-primary h-10">
              <Icon name="play" size={15} /> Run this method
            </Link>
          ) : null}
          {lessonHref ? (
            <Link href={lessonHref} className="btn btn-soft h-10">
              <Icon name="learn" size={15} /> Take the lesson
            </Link>
          ) : null}
          <GuideReadingControls slug={guide.slug} />
          <GuidePdfButton targetId="guide-pdf-root" filename={`${guide.slug}.pdf`} />
        </div>

        {guide.standards.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-faint">
            <span className="font-medium uppercase tracking-wide">Cites</span>
            {guide.standards.map((code) => (
              <Link
                key={code}
                href={`/knowledge/${slugify(code)}` as Route}
                className="mono inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-1 text-text/80 transition-colors hover:border-border-strong hover:text-text"
              >
                {code}
              </Link>
            ))}
          </div>
        ) : null}
      </header>

      {/* ── Reading column + sticky contents ─────────────────────────────── */}
      <div className="grid gap-10 lg:grid-cols-3">
        <article className="min-w-0 lg:col-span-2">
          <div className="max-w-3xl">
            <ScrollReveal>
              <GuideArticle blocks={guide.blocks} />
            </ScrollReveal>
            <div className="print:hidden">
              <GuideFooterNav
              prev={prev ? { slug: prev.slug, title: prev.title } : null}
              next={next ? { slug: next.slug, title: next.title } : null}
            />
            </div>
          </div>
        </article>

        <aside className="hidden lg:block print:hidden">
          <div className="sticky top-[4.5rem]">
            <GuideTOC items={headings} />
            <p className="mt-6 flex items-start gap-2 border-t border-border pt-4 text-xs leading-relaxed text-faint">
              <Icon name="shield" size={14} className="mt-0.5 shrink-0" />
              An original OmniCiv chapter. The worked example is live output from the verified engine; cited codes
              link to their real source — we never reproduce their text.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
