import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { GuidesShelf } from "@/components/knowledge/GuidesShelf";
import { GuideBookmarks } from "@/components/knowledge/GuideBookmarks";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "OmniCiv Guides",
  description: "Original, on-site chapters — each grounded in a live, verified method.",
};

/**
 * `/knowledge/guides` — the index of every OmniCiv Guide. Keeps the URL a real
 * page (not a stray notFound) and gives the guides their own landing spot,
 * reusing the same department-grouped shelf shown on the Knowledge tab.
 */
export default function GuidesIndexPage() {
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
        subtitle="Original chapters that open like a textbook — each grounded in a live, verified method, with typeset math, real figures, and a worked example you can check by hand."
      />
      <GuideBookmarks />
      <GuidesShelf />
    </>
  );
}
