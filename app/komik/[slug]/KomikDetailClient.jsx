"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import KomikActionButtons from "@/components/komik/KomikActionButtons";
import CommentSection from "@/components/ui/CommentSection";
import BackButton from "@/components/ui/BackButton";
import RecommendationSidebar from "@/components/ui/RecommendationSidebar";
import ChapterListInfinite from "@/components/komik/ChapterListInfinite";
import FetchError from "@/components/ui/FetchError";
import { KomikClient } from "@/services/komikApi.client";
import { useProvider } from "@/hooks/useProvider";

const FALLBACK_COVER =
  "https://placehold.co/400x600/F8E8EA/7A646D?text=No+Cover";

function toGenreSlug(name = "") {
  return String(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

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

export default function KomikDetailClient({ slug }) {
  const {
    data: komik,
    error,
    loading,
    retry,
  } = useProvider(() => KomikClient.getDetail(slug), [slug]);

  const reco = useProvider(
    () =>
      KomikClient.getLatest(1)
        .then((r) => r?.data || [])
        .catch(() => []),
    [],
  );

  const [coverBypass, setCoverBypass] = useState(false);

  useEffect(() => {
    setCoverBypass(false);
  }, [slug]);

  useEffect(() => {
    if (komik?.title) {
      document.title = `${komik.title} Baca Online | MangNime`;
    }
  }, [komik?.title]);

  const recommendations = (reco.data || [])
    .filter((item) => item.slug !== slug)
    .slice(0, 6);

  if (loading) return <DetailSkeleton />;
  if (error && error.status !== 404) {
    return (
      <div className="container mx-auto px-4 md:px-8 max-w-[1280px] pt-8">
        <FetchError error={error} onRetry={retry} />
      </div>
    );
  }

  if (!komik) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] text-center space-y-4 px-4 animate-fade-in">
        <h1 className="font-serif italic text-6xl md:text-7xl font-bold text-accent">
          404
        </h1>
        <h2 className="text-xl md:text-2xl font-extrabold text-ink">
          Komik Tidak Ditemukan
        </h2>
        <Button href="/" variant="primary" size="md">
          Kembali ke Beranda
        </Button>
      </div>
    );
  }

  const chapters = komik.chapters || [];
  const firstChapter =
    chapters.length > 0 ? chapters[chapters.length - 1] : null;
  const coverSrc = komik.image || FALLBACK_COVER;

  return (
    <div className="min-h-screen pb-16 relative animate-fade-in">
      {/* 1. AMBIENT SOFT HERO BACKDROP */}
      <div className="absolute top-0 left-0 w-full h-[380px] md:h-[480px] z-0 overflow-hidden pointer-events-none">
        <Image
          src={coverSrc}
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
          {/* COVER POSTER */}
          <div className="w-48 sm:w-60 md:w-72 shrink-0 mx-auto md:mx-0 relative">
            <div className="hidden sm:block absolute inset-0 translate-x-2.5 translate-y-2.5 rounded-3xl bg-tint border border-subtle pointer-events-none" />
            <div className="relative aspect-[2/3] w-full rounded-3xl overflow-hidden shadow-gfx-md border border-subtle bg-surface">
              <Image
                src={coverSrc}
                alt={komik.title}
                fill
                unoptimized={coverBypass}
                onError={() => setCoverBypass(true)}
                className="object-cover"
                sizes="(max-width: 768px) 220px, 300px"
                priority
              />
              {komik.type && (
                <div className="absolute top-3 left-3 bg-surface/90 backdrop-blur-sm border border-subtle text-accent font-mono text-[10px] font-bold uppercase px-2.5 py-1 rounded-full">
                  {komik.type}
                </div>
              )}
            </div>
          </div>

          {/* METADATA & ACTIONS */}
          <div className="flex-1 min-w-0 w-full text-center md:text-left flex flex-col items-center md:items-start">
            <span className="font-mono text-[10px] md:text-[11px] font-bold uppercase tracking-[0.16em] text-accent mb-2">
              02 // Reading Room
            </span>

            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-ink leading-[1.12] tracking-tight mb-4">
              {komik.title}
            </h1>

            {/* Metadata Pills */}
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              {komik.score && komik.score !== "?" && (
                <span className="inline-flex items-center gap-1 bg-ink text-canvas font-mono text-xs font-bold px-3 py-1 rounded-full">
                  ★ {komik.score}
                </span>
              )}
              {komik.status && (
                <span
                  className={`px-3 py-1 rounded-full font-mono text-[11px] font-bold uppercase tracking-wider border inline-flex items-center gap-1.5 ${
                    komik.status?.toLowerCase() === "ongoing"
                      ? "bg-tint dark:bg-accent/15 text-accent border-subtle"
                      : "bg-surface text-ink border-subtle"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-current" />
                  {komik.status}
                </span>
              )}
              <span className="bg-surface text-ink border border-subtle px-3 py-1 rounded-full font-mono text-[11px] font-bold">
                {komik.chaptersPagination?.totalRecord || chapters.length} CH
              </span>
              {komik.author && komik.author !== "-" && (
                <span className="text-muted text-xs font-medium px-2 py-1">
                  Author:{" "}
                  <strong className="text-ink font-bold">{komik.author}</strong>
                </span>
              )}
            </div>

            {/* GENRES */}
            {komik.genres?.length > 0 && (
              <div className="flex flex-wrap justify-center md:justify-start gap-1.5 mt-4">
                {komik.genres.map((genreName, idx) => {
                  const gSlug = toGenreSlug(genreName);
                  return (
                    <Link
                      key={gSlug || idx}
                      href={`/komik/genre/${gSlug}`}
                      prefetch={false}
                      className="text-[11px] font-bold px-3 py-1 bg-surface hover:bg-tint text-muted hover:text-accent border border-subtle rounded-full transition-colors"
                    >
                      {genreName}
                    </Link>
                  );
                })}
              </div>
            )}

            <KomikActionButtons
              komik={komik}
              slug={slug}
              firstChapter={firstChapter}
            />
          </div>
        </div>
      </div>

      {/* 3. LOWER CONTENT: SINOPSIS, CHAPTERS & SIDEBAR */}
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
              <div className="bg-surface/90 border border-subtle p-5 md:p-7 rounded-3xl text-ink/85 leading-relaxed whitespace-pre-line text-sm md:text-[15px] shadow-gfx-sm">
                {komik.synopsis || "Sinopsis tidak tersedia."}
              </div>
            </section>

            {/* WINDOWED CHAPTER LIST */}
            <ChapterListInfinite
              komikSlug={slug}
              mangaId={komik.mangaId || komik.slug}
              initialChapters={chapters}
              pagination={komik.chaptersPagination}
            />
          </div>

          {/* REKOMENDASI SIDEBAR */}
          <div className="lg:col-span-1">
            <RecommendationSidebar
              items={recommendations}
              type="komik"
              title="Komik"
              subtitle="Trending Reads"
            />
          </div>
        </div>
      </div>

      {/* 4. DISKUSI */}
      <div className="container mx-auto max-w-[1280px] px-4 md:px-8 relative z-10">
        <CommentSection topicId={`komik-${slug}`} title="Diskusi Komik" />
      </div>
    </div>
  );
}
