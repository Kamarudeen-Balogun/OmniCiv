import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { GuidesShelf } from "@/components/knowledge/GuidesShelf";
import { GuideBookmarks } from "@/components/knowledge/GuideBookmarks";
import { Icon } from "@/components/ui/Icon";
import { guidesByDomain } from "@/lib/data/guides";

export const metadata: Metadata = {
  title: "OmniCiv Guides",
  description:
    "Original, on-site chapters — those marked Live method are grounded in a live, verified method; the rest are concept chapters that build the theory behind them.",
};

/**
 * `/knowledge/guides` — the index of every OmniCiv Guide. Keeps the URL a real
 * page (not a stray notFound) and gives the guides their own landing spot,
 * reusing the same department-grouped shelf shown on the Knowledge tab.
 */
export default function GuidesIndexPage() {
  const groups = guidesByDomain();
  const total = groups.reduce((n, g) => n + g.guides.length, 0);
  const grounded = groups.reduce(
    (n, g) => n + g.guides.filter((g) => g.status === "grounded").length,
    0,
  );
  return (
    <>
      <Link
        href="/knowledge"
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
      >
        <Icon name="arrow-left" size={14} /> Knowledge
      </Link>
      <PageHeader
        eyebrow="Read on-site"
        title="OmniCiv Guides"
        subtitle={`Original chapters that open like a textbook — ${grounded} of ${total} grounded in a live, verified method, the rest concept chapters that build the theory behind them.`}
      />
      <GuideBookmarks />
      <GuidesShelf />
    </>
  );
}
