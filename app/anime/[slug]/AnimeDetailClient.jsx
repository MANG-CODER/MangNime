"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import BackButton from "@/components/ui/BackButton";
import CommentSection from "@/components/ui/CommentSection";
import AnimeActionButtons from "@/components/anime/AnimeActionButtons";
import RecommendationSidebar from "@/components/ui/RecommendationSidebar";
import FetchError from "@/components/ui/FetchError";
import { OtakudesuClient } from "@/services/providers/otakudesu.client";
import { useProvider } from "@/hooks/useProvider";

const FALLBACK_POSTER =
  "https://placehold.co/400x600/F8E8EA/7A646D?text=No+Poster";

function DetailSkeleton() {
  return (
    <div className="min-h-screen pb-16">
      <div className="container mx-auto px-4 md:px-8 max-w-[1280px] pt-6 md:pt-10 animate-pulse space-y-8">
        <div className="h-9 w-28 rounded-full bg-surface border border-subtle" />
        <div className="flex flex-col md:flex-row gap-7 lg:gap-12 md:items-start">
          <div className="w-48 sm:w-60 md:w-72 shrink-0 mx-auto md:mx-0 aspect-[2/3] rounded-3xl bg-surface border border-subtle" />
          <div className="flex-1 w-full space-y-4">
            <div className="h-3.5 w-32 rounded bg-surface" />
            <div className="h-10 w-3/4 rounded bg-surface" />
            <div className="h-7 w-1/2 rounded-full bg-surface" />
            <div className="h-12 w-64 rounded-full bg-surface" />
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AnimeDetailClient({ slug }) {
  const {
    data: animeData,
    error,
    loading,
    retry,
  } = useProvider(() => OtakudesuClient.getDetail(slug), [slug]);

  const [epQuery, setEpQuery] = useState("");
  const [posterBypass, setPosterBypass] = useState(false);

  useEffect(() => {
    setPosterBypass(false);
    setEpQuery("");
  }, [slug]);

  useEffect(() => {
    if (animeData?.title) {
      document.title = `${animeData.title} Sub Indo - MangNime`;
    }
  }, [animeData?.title]);

  const episodeList = useMemo(
    () => animeData?.episodeList || [],
    [animeData?.episodeList],
  );

  const filteredEpisodes = useMemo(() => {
    const q = epQuery.trim().toLowerCase();
    if (!q) return episodeList;
    return episodeList.filter(
      (ep) =>
        String(ep.eps).toLowerCase().includes(q) ||
        String(ep.title || "")
          .toLowerCase()
          .includes(q),
    );
  }, [episodeList, epQuery]);

  if (loading) return <DetailSkeleton />;
  if (error && error.status !== 404) {
    return (
      <div className="container mx-auto px-4 md:px-8 max-w-[1280px] pt-8">
        <FetchError error={error} onRetry={retry} />
      </div>
    );
  }

  if (!animeData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] text-center space-y-4 px-4 animate-fade-in">
        <h1 className="font-serif italic text-6xl md:text-7xl font-bold text-accent">
          404
        </h1>
        <h2 className="text-xl md:text-2xl font-extrabold text-ink">
          Anime Tidak Ditemukan
        </h2>
        <Link
          href="/"
          className="px-6 py-2.5 rounded-full bg-accent text-accent-ink text-xs font-bold shadow-vogue-blush"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const genres = animeData.genreList || [];
  const recommendations = animeData.recommendedAnimeList || [];
  const firstEpisode =
    episodeList.length > 0 ? episodeList[episodeList.length - 1] : null;

  const isMovieOnly =
    (episodeList.length === 0 &&
      (String(animeData.type || "")
        .toLowerCase()
        .includes("movie") ||
        String(slug || "")
          .toLowerCase()
          .includes("movie"))) ||
    (episodeList.length === 1 &&
      String(episodeList[0].episodeId || "").toLowerCase() ===
        String(slug || "").toLowerCase());

  const movieEntry = isMovieOnly
    ? { episodeId: `movie--${slug}`, title: animeData.title, eps: "Movie" }
    : null;

  const posterSrc = animeData.poster || FALLBACK_POSTER;

  return (
    <div className="min-h-screen pb-16 relative animate-fade-in">
      {/* 1. AMBIENT SOFT HERO BACKDROP */}
      <div className="absolute top-0 left-0 w-full h-[380px] md:h-[480px] z-0 overflow-hidden pointer-events-none">
        <Image
          src={posterSrc}
          alt=""
          fill
          sizes="160px"
          className="object-cover opacity-[0.14] dark:opacity-[0.22] blur-3xl scale-125 origin-top"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-b from-surface/50 via-canvas/85 to-canvas" />
      </div>

      {/* 2. MAIN HERO HEADER */}
      <div className="container mx-auto px-4 md:px-8 max-w-[1280px] pt-6 md:pt-10 relative z-10">
        <BackButton />

        <div className="flex flex-col md:flex-row gap-7 lg:gap-12 md:items-start">
          {/* POSTER FRAME */}
          <div className="w-48 sm:w-60 md:w-72 shrink-0 mx-auto md:mx-0 relative">
            <div className="hidden sm:block absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-3xl bg-tint border border-subtle pointer-events-none" />
            <div className="relative aspect-[2/3] w-full rounded-3xl overflow-hidden shadow-gfx-md border border-subtle bg-surface">
              <Image
                src={posterSrc}
                alt={animeData.title}
                fill
                unoptimized={posterBypass}
                onError={() => setPosterBypass(true)}
                className="object-cover"
                sizes="(max-width: 768px) 220px, 300px"
                priority
              />
              {animeData.duration && (
                <div className="absolute top-3 left-3 bg-surface/90 backdrop-blur-sm border border-subtle text-ink font-mono text-[10px] font-bold px-2.5 py-1 rounded-full">
                  {animeData.duration}
                </div>
              )}
            </div>
          </div>

          {/* METADATA & ACTIONS */}
          <div className="flex-1 min-w-0 w-full text-center md:text-left flex flex-col items-center md:items-start">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 font-mono text-[10px] md:text-[11px] font-bold uppercase tracking-[0.16em] text-accent mb-2">
              <span>01 // Anime Detail</span>
              {animeData.japanese && (
                <>
                  <span className="text-strong">·</span>
                  <span className="font-serif italic normal-case tracking-normal text-xs md:text-sm text-muted">
                    {animeData.japanese}
                  </span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-ink leading-[1.12] tracking-tight mb-4">
              {animeData.title}
            </h1>

            {/* Metadata Pills */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              {animeData.score && (
                <span className="inline-flex items-center gap-1 bg-ink text-canvas font-mono text-xs font-bold px-3 py-1 rounded-full">
                  ★ {animeData.score}
                </span>
              )}
              {animeData.status && (
                <span
                  className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider border inline-flex items-center gap-1.5 ${
                    animeData.status?.toLowerCase() === "ongoing"
                      ? "bg-tint dark:bg-accent/15 text-accent border-subtle"
                      : "bg-surface text-ink border-subtle"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {animeData.status}
                </span>
              )}
              {animeData.type && (
                <span className="bg-surface text-ink border border-subtle px-3 py-1 rounded-full font-mono text-[11px] font-bold uppercase">
                  {animeData.type}
                </span>
              )}
              {animeData.studios && (
                <span className="text-muted text-xs font-medium px-2 py-1">
                  Studio:{" "}
                  <strong className="text-ink font-bold">
                    {animeData.studios}
                  </strong>
                </span>
              )}
            </div>

            {/* GENRES */}
            {genres.length > 0 && (
              <div className="flex flex-wrap justify-center md:justify-start gap-1.5 mt-4">
                {genres.map((genre, idx) => (
                  <Link
                    key={genre.genreId || idx}
                    href={`/genre/${genre.genreId}`}
                    prefetch={false}
                    className="text-[11px] font-bold px-3 py-1 bg-surface hover:bg-tint text-muted hover:text-accent border border-subtle rounded-full transition-colors"
                  >
                    {genre.title}
                  </Link>
                ))}
              </div>
            )}

            <AnimeActionButtons
              anime={animeData}
              slug={slug}
              latestEpisode={isMovieOnly ? movieEntry : firstEpisode}
            />
          </div>
        </div>
      </div>

      {/* 3. LOWER CONTENT: SINOPSIS, EPISODE LIST & SIDEBAR */}
      <div className="container mx-auto max-w-[1280px] px-4 md:px-8 pt-12 md:pt-16 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10">
          <div className="lg:col-span-2 space-y-10 min-w-0">
            {/* SINOPSIS */}
            <section className="space-y-4">
              <div className="flex items-baseline gap-2.5 pb-3 border-b border-subtle">
                <span className="font-mono text-[11px] font-bold text-accent">
                  01
                </span>
                <h2 className="text-xl md:text-2xl font-extrabold text-ink tracking-tight">
                  Sinopsis{" "}
                  <span className="font-serif italic font-normal text-accent">
                    Cerita
                  </span>
                </h2>
              </div>

              <div className="bg-surface/90 border border-subtle p-5 md:p-7 rounded-3xl text-ink/85 leading-relaxed text-sm md:text-[15px] shadow-gfx-sm space-y-3.5">
                {animeData.synopsis?.paragraphs?.length > 0 ? (
                  animeData.synopsis.paragraphs.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))
                ) : (
                  <p className="text-muted text-xs">
                    Sinopsis untuk anime ini belum tersedia.
                  </p>
                )}
              </div>
            </section>

            {/* DAFTAR EPISODE / MOVIE */}
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-subtle">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-[11px] font-bold text-accent">
                    02
                  </span>
                  <h2 className="text-xl md:text-2xl font-extrabold text-ink tracking-tight">
                    Daftar{" "}
                    <span className="font-serif italic font-normal text-accent">
                      {isMovieOnly ? "Movie" : "Episode"}
                    </span>
                  </h2>
                  <span className="font-mono text-[11px] font-bold text-muted bg-surface px-2.5 py-0.5 rounded-full border border-subtle">
                    {isMovieOnly ? "Movie" : `${episodeList.length} Ep`}
                  </span>
                </div>

                {!isMovieOnly && episodeList.length > 10 && (
                  <input
                    type="text"
                    value={epQuery}
                    onChange={(e) => setEpQuery(e.target.value)}
                    placeholder="Cari ep (mis. 12)..."
                    className="w-full sm:w-52 px-3.5 py-1.5 rounded-full bg-surface border border-subtle text-xs text-ink placeholder:text-muted focus:outline-none focus:border-strong"
                  />
                )}
              </div>

              <div className="bg-surface/90 border border-subtle rounded-3xl p-3.5 md:p-5 max-h-[500px] overflow-y-auto custom-scrollbar shadow-gfx-sm">
                {isMovieOnly ? (
                  <Link
                    href={`/episode/movie--${slug}`}
                    prefetch={false}
                    className="bg-canvas/85 dark:bg-canvas/65 border border-accent/45 hover:bg-tint/60 p-4 rounded-2xl flex items-center justify-between gap-3 group transition-transform duration-200 active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="px-3 h-10 rounded-xl bg-accent text-accent-ink font-mono font-bold text-[11px] flex items-center justify-center shrink-0">
                        MOVIE
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-xs sm:text-sm text-ink group-hover:text-accent transition-colors truncate">
                          {animeData.title}
                        </p>
                        <span className="font-mono text-[10px] text-muted">
                          Full Movie · Sub Indo
                        </span>
                      </div>
                    </div>
                    <span className="w-8 h-8 rounded-full bg-accent text-accent-ink flex items-center justify-center shrink-0">
                      <svg
                        className="w-3.5 h-3.5 ml-0.5 fill-current"
                        viewBox="0 0 20 20"
                      >
                        <path d="M4 4l12 6-12 6z" />
                      </svg>
                    </span>
                  </Link>
                ) : filteredEpisodes.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {filteredEpisodes.map((ep, idx) => {
                      const isEnd = ep.title?.toLowerCase().includes("(end)");

                      return (
                        <Link
                          key={ep.episodeId || idx}
                          href={`/episode/${ep.episodeId}`}
                          prefetch={false}
                          className={`bg-canvas/85 dark:bg-canvas/65 border p-3 rounded-2xl flex items-center gap-3 group transition-transform duration-200 active:scale-[0.98] ${
                            isEnd
                              ? "border-accent/45 hover:bg-tint/70"
                              : "border-subtle hover:bg-tint/50"
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-mono font-bold text-[11px] border shrink-0 transition-colors ${
                              isEnd
                                ? "bg-accent text-accent-ink border-accent"
                                : "bg-surface text-accent border-subtle group-hover:bg-accent group-hover:text-accent-ink"
                            }`}
                          >
                            {ep.eps}
                          </div>

                          <div className="flex flex-col min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-xs sm:text-sm text-ink group-hover:text-accent transition-colors truncate">
                                Episode {ep.eps}
                              </span>
                              {isEnd && (
                                <span className="px-2 py-0.5 rounded-full font-mono text-[9px] font-bold uppercase bg-accent/15 text-accent border border-accent/35 shrink-0">
                                  END
                                </span>
                              )}
                            </div>
                            {ep.date && (
                              <span className="font-mono text-[10px] text-muted mt-0.5">
                                {ep.date}
                              </span>
                            )}
                          </div>

                          <span className="w-7 h-7 rounded-full bg-surface group-hover:bg-accent text-muted group-hover:text-accent-ink border border-subtle flex items-center justify-center transition-colors shrink-0">
                            <svg
                              className="w-3 h-3 ml-0.5 fill-current"
                              viewBox="0 0 20 20"
                            >
                              <path d="M4 4l12 6-12 6z" />
                            </svg>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted text-xs">
                    {epQuery
                      ? `Episode "${epQuery}" tidak ditemukan.`
                      : "Belum ada episode tersedia."}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* REKOMENDASI SIDEBAR */}
          <div className="lg:col-span-1">
            <RecommendationSidebar
              items={recommendations}
              type="anime"
              title="Rekomendasi"
              subtitle="Curated Anime"
            />
          </div>
        </div>
      </div>

      {/* 4. DOWNLOAD BATCH */}
      {animeData.batch && (
        <div className="container mx-auto max-w-[1280px] px-4 md:px-8 mt-12 relative z-10">
          <section className="bg-surface/95 border border-subtle rounded-3xl p-5 md:p-8 shadow-gfx-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                Arsip Lengkap
              </span>
              <h3 className="text-lg md:text-2xl font-extrabold text-ink">
                Download Paket{" "}
                <span className="font-serif italic font-normal text-accent">
                  Batch
                </span>
              </h3>
              <p className="text-muted text-xs md:text-sm">
                Unduh seluruh episode sekaligus dalam satu arsip resolusi HD.
              </p>
            </div>
            <Link
              href={`/batch/${animeData.batch.batchId || animeData.batch.batch_id || slug}?anime=${encodeURIComponent(slug)}`}
              prefetch={false}
              className="self-start sm:self-auto bg-accent hover:opacity-90 text-accent-ink px-6 py-3 rounded-full font-bold text-xs md:text-sm shadow-vogue-blush active:scale-95 transition-transform inline-flex items-center gap-2 shrink-0"
            >
              <span>Unduh Batch</span>
              <span>&rarr;</span>
            </Link>
          </section>
        </div>
      )}

      {/* 5. DISKUSI */}
      <div className="container mx-auto max-w-[1280px] px-4 md:px-8 relative z-10">
        <CommentSection topicId={`anime-${slug}`} title="Diskusi Anime" />
      </div>
    </div>
  );
}
