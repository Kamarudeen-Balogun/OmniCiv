import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { SavedBookmarks } from "@/components/knowledge/SavedBookmarks";
import { fetchReferenceLibrary } from "@/lib/db/knowledge";
import { Icon } from "@/components/ui/Icon";

export const metadata: Metadata = {
  title: "Saved",
  description:
    "Everything you bookmarked on OmniCiv — guide chapters, reference pages and tables, in one place.",
};

// The library is read live from the `standards` table so a bookmarked
// reference resolves to its current title and code.
export const dynamic = "force-dynamic";

/**
 * `/knowledge/saved` — the one place all bookmarks live. Guides resolve
 * from the static guide data inside SavedBookmarks; reference pages
 * resolve from the library fetched here. Bookmarks themselves stay in the
 * browser (localStorage), so the list loads after mount.
 */
export default async function SavedPage() {
  const library = await fetchReferenceLibrary();

  return (
    <>
      <Link
        href="/knowledge"
        className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-text"
      >
        <Icon name="arrow-left" size={14} /> Knowledge
      </Link>
      <PageHeader
        eyebrow="Your library"
        title="Saved"
        subtitle="Everything you bookmarked — guide chapters, reference pages and tables, most recent first."
      />
      <SavedBookmarks entries={library.entries} />
    </>
  );
}
