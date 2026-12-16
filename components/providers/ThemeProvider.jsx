"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

const STORAGE_KEY = "mangnime_theme";
const ThemeContext = createContext({
  theme: "light",
  mounted: false,
  toggleTheme: () => {},
  setTheme: () => {},
});

function applyDomTheme(nextTheme) {
  const root = document.documentElement;
  root.classList.toggle("dark", nextTheme === "dark");
  root.dataset.theme = nextTheme;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState("light");
  const [mounted, setMounted] = useState(false);
  const waveTimerRef = useRef(null);

  useEffect(() => {
    const isDark = document.documentElement.classList.contains("dark");
    setThemeState(isDark ? "dark" : "light");
    setMounted(true);

    // Sinkronisasi antar tab
    const onStorage = (e) => {
      if (
        e.key === STORAGE_KEY &&
        (e.newValue === "light" || e.newValue === "dark")
      ) {
        applyDomTheme(e.newValue);
        setThemeState(e.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      if (waveTimerRef.current) clearTimeout(waveTimerRef.current);
    };
  }, []);

  const triggerStaggerWave = useCallback(() => {
    const root = document.documentElement;
    if (waveTimerRef.current) clearTimeout(waveTimerRef.current);
    root.dataset.themeWave = "0";
    // Paksa reflow agar animasi stagger selalu terpicu ulang
    void root.offsetWidth;
    root.dataset.themeWave = "1";
    waveTimerRef.current = setTimeout(() => {
      delete root.dataset.themeWave;
    }, 680);
  }, []);

  const setTheme = useCallback(
    (nextTheme, clickEvent = null) => {
      if (nextTheme !== "light" && nextTheme !== "dark") return;

      const root = document.documentElement;
      const reducedMotion =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const commit = () => {
        applyDomTheme(nextTheme);
        try {
          localStorage.setItem(STORAGE_KEY, nextTheme);
        } catch {
          // abaikan jika storage diblokir
        }
        flushSync(() => {
          setThemeState(nextTheme);
        });
      };

      // Hitung titik koordinat tombol untuk circular wipe dari posisi klik
      let x = window.innerWidth - 40;
      let y = 32;
      if (clickEvent?.currentTarget?.getBoundingClientRect) {
        const rect = clickEvent.currentTarget.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      } else if (typeof clickEvent?.clientX === "number") {
        x = clickEvent.clientX;
        y = clickEvent.clientY;
      }

      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      root.style.setProperty("--theme-x", `${Math.round(x)}px`);
      root.style.setProperty("--theme-y", `${Math.round(y)}px`);
      root.style.setProperty("--theme-r", `${Math.ceil(maxRadius)}px`);

      if (
        !reducedMotion &&
        typeof document.startViewTransition === "function"
      ) {
        const transition = document.startViewTransition(() => {
          commit();
        });
        transition.ready
          .then(() => {
            triggerStaggerWave();
          })
          .catch(() => {});
      } else {
        commit();
        if (!reducedMotion) triggerStaggerWave();
      }
    },
    [triggerStaggerWave],
  );

  const toggleTheme = useCallback(
    (clickEvent) => {
      const next = theme === "dark" ? "light" : "dark";
      setTheme(next, clickEvent);
    },
    [theme, setTheme],
  );

  return (
    <ThemeContext.Provider value={{ theme, mounted, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
