"use client";

import { useTheme } from "@/lib/use-theme";
import { Icon } from "@/components/ui/Icon";

/** Reads the theme applied by the pre-paint script in the root layout,
 *  toggles it, and persists the choice. */
export function ThemeToggle() {
  const { theme, setPreference } = useTheme();

  function toggle() {
    setPreference(theme === "dark" ? "light" : "dark");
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
      {theme ? (
        <Icon name={theme === "dark" ? "sun" : "moon"} size={18} />
      ) : (
        <span className="h-[18px] w-[18px]" />
      )}
    </button>
  );
}
