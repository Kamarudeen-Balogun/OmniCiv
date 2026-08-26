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
 */

/** Resolve every `var(--token[, fallback])` in serialized SVG markup to the
 *  concrete value computed at `el` (the live SVG, so theme tokens resolve). */
function inlineCssVars(svgText: string, el: Element): string {
  const cs = getComputedStyle(el);
  return svgText.replace(
    /var\(\s*(--[\w-]+)\s*(?:,\s*([^)]+))?\)/g,
    (_match, name: string, fallback?: string) => {
      const v = cs.getPropertyValue(name).trim();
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
function serializeSvg(svg: SVGSVGElement): { text: string; width: number; height: number } {
  const { width, height } = viewBoxSize(svg);

  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("width", String(width));
  clone.setAttribute("height", String(height));

  let text = new XMLSerializer().serializeToString(clone);
  text = inlineCssVars(text, svg);
  // XML declaration keeps standalone SVG viewers happy.
  text = `<?xml version="1.0" encoding="UTF-8"?>\n${text}`;
  return { text, width, height };
}

/** The inner markup of an SVG (children only), with CSS-var colors inlined. */
function serializeSvgInner(svg: SVGSVGElement): string {
  const ser = new XMLSerializer();
  let inner = "";
  svg.childNodes.forEach((n) => {
    inner += ser.serializeToString(n);
  });
  return inlineCssVars(inner, svg);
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
  gap = 14,
): { text: string; width: number; height: number } {
  const parts = svgs.map((svg) => ({ inner: serializeSvgInner(svg), ...viewBoxSize(svg) }));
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

/** Standalone markup for one or many stacked panels (single = verbatim serialize). */
function standalone(svgs: SVGSVGElement[]): { text: string; width: number; height: number } {
  return svgs.length === 1 ? serializeSvg(svgs[0]) : composeStacked(svgs);
}

/**
 * Rasterize one or several stacked panels onto a canvas at `scale`× the
 * intrinsic size, painted on an opaque background (so the image isn't
 * transparent). This is the shared core behind both the PNG download and the
 * PNG-data-URL used to embed figures in reports (Word can't render inline SVG).
 */
async function rasterize(
  arr: SVGSVGElement[],
  opts: { scale?: number; background?: string } = {},
): Promise<HTMLCanvasElement> {
  const scale = opts.scale ?? 2;
  const { text, width, height } = standalone(arr);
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

    const bg =
      opts.background ??
      (getComputedStyle(arr[0]).getPropertyValue("--surface").trim() || "#ffffff");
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
 * window renders a PNG identically — so one raster path serves both formats,
 * theme-accurate and at the same crisp 2× scale as the on-screen download.
 */
export async function svgToPngDataUrl(
  svg: SVGSVGElement | SVGSVGElement[],
  opts: { scale?: number; background?: string } = {},
): Promise<string> {
  const arr = Array.isArray(svg) ? svg : [svg];
  if (arr.length === 0) return "";
  const canvas = await rasterize(arr, opts);
  return canvas.toDataURL("image/png");
}

/** Public standalone SVG markup for one or many stacked panels, with theme
 *  colors inlined — the vector counterpart of {@link svgToPngDataUrl}. */
export function svgMarkup(svg: SVGSVGElement | SVGSVGElement[]): string {
  const arr = Array.isArray(svg) ? svg : [svg];
  if (arr.length === 0) return "";
  return standalone(arr).text;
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
