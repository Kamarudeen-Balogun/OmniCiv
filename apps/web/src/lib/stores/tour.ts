"use client";

import { create } from "zustand";

/**
 * Guided onboarding tour trigger. The <GuidedTour> overlay auto-starts once per
 * device on first visit to the dashboard; this store lets any control (e.g. the
 * account menu's "Replay tour") re-launch it imperatively. Each start() bumps
 * `runId`, which the overlay watches to (re)begin — decoupled from the overlay
 * so the trigger can live anywhere in the tree.
 */
type TourState = {
  runId: number;
  start: () => void;
};

export const useTour = create<TourState>((set) => ({
  runId: 0,
  start: () => set((s) => ({ runId: s.runId + 1 })),
}));
