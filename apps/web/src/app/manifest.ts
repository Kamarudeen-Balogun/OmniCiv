import type { MetadataRoute } from "next";

/**
 * PWA manifest — Next.js generates /manifest.webmanifest from this file.
 * layout.tsx declares `manifest: "/manifest.webmanifest"` and middleware
 * lists the path, but no manifest file existed, so the link 404'd.
 * The icon is the only icon asset on hand (apps/web/public/icons/omniciv.svg);
 * it is served with sizes "any" — no PNG icon files are invented here.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OmniCiv",
    short_name: "OmniCiv",
    description:
      "Verifiable civil engineering — deterministic math, cited standards, every number cross-checkable.",
    start_url: "/",
    display: "standalone",
    background_color: "#0A0E16",
    theme_color: "#1F6FEB",
    icons: [
      {
        src: "/icons/omniciv.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
