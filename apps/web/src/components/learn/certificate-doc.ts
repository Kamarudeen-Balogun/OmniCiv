/**
 * certificate-doc — turn an issued certificate into a single, well-presented
 * document the learner can save as **PDF** (a print-styled window → "Save as
 * PDF", the same pattern as report-doc). One landscape page: the OmniCiv
 * wordmark, "Certificate of Completion", the earner's name, the accomplishment
 * statement, the mastery evidence, the issue date, and the verification
 * code + URL so anyone holding the printout can check it against the hosted
 * record. Wording is accomplishment-only — never "certified" or "accredited"
 * — and the disclaimer is printed on the document itself.
 *
 * Pure string assembly plus the shared print-window delivery helper, so it
 * has no dependency on the DOM at build time. All values are snapshots from
 * the stored certificate row; nothing recomputes.
 */
import { openPrintWindow } from "@/components/compute/report-doc";
import {
  CERTIFICATE_DISCLAIMER,
  certificateStatement,
  formatIssuedDate,
  trackCertificateStatement,
  verificationUrl,
  type CertificateRecord,
  type TrackCertificateRecord,
} from "@/lib/learn/certificates";

// ── palette (concrete colors — the print window resolves no CSS variables) ──
const INK = "#0f172a";
const MUTED = "#475569";
const FAINT = "#94a3b8";
const ACCENT = "#0f766e"; // teal-700 — OmniCiv's verified accent, print-safe
const BORDER = "#e2e8f0";

const esc = (v: unknown): string =>
  String(v ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const PRINT_SCRIPT = `
  (function(){
    function go(){ try { window.focus(); window.print(); } catch (e) {} }
    setTimeout(go, 200);
  })();
`;

/** Standalone landscape certificate HTML, ready for the print window.
 *  Renders both kinds: a course certificate and a track certificate. */
export function buildCertificateHtml(cert: CertificateRecord | TrackCertificateRecord): string {
  const verify = verificationUrl(cert.code);
  const isTrack = "trackSlug" in cert;
  const title = isTrack ? cert.trackTitle : cert.courseTitle;
  const statement = isTrack ? trackCertificateStatement(cert) : certificateStatement(cert);
  const evidence = isTrack
    ? `<td><span class="v">${cert.examScorePct}%</span><span class="k">Exam score</span></td>
    <td><span class="v">${cert.courses.length}</span><span class="k">Courses</span></td>
    <td><span class="v">${cert.passPct}%</span><span class="k">Pass mark</span></td>
    <td><span class="v">${esc(formatIssuedDate(cert.issuedAt))}</span><span class="k">Issued</span></td>`
    : `<td><span class="v">${cert.scorePct}%</span><span class="k">Test score</span></td>
    ${cert.checkpointsTotal > 0 ? `<td><span class="v">${cert.checkpointsTotal} / ${cert.checkpointsTotal}</span><span class="k">Checkpoints</span></td>` : ""}
    <td><span class="v">${cert.lessonsTotal}</span><span class="k">Lessons</span></td>
    <td><span class="v">${esc(formatIssuedDate(cert.issuedAt))}</span><span class="k">Issued</span></td>`;
  return `<html lang="en"><head><meta charset="utf-8" />
<title>Certificate of completion — ${esc(title)}</title>
<style>
  @page { size: A4 landscape; margin: 14mm; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", Arial, sans-serif; color: ${INK}; background: #fff; }
  .sheet { border: 3px double ${ACCENT}; border-radius: 6px; padding: 34px 44px 26px; min-height: 150mm; display: flex; flex-direction: column; }
  .brand { display: flex; align-items: baseline; justify-content: space-between; }
  .brand .name { font-size: 15pt; font-weight: 700; letter-spacing: 0.04em; color: ${ACCENT}; }
  .brand .tag { font-size: 9pt; color: ${FAINT}; }
  .rule { height: 2px; background: ${ACCENT}; margin: 14px 0 26px; }
  h1 { margin: 0; text-align: center; font-family: Georgia, "Times New Roman", serif; font-size: 30pt; font-weight: 600; letter-spacing: 0.02em; }
  .sub { margin: 8px 0 0; text-align: center; font-size: 11pt; color: ${MUTED}; }
  .earner { margin: 26px 0 6px; text-align: center; font-family: Georgia, "Times New Roman", serif; font-size: 24pt; font-weight: 700; }
  .statement { max-width: 640px; margin: 10px auto 0; text-align: center; font-size: 11.5pt; line-height: 1.6; color: ${MUTED}; }
  .evidence { margin: 22px auto 0; display: table; border-collapse: collapse; }
  .evidence td { padding: 6px 14px; font-size: 10pt; text-align: center; border-left: 1px solid ${BORDER}; }
  .evidence td:first-child { border-left: none; }
  .evidence .v { display: block; font-size: 14pt; font-weight: 700; color: ${INK}; }
  .evidence .k { display: block; margin-top: 2px; font-size: 8.5pt; color: ${FAINT}; text-transform: uppercase; letter-spacing: 0.06em; }
  .foot { margin-top: auto; padding-top: 22px; text-align: center; font-size: 8.5pt; color: ${FAINT}; line-height: 1.6; }
  .foot .code { font-family: ui-monospace, "SF Mono", Menlo, monospace; color: ${MUTED}; }
</style></head>
<body><div class="sheet">
  <div class="brand"><span class="name">OmniCiv</span><span class="tag">Verified engineering · Learn by doing</span></div>
  <div class="rule"></div>
  <h1>Certificate of Completion</h1>
  <p class="sub">This records that</p>
  <p class="earner">${esc(cert.recipientName)}</p>
  <p class="statement">${esc(statement)}</p>
  <table class="evidence"><tr>
    ${evidence}
  </tr></table>
  <div class="foot">
    <p>${esc(CERTIFICATE_DISCLAIMER)}</p>
    <p>Verify this certificate at ${esc(verify)}<br />Verification code: <span class="code">${esc(cert.code)}</span></p>
  </div>
</div>
<script>${PRINT_SCRIPT}</script>
</body></html>`;
}

/** Open the print window for a certificate; false when the popup is blocked. */
export function openCertificatePrintWindow(cert: CertificateRecord | TrackCertificateRecord): boolean {
  return openPrintWindow(buildCertificateHtml(cert));
}
