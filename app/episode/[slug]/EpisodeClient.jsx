"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { DetailBackLink } from "@/components/ui/BackButton";
import BookmarkButton from "@/components/ui/BookmarkButton";
import CommentSection from "@/components/ui/CommentSection";
import EpisodeHistoryTracker from "@/components/anime/EpisodeHistoryTracker";
import { OtakudesuClient } from "@/services/providers/otakudesu.client";
import { useProvider } from "@/hooks/useProvider";

const PLACEHOLDER_POSTER =
  "https://placehold.co/300x400/F8E8EA/7A646D?text=No+Poster";

const InteractivePlayer = dynamic(
  () => import("@/components/episode/InteractivePlayer"),
  {
    loading: () => (
      <div className="-mx-4 sm:mx-0 w-[calc(100%+2rem)] sm:w-full aspect-video bg-surface animate-pulse sm:rounded-3xl flex items-center justify-center border-y sm:border border-subtle text-muted text-xs font-bold">
        Memuat Player Video...
      </div>
    ),
  },
);

function safeDecode(s) {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
}

function parseEpisodeBadge(ep, fallbackIndex) {
  if (ep?.eps != null && ep.eps !== "") {
    return String(ep.eps).trim();
  }
  const match = String(ep?.title || ep?.episodeId || "").match(
    /(?:Episode|Ep)[-.\s]*(\d+(?:\.\d+)?)/i,
  );
  if (match?.[1]) return match[1];
  return String(fallbackIndex);
}

function EpisodeSkeleton() {
  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-8 pt-4 lg:pt-6 space-y-5 pb-28 lg:pb-16 animate-pulse">
      <div className="h-5 w-40 rounded-full bg-surface" />
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3 space-y-4">
          <div className="-mx-4 sm:mx-0 w-[calc(100%+2rem)] sm:w-full aspect-video bg-surface sm:rounded-3xl border border-subtle" />
          <div className="h-20 rounded-2xl bg-surface border border-subtle" />
          <div className="h-28 rounded-3xl bg-surface border border-subtle" />
        </div>
        <div className="h-[420px] rounded-3xl bg-surface border border-subtle" />
      </div>
    </div>
  );
}

function EpisodeError({ error, onRetry }) {
  const limited = error?.rateLimited || error?.status === 429;
  return (
    <div className="text-center py-28 text-muted space-y-4 px-4">
      <p className="text-sm">
        {limited
          ? "Terlalu banyak request, tunggu sebentar lalu coba lagi."
          : "Gagal memuat data episode."}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="px-5 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink font-bold text-xs shadow-vogue-blush transition-all"
      >
        Coba Lagi
      </button>
    </div>
  );
}

export default function EpisodeClient({ slug }) {
  const cleanSlug = safeDecode(slug);
  const isMovie = cleanSlug.startsWith("movie--");
  const targetSlug = isMovie ? cleanSlug.slice(7) : cleanSlug;
  const [theaterDim, setTheaterDim] = useState(false);

  const {
    data: epData,
    error,
    loading,
    retry,
  } = useProvider(
    () =>
      isMovie
        ? OtakudesuClient.getMovie(targetSlug)
        : OtakudesuClient.getEpisode(targetSlug),
    [isMovie, targetSlug],
  );

  const animeId = epData?.animeId;
  const [animeMeta, setAnimeMeta] = useState({
    id: null,
    poster: null,
    episodeList: [],
    done: false,
  });

  useEffect(() => {
    if (!animeId) return;
    let alive = true;
    OtakudesuClient.getDetail(animeId)
      .then((d) => ({
        poster: d?.poster || d?.image || null,
        episodeList: d?.episodeList || [],
      }))
      .catch(() => ({ poster: null, episodeList: [] }))
      .then(
        (meta) => alive && setAnimeMeta({ id: animeId, ...meta, done: true }),
      );
    return () => {
      alive = false;
    };
  }, [animeId]);

  useEffect(() => {
    if (!theaterDim) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setTheaterDim(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [theaterDim]);

  const posterReady = !animeId || (animeMeta.done && animeMeta.id === animeId);
  const animePoster =
    (animeMeta.id === animeId && animeMeta.poster) || PLACEHOLDER_POSTER;

  const episodeList =
    epData?.info?.episodeList?.length > 0
      ? epData.info.episodeList
      : animeMeta.id === animeId
        ? animeMeta.episodeList
        : [];

  const currentIdx = episodeList.findIndex((e) => e.episodeId === targetSlug);
  const prevEp =
    epData?.prevEpisode ||
    (currentIdx !== -1 && currentIdx < episodeList.length - 1
      ? episodeList[currentIdx + 1]
      : null);
  const nextEp =
    epData?.nextEpisode ||
    (currentIdx > 0 ? episodeList[currentIdx - 1] : null);

  const title = epData?.title || "";
  const episodeMatch = title.match(/Episode\s+(\d+(\.\d+)?)/i);
  const episodeNumber = isMovie
    ? "Movie"
    : episodeMatch
      ? episodeMatch[1]
      : "Terbaru";

  useEffect(() => {
    if (!title) return;
    const animeTitle = title
      .replace(/[-–]\s*Episode\s+[\d.]+.*/i, "")
      .replace(/Episode\s+[\d.]+.*/i, "")
      .trim();
    document.title = isMovie
      ? `${title} | MangNime`
      : episodeMatch
        ? `${animeTitle} Episode ${episodeNumber} Sub Indo | MangNime`
        : `${title} | MangNime`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, isMovie]);

  const fetchServerUrl = useCallback(
    (serverId) => OtakudesuClient.getServerUrl(serverId).catch(() => null),
    [],
  );

  if (loading) return <EpisodeSkeleton />;
  if (error && error.status !== 404) {
    return <EpisodeError error={error} onRetry={retry} />;
  }
  if (!epData || !epData.title) {
    return (
      <div className="text-center py-28 text-muted text-sm">
        Data episode tidak ditemukan.
      </div>
    );
  }

  const reportHref = `/report?category=broken-video&url=${encodeURIComponent(
    `${epData.title} (/episode/${cleanSlug})`,
  )}`;

  const showEpisodeSidebar = !isMovie || episodeList.length > 0;

  // Blok judul, aksi & navigasi Prev/Next yang duduk rapi tepat di bawah video
  const belowVideoControls = (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-3.5 pb-4 border-b border-subtle dark:border-[#2B2126]">
        <div className="space-y-1 min-w-0">
          <h1 className="text-base sm:text-xl md:text-2xl font-extrabold text-ink leading-snug tracking-tight">
            {epData.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] sm:text-[11px] font-bold text-muted uppercase tracking-wider">
            <span className="text-accent">
              {isMovie ? "Full Movie" : `Episode ${episodeNumber}`}
            </span>
            <span>·</span>
            <span>{epData.releaseTime || "SUB INDO HD"}</span>
          </div>
        </div>

        {/* Baris aksi ringkas — horizontal scroll aman di layar kecil */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setTheaterDim((v) => !v)}
            className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border bg-surface dark:bg-[#1E171B] hover:bg-tint dark:hover:bg-[#292025] text-ink border-subtle dark:border-[#32262C] transition-all active:scale-95"
          >
            <svg
              className="w-3.5 h-3.5 text-accent shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
              />
            </svg>
            <span>Lampu Mati</span>
          </button>

          <BookmarkButton
            item={{
              slug: slug,
              title: epData.title,
              image: animePoster,
              status: "Tersimpan",
              type: isMovie ? "anime" : "episode",
              url: `/episode/${slug}`,
            }}
          />

          <DetailBackLink
            href={`/anime/${epData.animeId}`}
            className="shrink-0 inline-flex items-center justify-center px-3.5 py-2 rounded-full bg-surface dark:bg-[#1E171B] hover:bg-tint dark:hover:bg-[#292025] text-ink border border-subtle dark:border-[#32262C] text-xs font-bold transition-all"
          >
            Detail
          </DetailBackLink>
        </div>
      </div>

      {/* NAVIGASI PREV / NEXT EPISODE */}
      {!isMovie && (
        <div className="flex justify-between items-center bg-surface/90 dark:bg-[#191317] p-2 md:p-2.5 rounded-full border border-subtle dark:border-[#2C2227] shadow-gfx-sm">
          {prevEp ? (
            <Link
              href={`/episode/${prevEp.episodeId}`}
              replace
              prefetch={false}
              className="px-4 py-2 rounded-full bg-canvas dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#30242B] text-ink hover:text-accent border border-subtle dark:border-[#32262C] font-bold flex items-center gap-1.5 transition-all text-xs"
            >
              <span>&larr;</span>
              <span className="hidden sm:inline">Episode Sebelumnya</span>
              <span className="sm:hidden">Prev</span>
            </Link>
          ) : (
            <span className="px-4 py-2 rounded-full bg-canvas/40 dark:bg-[#241B20]/40 text-muted/50 font-bold text-xs cursor-not-allowed">
              &larr; Pertama
            </span>
          )}

          <span className="font-serif italic text-xs md:text-sm text-accent font-semibold px-2">
            Episode {episodeNumber}
          </span>

          {nextEp ? (
            <Link
              href={`/episode/${nextEp.episodeId}`}
              replace
              prefetch={false}
              className="px-4 py-2 rounded-full bg-accent hover:opacity-90 text-accent-ink font-bold flex items-center gap-1.5 transition-all text-xs shadow-vogue-blush"
            >
              <span className="hidden sm:inline">Episode Selanjutnya</span>
              <span className="sm:hidden">Next</span>
              <span>&rarr;</span>
            </Link>
          ) : (
            <span className="px-4 py-2 rounded-full bg-canvas/40 dark:bg-[#241B20]/40 text-muted/50 font-bold text-xs cursor-not-allowed">
              Terbaru &rarr;
            </span>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="max-w-[1400px] mx-auto px-4 md:px-8 pt-3 lg:pt-6 space-y-4 lg:space-y-5 pb-28 lg:pb-16 overflow-x-clip">
      {/* FULL-VIEWPORT THEATER OVERLAY */}
      <div
        onClick={() => setTheaterDim(false)}
        aria-hidden="true"
        data-theme-ignore="true"
        className={`fixed inset-0 z-[70] bg-black/95 transition-opacity duration-300 ${
          theaterDim
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      />

      {posterReady && !isMovie && (
        <EpisodeHistoryTracker
          slug={epData.animeId || slug}
          title={epData.title}
          image={animePoster}
          episodeNumber={episodeNumber}
        />
      )}

      {/* BREADCRUMB RINGKAS DI ATAS VIDEO */}
      <div className="flex items-center justify-between gap-3">
        <DetailBackLink
          href={`/anime/${epData.animeId}`}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-accent transition-colors"
        >
          <span>&larr;</span>
          <span>Kembali ke Detail Anime</span>
        </DetailBackLink>

        <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-muted hidden sm:inline">
          {isMovie ? "Watch // Movie" : `Watch // Ep ${episodeNumber}`}
        </span>
      </div>

      {/* GRID PLAYER & PLAYLIST EPISODE */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        <div
          className={`${
            showEpisodeSidebar
              ? "lg:col-span-3"
              : "lg:col-span-4 max-w-5xl mx-auto w-full"
          } space-y-5`}
        >
          <InteractivePlayer
            key={cleanSlug}
            defaultUrl={epData.defaultStreamingUrl}
            qualities={epData.server?.qualities}
            onFetchServer={fetchServerUrl}
            theaterDim={theaterDim}
            onExitTheater={() => setTheaterDim(false)}
            episodeLabel={episodeNumber}
            reportUrl={reportHref}
            belowVideoSlot={belowVideoControls}
          />
        </div>

        {/* SIDEBAR DAFTAR EPISODE */}
        {showEpisodeSidebar && (
          <aside className="relative z-10 bg-surface/90 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] rounded-3xl p-4 md:p-5 flex flex-col max-h-[420px] lg:max-h-[640px] lg:sticky lg:top-24 shadow-gfx-sm">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-subtle dark:border-[#2B2126]">
              <h3 className="text-sm md:text-base font-extrabold text-ink">
                Daftar{" "}
                <span className="font-serif italic font-normal text-accent">
                  Episode
                </span>
              </h3>
              <span className="font-mono text-[11px] font-bold text-muted">
                {episodeList.length} Ep
              </span>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 flex flex-col gap-1.5">
              {episodeList.map((ep, idx) => {
                const isCurrent = targetSlug === ep.episodeId;
                const epNum = parseEpisodeBadge(ep, episodeList.length - idx);
                const isEnd = String(ep.title || "")
                  .toLowerCase()
                  .includes("(end)");

                return (
                  <Link
                    href={`/episode/${ep.episodeId}`}
                    key={ep.episodeId || idx}
                    replace
                    prefetch={false}
                    className={`px-3 py-2.5 rounded-2xl border transition-all text-xs font-bold flex items-center justify-between gap-2.5 ${
                      isCurrent
                        ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                        : "bg-canvas/80 dark:bg-[#221A1F] border-subtle dark:border-[#2F242A] text-ink hover:bg-tint/60 dark:hover:bg-[#2B2127]"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-9 h-8 rounded-xl flex items-center justify-center font-mono text-[11px] font-bold shrink-0 ${
                          isCurrent
                            ? "bg-accent-ink/20 text-accent-ink"
                            : "bg-surface dark:bg-[#191317] border border-subtle dark:border-[#32262C] text-accent"
                        }`}
                      >
                        {epNum}
                      </span>

                      <div className="min-w-0">
                        <p className="truncate font-extrabold leading-tight">
                          Episode {epNum}
                          {isEnd ? " (END)" : ""}
                        </p>
                        {ep.date && (
                          <p
                            className={`font-mono text-[10px] mt-0.5 truncate ${
                              isCurrent ? "text-accent-ink/80" : "text-muted"
                            }`}
                          >
                            {ep.date}
                          </p>
                        )}
                      </div>
                    </div>

                    {isCurrent ? (
                      <span className="px-2 py-0.5 rounded-full bg-accent-ink/20 font-mono text-[9px] uppercase tracking-wider shrink-0">
                        Diputar
                      </span>
                    ) : (
                      <span className="text-muted text-xs shrink-0">&rarr;</span>
                    )}
                  </Link>
                );
              })}
            </div>
          </aside>
        )}
      </div>

      <CommentSection topicId={`episode-${slug}`} title="Diskusi Episode" />
    </div>
  );
}