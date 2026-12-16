"use client";

import { useState, useEffect, useRef } from "react";

export default function BookmarkButton({ item }) {
  const [isBookmarked, setIsBookmarked] = useState(false);
  const [burstKey, setBurstKey] = useState(0);
  const [popping, setPopping] = useState(false);
  const popTimerRef = useRef(null);
  const slug = item?.slug || "";

  useEffect(() => {
    if (!slug) return;
    try {
      const bookmarks =
        JSON.parse(localStorage.getItem("mangnime_bookmarks")) || [];
      setIsBookmarked(bookmarks.some((b) => b.slug === slug));
    } catch {
      setIsBookmarked(false);
    }
  }, [slug]);

  useEffect(() => {
    return () => {
      if (popTimerRef.current) clearTimeout(popTimerRef.current);
    };
  }, []);

  const toggleBookmark = () => {
    if (!slug) return;
    let bookmarks = [];
    try {
      bookmarks = JSON.parse(localStorage.getItem("mangnime_bookmarks")) || [];
    } catch {
      bookmarks = [];
    }

    if (isBookmarked) {
      bookmarks = bookmarks.filter((b) => b.slug !== slug);
    } else {
      bookmarks.push(item);
    }

    localStorage.setItem("mangnime_bookmarks", JSON.stringify(bookmarks));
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

  if (!slug) {
    return (
      <div className="h-[42px] w-[124px] bg-surface border border-subtle rounded-full animate-pulse" />
    );
  }

  return (
    <button
      type="button"
      onClick={toggleBookmark}
      className={`relative inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs md:text-sm font-bold border transition-[background-color,border-color,color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] active:scale-[0.92] ${
        popping ? "animate-tactile-pop" : ""
      } ${
        isBookmarked
          ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
          : "bg-surface hover:bg-tint text-ink border-strong/70"
      }`}
    >
      {/* Pulse Ring Burst — hanya elemen ini yang pakai key agar tombol tidak ikut remount */}
      {burstKey > 0 && isBookmarked && (
        <span
          key={`ring-${burstKey}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-full border-2 border-accent animate-confirm-ring"
        />
      )}

      {/* Icon dengan Spring Pop */}
      <svg
        key={burstKey > 0 ? `ico-${burstKey}` : "ico-init"}
        className={`w-4 h-4 shrink-0 ${
          burstKey > 0 ? "animate-icon-spring" : ""
        }`}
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

      {/* Rolling Vertical Label (fixed 20px slot, anti kepotong) */}
      <span className="relative inline-block h-[20px] leading-[20px] overflow-hidden align-middle">
        <span
          className="flex flex-col text-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
          style={{
            transform: isBookmarked ? "translateY(-20px)" : "translateY(0px)",
          }}
        >
          <span className="block h-[20px] leading-[20px] whitespace-nowrap">
            Simpan
          </span>
          <span className="block h-[20px] leading-[20px] whitespace-nowrap">
            Tersimpan
          </span>
        </span>
      </span>
    </button>
  );
}
