import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_APP_URL ?? "https://omniciv-web.onrender.com";

/**
 * /robots.txt — allow the public marketing/login surface; keep crawlers out of
 * the API and the auth-gated app sections (they only redirect to /login anyway,
 * so there's no crawl value). Shared reports (/r/<token>) are deliberately NOT
 * disallowed here: each carries its own `noindex` in generateMetadata, which
 * keeps them out of search results while still letting social unfurlers read
 * their preview tags. Points crawlers at the sitemap.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/dashboard",
        "/projects",
        "/analyses",
        "/reports",
        "/learn",
        "/knowledge",
        "/more",
        "/settings",
      ],
    },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
