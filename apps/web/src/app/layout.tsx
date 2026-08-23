import type { Metadata, Viewport } from "next";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: "OmniCiv",
  description:
    "Verifiable civil-engineering platform — deterministic math, cited standards, cross-checkable results.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  // Mobile-first: fit the device, allow zoom for accessibility.
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1F6FEB" },
    { media: "(prefers-color-scheme: dark)", color: "#0B0F17" },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        {/* TODO: ThemeProvider + QueryClientProvider + Supabase session provider */}
        {children}
      </body>
    </html>
  );
}
