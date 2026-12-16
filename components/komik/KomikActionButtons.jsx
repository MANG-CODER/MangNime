"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import BookmarkButton from "@/components/ui/BookmarkButton";

export default function KomikActionButtons({ komik, slug, firstChapter }) {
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
      const komikHistory = histData.komik || {};
      if (komikHistory[slug]) {
        setHistory(komikHistory[slug]);
      }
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

  const readUrl = history
    ? history.url
    : firstChapter?.slug
      ? `/komik/${slug}/${firstChapter.slug}`
      : "#";

  const readText = history
    ? `Lanjut ${history.chapter || ""}`.trim()
    : firstChapter?.title
      ? `Mulai ${firstChapter.title}`
      : "Belum Ada Chapter";

  return (
    <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-5">
      {/* 1. Primary CTA */}
      <div
        style={{ "--stagger-delay": "40ms" }}
        className="hero-stagger inline-flex"
      >
        <Link
          href={readUrl}
          prefetch={false}
          className={`group relative inline-flex items-center gap-2 px-6 py-2.5 md:px-7 md:py-3 rounded-full font-bold text-xs md:text-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            firstChapter || history
              ? "bg-accent text-accent-ink shadow-vogue-blush hover:scale-[1.03] active:scale-[0.92]"
              : "bg-surface text-muted/50 border border-subtle cursor-not-allowed pointer-events-none"
          }`}
        >
          <svg
            className="w-4 h-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-rotate-6 group-hover:scale-110"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
            />
          </svg>
          <span>{readText}</span>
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
            title: komik.title,
            image: komik.image,
            status: komik.status,
            type: "komik",
            url: `/komik/${slug}`,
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
