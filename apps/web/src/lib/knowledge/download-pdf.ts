"use client";

/**
 * Direct PDF download for a guide chapter or a reference page.
 *
 * The chapter's rich content (KaTeX equations, SVG diagrams, worked
 * examples) cannot be rendered by pdfme — the tool the calculation
 * reports use, which only handles structured data — so the honest route
 * is a client-side DOM→PDF render of the chapter as it looks on screen:
 * html-to-image rasterizes the region, jsPDF slices it into Letter
 * pages. No print dialog: the file lands straight in Downloads.
 *
 * The two render libs are imported ON TAP, not at page load (polish
 * P8): they used to ride the guide page's first-load JS as a ~330 KB
 * chunk, and on a cold load a tap before hydration finished was
 * silently dropped — no busy label, no toast, no download — while the
 * same tap after a reload (chunks cached) worked. Loading them on
 * demand keeps the page interactive fast; the button's "Preparing
 * PDF…" busy state covers the load wait.
 *
 * Two things the capture must force, because html-to-image shoots the
 * SCREEN DOM (where `@media print` never applies):
 *   • `.pdf-capture` on <html> — see styles/globals.css: the same rules
 *     print uses (chrome hidden, scroll-reveal forced visible, links in
 *     body colour, animations off), so the downloaded PDF and the printed
 *     PDF show the same chapter, including the print-only 3D appendix.
 *   • Light theme — a dark-mode page would bake light text onto the
 *     PDF's white pages. Restored afterwards, whatever it was.
 */

const PAGE_WIDTH_PT = 612; // Letter
const PAGE_HEIGHT_PT = 792; // Letter
const MARGIN_PT = 36; // 0.5 in

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("PDF rendering failed (chapter image could not be read)."));
    img.src = dataUrl;
  });
}

export async function downloadPagePdf(opts: { rootId: string; filename: string }): Promise<void> {
  const root = document.getElementById(opts.rootId);
  if (!root) throw new Error("Download target not found on this page — reload and try again.");

  // On-demand libs (see the header note) — a load failure throws here,
  // before any DOM change, and the button reports it honestly.
  const [{ toPng }, { jsPDF }] = await Promise.all([import("html-to-image"), import("jspdf")]);

  const doc = document.documentElement;
  const prevTheme = doc.getAttribute("data-theme");
  const prevScheme = doc.style.colorScheme;
  doc.classList.add("pdf-capture");
  doc.setAttribute("data-theme", "light");
  doc.style.colorScheme = "light";
  try {
    // Let the forced-light repaint settle and the webfonts arrive, so the
    // capture is the finished page — not a mid-fade, unstyled flash.
    await document.fonts?.ready;
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    const dataUrl = await toPng(root, { pixelRatio: 2, backgroundColor: "#ffffff", cacheBust: true });
    const img = await loadImage(dataUrl);

    const pdf = new jsPDF({ unit: "pt", format: "letter", orientation: "portrait" });
    const contentW = PAGE_WIDTH_PT - MARGIN_PT * 2;
    const contentH = PAGE_HEIGHT_PT - MARGIN_PT * 2;
    const scale = contentW / img.naturalWidth;
    // Source pixels per page — slice the raster so no page carries more
    // than one page-height of content.
    const sliceHpx = Math.floor(contentH / scale);

    let y = 0;
    let first = true;
    while (y < img.naturalHeight) {
      const h = Math.min(sliceHpx, img.naturalHeight - y);
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("PDF rendering failed (no 2D canvas).");
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, y, img.naturalWidth, h, 0, 0, img.naturalWidth, h);
      if (!first) pdf.addPage();
      first = false;
      pdf.addImage(canvas.toDataURL("image/png"), "PNG", MARGIN_PT, MARGIN_PT, contentW, h * scale);
      y += h;
    }
    pdf.save(opts.filename);
  } finally {
    doc.classList.remove("pdf-capture");
    if (prevTheme === null) doc.removeAttribute("data-theme");
    else doc.setAttribute("data-theme", prevTheme);
    doc.style.colorScheme = prevScheme;
  }
}
