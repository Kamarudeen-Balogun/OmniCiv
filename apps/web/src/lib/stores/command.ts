"use client";

import { create } from "zustand";

/**
 * Global command palette (⌘K / Ctrl+K) state. The palette is the primary
 * "scale" primitive: as the workspace fills with projects, datasets,
 * materials and analyses, fuzzy-jump replaces hunting through nav.
 */
type CommandState = {
  open: boolean;
  setOpen: (open: boolean) => void;
  toggle: () => void;
};

export const useCommandPalette = create<CommandState>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
  toggle: () => set((s) => ({ open: !s.open })),
}));
