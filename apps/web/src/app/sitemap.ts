import type { MetadataRoute } from "next";
import { docSlugs } from "@/lib/data/docs";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://omniciv-web.onrender.com";

/**
 * /sitemap.xml — the publicly indexable surface only. The app pages are behind
 * auth (a crawler just gets redirected to /login), and shared reports are
 * unguessable + noindex, so they don't belong here. The /docs pages are public
 * and indexable, so they're listed. /terms and /privacy are intentionally
 * noindex (templates), so they're deliberately omitted.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/donate`, lastModified: now, changeFrequency: "weekly", priority: 0.6 },
    { url: `${base}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/docs`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    ...docSlugs().map((slug) => ({
      url: `${base}/docs/${slug}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
