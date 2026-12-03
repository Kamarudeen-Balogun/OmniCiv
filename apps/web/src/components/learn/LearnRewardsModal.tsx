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
 * safe-area padding so the last row stays reachable above the gesture
 * zone); on desktop it is a centered card.
 *
 * Bottom-flush, round 6 (2026-12-03): the sheet's bottom edge sits at
 * the viewport bottom (pb-0, rounded top corners only) — there is NO
 * "below the sheet" area at all. Two earlier rounds tried to make that
 * band closable and both failed live: round 4 floated the sheet 48px
 * off the bottom (the 48px float) and round 5 added a window-level capture
 * pointerdown listener closing on any tap outside the sheet. Neither
 * worked — four below-sheet taps on fresh modals (gap between nav
 * items, lower-left, centre just below the sheet, second lower-left)
 * all left it open, while top-centre backdrop taps and the X closed it
 * first time. The diagnosis, verified across three live checks: taps in
 * the bottom strip land in the Android bottom gesture/toolbar zone and
 * never reach the page at all — no listener, capture or otherwise, can
 * catch what the OS swallows. The 48px float CREATED the dead zone it
 * was meant to fix. So the float is gone: the backdrop now exists only
 * at the sides (12px) and above the sheet, where taps provably close
 * it. Kept from round 5: the capture pointerdown listener
 * (`isOutsideTap`), the container at z-[120] above the Toast layer
 * (z-[110]), and the TabBar hidden while the modal is open (body
 * `data-learn-rewards-open` + a rule in globals.css).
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
  // element. The capture listener does not depend on which element is
  // topmost at the tap point, so a tap on the side/top backdrop, a toast,
  // or the (hidden) nav area all close. Taps inside the sheet (links,
  // buttons, scroll) are contained and untouched. The body attribute
  // hides the TabBar while open (globals.css); it is removed on
  // close/unmount by the same cleanup. Round 6: there is no below-sheet
  // band any more — the sheet is bottom-flush, so no tap can land in the
  // dead zone the Android gesture bar used to swallow.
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
      className="fixed inset-0 z-[120] flex items-end justify-center bg-black/70 px-3 pb-0 pt-3 backdrop-blur-sm sm:items-center sm:p-4"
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
      <div ref={sheetRef} className="card flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-2xl sm:max-w-2xl sm:rounded-2xl">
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
