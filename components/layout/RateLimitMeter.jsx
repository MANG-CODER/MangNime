"use client";

import { useRateLimitUsage } from "@/hooks/useRateLimitUsage";
import { openRateGuide } from "./rateGuideEvents";

const BUCKETS = [
  { id: "anime", label: "Anime", short: "A" },
  { id: "komik", label: "Komik", short: "K" },
];

const TONE = {
  ok: { dot: "bg-emerald-500", text: "text-ink", bar: "bg-strong" },
  warn: {
    dot: "bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
    bar: "bg-amber-500",
  },
  danger: { dot: "bg-accent", text: "text-accent", bar: "bg-accent" },
};

function levelOf(b) {
  if (b.limited || b.cooldownMs > 0) return "danger";
  if (b.used >= b.limit * 0.9) return "danger";
  if (b.used >= b.warnAt) return "warn";
  return "ok";
}

const secs = (ms) => Math.max(1, Math.ceil(ms / 1000));

function describe(b) {
  if (b.cooldownMs > 0) {
    return `Lagi penuh, tunggu ${secs(b.cooldownMs)} dtk lagi ya.`;
  }
  if (b.limited) {
    return `Batas per menit penuh, tunggu ${secs(b.nextSlotMs)} dtk lagi.`;
  }
  if (b.warn) {
    return `Hampir penuh. Jeda ${secs(b.calmInMs)} dtk biar longgar lagi.`;
  }
  if (b.used === 0) {
    return "Aman · halaman yang sudah pernah dibuka tidak dihitung lagi.";
  }
  return `Otomatis kembali ke 0 dalam ${secs(b.clearInMs)} dtk.`;
}

function Row({ bucket, data }) {
  const tone = TONE[levelOf(data)];
  const pct = Math.min(100, Math.round((data.used / data.limit) * 100));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs font-semibold">
        <span className="text-ink">{bucket.label}</span>
        <span className={`font-mono text-[11px] font-bold ${tone.text}`}>
          {data.used} / {data.limit}
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-canvas dark:bg-[#241B20] overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[11px] text-muted leading-snug">{describe(data)}</p>
    </div>
  );
}

export default function RateLimitMeter({ variant = "compact" }) {
  const usage = useRateLimitUsage();

  if (variant === "full") {
    return (
      <div
        data-rate-meter="full"
        className="rounded-2xl bg-canvas/85 dark:bg-canvas/70 border border-subtle px-3.5 py-2.5 flex items-center justify-between gap-3"
      >
        <div className="flex items-center gap-3.5 flex-1 min-w-0">
          {BUCKETS.map((b) => {
            const d = usage[b.id];
            const tone = TONE[levelOf(d)];
            const pct = Math.min(100, Math.round((d.used / d.limit) * 100));
            return (
              <div key={b.id} className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="flex items-center gap-1.5 text-[11px] font-semibold text-muted">
                    <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
                    {b.label}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-bold ${tone.text}`}
                  >
                    {d.used}/{d.limit}
                  </span>
                </div>
                <div className="h-1 rounded-full bg-surface overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${tone.bar}`}
                    style={{ width: `${Math.max(pct, 4)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={openRateGuide}
          className="px-2.5 py-1 rounded-full bg-surface hover:bg-tint border border-subtle text-[10px] font-bold text-accent shrink-0 transition-colors"
        >
          Info
        </button>
      </div>
    );
  }

  const label = BUCKETS.map(
    (b) => `${b.label} ${usage[b.id].used} dari ${usage[b.id].limit}`,
  ).join(", ");

  return (
    <div data-rate-meter="compact" className="relative group shrink-0">
      <button
        type="button"
        onClick={openRateGuide}
        aria-label={`Batas buka halaman per menit: ${label}`}
        className="h-9 px-3 flex items-center gap-2 rounded-full bg-[#FDFAFA]/80 dark:bg-[#1B1418]/90 hover:bg-tint dark:hover:bg-[#261D22] border border-[#E5D4D8] dark:border-[#2C2227] font-mono text-[10px] font-bold transition-colors"
      >
        {BUCKETS.map((b, i) => {
          const tone = TONE[levelOf(usage[b.id])];
          return (
            <span key={b.id} className="flex items-center gap-1.5">
              {i > 0 && (
                <span className="w-px h-2.5 bg-strong/50 dark:bg-[#3A2D34]" />
              )}
              <span className={`w-1.5 h-1.5 rounded-full ${tone.dot}`} />
              <span className="text-muted">{b.short}</span>
              <span className={tone.text}>{usage[b.id].used}</span>
            </span>
          );
        })}
      </button>

      <div className="absolute right-0 top-full pt-3 w-72 opacity-0 invisible translate-y-1.5 scale-[0.97] group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:scale-100 group-focus-within:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:scale-100 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] z-50">
        <div className="bg-[#FDFAFA]/95 dark:bg-[#191317]/95 backdrop-blur-2xl border border-[#E5D4D8] dark:border-[#32262C] rounded-[22px] p-4 shadow-[0_20px_48px_-14px_rgba(102,58,72,0.20)] dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.85)] space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-subtle/80 dark:border-[#2B2126]">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-accent">
              Batas Buka / Menit
            </span>
            <button
              type="button"
              onClick={openRateGuide}
              className="text-[11px] font-bold text-muted hover:text-accent transition-colors"
            >
              Penjelasan &rarr;
            </button>
          </div>
          {BUCKETS.map((b) => (
            <Row key={b.id} bucket={b} data={usage[b.id]} />
          ))}
        </div>
      </div>
    </div>
  );
}
