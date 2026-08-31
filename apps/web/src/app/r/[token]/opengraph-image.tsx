import { ImageResponse } from "next/og";
import { fetchSharedReport } from "@/lib/db/reports";
import { normalizeAccent } from "@/components/compute/report-doc";
import { BRAND_FONT, BRAND_FONT_NAME } from "@/lib/og/brand-font";

// Per-report link-preview card. A shared report link pasted into Slack/WhatsApp/
// X unfurls with the report's own title, project and verified-section count —
// branded with the workspace accent. Reports stay noindex (see generateMetadata);
// this only makes the *share* look trustworthy. Rendered server-side (Node) with
// the service-role client, exactly like the page.
export const alt = "Shared report · OmniCiv";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function ReportOgImage({ params }: { params: { token: string } }) {
  const report = await fetchSharedReport(params.token).catch(() => null);

  const title = report?.title ?? "Shared report";
  const project = report?.projectName ?? "OmniCiv";
  const sectionCount = report ? report.sections.filter((s) => s.example).length : 0;
  const accent = normalizeAccent(report?.branding?.accent);

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0A0E16 0%, #101a2e 100%)",
          padding: "72px",
          color: "#E7EBF2",
          fontFamily: BRAND_FONT_NAME,
          borderTop: `12px solid ${accent}`,
        }}
      >
        {/* Brand + shared badge */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <svg width="54" height="54" viewBox="0 0 32 32">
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
            <div style={{ display: "flex", fontSize: 34, fontWeight: 700, letterSpacing: -1 }}>OmniCiv</div>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: 999,
              border: "1px solid #253143",
              background: "#121a27",
              fontSize: 24,
              color: "#94A2B6",
            }}
          >
            Shared report · read-only
          </div>
        </div>

        {/* Title + project */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              display: "flex",
              fontSize: 68,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: -2,
              maxWidth: 1050,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", fontSize: 34, color: "#94A2B6" }}>{project}</div>
        </div>

        {/* Footer facts */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "13px 24px",
              borderRadius: 999,
              background: accent,
              color: "#04120c",
              fontSize: 27,
              fontWeight: 600,
            }}
          >
            {sectionCount} verified {sectionCount === 1 ? "section" : "sections"}
          </div>
          <div style={{ display: "flex", fontSize: 27, color: "#C9D3E0" }}>
            Every value cross-checkable from its worked steps.
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [{ name: BRAND_FONT_NAME, data: BRAND_FONT, weight: 400, style: "normal" }],
    },
  );
}
