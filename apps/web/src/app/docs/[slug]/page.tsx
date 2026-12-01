import type { Metadata, Route } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { DocContent } from "@/components/docs/DocContent";
import { getDoc, docSlugs, docNeighbors, docHeadingId } from "@/lib/data/docs";

export function generateStaticParams() {
  return docSlugs().map((slug) => ({ slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const doc = getDoc(params.slug);
  if (!doc) return { title: "Not found" };
  const url = `/docs/${doc.slug}`;
  return {
    title: doc.title,
    description: doc.summary,
    alternates: { canonical: url },
    openGraph: { title: `${doc.title} · OmniCiv`, description: doc.summary, url, type: "article" },
  };
}

export default function DocPage({ params }: { params: { slug: string } }) {
  const doc = getDoc(params.slug);
  if (!doc) notFound();

  const headings = doc.blocks.flatMap((b) => (b.kind === "heading" ? [b.text] : []));
  const { prev, next } = docNeighbors(doc.slug);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 lg:py-12">
      {/* Breadcrumb — wraps instead of truncating: at phone width the title
          was cut to "How verificati…" (2026-12-01). */}
      <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-1.5 text-sm text-muted">
        <Link href={"/docs" as Route} className="inline-flex items-center gap-1 hover:text-text">
          <Icon name="arrow-left" size={15} /> Documentation
        </Link>
        <span aria-hidden className="text-faint">/</span>
        <span className="text-faint">{doc.section}</span>
        <span aria-hidden className="text-faint">/</span>
        <span aria-current="page" className="min-w-0 font-medium text-text">
          {doc.title}
        </span>
      </nav>

      {/* Header */}
      <header className="border-b border-border pb-6">
        <div className="flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-lg bg-surface-2 text-primary">
            <Icon name={doc.icon} size={22} />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-faint">{doc.section}</p>
            <h1 className="mt-0.5 text-2xl font-semibold tracking-tight sm:text-3xl">{doc.title}</h1>
          </div>
        </div>
        <p className="mt-4 max-w-2xl text-base text-muted">{doc.summary}</p>
        <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-faint">
          <Icon name="clock" size={13} /> {doc.minutes} min read
        </p>
      </header>

      {/* Mobile table of contents */}
      {headings.length >= 2 ? (
        <details className="mt-6 rounded-lg border border-border bg-surface-2/50 xl:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between p-3 text-sm font-medium [&::-webkit-details-marker]:hidden">
            On this page
            <Icon name="chevron-down" size={15} className="text-faint" />
          </summary>
          <ul className="space-y-1 border-t border-border px-3 py-2">
            {headings.map((text) => (
              <li key={text}>
                <a href={`#${docHeadingId(text)}`} className="block py-1 text-sm text-muted hover:text-text">
                  {text}
                </a>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      {/* Body + optional TOC */}
      <div className="xl:grid xl:grid-cols-[1fr_200px] xl:gap-10">
        <article className="min-w-0 py-8">
          <DocContent blocks={doc.blocks} />
        </article>

        {headings.length >= 2 ? (
          <aside className="hidden py-8 xl:block">
            <div className="sticky top-20">
              <p className="text-xs font-semibold uppercase tracking-wider text-faint">On this page</p>
              <ul className="mt-3 space-y-2 border-l border-border">
                {headings.map((text) => (
                  <li key={text}>
                    <a
                      href={`#${docHeadingId(text)}`}
                      className="-ml-px block border-l border-transparent pl-3 text-sm text-muted transition-colors hover:border-primary hover:text-text"
                    >
                      {text}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        ) : null}
      </div>

      {/* What's next? */}
      {next ? (
        <div className="mt-2 rounded-lg border border-border bg-surface-2/50 p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-faint">
            <Icon name="arrow-right" size={13} /> What&apos;s next?
          </p>
          <Link href={`/docs/${next.slug}` as Route} className="group mt-2 block">
            <span className="font-semibold group-hover:text-primary">{next.title}</span>
            <span className="mt-0.5 block text-sm text-muted">{next.summary}</span>
          </Link>
        </div>
      ) : null}

      {/* Prev / next */}
      <nav className="mt-6 grid gap-3 border-t border-border pt-8 sm:grid-cols-2">
        {prev ? (
          <Link href={`/docs/${prev.slug}` as Route} className="card card-hover group flex flex-col p-4">
            <span className="inline-flex items-center gap-1 text-xs text-faint">
              <Icon name="arrow-left" size={13} /> Previous
            </span>
            <span className="mt-1 font-medium group-hover:text-primary">{prev.title}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link href={`/docs/${next.slug}` as Route} className="card card-hover group flex flex-col p-4 text-right sm:items-end">
            <span className="inline-flex items-center gap-1 text-xs text-faint">
              Next <Icon name="arrow-right" size={13} />
            </span>
            <span className="mt-1 font-medium group-hover:text-primary">{next.title}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
