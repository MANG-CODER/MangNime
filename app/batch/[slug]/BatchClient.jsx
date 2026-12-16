"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import BackButton, { DetailBackLink } from "@/components/ui/BackButton";
import FetchError from "@/components/ui/FetchError";
import { OtakudesuClient } from "@/services/providers/otakudesu.client";
import { useProvider } from "@/hooks/useProvider";

function prettifySlug(slug = "") {
  let s = slug;
  try {
    s = decodeURIComponent(slug);
  } catch {}
  return s.replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
}

function guessAnimeSlug(batchSlug = "") {
  return String(batchSlug)
    .replace(/-batch(?=-|$)/i, "")
    .replace(/--+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function cleanSearchTitle(rawTitle = "") {
  return String(rawTitle)
    .replace(/\b(batch|subtitle\s*indonesia|sub\s*indo|bd)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

function BatchSkeleton() {
  return (
    <div className="min-h-screen pb-28 lg:pb-16">
      <div className="container mx-auto px-4 md:px-8 max-w-[1280px] pt-6 md:pt-10 animate-pulse space-y-8">
        <div className="h-9 w-44 rounded-full bg-surface border border-subtle" />
        <div className="flex flex-col md:flex-row gap-7 lg:gap-12 md:items-start">
          <div className="w-48 sm:w-60 md:w-72 aspect-[2/3] mx-auto md:mx-0 rounded-3xl bg-surface" />
          <div className="flex-1 w-full space-y-4">
            <div className="h-4 w-36 rounded bg-surface" />
            <div className="h-10 w-3/4 rounded bg-surface" />
            <div className="h-16 w-full rounded-2xl bg-surface" />
          </div>
        </div>
        <div className="h-56 rounded-3xl bg-surface" />
      </div>
    </div>
  );
}

export default function BatchClient({ slug, animeSlugHint = "" }) {
  const {
    data: batchData,
    error,
    loading,
    retry,
  } = useProvider(() => OtakudesuClient.getBatch(slug), [slug]);

  const [animeMeta, setAnimeMeta] = useState({
    poster: "",
    score: "",
    type: "",
    episodes: "",
    animeId: "",
    done: false,
  });
  const [posterBypass, setPosterBypass] = useState(false);
  const [posterFailed, setPosterFailed] = useState(false);

  useEffect(() => {
    setPosterBypass(false);
    setPosterFailed(false);
    setAnimeMeta({
      poster: "",
      score: "",
      type: "",
      episodes: "",
      animeId: "",
      done: false,
    });
  }, [slug]);

  // Lengkapi poster & metadata dari detail anime (jika slug diketahui) atau langsung search (anti-404)
  useEffect(() => {
    if (!batchData) return;

    const hasPoster = Boolean(batchData.poster || batchData.image);
    const knownAnimeId = batchData.animeId || animeSlugHint;
    if (hasPoster && knownAnimeId) {
      setAnimeMeta((prev) => ({ ...prev, animeId: knownAnimeId, done: true }));
      return;
    }

    let alive = true;
    (async () => {
      let detail = null;

      // 1. Hanya hit /detail kalau slug anime-nya memang valid & diketahui (dari ?anime= atau API)
      if (knownAnimeId) {
        detail = await OtakudesuClient.getDetail(knownAnimeId).catch(
          () => null,
        );
      }

      // 2. Kalau dibuka langsung tanpa ?anime=, langsung search pakai judul (tidak nebak slug -> nol 404)
      if (!detail?.poster && batchData.title) {
        const keyword = cleanSearchTitle(batchData.title);
        if (keyword.length >= 3) {
          const results = await OtakudesuClient.search(keyword).catch(() => []);
          const list = Array.isArray(results) ? results : [];
          const normKeyword = keyword.toLowerCase();
          const matched =
            list.find((r) =>
              String(r.title || "")
                .toLowerCase()
                .includes(normKeyword),
            ) || list[0];

          if (matched) {
            detail = {
              animeId: matched.animeId || matched.slug || "",
              poster: matched.poster || matched.image || "",
              score: matched.score || "",
              type: matched.type || "",
              episodeList: [],
              episodes: matched.episodes || "",
            };
          }
        }
      }

      if (!alive) return;
      setAnimeMeta({
        poster: detail?.poster || detail?.image || "",
        score: detail?.score || "",
        type: detail?.type || "",
        episodes:
          detail?.episodeList?.length ||
          detail?.episodes ||
          detail?.total_episode ||
          "",
        animeId: detail?.animeId || detail?.slug || knownAnimeId || "",
        done: true,
      });
    })();

    return () => {
      alive = false;
    };
  }, [batchData, animeSlugHint]);

  const displayTitle =
    batchData?.title || prettifySlug(slug) || "Download Batch";

  useEffect(() => {
    if (batchData) {
      document.title = `Download Batch ${displayTitle} - MangNime`;
    }
  }, [batchData, displayTitle]);

  if (loading) return <BatchSkeleton />;
  if (error && error.status !== 404) {
    return (
      <div className="container mx-auto px-4 md:px-8 max-w-[1280px] pt-8">
        <FetchError error={error} onRetry={retry} />
      </div>
    );
  }

  if (!batchData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[65vh] text-center px-4 space-y-4">
        <h2 className="text-xl md:text-2xl font-extrabold text-ink">
          Data Batch Tidak Ditemukan
        </h2>
        <Link
          href="/"
          className="px-6 py-2.5 bg-accent rounded-full text-accent-ink text-xs font-bold shadow-vogue-blush"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const resolvedPoster =
    batchData.poster || batchData.image || animeMeta.poster || "";
  const resolvedScore = batchData.score || animeMeta.score || "";
  const resolvedType = batchData.type || animeMeta.type || "";
  const resolvedEpisodes = batchData.episodes || animeMeta.episodes || "";
  const resolvedAnimeId =
    batchData.animeId || animeMeta.animeId || animeSlugHint || "";
  const formats = batchData.downloadUrl?.formats || [];
  const showPoster = Boolean(resolvedPoster) && !posterFailed;

  return (
    <div className="min-h-screen pb-28 lg:pb-16 animate-fade-in relative">
      {/* Ambient Soft Backdrop */}
      {showPoster && (
        <div className="absolute top-0 left-0 w-full h-[380px] md:h-[460px] z-0 overflow-hidden pointer-events-none">
          <Image
            src={resolvedPoster}
            alt=""
            fill
            unoptimized={posterBypass}
            sizes="160px"
            className="object-cover opacity-[0.14] dark:opacity-[0.22] blur-3xl scale-125 origin-top"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-b from-surface/50 via-canvas/85 to-canvas" />
        </div>
      )}

      {/* Main Content */}
      <div className="container mx-auto px-4 md:px-8 max-w-[1280px] pt-6 md:pt-10 relative z-10">
        {resolvedAnimeId ? (
          <DetailBackLink
            href={`/anime/${resolvedAnimeId}`}
            className="inline-flex items-center gap-2 text-ink hover:text-accent text-xs font-bold transition-all mb-6 bg-surface/90 hover:bg-tint px-4 py-2 rounded-full border border-subtle dark:border-[#32262C] w-max"
          >
            <span className="text-accent">&larr;</span>
            <span>Kembali ke Detail Anime</span>
          </DetailBackLink>
        ) : (
          <BackButton label="Kembali ke Detail Anime" />
        )}

        <div className="flex flex-col md:flex-row gap-7 lg:gap-12 md:items-start mb-10">
          {/* Poster Slot (shimmer saat menunggu cache, sembunyikan elegan jika memang tidak ada) */}
          {(showPoster || !animeMeta.done) && (
            <div className="w-48 sm:w-60 md:w-72 shrink-0 mx-auto md:mx-0">
              <div className="relative aspect-[2/3] w-full rounded-3xl overflow-hidden shadow-gfx-md border border-subtle dark:border-[#32262C] bg-surface">
                {showPoster ? (
                  <Image
                    src={resolvedPoster}
                    alt={displayTitle}
                    fill
                    unoptimized={posterBypass}
                    onError={() => {
                      if (!posterBypass) setPosterBypass(true);
                      else setPosterFailed(true);
                    }}
                    sizes="(max-width: 768px) 220px, 288px"
                    className="object-cover"
                    priority
                  />
                ) : (
                  <div className="w-full h-full bg-surface animate-pulse" />
                )}
              </div>
            </div>
          )}

          <div className="flex-1 min-w-0 w-full text-center md:text-left flex flex-col items-center md:items-start">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent mb-2">
              Arsip Download Batch
            </span>

            <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold text-ink leading-tight mb-4">
              {displayTitle}
            </h1>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 text-xs mb-4">
              {resolvedScore && (
                <span className="bg-ink text-canvas font-mono font-bold px-3 py-1 rounded-full">
                  ★ {resolvedScore}
                </span>
              )}
              {resolvedType && (
                <span className="px-3 py-1 rounded-full bg-surface border border-subtle dark:border-[#32262C] text-ink font-mono font-bold uppercase">
                  {resolvedType}
                </span>
              )}
              {resolvedEpisodes && (
                <span className="px-3 py-1 rounded-full bg-surface border border-subtle dark:border-[#32262C] text-muted font-mono font-bold">
                  {resolvedEpisodes} Episode
                </span>
              )}
            </div>

            <p className="text-muted text-xs md:text-sm leading-relaxed max-w-2xl">
              Unduh seluruh episode sekaligus dengan berbagai pilihan resolusi
              dan server. Pastikan koneksi internet stabil sebelum memulai
              unduhan.
            </p>
          </div>
        </div>

        {/* List Download Batch */}
        <div className="bg-surface/90 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] rounded-3xl p-5 md:p-8 shadow-gfx-sm">
          <h3 className="text-lg md:text-2xl font-extrabold text-ink mb-6 pb-4 border-b border-subtle dark:border-[#2B2126]">
            Pilih Kualitas{" "}
            <span className="font-serif italic font-normal text-accent">
              Resolusi
            </span>
          </h3>

          {formats.length > 0 ? (
            <div className="space-y-8">
              {formats.map((format, fIdx) => (
                <div key={fIdx}>
                  <h4 className="font-mono text-xs font-bold uppercase tracking-wider text-accent mb-3.5">
                    {format.title}
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {format.qualities.map((quality, qIdx) => (
                      <div
                        key={qIdx}
                        className="bg-canvas/85 dark:bg-[#221A1F] border border-subtle dark:border-[#32262C] rounded-2xl p-4 hover:border-strong transition-colors"
                      >
                        <div className="flex justify-between items-center mb-3.5 pb-2.5 border-b border-subtle dark:border-[#2E2329]">
                          <span className="text-base font-extrabold text-ink">
                            {quality.title}
                          </span>
                          <span className="font-mono text-[10px] font-bold text-accent bg-tint dark:bg-accent/15 px-2.5 py-0.5 rounded-full border border-strong/50 dark:border-accent/30">
                            {quality.size || "ZIP/RAR"}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {quality.urls.map((link, lIdx) => (
                            <a
                              key={lIdx}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-bold bg-surface dark:bg-[#191317] hover:bg-accent text-ink hover:text-accent-ink px-2.5 py-2 rounded-full transition-colors border border-subtle dark:border-[#32262C] text-center truncate"
                              title={link.title}
                            >
                              {link.title}
                            </a>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-12 text-muted text-xs border border-subtle dark:border-[#2E2329] rounded-2xl bg-canvas/50">
              Link download belum tersedia untuk batch ini.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
