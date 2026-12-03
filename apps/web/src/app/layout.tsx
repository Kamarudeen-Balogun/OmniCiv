import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import { Providers } from "./providers";
import { NavigationProgress } from "@/components/layout/NavigationProgress";

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://omniciv-web.onrender.com";

export const metadata: Metadata = {
  // Resolves relative URLs (og:image, canonical) against the deployed origin.
  metadataBase: new URL(appUrl),
  applicationName: "OmniCiv",
  title: {
    default: "OmniCiv — Verifiable civil engineering",
    template: "%s · OmniCiv",
  },
  description:
    "Verifiable civil-engineering platform — deterministic math, cited standards, cross-checkable results.",
  keywords: [
    "civil engineering",
    "geotechnical engineering",
    "structural analysis",
    "hydraulics",
    "surveying",
    "transportation engineering",
    "concrete design",
    "soil mechanics",
    "engineering calculations",
    "verified results",
    "cited standards",
  ],
  authors: [{ name: "OmniCiv" }],
  creator: "OmniCiv",
  manifest: "/manifest.webmanifest",
  openGraph: {
    type: "website",
    siteName: "OmniCiv",
    title: "OmniCiv — Verifiable civil engineering",
    description:
      "Deterministic math, cited standards, and cross-checkable results across every civil-engineering discipline.",
    url: appUrl,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title: "OmniCiv — Verifiable civil engineering",
    description:
      "Deterministic math, cited standards, and cross-checkable results across every civil-engineering discipline.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large" },
  },
};

export const viewport: Viewport = {
  // Mobile-first: fit the device, allow zoom for accessibility.
  width: "device-width",
  initialScale: 1,
  // The virtual keyboard resizes the LAYOUT viewport (not just the visual
  // one), so the wizard's sticky Back/Continue bar stays visible above the
  // keyboard while typing instead of hiding behind it. With the default
  // (resizes-visual) the bar is unreachable while the keyboard is up, and
  // the first tap after typing is swallowed dismissing the keyboard —
  // the Continue double-tap seen live 2026-12-03. Unsupported browsers
  // ignore the value and keep the old behaviour; nothing else changes.
  interactiveWidget: "resizes-content",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1F6FEB" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0E16" },
  ],
};

/**
 * Pre-paint theme resolution: applies the saved theme before first paint so
 * there's no flash of the wrong palette. Mirrors the key used by ThemeToggle
 * ("omniciv-theme"). Kept tiny and dependency-free on purpose.
 *   • Stored "light"/"dark" → data-theme + color-scheme, so the page and the
 *     browser chrome (scrollbars, form controls) match at once.
 *   • Stored "system" (or nothing / an unknown value) → no data-theme
 *     attribute, so the CSS prefers-color-scheme rule and useTheme's
 *     "system" preference keep working; only color-scheme is set, from the
 *     media query, so the chrome still matches before paint.
 * It sits first in <head> so a slow font stylesheet can never delay it.
 */
const themeScript = `(function(){try{var t=localStorage.getItem('omniciv-theme');var d=window.matchMedia('(prefers-color-scheme: dark)').matches;if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);document.documentElement.style.colorScheme=t;}else{document.documentElement.style.colorScheme=d?'dark':'light';}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Theme first: it must run before any stylesheet can delay it. */}
        {/* eslint-disable-next-line react/no-danger */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <NavigationProgress />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
