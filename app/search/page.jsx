"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import AnimeCard from "@/components/anime/AnimeCard";
import KomikCard from "@/components/komik/KomikCard";
import GridSkeleton from "@/components/ui/GridSkeleton";
import FetchError from "@/components/ui/FetchError";
import { OtakudesuClient } from "@/services/providers/otakudesu.client";
import { KomikClient } from "@/services/komikApi.client";
import { useProvider } from "@/hooks/useProvider";

const TABS = [
  { id: "all", label: "Semua" },
  { id: "anime", label: "Anime" },
  { id: "komik", label: "Komik" },
];

function extractList(res) {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.data)) return res.data;
  if (Array.isArray(res?.animeList)) return res.animeList;
  if (Array.isArray(res?.komikList)) return res.komikList;
  if (Array.isArray(res?.results)) return res.results;
  return [];
}

function SearchPageInner() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const urlQuery = (searchParams.get("q") || "").trim();
  const urlTab = searchParams.get("tab") || "all";

  const [inputVal, setInputVal] = useState(urlQuery);
  const [activeTab, setActiveTab] = useState(
    TABS.some((t) => t.id === urlTab) ? urlTab : "all",
  );

  useEffect(() => {
    setInputVal(urlQuery);
  }, [urlQuery]);

  useEffect(() => {
    if (TABS.some((t) => t.id === urlTab)) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  useEffect(() => {
    document.title = urlQuery
      ? `Cari "${urlQuery}" - MangNime`
      : "Pencarian - MangNime";
  }, [urlQuery]);

  const { data, error, loading, retry } = useProvider(async () => {
    if (!urlQuery) return { anime: [], komik: [] };

    const animeSearchFn =
      OtakudesuClient.search ||
      OtakudesuClient.searchAnime ||
      (() => Promise.resolve([]));
    const komikSearchFn =
      KomikClient.search ||
      KomikClient.searchKomik ||
      (() => Promise.resolve([]));

    const [animeRes, komikRes] = await Promise.allSettled([
      animeSearchFn(urlQuery),
      komikSearchFn(urlQuery),
    ]);

    const anime =
      animeRes.status === "fulfilled" ? extractList(animeRes.value) : [];
    const komik =
      komikRes.status === "fulfilled" ? extractList(komikRes.value) : [];

    if (animeRes.status === "rejected" && komikRes.status === "rejected") {
      throw animeRes.reason || komikRes.reason;
    }

    return { anime, komik };
  }, [urlQuery]);

  const animeList = data?.anime || [];
  const komikList = data?.komik || [];
  const totalCount = animeList.length + komikList.length;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = inputVal.trim();
    const params = new URLSearchParams();
    if (trimmed) params.set("q", trimmed);
    if (activeTab !== "all") params.set("tab", activeTab);
    router.push(params.toString() ? `/search?${params.toString()}` : "/search");
  };

  const handleTabSwitch = (tabId) => {
    setActiveTab(tabId);
    const params = new URLSearchParams();
    if (urlQuery) params.set("q", urlQuery);
    if (tabId !== "all") params.set("tab", tabId);
    router.replace(
      params.toString() ? `/search?${params.toString()}` : "/search",
      { scroll: false },
    );
  };

  const showAnime = activeTab === "all" || activeTab === "anime";
  const showKomik = activeTab === "all" || activeTab === "komik";

  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-8 animate-fade-in">
      {/* Header & Search Bar */}
      <header className="pb-6 border-b border-subtle space-y-5">
        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
            Global Index // Search
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
            Cari{" "}
            <span className="font-serif italic font-normal text-accent">
              Anime &amp; Komik
            </span>
          </h1>
          <p className="text-muted text-xs md:text-sm max-w-xl">
            Temukan judul anime, manga, manhwa, dan manhua dalam satu tempat.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col sm:flex-row gap-2.5 max-w-2xl"
        >
          <div className="relative flex-1">
            <svg
              className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2.2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
              />
            </svg>
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Ketik judul (mis. One Piece, Solo Leveling)..."
              className="w-full pl-11 pr-10 py-3 rounded-full bg-surface border border-strong/60 focus:border-accent text-xs sm:text-sm text-ink placeholder:text-muted outline-none shadow-gfx-sm transition-colors"
            />
            {inputVal && (
              <button
                type="button"
                onClick={() => setInputVal("")}
                aria-label="Hapus pencarian"
                className="w-7 h-7 rounded-full hover:bg-tint text-muted hover:text-ink flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 text-xs"
              >
                ✕
              </button>
            )}
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs sm:text-sm font-bold shadow-vogue-blush active:scale-95 transition-all shrink-0"
          >
            Cari Sekarang
          </button>
        </form>

        {/* Tab Filter */}
        {urlQuery && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="inline-flex items-center bg-surface p-1 rounded-full border border-subtle shadow-gfx-sm">
              {TABS.map((tab) => {
                const active = activeTab === tab.id;
                const count =
                  tab.id === "all"
                    ? totalCount
                    : tab.id === "anime"
                      ? animeList.length
                      : komikList.length;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabSwitch(tab.id)}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 ${
                      active
                        ? "bg-accent text-accent-ink shadow-vogue-blush"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    <span>{tab.label}</span>
                    {!loading && (
                      <span
                        className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full ${
                          active
                            ? "bg-accent-ink/15 text-accent-ink"
                            : "bg-canvas text-muted"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {!loading && (
              <p className="font-mono text-[11px] text-muted">
                Hasil untuk{" "}
                <strong className="text-ink">&ldquo;{urlQuery}&rdquo;</strong>
              </p>
            )}
          </div>
        )}
      </header>

      {/* Body Results */}
      {!urlQuery ? (
        <div className="py-16 px-5 text-center rounded-3xl bg-surface/85 border border-subtle shadow-gfx-sm space-y-2">
          <p className="font-serif italic text-xl text-ink">
            Mau nonton atau baca apa hari ini?
          </p>
          <p className="text-xs text-muted max-w-md mx-auto">
            Masukkan minimal satu kata kunci di kolom pencarian di atas untuk
            menelusuri katalog Anime dan Komik sekaligus.
          </p>
        </div>
      ) : loading ? (
        <GridSkeleton count={10} />
      ) : error ? (
        <FetchError error={error} onRetry={retry} />
      ) : totalCount === 0 ? (
        <div className="py-16 px-5 text-center rounded-3xl bg-surface/85 border border-subtle shadow-gfx-sm space-y-2">
          <p className="font-serif italic text-xl text-ink">
            Judul tidak ditemukan
          </p>
          <p className="text-xs text-muted max-w-md mx-auto">
            Tidak ada hasil untuk &ldquo;{urlQuery}&rdquo;. Coba gunakan kata
            kunci yang lebih pendek atau judul alternatif (Jepang/Inggris).
          </p>
        </div>
      ) : (
        <div className="space-y-12">
          {/* Anime Results */}
          {showAnime && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between pb-3 border-b border-subtle">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-[11px] font-bold text-accent">
                    01
                  </span>
                  <h2 className="text-xl md:text-2xl font-extrabold text-ink">
                    Hasil{" "}
                    <span className="font-serif italic font-normal text-accent">
                      Anime
                    </span>
                  </h2>
                </div>
                <span className="font-mono text-[11px] font-bold text-muted">
                  {animeList.length} Judul
                </span>
              </div>

              {animeList.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5">
                  {animeList.map((anime, idx) => (
                    <AnimeCard
                      key={anime.animeId || anime.slug || `sa-${idx}`}
                      anime={anime}
                      index={idx}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-muted rounded-2xl bg-surface/65 border border-subtle">
                  Tidak ada anime yang cocok dengan &ldquo;{urlQuery}&rdquo;.
                </div>
              )}
            </section>
          )}

          {/* Komik Results */}
          {showKomik && (
            <section className="space-y-4">
              <div className="flex items-baseline justify-between pb-3 border-b border-subtle">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-[11px] font-bold text-accent">
                    02
                  </span>
                  <h2 className="text-xl md:text-2xl font-extrabold text-ink">
                    Hasil{" "}
                    <span className="font-serif italic font-normal text-accent">
                      Komik
                    </span>
                  </h2>
                </div>
                <span className="font-mono text-[11px] font-bold text-muted">
                  {komikList.length} Judul
                </span>
              </div>

              {komikList.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5">
                  {komikList.map((komik, idx) => (
                    <KomikCard
                      key={komik.mangaId || komik.slug || `sk-${idx}`}
                      komik={komik}
                    />
                  ))}
                </div>
              ) : (
                <div className="py-10 text-center text-xs text-muted rounded-2xl bg-surface/65 border border-subtle">
                  Tidak ada komik yang cocok dengan &ldquo;{urlQuery}&rdquo;.
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16">
          <GridSkeleton count={10} />
        </div>
      }
    >
      <SearchPageInner />
    </Suspense>
  );
}
