import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://omniciv-web.onrender.com";

/**
 * /sitemap.xml — the publicly indexable surface only. Everything else is behind
 * auth (a crawler just gets redirected to /login), and shared reports are
 * unguessable + noindex, so they don't belong in a sitemap.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/login`, lastModified: now, changeFrequency: "monthly", priority: 0.5 },
  ];
}
