"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { downloadPlotPng, downloadPlotSvg, safeFilename } from "./plot-export";

/**
 * PlotFrame — the standard chrome around every compute figure. It renders the
 * plot in a bordered box with its title and caption, and adds two things every
 * plot in the app now shares:
 *
 *   • Enlarge — opens the same figure in a big, centered lightbox (portaled to
 *     <body> so it escapes the panel's `overflow-hidden`). The plots are all
 *     viewBox-based, so the enlarged copy scales up crisply with every label
 *     and data point intact — "accurate scaling and all necessary data".
 *   • Download — the figure as a PNG (raster, theme-accurate) or SVG (vector).
 *
 * The plot itself is passed as `children`; PlotFrame reaches into the rendered
 * DOM for the `<svg>`(s) to serialize them, so it works for all plot kinds
 * without any per-plot wiring. A figure drawn as several stacked panels (the
 * beam trio) exports as one composed image — every panel, correctly aligned.
 */
export function PlotFrame({
  title,
  caption,
  children,
  wide = false,
}: {
  title: string;
  caption?: ReactNode;
  children: ReactNode;
  /** Wide figures (the beam diagram) get a min-width + horizontal scroll. */
  wide?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const inlineRef = useRef<HTMLDivElement>(null);
  // PNG export rasterizes the SVGs — async, usually 1–2 s. Without this
  // the icon button gave no sign anything was happening and stayed
  // clickable for a second download of the same figure.
  const [downloading, setDownloading] = useState(false);
  const base = safeFilename(`omniciv-${title}`);

  const downloadPng = () => {
    if (downloading) return;
    const svgs = svgsIn(inlineRef.current);
    if (!svgs.length) return;
    setDownloading(true);
    void downloadPlotPng(svgs, base).finally(() => setDownloading(false));
  };

  const svgsIn = (host: HTMLElement | null): SVGSVGElement[] =>
    host ? Array.from(host.querySelectorAll("svg")) : [];

  const box = (
    // min-w-0 lets the figure shrink inside grid/flex parents (a viewBox SVG's
    // intrinsic width would otherwise hold its grid track open and the card's
    // overflow-hidden would clip the figure's right side on a phone).
    // overflow-x-auto is the backstop: a figure that genuinely cannot shrink
    // (a fixed-width canvas) scrolls inside its box instead of clipping.
    <div className="min-w-0 overflow-x-auto rounded-md border border-border bg-surface p-2">
      {wide ? (
        // Wide figures (the beam trio) are viewBox-based, so on a phone we let
        // them scale down to the full screen width (min-w-0) — the whole figure
        // stays visible and as large as the screen allows, no sideways swipe.
        // From `sm` up we restore the intrinsic min-width for crisp detail and
        // scroll inside this container, so the page never scrolls sideways
        // (docs/UI_DESIGN.md §4.3).
        <div className="overflow-x-auto">
          <div className="min-w-0 sm:min-w-[520px]">{children}</div>
        </div>
      ) : (
        <div className="min-w-0">{children}</div>
      )}
    </div>
  );

  return (
    <div className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="min-w-0 text-xs font-medium text-faint">{title}</p>
        <div className="flex shrink-0 items-center gap-0.5 print:hidden">
          <button
            type="button"
            onClick={downloadPng}
            disabled={downloading}
            className="grid h-7 w-7 place-items-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-text disabled:cursor-not-allowed disabled:opacity-50"
            title={downloading ? "Downloading figure…" : "Download figure as PNG"}
            aria-label={downloading ? "Downloading figure…" : "Download figure as PNG"}
          >
            {downloading ? (
              <Icon name="activity" size={14} className="animate-spin" />
            ) : (
              <Icon name="download" size={14} />
            )}
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="grid h-7 w-7 place-items-center rounded-md text-faint transition-colors hover:bg-surface-2 hover:text-text"
            title="Enlarge figure"
            aria-label="Enlarge figure"
          >
            <Icon name="expand" size={14} />
          </button>
        </div>
      </div>

      <div ref={inlineRef}>{box}</div>

      {caption ? (
        <p className="mt-1.5 break-words text-[0.7rem] leading-relaxed text-faint">{caption}</p>
      ) : null}

      {open ? (
        <PlotLightbox
          title={title}
          caption={caption}
          base={base}
          wide={wide}
          onClose={() => setOpen(false)}
        >
          {children}
        </PlotLightbox>
      ) : null}
    </div>
  );
}

function PlotLightbox({
  title,
  caption,
  base,
  wide,
  onClose,
  children,
}: {
  title: string;
  caption?: ReactNode;
  base: string;
  wide: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  // Same as the inline button: PNG export is async rasterization.
  const [downloading, setDownloading] = useState(false);

  useEffect(() => setMounted(true), []);

  // Escape to close + lock background scroll while open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const grabSvgs = useCallback(
    (): SVGSVGElement[] => (stageRef.current ? Array.from(stageRef.current.querySelectorAll("svg")) : []),
    [],
  );

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm sm:p-8 fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={`${title} — enlarged`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="card flex max-h-full w-full max-w-4xl flex-col overflow-hidden">
        <header className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
          <p className="truncate text-sm font-medium">{title}</p>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (downloading) return;
                const svgs = grabSvgs();
                if (!svgs.length) return;
                setDownloading(true);
                void downloadPlotPng(svgs, base).finally(() => setDownloading(false));
              }}
              disabled={downloading}
              className="btn btn-ghost h-8 px-2.5 text-xs disabled:cursor-not-allowed disabled:opacity-50"
            >
              {downloading ? (
                <>
                  <Icon name="activity" size={14} className="animate-spin" /> Downloading…
                </>
              ) : (
                <>
                  <Icon name="download" size={14} /> PNG
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                const svgs = grabSvgs();
                if (svgs.length) downloadPlotSvg(svgs, base);
              }}
              className="btn btn-ghost h-8 px-2.5 text-xs"
            >
              <Icon name="download" size={14} /> SVG
            </button>
            <button
              type="button"
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface-2 hover:text-text"
              aria-label="Close"
            >
              <Icon name="x" size={16} />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-auto bg-surface-2/30 p-4 sm:p-6">
          <div ref={stageRef} className={wide ? "min-w-0 sm:min-w-[640px]" : "mx-auto max-w-3xl"}>
            {children}
          </div>
          {caption ? (
            <p className="mx-auto mt-3 max-w-3xl text-center text-xs leading-relaxed text-muted">
              {caption}
            </p>
          ) : null}
        </div>
      </div>
    </div>,
    document.body,
  );
}
