import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";
import { Providers } from "./providers";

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
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1F6FEB" },
    { media: "(prefers-color-scheme: dark)", color: "#0A0E16" },
  ],
};

/**
 * Pre-paint theme resolution: applies the saved theme before first paint so
 * there's no flash of the wrong palette. Mirrors the key used by ThemeToggle
 * ("omniciv-theme"). Kept tiny and dependency-free on purpose.
 */
const themeScript = `(function(){try{var t=localStorage.getItem('omniciv-theme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
          rel="stylesheet"
        />
        {/* eslint-disable-next-line react/no-danger */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
