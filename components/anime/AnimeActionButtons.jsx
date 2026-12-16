"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import BookmarkButton from "@/components/ui/BookmarkButton";

export default function AnimeActionButtons({ anime, slug, latestEpisode }) {
  const [history, setHistory] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copyKey, setCopyKey] = useState(0);
  const [popping, setPopping] = useState(false);
  const copyTimerRef = useRef(null);
  const popTimerRef = useRef(null);

  useEffect(() => {
    try {
      const histData =
        JSON.parse(localStorage.getItem("mangnime_history")) || {};
      const animeHistory = histData.anime || {};
      if (animeHistory[slug]) setHistory(animeHistory[slug]);
    } catch {}
  }, [slug]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
    };
  }, []);

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
    } catch {}

    setCopied(true);
    setCopyKey((k) => k + 1);

    setPopping(false);
    requestAnimationFrame(() => {
      setPopping(true);
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
      popTimerRef.current = setTimeout(() => setPopping(false), 380);
    });

    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2200);
  };

  const watchUrl = history
    ? history.url
    : latestEpisode
      ? `/episode/${latestEpisode.episodeId}`
      : "#";
  const watchText = history
    ? `Lanjut Ep. ${history.episodeNumber}`
    : "Tonton Sekarang";

  return (
    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-5">
      {/* 1. Primary CTA */}
      <div
        style={{ "--stagger-delay": "40ms" }}
        className="hero-stagger inline-flex"
      >
        <Link
          href={watchUrl}
          prefetch={false}
          className={`group relative inline-flex items-center gap-2 px-6 py-2.5 md:px-7 md:py-3 rounded-full font-bold text-xs md:text-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            latestEpisode || history
              ? "bg-accent text-accent-ink shadow-vogue-blush hover:scale-[1.03] active:scale-[0.92]"
              : "bg-surface text-muted/50 border border-subtle cursor-not-allowed pointer-events-none"
          }`}
        >
          <svg
            className="w-3.5 h-3.5 fill-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:scale-110"
            viewBox="0 0 20 20"
          >
            <path d="M4 4l12 6-12 6z" />
          </svg>
          <span>{watchText}</span>
        </Link>
      </div>

      {/* 2. Bookmark */}
      <div
        style={{ "--stagger-delay": "95ms" }}
        className="hero-stagger inline-flex"
      >
        <BookmarkButton
          item={{
            slug: slug,
            title: anime.title,
            image: anime.poster || anime.image,
            status: anime.status,
            type: "anime",
            url: `/anime/${slug}`,
          }}
        />
      </div>

      {/* 3. Morphing Share Button */}
      <div
        style={{ "--stagger-delay": "150ms" }}
        className="hero-stagger inline-flex"
      >
        <button
          type="button"
          onClick={handleShare}
          className={`relative inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs md:text-sm font-bold border transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.92] ${
            popping ? "animate-tactile-pop" : ""
          } ${
            copied
              ? "bg-emerald-500/15 border-emerald-500/50 text-emerald-700 dark:text-emerald-300"
              : "bg-surface hover:bg-tint text-ink border-strong/70"
          }`}
        >
          {copyKey > 0 && copied && (
            <span
              key={`ring-${copyKey}`}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-500 animate-confirm-ring"
            />
          )}

          {/* Crossfade Icons with Blur */}
          <span className="relative w-4 h-4 flex items-center justify-center shrink-0">
            <svg
              className={`w-4 h-4 text-accent absolute transition-all duration-300 ease-out ${
                copied
                  ? "opacity-0 -rotate-45 scale-50 blur-[2px]"
                  : "opacity-100 rotate-0 scale-100 blur-0"
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z"
              />
            </svg>
            <svg
              className={`w-4 h-4 absolute transition-all duration-300 ease-out ${
                copied
                  ? "opacity-100 rotate-0 scale-100 blur-0"
                  : "opacity-0 rotate-45 scale-50 blur-[2px]"
              }`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2.6}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 13l4 4L19 7"
              />
            </svg>
          </span>

          {/* Rolling Vertical Label (fixed 20px slot, anti kepotong) */}
          <span className="relative inline-block h-[20px] leading-[20px] overflow-hidden align-middle">
            <span
              className="flex flex-col text-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
              style={{
                transform: copied ? "translateY(-20px)" : "translateY(0px)",
              }}
            >
              <span className="block h-[20px] leading-[20px] whitespace-nowrap">
                Bagikan
              </span>
              <span className="block h-[20px] leading-[20px] whitespace-nowrap">
                Tersalin!
              </span>
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
