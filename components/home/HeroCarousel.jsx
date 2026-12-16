"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";

const FALLBACK_POSTER =
  "https://placehold.co/400x600/241B20/F27898?text=MangNime";
const AUTO_INTERVAL_MS = 7000;

function formatEpisodeBadge(ep) {
  if (ep == null || ep === "") return null;
  const raw = String(ep).trim();
  const num = raw.match(/\d+(?:\.\d+)?/);
  return num ? `EP ${num[0]}` : raw.toUpperCase();
}

function normalizeSlide(item, idx) {
  const slug = item?.animeId || item?.slug || "";
  const href = item?.url || (slug ? `/anime/${slug}` : "#");
  const watchHref = item?.episodeId ? `/episode/${item.episodeId}` : href;
  const epBadge = formatEpisodeBadge(
    item?.episodes ?? item?.eps ?? item?.episode ?? item?.latestEpisode,
  );
  const day = item?.releaseDay || item?.day || item?.latestReleaseDate || "";
  const status = item?.status || "ONGOING";

  return {
    key: slug || `spotlight-${idx}`,
    title: item?.title || "Judul Tidak Tersedia",
    poster: item?.poster || item?.image || FALLBACK_POSTER,
    epBadge,
    day,
    status,
    href,
    watchHref,
    synopsis:
      item?.synopsis ||
      item?.description ||
      "Tayangan terbaru musim ini dengan subtitle Indonesia siap ditonton langsung tanpa gangguan.",
  };
}

export default function HeroCarousel({
  animes,
  items,
  slides,
  featured,
  data,
}) {
  const list = useMemo(() => {
    const raw = animes || items || slides || featured || data || [];
    if (!Array.isArray(raw)) return [];
    return raw.slice(0, 5).map(normalizeSlide);
  }, [animes, items, slides, featured, data]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const touchStartX = useRef(null);

  const count = list.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;
  const nextIndex = count > 1 ? (safeIndex + 1) % count : safeIndex;
  const current = list[safeIndex];
  const nextSlide = list[nextIndex];

  const goNext = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const timer = setInterval(goNext, AUTO_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [count, isPaused, safeIndex, goNext]);

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(dx) < 36) return;
    if (dx < 0) goNext();
    else goPrev();
  };

  if (!current) return null;

  const indexLabel = String(safeIndex + 1).padStart(2, "0");
  const totalLabel = String(count).padStart(2, "0");

  return (
    <section
      aria-label="Spotlight Anime"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="w-full border-b border-subtle/80"
    >
      <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-5 pb-6 lg:py-8">
        {/* =========================================================
            MOBILE LAYOUT (< lg) — Kembali rapi & sejajar padding container
           ========================================================= */}
        <div className="lg:hidden space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-muted">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              <span>
                Spotlight <strong className="text-ink">{indexLabel}</strong> /{" "}
                {totalLabel}
              </span>
            </div>

            {count > 1 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Slide sebelumnya"
                  className="w-8 h-8 rounded-full bg-surface border border-subtle text-ink hover:text-accent flex items-center justify-center active:scale-90 transition-all"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Slide berikutnya"
                  className="w-8 h-8 rounded-full bg-surface border border-subtle text-ink hover:text-accent flex items-center justify-center active:scale-90 transition-all"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.3}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-4">
            <Link
              href={current.href}
              prefetch={false}
              className="relative w-[114px] sm:w-[132px] aspect-[2/3] shrink-0 rounded-2xl overflow-hidden bg-surface border border-subtle shadow-gfx-md"
            >
              {list.map((slide, idx) => (
                <Image
                  key={slide.key}
                  src={slide.poster}
                  alt={slide.title}
                  fill
                  unoptimized
                  priority={idx === 0}
                  sizes="140px"
                  className={`object-cover transition-opacity duration-500 ${
                    idx === safeIndex ? "opacity-100" : "opacity-0"
                  }`}
                />
              ))}
              {current.epBadge && (
                <span className="absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-surface/90 dark:bg-[#161013]/90 backdrop-blur-sm border border-subtle font-mono text-[9px] font-bold text-ink">
                  {current.epBadge}
                </span>
              )}
            </Link>

            <div key={current.key} className="min-w-0 flex-1 space-y-3">
              <div
                style={{ "--stagger-delay": "0ms" }}
                className="hero-stagger flex flex-wrap items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              >
                <span className="text-accent">{current.status}</span>
                {current.day && (
                  <>
                    <span className="text-muted/60">·</span>
                    <span className="text-muted">{current.day}</span>
                  </>
                )}
              </div>

              <h1
                style={{ "--stagger-delay": "45ms" }}
                className="hero-stagger text-lg sm:text-2xl font-extrabold text-ink leading-snug tracking-tight line-clamp-3"
              >
                {current.title}
              </h1>

              <div
                style={{ "--stagger-delay": "90ms" }}
                className="hero-stagger flex flex-wrap items-center gap-2 pt-0.5"
              >
                <Link
                  href={current.watchHref}
                  prefetch={false}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
                >
                  <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20">
                    <path d="M4 4l12 6-12 6z" />
                  </svg>
                  <span>Tonton</span>
                </Link>
                <Link
                  href={current.href}
                  prefetch={false}
                  className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-surface hover:bg-tint border border-subtle text-ink text-xs font-bold active:scale-95 transition-all"
                >
                  <span>Detail</span>
                  <span>&rarr;</span>
                </Link>
              </div>
            </div>
          </div>

          {count > 1 && (
            <div className="flex items-center gap-1.5 pt-1">
              {list.map((slide, idx) => {
                const isActive = idx === safeIndex;
                return (
                  <button
                    key={slide.key}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`Pilih ${slide.title}`}
                    className={`h-1 rounded-full overflow-hidden transition-all duration-300 ${
                      isActive
                        ? "w-8 bg-strong/40 dark:bg-white/20"
                        : "w-2 bg-strong/40 dark:bg-white/20 hover:bg-strong/70"
                    }`}
                  >
                    {isActive && (
                      <span
                        key={`mob-prog-${safeIndex}`}
                        style={{
                          animationPlayState: isPaused ? "paused" : "running",
                        }}
                        className="block w-full h-full bg-accent rounded-full hero-progress"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* =========================================================
            DESKTOP LAYOUT (lg+) — Aligned Editorial Cinema Stage (Tanpa Sidebar)
           ========================================================= */}
        <div className="hidden lg:block relative rounded-[28px] overflow-hidden bg-surface dark:bg-[#181216] border border-subtle dark:border-[#2C2227] shadow-gfx-sm">
          {/* Atmospheric Blurred Poster Backdrop */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
          >
            {list.map((slide, idx) => (
              <div
                key={`bg-${slide.key}`}
                className={`absolute inset-y-0 right-0 w-[64%] transition-opacity duration-700 ease-out ${
                  idx === safeIndex
                    ? "opacity-[0.22] dark:opacity-[0.34]"
                    : "opacity-0"
                }`}
              >
                <Image
                  src={slide.poster}
                  alt=""
                  fill
                  unoptimized
                  sizes="60vw"
                  className="object-cover object-center scale-110 blur-2xl saturate-125"
                />
              </div>
            ))}
            {/* Smooth Directional Fade agar sisi kiri teks bersih & tajam */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#FDFAFA] via-[#FDFAFA]/90 to-[#FDFAFA]/20 dark:from-[#181216] dark:via-[#181216]/90 dark:to-[#181216]/25" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#FDFAFA]/90 via-transparent to-[#FDFAFA]/20 dark:from-[#181216]/95 dark:via-transparent dark:to-[#181216]/30" />
          </div>

          {/* Main 2-Zone Stage */}
          <div className="relative z-10 px-9 xl:px-12 pt-8 pb-6 flex flex-col justify-between min-h-[385px] xl:min-h-[410px] gap-6">
            <div className="grid grid-cols-12 items-center gap-8 my-auto">
              {/* KIRI: EDITORIAL COPY */}
              <div key={current.key} className="col-span-7 space-y-4">
                <div
                  style={{ "--stagger-delay": "0ms" }}
                  className="hero-stagger flex flex-wrap items-center gap-2.5 font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
                >
                  <span className="inline-flex items-center gap-1.5 text-muted">
                    <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                    Spotlight <strong className="text-ink">
                      {indexLabel}
                    </strong>{" "}
                    / {totalLabel}
                  </span>
                  <span className="text-strong/60">·</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-accent/15 text-accent">
                    {current.status}
                  </span>
                  {current.day && (
                    <span className="text-muted">{current.day}</span>
                  )}
                  {current.epBadge && (
                    <>
                      <span className="text-strong/60">·</span>
                      <span className="text-ink">{current.epBadge}</span>
                    </>
                  )}
                </div>

                <h1
                  style={{ "--stagger-delay": "45ms" }}
                  className="hero-stagger text-3xl xl:text-[44px] font-extrabold text-ink tracking-tight leading-[1.08] line-clamp-2 max-w-2xl"
                >
                  {current.title}
                </h1>

                <p
                  style={{ "--stagger-delay": "90ms" }}
                  className="hero-stagger text-xs xl:text-sm text-muted leading-relaxed line-clamp-2 max-w-lg"
                >
                  {current.synopsis}
                </p>

                <div
                  style={{ "--stagger-delay": "135ms" }}
                  className="hero-stagger flex items-center gap-2.5 pt-2"
                >
                  <Link
                    href={current.watchHref}
                    prefetch={false}
                    className="group inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs xl:text-sm font-bold shadow-vogue-blush active:scale-95 transition-all"
                  >
                    <svg
                      className="w-3.5 h-3.5 fill-current transition-transform duration-200 group-hover:translate-x-0.5"
                      viewBox="0 0 20 20"
                    >
                      <path d="M4 4l12 6-12 6z" />
                    </svg>
                    <span>Tonton Sekarang</span>
                  </Link>

                  <Link
                    href={current.href}
                    prefetch={false}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-canvas/90 dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#30242B] border border-subtle dark:border-[#34272E] text-ink text-xs xl:text-sm font-bold active:scale-95 transition-all"
                  >
                    <span>Detail</span>
                    <span className="text-accent">&rarr;</span>
                  </Link>
                </div>
              </div>

              {/* KANAN: ACTIVE POSTER + NEXT SLIDE PEEK */}
              <div className="col-span-5 flex items-center justify-end pr-2 xl:pr-4">
                <div className="relative flex items-center">
                  {/* Next Poster Peek di belakang kanan (klik langsung pindah slide) */}
                  {count > 1 && nextSlide && (
                    <button
                      type="button"
                      onClick={goNext}
                      aria-label={`Berikutnya: ${nextSlide.title}`}
                      className="group relative -mr-10 z-0 order-2 w-[150px] xl:w-[168px] aspect-[2/3] rounded-2xl overflow-hidden bg-canvas dark:bg-[#241B20] border border-subtle dark:border-[#34272E] opacity-55 hover:opacity-80 translate-x-6 scale-95 hover:scale-[0.98] transition-all duration-300 shadow-gfx-sm"
                    >
                      <Image
                        src={nextSlide.poster}
                        alt=""
                        fill
                        unoptimized
                        sizes="180px"
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-canvas/35 dark:bg-[#120D10]/45 group-hover:bg-transparent transition-colors" />
                    </button>
                  )}

                  {/* Active Featured Poster */}
                  <Link
                    href={current.href}
                    prefetch={false}
                    className="group relative z-10 order-1 w-[196px] xl:w-[218px] aspect-[2/3] rounded-2xl overflow-hidden bg-canvas dark:bg-[#241B20] border border-subtle dark:border-[#382B32] shadow-[0_22px_48px_-14px_rgba(34,23,28,0.32)] dark:shadow-[0_26px_56px_-12px_rgba(0,0,0,0.88)] transition-transform duration-300 hover:scale-[1.02]"
                  >
                    {list.map((slide, idx) => (
                      <Image
                        key={`stage-${slide.key}`}
                        src={slide.poster}
                        alt={slide.title}
                        fill
                        unoptimized
                        priority={idx === 0}
                        sizes="240px"
                        className={`object-cover transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                          idx === safeIndex
                            ? "opacity-100 scale-100"
                            : "opacity-0 scale-105 pointer-events-none"
                        }`}
                      />
                    ))}

                    {current.epBadge && (
                      <span className="absolute top-3 left-3 z-10 px-2.5 py-1 rounded-full bg-surface/90 dark:bg-[#140F12]/90 backdrop-blur-md border border-subtle dark:border-[#34272E] font-mono text-[10px] font-bold text-ink">
                        {current.epBadge}
                      </span>
                    )}
                  </Link>
                </div>
              </div>
            </div>

            {/* BOTTOM CONTROL BAR: Compact Horizontal Slide Switcher + Prev/Next */}
            {count > 1 && (
              <div className="pt-4 border-t border-subtle/70 dark:border-[#2B2126] flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5 min-w-0">
                  {list.map((slide, idx) => {
                    const isActive = idx === safeIndex;
                    return (
                      <button
                        key={`tab-${slide.key}`}
                        type="button"
                        onClick={() => setActiveIndex(idx)}
                        aria-label={`Spotlight ${idx + 1}: ${slide.title}`}
                        className={`relative h-8 rounded-full overflow-hidden flex items-center gap-2 px-3 border transition-all duration-300 ${
                          isActive
                            ? "bg-canvas dark:bg-[#251C21] border-strong/70 dark:border-[#3B2D34] text-ink max-w-[240px]"
                            : "bg-transparent border-transparent text-muted hover:text-ink hover:bg-canvas/60 dark:hover:bg-[#221A1F]"
                        }`}
                      >
                        <span
                          className={`font-mono text-[10px] font-bold shrink-0 ${
                            isActive ? "text-accent" : "text-muted"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        {isActive && (
                          <span className="text-[11px] font-bold truncate">
                            {slide.title}
                          </span>
                        )}
                        {isActive && (
                          <span
                            key={`tab-prog-${safeIndex}`}
                            style={{
                              animationPlayState: isPaused
                                ? "paused"
                                : "running",
                            }}
                            className="pointer-events-none absolute bottom-0 inset-x-0 h-[2px] bg-accent hero-progress"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Slide sebelumnya"
                    className="w-8 h-8 rounded-full bg-canvas/90 dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#30242B] border border-subtle dark:border-[#34272E] text-ink/80 hover:text-accent flex items-center justify-center active:scale-90 transition-all"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.3}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M15 19l-7-7 7-7"
                      />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Slide berikutnya"
                    className="w-8 h-8 rounded-full bg-canvas/90 dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#30242B] border border-subtle dark:border-[#34272E] text-ink/80 hover:text-accent flex items-center justify-center active:scale-90 transition-all"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2.3}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
