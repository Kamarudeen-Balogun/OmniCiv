"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";

type Theme = "light" | "dark";

/** Reads the theme applied by the pre-paint script in the root layout,
 *  toggles it, and persists the choice. */
export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme | null>(null);

  useEffect(() => {
    const current = (document.documentElement.getAttribute("data-theme") as Theme) ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(current);
  }, []);

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("omniciv-theme", next);
    } catch {
      /* storage may be unavailable (private mode) — ignore */
    }
    setTheme(next);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle color theme"
      title="Toggle theme"
      className="grid h-9 w-9 place-items-center rounded-md border border-border text-muted transition-colors hover:bg-surface-2 hover:text-text"
    >
      {/* Render nothing theme-specific until mounted to avoid a hydration mismatch */}
      {theme ? <Icon name={theme === "dark" ? "sun" : "moon"} size={18} /> : <span className="h-[18px] w-[18px]" />}
    </button>
  );
}
