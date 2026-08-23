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
        tint: "var(--bg-tint)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        "surface-3": "var(--surface-3)",
        border: { DEFAULT: "var(--border)", strong: "var(--border-strong)" },
        text: "var(--text)",
        muted: "var(--text-muted)",
        faint: "var(--text-faint)",
        primary: { DEFAULT: "var(--primary)", fg: "var(--primary-fg)", soft: "var(--primary-soft)" },
        accent: { DEFAULT: "var(--accent)", soft: "var(--accent-soft)" },
        warning: { DEFAULT: "var(--warning)", soft: "var(--warning-soft)" },
        danger: { DEFAULT: "var(--danger)", soft: "var(--danger-soft)" },
        info: { DEFAULT: "var(--info)", soft: "var(--info-soft)" },
      },
      borderRadius: { sm: "6px", md: "10px", lg: "14px", xl: "20px" },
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
