/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Semantic GFX Tokens (otomatis berubah Light <-> Dark)
        canvas: "rgb(var(--rgb-canvas) / <alpha-value>)",
        surface: "rgb(var(--rgb-surface) / <alpha-value>)",
        tint: "rgb(var(--rgb-tint) / <alpha-value>)",
        subtle: "rgb(var(--rgb-border-subtle) / <alpha-value>)",
        strong: "rgb(var(--rgb-border-strong) / <alpha-value>)",
        ink: "rgb(var(--rgb-ink) / <alpha-value>)",
        muted: "rgb(var(--rgb-muted) / <alpha-value>)",
        accent: "rgb(var(--rgb-accent) / <alpha-value>)",
        "accent-ink": "rgb(var(--rgb-accent-ink) / <alpha-value>)",
        "accent-soft": "rgb(var(--rgb-accent-soft) / <alpha-value>)",

        // Raw palette reference
        sakura: {
          snow: "#FDFAFA",
          lavender: "#F8E8EA",
          blush: "#F7DDE0",
          blush2: "#EAD9DC",
          cotton: "#D9BABF",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        heading: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-display)", "sans-serif"],
        serif: ["var(--font-serif)", "Georgia", "serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        clipReveal: {
          "0%": { clipPath: "inset(100% 0 0 0)", opacity: "0" },
          "100%": { clipPath: "inset(0 0 0 0)", opacity: "1" },
        },
        themeStaggerPop: {
          "0%": { opacity: "0.45", transform: "translateY(7px) scale(0.992)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        pulseConfirm: {
          "0%": { transform: "scale(1)" },
          "45%": { transform: "scale(1.1)" },
          "100%": { transform: "scale(1)" },
        },
      },
      animation: {
        "fade-in": "fadeIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "clip-reveal":
          "clipReveal 0.45s cubic-bezier(0.22, 1, 0.36, 1) forwards",
        "pulse-confirm": "pulseConfirm 0.28s cubic-bezier(0.22, 1, 0.36, 1)",
      },
      boxShadow: {
        "gfx-sm": "0 4px 14px -4px rgb(var(--rgb-shadow) / 0.12)",
        "gfx-md": "0 14px 32px -12px rgb(var(--rgb-shadow) / 0.2)",
        "gfx-dock":
          "0 12px 32px -6px rgb(var(--rgb-shadow) / 0.26), inset 0 1px 0 rgb(255 255 255 / 0.16)",
        // Kompatibilitas sementara untuk halaman Fase 2–4
        "vogue-card": "0 14px 32px -12px rgb(var(--rgb-shadow) / 0.22)",
        "vogue-blush": "0 8px 20px -6px rgb(var(--rgb-accent) / 0.35)",
        "glow-gold": "0 8px 20px -6px rgb(var(--rgb-accent) / 0.25)",
      },
    },
  },
  plugins: [],
};
