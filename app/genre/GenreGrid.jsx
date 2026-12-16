"use client";

import Link from "next/link";
import FetchError from "@/components/ui/FetchError";
import { OtakudesuClient } from "@/services/providers/otakudesu.client";
import { useProvider } from "@/hooks/useProvider";

export default function GenreGrid() {
  const { data, error, loading, retry } = useProvider(
    () => OtakudesuClient.getGenres(),
    [],
  );

  const rawList = Array.isArray(data) ? data : data?.genreList || [];
  const genreList = rawList
    .map((genre) => ({
      title: genre.title || genre.name || "Unknown",
      genreId: genre.genreId || genre.slug || "",
    }))
    .filter((g) => g.genreId)
    .sort((a, b) => a.title.localeCompare(b.title));

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {Array.from({ length: 15 }).map((_, i) => (
          <div
            key={i}
            className="h-12 rounded-2xl bg-surface border border-subtle animate-pulse"
          />
        ))}
      </div>
    );
  }
  if (error) return <FetchError error={error} onRetry={retry} />;
  if (genreList.length === 0) {
    return (
      <div className="text-center py-14 text-muted text-xs border border-subtle rounded-3xl bg-surface/70">
        Daftar genre belum tersedia.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
      {genreList.map((genre) => (
        <Link
          href={`/genre/${genre.genreId}`}
          key={genre.genreId}
          prefetch={false}
          className="group bg-surface hover:bg-tint/70 border border-subtle hover:border-strong rounded-2xl px-4 py-3.5 flex items-center justify-between gap-2 shadow-gfx-sm active:scale-[0.98] transition-all"
        >
          <span className="font-bold text-xs md:text-sm text-ink group-hover:text-accent transition-colors truncate">
            {genre.title}
          </span>
          <span className="text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all text-xs shrink-0">
            &rarr;
          </span>
        </Link>
      ))}
    </div>
  );
}
