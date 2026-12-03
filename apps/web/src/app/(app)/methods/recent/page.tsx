import { PageHeader } from "@/components/layout/PageHeader";
import { RecentMethodsList } from "@/components/methods/RecentMethodsList";
import { fetchCatalog } from "@/lib/db/methods";

// Always read the catalog live from the DB, like /methods itself.
export const dynamic = "force-dynamic";

/**
 * /methods/recent — the full "Recently used" list. The catalog's top
 * section shows at most one recent method (2026-12-03, owner); this page
 * is where the rest live, each as the same card with the same Run / Try it
 * and star actions. Reached from the "View all recently used" button on
 * /methods — that button is the page's discoverable link (the page is
 * behind auth, so it does not belong in the public sitemap). Recents live
 * in the browser (localStorage), so the list resolves client-side after
 * mount; the server only supplies the catalog to resolve ids against.
 */
export default async function RecentMethodsPage() {
  const { methods } = await fetchCatalog();
  return (
    <>
      <PageHeader
        eyebrow="Methods & tests"
        title="Recently used"
        subtitle="The methods you opened most recently — most recent first. Run one again, or star it to keep it in Favourites."
      />
      <RecentMethodsList methods={methods} />
    </>
  );
}
