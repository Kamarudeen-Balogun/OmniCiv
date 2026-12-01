import type { Metadata, Route } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { docGroups } from "@/lib/data/docs";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "How OmniCiv works: the verify-first philosophy, the deterministic compute engine, projects and reports, Learn mode, and how your data is handled.",
  alternates: { canonical: "/docs" },
  openGraph: {
    title: "OmniCiv Documentation",
    description: "How OmniCiv works — the compute engine, verification guarantees, and your data.",
    url: "/docs",
    type: "website",
  },
};

export default function DocsIndexPage() {
  const groups = docGroups();
  return (
    <>
      {/* Header */}
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
          <p className="text-xs font-semibold uppercase tracking-wider text-faint">Documentation</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">How OmniCiv works</h1>
          <p className="mt-3 max-w-2xl text-base text-muted">
            Everything about the platform — the verify-first philosophy, the deterministic compute
            engine, the project-to-report workflow, and how your data is handled. Looking to learn
            the engineering itself? That lives in{" "}
            <Link
              href="/knowledge"
              className="font-medium text-primary underline decoration-primary/30 underline-offset-2 hover:decoration-primary"
            >
              Knowledge
            </Link>
            .
          </p>
        </div>
      </section>

      <div className="mx-auto w-full max-w-3xl space-y-10 px-4 py-12 sm:px-6">
        {/* New here? Start here. */}
        <Link
          href={"/docs/what-is-omniciv" as Route}
          className="card card-hover group flex items-center gap-4 p-5"
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
            <Icon name="sparkle" size={22} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold group-hover:text-primary">
              New to OmniCiv? Start here
            </span>
            <span className="mt-0.5 block text-sm text-muted">
              What OmniCiv is, and why you can trust its numbers — five minutes.
            </span>
          </span>
          <Icon name="arrow-right" size={18} className="shrink-0 text-faint group-hover:text-primary" />
        </Link>

        {/* Grouped doc cards */}
        {groups.map(({ group, docs }) => (
          <section key={group.name}>
            <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-faint">
              <Icon name={group.icon} size={13} /> {group.name}
            </h2>
            <p className="mt-1 text-sm text-muted">{group.blurb}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {docs.map((d) => (
                <Link
                  key={d.slug}
                  href={`/docs/${d.slug}` as Route}
                  className="card card-hover group flex flex-col p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="grid h-10 w-10 place-items-center rounded-lg bg-surface-2 text-primary">
                      <Icon name={d.icon} size={20} />
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-faint">
                      <Icon name="clock" size={13} /> {d.minutes} min
                    </span>
                  </div>
                  <h3 className="mt-3 font-semibold group-hover:text-primary">{d.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm text-muted">{d.summary}</p>
                  <span className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary">
                    Read <Icon name="arrow-right" size={15} />
                  </span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
