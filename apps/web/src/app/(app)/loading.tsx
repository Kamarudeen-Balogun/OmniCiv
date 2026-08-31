import { BrandLoader } from "@/components/ui/BrandLoader";

/**
 * Route-level loading UI for the authenticated surface. Next renders this as the
 * Suspense fallback during navigations within the (app) group — including the
 * first paint after sign-in lands on /dashboard. The AppShell chrome (top bar +
 * sidebar + tab bar) lives in the layout and stays mounted; only this content
 * area swaps to the branded loader, so switching pages never looks hung.
 */
export default function AppLoading() {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <BrandLoader label="Loading…" sublabel="Fetching your verified workspace" />
    </div>
  );
}
