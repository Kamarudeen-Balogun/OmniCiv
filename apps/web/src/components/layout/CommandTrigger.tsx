"use client";

import { Icon } from "@/components/ui/Icon";
import { useCommandPalette } from "@/lib/stores/command";

/**
 * Opens the command palette. Two shapes: the desktop search bar (with ⌘K
 * hint) and a compact icon button for mobile.
 */
export function CommandTrigger({ variant = "bar" }: { variant?: "bar" | "icon" }) {
  const setOpen = useCommandPalette((s) => s.setOpen);

  if (variant === "icon") {
    return (
      <button
        type="button"
        aria-label="Search"
        data-tour="search"
        onClick={() => setOpen(true)}
        className="grid h-9 w-9 place-items-center rounded-md border border-border text-muted transition-colors hover:bg-surface-2 hover:text-text md:hidden"
      >
        <Icon name="search" size={18} />
      </button>
    );
  }

  return (
    <button
      type="button"
      data-tour="search"
      onClick={() => setOpen(true)}
      className="ml-4 hidden h-9 flex-1 items-center gap-2 rounded-md border border-border bg-surface-2 px-3 text-left text-sm text-muted transition-colors hover:border-border-strong md:flex md:max-w-md"
    >
      <Icon name="search" size={16} />
      <span className="flex-1">Search projects, materials, standards…</span>
      <span className="kbd">⌘K</span>
    </button>
  );
}
