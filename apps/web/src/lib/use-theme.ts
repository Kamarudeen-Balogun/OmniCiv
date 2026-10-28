"use client";

import { useEffect, useState } from "react";

export type ThemePreference = "light" | "dark" | "system";
const STORAGE_KEY = "omniciv-theme";

function apply(preference: ThemePreference) {
  if (preference === "system")
    document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", preference);
}

/** Share the root theme with Settings, the top bar and other browser tabs. */
export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference | null>(
    null,
  );
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      const attr = document.documentElement.getAttribute("data-theme");
      const choice = attr === "light" || attr === "dark" ? attr : "system";
      setPreferenceState(choice);
      setTheme(
        choice === "system" ? (media.matches ? "dark" : "light") : choice,
      );
    };
    const storage = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      apply(
        event.newValue === "dark" || event.newValue === "light"
          ? event.newValue
          : "system",
      );
      update();
    };
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    media.addEventListener("change", update);
    window.addEventListener("storage", storage);
    update();
    return () => {
      observer.disconnect();
      media.removeEventListener("change", update);
      window.removeEventListener("storage", storage);
    };
  }, []);
  function setPreference(value: ThemePreference) {
    apply(value);
    try {
      localStorage.setItem(STORAGE_KEY, value);
    } catch {
      /* Theme still works without storage. */
    }
  }
  return { preference, theme, setPreference };
}
