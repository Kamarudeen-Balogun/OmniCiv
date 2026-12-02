/**
 * plot-export — turn a live, on-screen plot `<svg>` into a downloadable file.
 *
 * The compute plots color themselves with CSS custom properties applied as SVG
 * attributes (e.g. `stroke="var(--primary)"`, `fill="var(--text-faint)"`). Those
 * resolve fine on the page, but a serialized-and-detached SVG has no stylesheet
 * context — so before we hand the markup to a Blob or rasterize it, we resolve
 * every `var(--token)` against the live element's computed style and inline the
 * concrete color. That keeps the exported image looking exactly like what the
 * user sees, in either theme.
 *
 * Browser-only (uses DOM/canvas); import from client components and call on a
 * user gesture (button click).
 *
 * Two export intents: an on-screen download (a plot's own PNG/SVG buttons) keeps
 * the live theme, so it matches what the user sees; a report DOCUMENT (PDF/Word)
 * is forced onto {@link LIGHT_PALETTE} so its figures read the same white-backed
 * way in every theme — a dark-mode export must not bake dark colors into a shared
 * document. Pass `light: true` to {@link svgToPngDataUrl}/{@link svgMarkup} for
 * that fixed-light rendering.
 */

/** Custom-property → concrete color used when resolving `var(--token)`. */
type Palette = Record<string, string>;

/**
 * A fixed light palette for DOCUMENT export. Plot SVGs color themselves with CSS
 * custom properties that resolve to whatever theme is live on screen — so a figure
 * exported in dark mode would carry dark colors into the downloaded document. When
 * exporting for a report we resolve every `var(--token)` against this fixed map
 * instead of the live theme, so the images are always white-backed and legible.
 * Values mirror the light `:root` block in globals.css (keep in sync).
 */
const LIGHT_PALETTE: Palette = {
  "--bg": "#f6f8fb",
  "--bg-tint": "#eef3fb",
  "--surface": "#ffffff",
  "--surface-2": "#eef1f5",
  "--surface-3": "#e4e9f0",
  "--border": "#dce2ea",
  "--border-strong": "#c3ccd8",
  "--text": "#0f172a",
  "--text-muted": "#566172",
  "--text-faint": "#8a94a4",
  "--primary": "#1f6feb",
  "--primary-fg": "#ffffff",
  "--primary-soft": "#e7f0fe",
  "--accent": "#0e9f6e",
  "--accent-soft": "#e4f6ee",
  "--warning": "#b7791f",
  "--warning-soft": "#fbf1dd",
  "--danger": "#d64545",
  "--danger-soft": "#fbe9e9",
  "--info": "#3b7dd8",
  "--info-soft": "#e7f0fb",
  "--grid-line": "rgba(31, 111, 235, 0.06)",
};

/** Resolve every `var(--token[, fallback])` in serialized SVG markup to a concrete
 *  color. With a `palette` (document export) tokens resolve against that fixed map;
 *  without one they resolve against `el`'s live computed style (theme-accurate). */
function inlineCssVars(svgText: string, el: Element, palette?: Palette): string {
  const cs = palette ? null : getComputedStyle(el);
  return svgText.replace(
    /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g,
    (_match, name: string, fallback?: string) => {
      const v = (palette ? palette[name] : cs!.getPropertyValue(name).trim()) || "";
      if (v) return v;
      return fallback ? fallback.trim() : "transparent";
    },
  );
}

/** The intrinsic (viewBox) size a plot draws itself at. */
function viewBoxSize(svg: SVGSVGElement): { width: number; height: number } {
  const vb = svg.viewBox?.baseVal;
  return {
    width: vb && vb.width ? vb.width : svg.clientWidth || 340,
    height: vb && vb.height ? vb.height : svg.clientHeight || 240,
  };
}

/** Serialize a live SVG to standalone markup + its intrinsic (viewBox) size. */
function serializeSvg(
  svg: SVGSVGElement,
  palette?: Palette,
): { text: string; width: number; height: number } {
  const { width, height } = viewBoxSize(svg);

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));

  let text = new XMLSerializer().serializeToString(clone);
  text = inlineCssVars(text, svg, palette);
  // XML declaration keeps standalone SVG viewers happy.
  text = `<?xml version="1.0" encoding="UTF-8"?>\n${text}`;
  return { text, width, height };
}

/** The inner markup of an SVG (children only), with CSS-var colors inlined. */
function serializeSvgInner(svg: SVGSVGElement, palette?: Palette): string {
  const ser = new XMLSerializer();
  let inner = "";
  svg.childNodes.forEach((n) => {
    inner += ser.serializeToString(n);
  });
  return inlineCssVars(inner, svg, palette);
}

/**
 * Some figures are drawn as several stacked `<svg>` panels that share one
 * horizontal axis (the beam's loading / shear / moment trio). To export such a
 * figure faithfully we compose the panels into a single standalone SVG —
 * nesting each panel as an inner `<svg>` translated down the page and centered —
 * so the download is the whole aligned figure, not just its first panel.
 */
function composeStacked(
  svgs: SVGSVGElement[],
  palette?: Palette,
  gap = 14,
): { text: string; width: number; height: number } {
  const parts = svgs.map((svg) => ({ inner: serializeSvgInner(svg, palette), ...viewBoxSize(svg) }));
  const width = Math.max(...parts.map((p) => p.width));
  let y = 0;
  const layers = parts.map((p) => {
    const x = (width - p.width) / 2;
    const layer = `<svg x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${p.width}" height="${p.height}" viewBox="0 0 ${p.width} ${p.height}" xmlns="http://www.w3.org/2000/svg" overflow="visible">${p.inner}</svg>`;
    y += p.height + gap;
    return layer;
  });
  const height = Math.max(0, y - gap);
  const text =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${layers.join("")}</svg>`;
  return { text, width, height };
}

/** Standalone markup for one or many stacked panels (single = verbatim serialize).
 *  A `palette` forces fixed-light document colors; omit it for theme-accurate output. */
function standalone(
  svgs: SVGSVGElement[],
  palette?: Palette,
): { text: string; width: number; height: number } {
  return svgs.length === 1 ? serializeSvg(svgs[0], palette) : composeStacked(svgs, palette);
}

/**
 * Rasterize one or several stacked panels onto a canvas at `scale`× the
 * intrinsic size, painted on an opaque background (so the image isn't
 * transparent). This is the shared core behind both the PNG download and the
 * PNG-data-URL used to embed figures in reports (Word can't render inline SVG).
 */
async function rasterize(
  arr: SVGSVGElement[],
  opts: { scale?: number; background?: string; palette?: Palette } = {},
): Promise<HTMLCanvasElement> {
  const scale = opts.scale ?? 2;
  const { text, width, height } = standalone(arr, opts.palette);
  const svgUrl = URL.createObjectURL(new Blob([text], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    img.width = width;
    img.height = height;
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Could not rasterize the figure."));
      img.src = svgUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(width * scale));
    canvas.height = Math.max(1, Math.round(height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable.");

    // Background: an explicit override wins; a document export uses the fixed
    // light surface (white); otherwise the live theme's surface color.
    const bg =
      opts.background ??
      (opts.palette
        ? opts.palette["--surface"] || "#ffffff"
        : getComputedStyle(arr[0]).getPropertyValue("--surface").trim() || "#ffffff");
    ctx.fillStyle = bg || "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
}

function triggerDownload(url: string, filename: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);
  a.click();
  a.remove();
  // Give the browser a beat to start the download before revoking.
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const withExt = (name: string, ext: string): string =>
  name.toLowerCase().endsWith(`.${ext}`) ? name : `${name}.${ext}`;

/** Download the plot as a scalable .svg (vector, theme-accurate colors baked in).
 *  Accepts several stacked panels; they're composed into one standalone figure. */
export function downloadPlotSvg(svg: SVGSVGElement | SVGSVGElement[], filename: string): void {
  const arr = Array.isArray(svg) ? svg : [svg];
  if (arr.length === 0) return;
  const { text } = standalone(arr);
  const blob = new Blob([text], { type: "image/svg+xml;charset=utf-8" });
  triggerDownload(URL.createObjectURL(blob), withExt(filename, "svg"));
}

/** Download the plot as a raster .png at `scale`× the viewBox for crispness. The
 *  canvas is painted with the surface color first so the image isn't transparent.
 *  Accepts several stacked panels; they're composed into one standalone figure. */
export async function downloadPlotPng(
  svg: SVGSVGElement | SVGSVGElement[],
  filename: string,
  opts: { scale?: number; background?: string } = {},
): Promise<void> {
  const arr = Array.isArray(svg) ? svg : [svg];
  if (arr.length === 0) return;
  const canvas = await rasterize(arr, opts);
  await new Promise<void>((resolve) => {
    canvas.toBlob((blob) => {
      if (blob) triggerDownload(URL.createObjectURL(blob), withExt(filename, "png"));
      resolve();
    }, "image/png");
  });
}

/**
 * Rasterize one or several stacked panels to a PNG **data URL** (rather than
 * triggering a download). This is what the report builder embeds for each
 * figure: a `.doc` opened in Word can't render inline SVG, and a print-to-PDF
 * window renders a PNG identically — so one raster path serves both formats, at
 * the same crisp 2× scale as the on-screen download. Pass `light: true` so the
 * document's figures are always white-backed regardless of the app theme.
 */
export async function svgToPngDataUrl(
  svg: SVGSVGElement | SVGSVGElement[],
  opts: { scale?: number; background?: string; light?: boolean } = {},
): Promise<string> {
  const arr = Array.isArray(svg) ? svg : [svg];
  if (arr.length === 0) return "";
  const { light, ...rest } = opts;
  const canvas = await rasterize(arr, { ...rest, palette: light ? LIGHT_PALETTE : undefined });
  return canvas.toDataURL("image/png");
}

/** Public standalone SVG markup for one or many stacked panels, with colors
 *  inlined — the vector counterpart of {@link svgToPngDataUrl}. Pass `light: true`
 *  for fixed-light document colors; omit for theme-accurate output. */
export function svgMarkup(
  svg: SVGSVGElement | SVGSVGElement[],
  opts: { light?: boolean } = {},
): string {
  const arr = Array.isArray(svg) ? svg : [svg];
  if (arr.length === 0) return "";
  return standalone(arr, opts.light ? LIGHT_PALETTE : undefined).text;
}

/** Make a filesystem-safe base filename from a human title. */
export function safeFilename(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^\w]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "figure"
  );
}

/**
 * Human-readable report filename: project + title + download date,
 * untruncated (re-run failure 4, 2026-12-02 — the old
 * safeFilename(`${project}-${title}`) cut the title mid-word at 60 chars
 * and carried no date, e.g. "…analysis-or-desi.pdf"). Only filesystem-
 * illegal characters are replaced; the words, spaces and dashes stay, so
 * e.g. "Testing — RC beam flexure — 2026-12-02.pdf". The date is appended
 * last and can never be cut off, because nothing here truncates.
 */
export function reportFilename(projectName: string, reportTitle: string, date = new Date()): string {
  const clean = (part: string): string =>
    part
      .replace(/[/\\:*?"<>|]/g, "-")
      .replace(/[\u0000-\u001f\u007f]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/[. ]+$/, "") || "report";
  const day = date.toISOString().slice(0, 10);
  return `${clean(projectName)} — ${clean(reportTitle)} — ${day}`;
}
