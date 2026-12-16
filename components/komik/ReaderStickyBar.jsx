"use client";

import { useState, useEffect, useRef } from "react";
import { DetailBackLink } from "@/components/ui/BackButton";

export default function ReaderStickyBar({
  slug,
  currentChapter,
  seriesTitle,
  chapterLabel,
  firstImage,
  progress = 0,
  readWidth = "normal",
  onToggleWidth,
  onOpenChapterList,
  isChapterSheetOpen = false,
  hasChapterList = false,
  forceHidden = false,
}) {
  const [isVisible, setIsVisible] = useState(true);
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [popping, setPopping] = useState(false);
  const popTimerRef = useRef(null);
  const lastScrollY = useRef(0);

  useEffect(() => {
    if (!currentChapter) return;
    try {
      const list = JSON.parse(localStorage.getItem("mangnime_bookmarks")) || [];
      setIsBookmarked(list.some((b) => b.slug === currentChapter));
    } catch {
      setIsBookmarked(false);
    }
  }, [currentChapter]);

  useEffect(() => {
    return () => {
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (isChapterSheetOpen) return;
      const currentScrollY = window.scrollY;
      if (currentScrollY > lastScrollY.current && currentScrollY > 64) {
        setIsVisible(false);
      } else {
        setIsVisible(true);
      }
      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isChapterSheetOpen]);

  const toggleChapterBookmark = () => {
    if (!currentChapter) return;
    let list = [];
    try {
      list = JSON.parse(localStorage.getItem("mangnime_bookmarks")) || [];
    } catch {
      list = [];
    }

    if (isBookmarked) {
      list = list.filter((b) => b.slug !== currentChapter);
    } else {
      list.push({
        slug: currentChapter,
        title: `${seriesTitle} — ${chapterLabel}`,
        image: firstImage,
        status: "Tersimpan",
        type: "chapter",
        url: `/komik/${slug}/${currentChapter}`,
      });
    }

    localStorage.setItem("mangnime_bookmarks", JSON.stringify(list));
    setIsBookmarked(!isBookmarked);
    setBurstKey((k) => k + 1);

    setPopping(false);
    requestAnimationFrame(() => {
      setPopping(true);
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
      popTimerRef.current = setTimeout(() => setPopping(false), 380);
    });

    window.dispatchEvent(new Event("bookmarksUpdated"));
  };

  const shown = (isVisible && !forceHidden) || isChapterSheetOpen;

  return (
    <div
      className={`sticky z-40 bg-canvas/90 backdrop-blur-xl border-b border-subtle shadow-gfx-sm mb-3 transition-all duration-300 ${
        shown
          ? "top-14 md:top-[68px] translate-y-0 opacity-100"
          : "top-0 -translate-y-full opacity-0 pointer-events-none"
      }`}
    >
      <div className="container mx-auto max-w-4xl px-3 sm:px-4 py-2 flex items-center justify-between gap-2.5">
        {/* Kiri: Tombol Kembali + Judul Seri & Chapter */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <DetailBackLink
            href={`/komik/${slug}`}
            className="flex items-center justify-center w-9 h-9 shrink-0 rounded-full bg-surface hover:bg-tint text-ink hover:text-accent border border-subtle transition-transform active:scale-90"
            title="Kembali ke Detail Komik"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2.4}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M10 19l-7-7m0 0l7-7m-7 7h18"
              />
            </svg>
          </DetailBackLink>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-muted truncate leading-tight">
              {seriesTitle}
            </p>
            <h1 className="text-xs sm:text-sm font-extrabold text-ink truncate leading-tight mt-0.5">
              {chapterLabel}
            </h1>
          </div>
        </div>

        {/* Kanan: Tombol List (Shared-Element Morph Trigger), Width Toggle, & Bookmark */}
        <div className="flex items-center gap-1.5 shrink-0">
          {hasChapterList && onOpenChapterList && (
            <button
              type="button"
              onClick={(e) => onOpenChapterList(e.currentTarget)}
              aria-expanded={isChapterSheetOpen}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-bold transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.92] ${
                isChapterSheetOpen
                  ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                  : "bg-surface hover:bg-tint border-strong/70 text-ink hover:text-accent"
              }`}
              title="Pilih Chapter"
            >
              <span className="relative w-3.5 h-3.5 flex items-center justify-center shrink-0">
                <svg
                  className={`w-3.5 h-3.5 absolute transition-all duration-300 ${
                    isChapterSheetOpen
                      ? "opacity-0 rotate-45 scale-50 blur-[2px]"
                      : "opacity-100 rotate-0 scale-100 blur-0 text-accent"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16M4 12h16M4 18h10"
                  />
                </svg>
                <svg
                  className={`w-3.5 h-3.5 absolute transition-all duration-300 ${
                    isChapterSheetOpen
                      ? "opacity-100 rotate-0 scale-100 blur-0"
                      : "opacity-0 -rotate-45 scale-50 blur-[2px]"
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.4}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </span>
              <span>List</span>
            </button>
          )}

          {onToggleWidth && (
            <button
              type="button"
              onClick={onToggleWidth}
              title="Ubah lebar halaman baca"
              className="hidden md:inline-flex px-3 py-2 rounded-full bg-surface hover:bg-tint border border-subtle font-mono text-[10px] font-bold text-ink transition-colors"
            >
              {readWidth === "wide" ? "Pas" : "Lebar"}
            </button>
          )}

          <button
            type="button"
            onClick={toggleChapterBookmark}
            aria-label={
              isBookmarked ? "Hapus Bookmark Chapter" : "Simpan Chapter"
            }
            title={isBookmarked ? "Tersimpan" : "Simpan Chapter"}
            className={`relative w-9 h-9 rounded-full flex items-center justify-center border transition-[background-color,border-color,color,box-shadow,transform] duration-300 active:scale-[0.9] ${
              popping ? "animate-tactile-pop" : ""
            } ${
              isBookmarked
                ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                : "bg-surface hover:bg-tint border-strong/70 text-ink hover:text-accent"
            }`}
          >
            {burstKey > 0 && isBookmarked && (
              <span
                key={`rbm-ring-${burstKey}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent animate-confirm-ring"
              />
            )}
            <svg
              key={burstKey > 0 ? `rbm-ico-${burstKey}` : "rbm-init"}
              className={`w-4 h-4 ${burstKey > 0 ? "animate-icon-spring" : ""}`}
              fill={isBookmarked ? "currentColor" : "none"}
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={2.1}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"
              />
            </svg>
          </button>
        </div>
      </div>

      {/* Reading Progress Bar */}
      <div className="w-full h-[2px] bg-subtle/60 overflow-hidden">
        <div
          className="h-full bg-accent transition-[width] duration-150 ease-out"
          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
        />
      </div>
    </div>
  );
}
