import { ImageResponse } from "next/og";
import { BRAND_FONT, BRAND_FONT_NAME } from "@/lib/og/brand-font";

// Avoid next/og's Node filesystem URL issue on Windows.
export const runtime = "edge";

// Global link-preview card (Open Graph + Twitter). File-based, so Next attaches
// it to every route's og:image/twitter:image unless a segment overrides it.
// We register our embedded brand font (see @/lib/og/brand-font) so the "OmniCiv"
// wordmark and headline render in a known, consistent face across every
// environment instead of whatever Satori would otherwise fall back to.
export const alt = "OmniCiv — Verifiable civil engineering";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#E7EBF2";
const MUTED = "#94A2B6";
const ACCENT = "#22C79A";
const BLUE = "#5B9BFF";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0A0E16 0%, #101a2e 58%, #0d1a30 100%)",
          padding: "68px 72px",
          color: INK,
          fontFamily: BRAND_FONT_NAME,
        }}
      >
        {/* Top brand accent bar */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 10,
            background: `linear-gradient(90deg, ${BLUE} 0%, ${ACCENT} 100%)`,
          }}
        />
        {/* Soft glow for depth (leaf element — no layout children) */}
        <div
          style={{
            position: "absolute",
            top: -160,
            right: -120,
            width: 620,
            height: 620,
            borderRadius: 620,
            background: "radial-gradient(closest-side, rgba(43,212,160,0.16), rgba(43,212,160,0))",
          }}
        />

        {/* Brand row */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
            <svg width="68" height="68" viewBox="0 0 32 32">
              <path
                d="M16 4 26 9.6v12.8L16 28 6 22.4V9.6L16 4Z"
                fill="#12213E"
                stroke={BLUE}
                strokeWidth="2.2"
                strokeLinejoin="round"
              />
              <path
                d="M11 16.2 14.4 19.6 21.5 12"
                fill="none"
                stroke={ACCENT}
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div style={{ display: "flex", fontSize: 44, fontWeight: 700, letterSpacing: -1 }}>OmniCiv</div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "12px 22px",
              borderRadius: 999,
              border: "1px solid #24405f",
              background: "rgba(43,212,160,0.10)",
              color: ACCENT,
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            Verified engineering
          </div>
        </div>

        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontSize: 82,
              fontWeight: 700,
              lineHeight: 1.03,
              letterSpacing: -2.5,
              maxWidth: 980,
            }}
          >
            Verifiable civil engineering
          </div>
          {/* Accent underline */}
          <div style={{ display: "flex", width: 132, height: 7, borderRadius: 999, background: ACCENT, margin: "26px 0 22px" }} />
          <div style={{ display: "flex", fontSize: 34, color: MUTED, maxWidth: 1000, lineHeight: 1.3 }}>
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
    {
      ...size,
      fonts: [{ name: BRAND_FONT_NAME, data: BRAND_FONT, weight: 400, style: "normal" }],
    },
  );
}
