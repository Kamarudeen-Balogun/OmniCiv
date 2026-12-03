"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@/components/ui/Icon";
import { CertificatesSection } from "@/components/learn/CertificatesSection";
import { isOutsideTap } from "@/components/learn/modal-dismiss";
import { RewardsSummary } from "@/components/learn/RewardsSummary";
import type { LearnSummary } from "@/lib/db/learn-rewards";
import {
  type CertificateRecord,
  type TrackCertificateRecord,
} from "@/lib/learn/certificates";

export type LearnTrackProgress = {
  slug: string;
  title: string;
  passed: number;
  total: number;
};

/**
 * LearnRewardsButton — the Learn hub's compact rewards entry point.
 *
 * The certificate card and the badge card used to sit above the course
 * catalog as two tall cards, pushing the lessons down the page on a phone.
 * They are now one compact button at the top of the page: points, day
 * streak, certificates earned and badges earned at a glance (the same
 * real counts the cards computed — nothing invented), and one tap opens
 * a modal with the FULL content of both cards, unchanged — same data,
 * same links, same actions.
 *
 * The modal follows the ConfirmDialog pattern: portaled to <body>, Escape
 * or a backdrop tap closes it, background scroll is locked while open,
 * the close button takes focus, and focus returns to the trigger on
 * close. On a phone it is a bottom sheet (max 88dvh, scrolling inside,
 * safe-area padding so nothing hides behind the sticky bottom nav); on
 * desktop it is a centered card. The sheet is inset rather than
 * edge-to-edge, so the backdrop is visible — and tappable to close — on
 * ALL four sides: a full-width bottom-flush sheet leaves only the top
 * strip as backdrop, and taps at the left edge or below the sheet land
 * on the sheet itself and do nothing (live re-check 2026-12-03).
 * The below-sheet band is 48px (pb-12), not 12px: the 12px band failed
 * live (two taps below the sheet, 360 CSS px, did not close) — 12px is
 * below a finger's tap target and sits in the Android bottom gesture
 * zone, so the sheet floats 48px off the bottom edge and the band below
 * it is a real, tappable backdrop. A pointerdown handler backs up
 * mousedown/click: it fires at touchstart, before any mouse-event
 * synthesis, so a tap at the viewport edge whose compatibility mouse
 * events get suppressed still closes the modal.
 *
 * Below-sheet close, round 5 (2026-12-03): the 48px float STILL failed
 * live — two more taps below the sheet did not close it, while the X
 * worked. The first suspect was the fixed bottom nav sitting above the
 * backdrop — CHECKED AND RULED OUT from the code: the backdrop is
 * `fixed inset-0 z-[120]`, the TabBar is `fixed z-30`, both in the root
 * stacking context, and no ancestor of the nav (AppShell root,
 * Providers, body, html) creates a stacking context, so the backdrop
 * is provably on top and does cover the bottom strip. What the strip IS
 * is the overlap of the page's fixed nav and the Android browser's
 * bottom gesture/toolbar zone, where a tap aimed at the backdrop is
 * unreliable. So the close no longer depends on hit-testing the
 * backdrop element at all: a window-level capture pointerdown listener
 * closes on ANY tap whose target is not inside the sheet
 * (`isOutsideTap`), and while the modal is open the TabBar is hidden
 * (body `data-learn-rewards-open` + a rule in globals.css) so the strip
 * below the sheet is unambiguous backdrop and no tap can land on the
 * nav instead. The container also sits at z-[120], above the Toast
 * layer (z-[110]) whose pointer-events-auto cards would otherwise
 * intercept taps in the bottom strip when a toast is showing.
 */
export function LearnRewardsButton({
  summary,
  certificates,
  trackCertificates,
  trackProgress,
}: {
  summary: LearnSummary;
  certificates: CertificateRecord[];
  trackCertificates: TrackCertificateRecord[];
  trackProgress: LearnTrackProgress[];
}) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const totalCertificates = certificates.length + trackCertificates.length;
  const totalBadges = summary.badges.length;

  // Return focus to the trigger when the modal closes, so keyboard and
  // screen-reader users land back where they were.
  useEffect(() => {
    if (wasOpenRef.current && !open) triggerRef.current?.focus();
    wasOpenRef.current = open;
  }, [open ]);

  return (
    <div id="certificates" className="mb-4 scroll-mt-20">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="learn-rewards-dialog"
        className="card card-hover flex min-h-11 w-full flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 text-left"
      >
        <span className="inline-flex items-center gap-1.5 text-sm font-medium">
          <Icon name="star" size={15} className="text-accent" />
          {summary.points.toLocaleString("en-GB")} pts
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm text-muted">
          <Icon name="activity" size={15} className="text-accent" />
          {summary.streak == null
            ? "Streak —"
            : summary.streak === 0
              ? "No streak yet"
              : `${summary.streak}-day streak`}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm text-muted">
          <Icon name="award" size={15} className="text-accent" />
          {totalCertificates === 1 ? "1 certificate" : `${totalCertificates} certificates`}
        </span>
        <span className="inline-flex items-center gap-1.5 text-sm text-muted">
          <Icon name="sparkle" size={15} className="text-accent" />
          {summary.earnedBadges} of {totalBadges} badges
        </span>
        <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
          View rewards <Icon name="expand" size={13} />
        </span>
      </button>
      <LearnRewardsModal
        open={open}
        onClose={() => setOpen(false)}
        summary={summary}
        certificates={certificates}
        trackCertificates={trackCertificates}
        trackProgress={trackProgress}
      />
    </div>
  );
}

function LearnRewardsModal({
  open,
  onClose,
  summary,
  certificates,
  trackCertificates,
  trackProgress,
}: {
  open: boolean;
  onClose: () => void;
  summary: LearnSummary;
  certificates: CertificateRecord[];
  trackCertificates: TrackCertificateRecord[];
  trackProgress: LearnTrackProgress[];
}) {
  const [mounted, setMounted] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);

  // Escape closes; lock background scroll; focus the close button so
  // keyboard users land inside the dialog. While open, ALSO close on any
  // pointerdown outside the sheet (window capture listener): the backdrop
  // handlers below only fire when the tap actually hits the backdrop
  // element, and below the sheet — where the fixed bottom nav and the
  // Android gesture zone overlap — that hit-test is unreliable. The
  // capture listener does not depend on which element is topmost at the
  // tap point, so a tap on the nav background, a toast, or the backdrop
  // band all close. Taps inside the sheet (links, buttons, scroll) are
  // contained and untouched. The body attribute hides the TabBar while
  // open (globals.css) so the strip below the sheet is unambiguous
  // backdrop; it is removed on close/unmount by the same cleanup.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (isOutsideTap(sheetRef.current, e.target)) onClose();
    };
    document.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onPointerDown, true);
    document.body.dataset.learnRewardsOpen = "true";
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const focusTimer = setTimeout(() => closeRef.current?.focus(), 0);
    return () => {
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onPointerDown, true);
      delete document.body.dataset.learnRewardsOpen;
      document.body.style.overflow = prevOverflow;
      clearTimeout(focusTimer);
    };
  }, [open, onClose]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 px-3 pb-12 pt-3 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="learn-rewards-dialog-title"
      id="learn-rewards-dialog"
      onPointerDown={(e) => {
        // Touch-first: fires at touchstart, before any mouse-event
        // synthesis — a tap at the viewport edge whose compatibility
        // mouse events get suppressed still closes the modal.
        if (e.target === e.currentTarget) onClose();
      }}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onClick={(e) => {
        // Belt and braces beside onMouseDown: a tap fires both, and the
        // mousedown already closes — the click never fires after unmount.
        // Kept so a backdrop tap still closes where mousedown is suppressed.
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div ref={sheetRef} className="card flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-2xl sm:max-w-2xl">
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
          <h2 id="learn-rewards-dialog-title" className="flex items-center gap-2 text-base font-semibold">
            <Icon name="award" size={18} className="text-accent" /> Your rewards
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close rewards"
            className="btn btn-ghost grid h-11 w-11 shrink-0 place-items-center rounded-full"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="overflow-y-auto px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-4 sm:px-5">
          <RewardsSummary summary={summary} bare />
          <div className="my-4 border-t border-border" />
          <CertificatesSection
            certificates={certificates}
            trackCertificates={trackCertificates}
            trackProgress={trackProgress}
            bare
          />
        </div>
      </div>
    </div>,
    document.body,
  );
}
