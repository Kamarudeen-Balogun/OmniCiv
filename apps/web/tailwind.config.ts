import type { Config } from "tailwindcss";

/**
 * OmniCiv design tokens are defined as CSS variables in src/styles/globals.css
 * (the single source of truth). Tailwind maps to those variables here so
 * utilities like `bg-surface` / `text-muted` stay theme-aware in light & dark.
 * See ../../docs/UI_DESIGN.md §3.
 */
const config: Config = {
  darkMode: ["class", '[data-theme="dark"]'],
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        border: "var(--border)",
        text: "var(--text)",
        muted: "var(--text-muted)",
        primary: { DEFAULT: "var(--primary)", fg: "var(--primary-fg)" },
        accent: "var(--accent)",
        warning: "var(--warning)",
        danger: "var(--danger)",
        info: "var(--info)",
      },
      borderRadius: { sm: "6px", md: "10px", lg: "14px" },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      screens: {
        sm: "640px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
        "2xl": "1536px",
      },
    },
  },
  plugins: [],
};

export default config;
