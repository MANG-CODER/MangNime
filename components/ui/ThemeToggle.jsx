"use client";

import { useTheme } from "@/components/providers/ThemeProvider";

export default function ThemeToggle({ className = "" }) {
  const { theme, mounted, toggleTheme } = useTheme();
  const isDark = mounted ? theme === "dark" : false;

  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e)}
      aria-label={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
      title={isDark ? "Mode Terang" : "Mode Gelap"}
      className={`relative w-9 h-9 md:w-10 md:h-10 rounded-full hover:bg-tint/80 active:scale-90 text-ink/80 hover:text-ink inline-flex items-center justify-center transition-all duration-200 shrink-0 ${className}`}
    >
      <span className="relative w-[18px] h-[18px] flex items-center justify-center">
        <svg
          className={`w-[18px] h-[18px] absolute transition-all duration-300 ease-out ${
            isDark
              ? "opacity-100 rotate-0 scale-100 blur-0"
              : "opacity-0 -rotate-90 scale-50 blur-[2px]"
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.9}
        >
          <circle cx="12" cy="12" r="4" />
          <path
            strokeLinecap="round"
            d="M12 2.5v2m0 15v2M5.28 5.28l1.42 1.42m10.6 10.6l1.42 1.42M2.5 12h2m15 0h2M5.28 18.72l1.42-1.42m10.6-10.6l1.42-1.42"
          />
        </svg>

        <svg
          className={`w-[18px] h-[18px] absolute transition-all duration-300 ease-out ${
            !isDark
              ? "opacity-100 rotate-0 scale-100 blur-0"
              : "opacity-0 rotate-90 scale-50 blur-[2px]"
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={1.9}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
      </span>
    </button>
  );
}
