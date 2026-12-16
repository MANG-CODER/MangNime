"use client";

import AnimeCard from "@/components/anime/AnimeCard";
import Pagination from "@/components/ui/Pagination";
import GridSkeleton from "@/components/ui/GridSkeleton";
import FetchError from "@/components/ui/FetchError";
import { OtakudesuClient } from "@/services/providers/otakudesu.client";
import { useProvider } from "@/hooks/useProvider";

const LOADERS = {
  ongoing: (page) => OtakudesuClient.getOngoing(page),
  completed: (page) => OtakudesuClient.getCompleted(page),
  genre: (page, genreSlug) => OtakudesuClient.getAnimeByGenre(genreSlug, page),
};

export default function PaginatedAnimeList({
  source,
  page = 1,
  genreSlug,
  basePath,
  keyPrefix = "item",
  emptyText = "Tidak ada anime tersedia.",
}) {
  const {
    data: res,
    error,
    loading,
    retry,
  } = useProvider(
    () => LOADERS[source](page, genreSlug),
    [source, page, genreSlug],
  );

  const list = res?.data || [];
  const pagination = res?.pagination || null;

  if (loading) return <GridSkeleton />;
  if (error) return <FetchError error={error} onRetry={retry} />;

  if (list.length === 0) {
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
        key={`${source}-${page}`}
        className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5"
      >
        {list.map((anime, idx) => {
          const uniqueKey =
            anime.animeId ||
            anime.slug ||
            anime.anime_id ||
            `${keyPrefix}-${idx}`;
          return <AnimeCard key={uniqueKey} anime={anime} index={idx} />;
        })}
      </div>

      <Pagination pagination={pagination} basePath={basePath} />
    </>
  );
}
