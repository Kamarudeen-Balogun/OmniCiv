import { ImageResponse } from "next/og";

// iOS home-screen icon (Apple ignores SVG favicons). Mirrors icon.svg.
// The edge renderer avoids next/og's Node filesystem URL issue on Windows.
// Pure SVG shield, no text — so no brand font is registered here.
export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0A0E16",
        }}
      >
        <svg width="128" height="128" viewBox="0 0 32 32">
          <path
            d="M16 4 26 9.6v12.8L16 28 6 22.4V9.6L16 4Z"
            fill="#12213E"
            stroke="#3B82F6"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M11 16.2 14.4 19.6 21.5 12"
            fill="none"
            stroke="#22C79A"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    {
      ...size,
    },
  );
}
