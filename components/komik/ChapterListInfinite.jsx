"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { getMoreKomikChapters } from "@/services/searchAction.client";

const WINDOW_STEP = 60;

function formatReleaseDate(dateStr) {
  if (!dateStr) return "Baru saja";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return dateStr;
  }
}

export default function ChapterListInfinite({
  komikSlug,
  mangaId,
  initialChapters = [],
  pagination = null,
}) {
  const totalPages = Number(pagination?.totalPages) || 1;
  const totalRecord = Number(pagination?.totalRecord) || initialChapters.length;

  const storageKey = `mn_chapters_${mangaId || komikSlug}`;

  const [chapters, setChapters] = useState(initialChapters);
  const [currentPage, setCurrentPage] = useState(
    Number(pagination?.currentPage) || 1,
  );
  const [visibleCount, setVisibleCount] = useState(WINDOW_STEP);
  const [sortAsc, setSortAsc] = useState(false); // false = terbaru dulu, true = chapter 1 dulu
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const scrollContainerRef = useRef(null);
  const sentinelRef = useRef(null);
  const isFetchingRef = useRef(false);

  useEffect(() => {
    setChapters(initialChapters);
    setVisibleCount(WINDOW_STEP);
  }, [initialChapters]);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (
          Array.isArray(parsed.chapters) &&
          parsed.chapters.length > initialChapters.length
        ) {
          setChapters(parsed.chapters);
          setCurrentPage(parsed.currentPage || 1);
        }
      }
    } catch {}
  }, [storageKey, initialChapters.length]);

  const orderedChapters = useMemo(() => {
    if (!sortAsc) return chapters;
    return [...chapters].reverse();
  }, [chapters, sortAsc]);

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orderedChapters;
    return orderedChapters.filter((ch) =>
      String(ch.chapterNumber ?? ch.title)
        .toLowerCase()
        .includes(q),
    );
  }, [orderedChapters, searchQuery]);

  const displayedChapters = useMemo(
    () => filteredChapters.slice(0, visibleCount),
    [filteredChapters, visibleCount],
  );

  const hasMoreWindow = visibleCount < filteredChapters.length;
  const hasMoreRemote = !searchQuery.trim() && currentPage < totalPages;

  const loadMore = useCallback(async () => {
    // 1. Buka window lokal berikutnya dulu (instan, 0 network)
    if (visibleCount < filteredChapters.length) {
      setVisibleCount((prev) => prev + WINDOW_STEP);
      return;
    }

    // 2. Jika masih ada halaman remote dari API
    if (isFetchingRef.current || currentPage >= totalPages) return;
    const targetId = mangaId || komikSlug;
    if (!targetId || String(targetId).startsWith("komikudetail-")) return;

    isFetchingRef.current = true;
    setIsLoading(true);
    setErrorMsg("");

    const nextPage = currentPage + 1;

    try {
      const res = await getMoreKomikChapters(targetId, nextPage);

      if (res?.rateLimited) {
        setErrorMsg("Server sibuk, coba lagi sebentar...");
        return;
      }

      if (res?.error) {
        setErrorMsg("Gagal memuat chapter tambahan.");
        return;
      }

      if (Array.isArray(res?.chapters) && res.chapters.length > 0) {
        setChapters((prev) => {
          const existingIds = new Set(prev.map((c) => c.chapterId || c.slug));
          const uniqueNew = res.chapters.filter(
            (c) => !existingIds.has(c.chapterId || c.slug),
          );
          const merged = [...prev, ...uniqueNew];

          try {
            sessionStorage.setItem(
              storageKey,
              JSON.stringify({
                chapters: merged,
                currentPage: nextPage,
              }),
            );
          } catch {}

          return merged;
        });
        setCurrentPage(nextPage);
        setVisibleCount((prev) => prev + WINDOW_STEP);
      }
    } catch {
      setErrorMsg("Gagal memuat chapter tambahan.");
    } finally {
      setTimeout(() => {
        isFetchingRef.current = false;
        setIsLoading(false);
      }, 300);
    }
  }, [
    visibleCount,
    filteredChapters.length,
    currentPage,
    totalPages,
    mangaId,
    komikSlug,
    storageKey,
  ]);

  useEffect(() => {
    const container = scrollContainerRef.current;
    const sentinel = sentinelRef.current;
    if (!container || !sentinel || (!hasMoreWindow && !hasMoreRemote)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isFetchingRef.current) {
          loadMore();
        }
      },
      {
        root: container,
        rootMargin: "0px 0px 160px 0px",
        threshold: 0.1,
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMoreWindow, hasMoreRemote, loadMore]);

  return (
    <section className="space-y-4">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-subtle">
        <div className="flex items-baseline gap-2.5 flex-wrap">
          <span className="font-mono text-[11px] font-bold text-accent">
            02
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold text-ink tracking-tight">
            Daftar{" "}
            <span className="font-serif italic font-normal text-accent">
              Chapter
            </span>
          </h2>
          <span className="font-mono text-[11px] font-bold text-muted bg-surface px-2.5 py-0.5 rounded-full border border-subtle">
            {totalRecord} Ch
          </span>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setVisibleCount(WINDOW_STEP);
            }}
            placeholder="Cari ch. (mis. 120)..."
            className="flex-1 sm:w-48 min-w-0 px-3.5 py-1.5 rounded-full bg-surface border border-subtle text-xs text-ink placeholder:text-muted focus:outline-none focus:border-strong"
          />

          <button
            type="button"
            onClick={() => {
              setSortAsc((v) => !v);
              setVisibleCount(WINDOW_STEP);
              if (scrollContainerRef.current) {
                scrollContainerRef.current.scrollTop = 0;
              }
            }}
            title={sortAsc ? "Urutan: Chapter 1 dulu" : "Urutan: Terbaru dulu"}
            className="px-3 py-1.5 rounded-full bg-surface hover:bg-tint border border-subtle font-mono text-[11px] font-bold text-ink shrink-0 transition-colors"
          >
            {sortAsc ? "Ch.1 ↑" : "Baru ↓"}
          </button>
        </div>
      </div>

      {/* Scrollable Windowed List */}
      <div className="bg-surface/90 border border-subtle rounded-3xl p-3.5 md:p-5 shadow-gfx-sm">
        <div
          ref={scrollContainerRef}
          className="max-h-[480px] overflow-y-auto custom-scrollbar pr-1 grid grid-cols-1 sm:grid-cols-2 gap-2"
        >
          {displayedChapters.length > 0 ? (
            displayedChapters.map((ch) => (
              <Link
                key={ch.chapterId || ch.slug}
                href={`/komik/${komikSlug}/${ch.slug}`}
                prefetch={false}
                className="group p-3 rounded-2xl bg-canvas/85 dark:bg-canvas/65 hover:bg-tint/60 border border-subtle hover:border-strong transition-all flex items-center justify-between gap-3 active:scale-[0.98]"
              >
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-ink group-hover:text-accent transition-colors truncate">
                    {ch.title}
                  </p>
                  <p className="font-mono text-[10px] text-muted mt-0.5">
                    {formatReleaseDate(ch.createdAt)}
                  </p>
                </div>

                <span className="px-3 py-1 rounded-full bg-surface group-hover:bg-accent font-mono text-[10px] font-bold text-accent group-hover:text-accent-ink border border-subtle transition-colors shrink-0">
                  Baca &rarr;
                </span>
              </Link>
            ))
          ) : (
            <div className="col-span-full text-center py-12 text-muted text-xs">
              {searchQuery
                ? `Chapter "${searchQuery}" tidak ditemukan.`
                : "Belum ada chapter tersedia."}
            </div>
          )}

          {(hasMoreWindow || hasMoreRemote) && (
            <div
              ref={sentinelRef}
              className="col-span-full py-3 flex flex-col items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="flex items-center gap-2 text-xs font-bold text-accent">
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-accent border-t-transparent animate-spin" />
                  <span>Memuat chapter...</span>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={loadMore}
                  className="px-4 py-1.5 rounded-full bg-canvas hover:bg-tint border border-strong/60 font-mono text-[11px] font-bold text-accent transition-colors"
                >
                  Tampilkan Lagi ({displayedChapters.length}/
                  {filteredChapters.length})
                </button>
              )}
              {errorMsg && (
                <p className="text-[11px] text-accent">{errorMsg}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
