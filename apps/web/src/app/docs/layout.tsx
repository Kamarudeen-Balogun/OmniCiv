import type { ReactNode } from "react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { DocsSidebar, DocsMobileMenu } from "@/components/docs/DocsSidebar";

/**
 * Docs shell — every /docs page shares it: the public header, the grouped
 * sidebar (desktop) / hamburger drawer (phones), then the footer. The
 * sidebar sticks under the header and scrolls on its own, so a long guide
 * never pushes the navigation away.
 */
export default function DocsLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-bg text-text">
      <SiteHeader />
      <DocsMobileMenu />
      <div className="mx-auto flex w-full max-w-7xl items-start">
        <DocsSidebar />
        <main className="min-w-0 flex-1">{children}</main>
      </div>
      <SiteFooter />
    </div>
  );
}
