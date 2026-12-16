"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useRateLimitUsage } from "@/hooks/useRateLimitUsage";
import { OPEN_RATE_GUIDE_EVENT, openRateGuide } from "./rateGuideEvents";

const INTRO_KEY = "ms:intro:v2";

const BUCKETS = [
  { id: "anime", label: "Anime" },
  { id: "komik", label: "Komik" },
];

const TONE = {
  warn: {
    text: "text-amber-600 dark:text-amber-400",
    bar: "bg-amber-500",
  },
  danger: { text: "text-accent", bar: "bg-accent" },
};

const secs = (ms) => Math.max(1, Math.ceil(ms / 1000));
const severity = (d) => (d.limited || d.cooldownMs > 0 ? 2 : d.warn ? 1 : 0);

const looksLikeCrawler = () =>
  typeof navigator !== "undefined" &&
  /bot|crawl|spider|slurp|lighthouse|headless/i.test(navigator.userAgent || "");

function GuideModal({ open, onClose, limit, warnAt, windowMs }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusables = () =>
      dialogRef.current
        ? [...dialogRef.current.querySelectorAll("button, a[href]")]
        : [];
    const items = focusables();
    if (items.length) items[items.length - 1].focus({ preventScroll: true });
    if (dialogRef.current) dialogRef.current.scrollTop = 0;

    const onKey = (e) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);

    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && previouslyFocused.focus)
        previouslyFocused.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  const windowSec = Math.round(windowMs / 1000);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4 bg-ink/35 dark:bg-black/75 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="rate-guide-title"
        className="w-full max-w-lg max-h-[88dvh] overflow-y-auto custom-scrollbar px-6 pt-6 md:px-8 md:pt-8 rounded-3xl bg-surface border border-strong/70 shadow-gfx-md space-y-5 animate-fade-in"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex px-2.5 py-0.5 rounded-full bg-tint dark:bg-accent/15 text-accent font-mono text-[10px] font-bold uppercase tracking-wider">
              Info Singkat
            </span>
            <h2
              id="rate-guide-title"
              className="text-xl md:text-2xl font-extrabold text-ink leading-tight"
            >
              Kenapa ada{" "}
              <span className="font-serif italic font-normal text-accent">
                batas buka / menit?
              </span>
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup penjelasan"
            className="shrink-0 w-9 h-9 rounded-full bg-canvas hover:bg-tint text-muted hover:text-ink border border-subtle flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        </div>

        <p className="text-xs sm:text-sm text-muted leading-relaxed">
          Supaya MangNime tetap lancar buat semua orang, setiap menit ada batas
          buka halaman baru untuk <strong className="text-ink">Anime</strong>{" "}
          dan <strong className="text-ink">Komik</strong>. Kamu tidak perlu
          mengatur apa pun—angkanya turun otomatis.
        </p>

        <ol className="space-y-3 text-xs sm:text-sm">
          {[
            [
              `Maksimal ${limit} halaman baru per ${windowSec} detik`,
              `Hitungan Anime dan Komik terpisah. Setelah ${windowSec} detik, angkanya otomatis kembali turun ke 0.`,
            ],
            [
              "Halaman yang sudah dibuka tidak dihitung lagi",
              "Kalau kamu bolak-balik ke halaman anime, episode, atau chapter yang baru saja dibuka, angkanya tidak bertambah.",
            ],
            [
              `Kalau sudah menyentuh ${warnAt}+`,
              "Cukup jeda beberapa detik sebelum membuka judul baru supaya tidak kena antrean sementara.",
            ],
          ].map(([title, body], i) => (
            <li key={title} className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-canvas border border-strong/70 font-mono text-accent text-[11px] font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <div>
                <p className="font-bold text-ink">{title}</p>
                <p className="text-muted leading-relaxed">{body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3 rounded-2xl bg-canvas border border-subtle text-[11px] font-bold">
          <span className="flex items-center gap-1.5 text-ink">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Aman (&lt; {warnAt})
          </span>
          <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Hampir penuh ({warnAt}+)
          </span>
          <span className="flex items-center gap-1.5 text-accent">
            <span className="w-2 h-2 rounded-full bg-accent" />
            Penuh (tunggu sebentar)
          </span>
        </div>

        <div className="sticky bottom-0 -mx-6 md:-mx-8 px-6 md:px-8 pt-4 pb-6 md:pb-7 bg-gradient-to-t from-surface via-surface to-transparent">
          <button
            type="button"
            onClick={onClose}
            className="w-full px-6 py-3 bg-accent hover:opacity-90 text-accent-ink text-xs sm:text-sm font-bold rounded-full shadow-vogue-blush transition-all active:scale-95"
          >
            Oke, Paham
          </button>
        </div>
      </div>
    </div>
  );
}

function rowMessage(d) {
  if (d.cooldownMs > 0) {
    return `Lagi penuh, tunggu ${secs(d.cooldownMs)} detik lagi ya.`;
  }
  if (d.limited) {
    return `Batas per menit penuh, tunggu ${secs(d.nextSlotMs)} detik lagi.`;
  }
  return `Longgar lagi (di bawah ${d.warnAt}) dalam ${secs(d.calmInMs)} detik kalau jeda sebentar.`;
}

function RestToast({ hot, usage, onDismiss }) {
  const urgent = hot.some((b) => severity(usage[b.id]) === 2);
  return (
    <div className="fixed inset-x-0 bottom-24 lg:bottom-6 z-[90] flex justify-center px-4 pointer-events-none">
      <div className="pointer-events-auto w-full max-w-md p-4 rounded-3xl bg-surface/95 backdrop-blur-xl border border-strong/70 shadow-gfx-md space-y-3 animate-fade-in">
        <span className="sr-only" role="status">
          Batas buka halaman per menit hampir habis. Rehat sejenak.
        </span>

        <div className="space-y-0.5">
          <h3 className="text-sm font-extrabold text-ink">
            {urgent ? "Batas penuh, " : "Rehat "}
            <span className="font-serif italic font-normal text-accent">
              {urgent ? "tunggu sebentar" : "sejenak, ya"}
            </span>
          </h3>
          <p className="text-xs text-muted leading-relaxed">
            Batas buka halaman per menit hampir penuh. Jeda beberapa detik,
            angkanya turun otomatis.
          </p>
        </div>

        <div className="space-y-2.5">
          {hot.map((b) => {
            const d = usage[b.id];
            const tone = TONE[severity(d) === 2 ? "danger" : "warn"];
            const pct = Math.min(100, Math.round((d.used / d.limit) * 100));
            return (
              <div key={b.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="text-ink">{b.label}</span>
                  <span className={`font-mono ${tone.text}`}>
                    {d.used} / {d.limit}
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-canvas overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="text-[11px] text-muted">{rowMessage(d)}</p>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="flex-1 px-4 py-2 bg-accent hover:opacity-90 text-accent-ink text-xs font-bold rounded-full shadow-vogue-blush transition-all active:scale-95"
          >
            Oke, mengerti
          </button>
          <button
            type="button"
            onClick={openRateGuide}
            className="px-4 py-2 rounded-full bg-canvas hover:bg-tint text-accent border border-subtle text-xs font-bold transition-colors"
          >
            Info
          </button>
        </div>
      </div>
    </div>
  );
}

export default function RateLimitPopups() {
  const usage = useRateLimitUsage();
  const pathname = usePathname();
  const [guideOpen, setGuideOpen] = useState(false);

  useEffect(() => {
    const onOpen = () => setGuideOpen(true);
    window.addEventListener(OPEN_RATE_GUIDE_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_RATE_GUIDE_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (looksLikeCrawler() || (pathname || "").startsWith("/maintenance")) {
      return;
    }
    try {
      if (!localStorage.getItem(INTRO_KEY)) {
        localStorage.setItem(INTRO_KEY, "1");
      }
    } catch {}
  }, [pathname]);

  const closeGuide = useCallback(() => {
    setGuideOpen(false);
    try {
      localStorage.setItem(INTRO_KEY, "1");
    } catch {}
  }, []);

  const [seen, setSeen] = useState({ anime: 0, komik: 0 });

  useEffect(() => {
    setSeen((prev) => {
      let next = prev;
      for (const b of BUCKETS) {
        const s = severity(usage[b.id]);
        if (s < prev[b.id]) {
          if (next === prev) next = { ...prev };
          next[b.id] = s;
        }
      }
      return next;
    });
  }, [usage]);

  const hot = BUCKETS.filter((b) => severity(usage[b.id]) > seen[b.id]);

  const dismiss = () =>
    setSeen((prev) => {
      const next = { ...prev };
      for (const b of hot) next[b.id] = severity(usage[b.id]);
      return next;
    });

  const ref = usage.anime;
  return (
    <>
      <GuideModal
        open={guideOpen}
        onClose={closeGuide}
        limit={ref.limit}
        warnAt={ref.warnAt}
        windowMs={ref.windowMs}
      />
      {hot.length > 0 && !guideOpen && (
        <RestToast hot={hot} usage={usage} onDismiss={dismiss} />
      )}
    </>
  );
}
