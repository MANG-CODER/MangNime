"use client";

import { useState, useEffect } from "react";
import KomikCard from "@/components/komik/KomikCard";
import Pagination from "@/components/ui/Pagination";
import GridSkeleton from "@/components/ui/GridSkeleton";
import FetchError from "@/components/ui/FetchError";
import { KomikClient } from "@/services/komikApi.client";
import { useProvider } from "@/hooks/useProvider";

const LOADERS = {
  latest: (page) => KomikClient.getLatest(page),
  popular: (_page, _genreSlug, cursor) =>
    KomikClient.getPopular({ filter: "all_time", limit: 24, cursor }),
  genre: (page, genreSlug) => KomikClient.getKomikByGenre(genreSlug, page),
};

const DEFAULT_GRID =
  "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5";

export default function PaginatedKomikList({
  source,
  page = 1,
  genreSlug,
  basePath,
  gridClass = DEFAULT_GRID,
  emptyText = "Tidak ada komik tersedia.",
}) {
  // Cursor stack khusus untuk source="popular" (Narz /comic/top berbasis cursor)
  const [cursorStack, setCursorStack] = useState([""]);
  const [popularPageIdx, setPopularPageIdx] = useState(0);

  useEffect(() => {
    setCursorStack([""]);
    setPopularPageIdx(0);
  }, [source, genreSlug]);

  const activeCursor =
    source === "popular" ? cursorStack[popularPageIdx] || "" : "";

  const {
    data: res,
    error,
    loading,
    retry,
  } = useProvider(
    () => LOADERS[source](page, genreSlug, activeCursor),
    [source, page, genreSlug, activeCursor],
  );

  const komikList = res?.data || [];
  const pagination = res?.pagination || null;

  const nextCursorToken = res?.cursor?.hasNext
    ? res.cursor.next
    : res?.nextCursor || null;
  const hasPrevPopular = popularPageIdx > 0;
  const hasNextPopular = Boolean(nextCursorToken);

  const goToPopularPrev = () => {
    if (!hasPrevPopular) return;
    setPopularPageIdx((idx) => Math.max(0, idx - 1));
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const goToPopularNext = () => {
    if (!nextCursorToken) return;
    const nextIdx = popularPageIdx + 1;
    setCursorStack((prev) => {
      const updated = prev.slice(0, nextIdx);
      updated[nextIdx] = nextCursorToken;
      return updated;
    });
    setPopularPageIdx(nextIdx);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (loading) return <GridSkeleton className={gridClass} />;
  if (error) return <FetchError error={error} onRetry={retry} />;

  if (komikList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center border border-subtle rounded-3xl bg-surface/75 px-4">
        <p className="font-serif italic text-lg text-ink mb-1">
          Belum ada data
        </p>
        <p className="text-xs text-muted">{emptyText}</p>
      </div>
    );
  }

  return (
    <>
      <div
        key={`${source}-${genreSlug || ""}-${page}-${popularPageIdx}`}
        className={`${gridClass} animate-fade-in`}
      >
        {komikList.map((komik, idx) => (
          <KomikCard
            key={`${komik.mangaId || komik.slug}-${idx}`}
            komik={komik}
          />
        ))}
      </div>

      {source === "popular" ? (
        (hasPrevPopular || hasNextPopular) && (
          <nav
            aria-label="Navigasi Halaman Komik Populer"
            className="flex items-center justify-center gap-2 sm:gap-3 mt-10"
          >
            <button
              type="button"
              onClick={goToPopularPrev}
              disabled={!hasPrevPopular}
              className={`px-4 sm:px-5 py-2.5 rounded-full border text-xs font-bold transition-all ${
                hasPrevPopular
                  ? "bg-surface hover:bg-tint border-strong/70 text-ink hover:text-accent active:scale-95"
                  : "bg-surface/50 border-subtle text-muted/45 cursor-not-allowed"
              }`}
            >
              &larr; <span className="hidden sm:inline">Sebelumnya</span>
              <span className="sm:hidden">Prev</span>
            </button>

            <div className="px-5 py-2.5 rounded-full bg-surface border border-strong/70 font-mono text-xs font-bold text-ink flex items-center shadow-gfx-sm">
              <span className="text-muted mr-1.5 font-sans font-semibold">
                Hal.
              </span>
              <span className="text-accent">{popularPageIdx + 1}</span>
            </div>

            <button
              type="button"
              onClick={goToPopularNext}
              disabled={!hasNextPopular}
              className={`px-4 sm:px-5 py-2.5 rounded-full text-xs font-bold transition-all ${
                hasNextPopular
                  ? "bg-accent hover:opacity-90 text-accent-ink shadow-vogue-blush active:scale-95"
                  : "bg-surface/50 border border-subtle text-muted/45 cursor-not-allowed"
              }`}
            >
              <span className="hidden sm:inline">Selanjutnya</span>
              <span className="sm:hidden">Next</span> &rarr;
            </button>
          </nav>
        )
      ) : (
        <Pagination pagination={pagination} basePath={basePath} />
      )}
    </>
  );
}
