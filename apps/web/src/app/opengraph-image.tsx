import { ImageResponse } from "next/og";

// Global link-preview card (Open Graph + Twitter). File-based, so Next attaches
// it to every route's og:image/twitter:image unless a segment overrides it. Uses
// next/og's built-in font — fine for this Latin-only card (per the plan).
export const alt = "OmniCiv — Verifiable civil engineering";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0A0E16 0%, #101a2e 60%, #0d1a30 100%)",
          padding: "72px",
          color: "#E7EBF2",
          fontFamily: "sans-serif",
        }}
      >
        {/* Brand row */}
        <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
          <svg width="66" height="66" viewBox="0 0 32 32">
            <path
              d="M16 4 26 9.6v12.8L16 28 6 22.4V9.6L16 4Z"
              fill="#12213E"
              stroke="#5B9BFF"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path
              d="M11 16.2 14.4 19.6 21.5 12"
              fill="none"
              stroke="#2BD4A0"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div style={{ display: "flex", fontSize: 42, fontWeight: 700, letterSpacing: -1 }}>OmniCiv</div>
        </div>

        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              fontSize: 78,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: -2,
              maxWidth: 940,
            }}
          >
            Verifiable civil engineering
          </div>
          <div style={{ display: "flex", fontSize: 34, color: "#94A2B6", maxWidth: 980 }}>
            Deterministic math · cited standards · every number cross-checkable.
          </div>
        </div>

        {/* Feature chips */}
        <div style={{ display: "flex", gap: 16 }}>
          {["16 verified modules", "7 disciplines", "In-app standards & guides"].map((t) => (
            <div
              key={t}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "13px 24px",
                borderRadius: 999,
                border: "1px solid #253143",
                background: "#121a27",
                fontSize: 27,
                color: "#C9D3E0",
              }}
            >
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
