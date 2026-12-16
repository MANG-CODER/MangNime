"use client";

import GenreFilterClient from "@/components/komik/GenreFilterClient";
import FetchError from "@/components/ui/FetchError";
import { KomikClient } from "@/services/komikApi.client";
import { useProvider } from "@/hooks/useProvider";

export default function KomikGenresLoader() {
  const { data, error, loading, retry } = useProvider(
    () => KomikClient.getGenres(),
    [],
  );

  if (loading) {
    return (
      <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-8">
        <div className="h-20 w-64 rounded-2xl bg-surface animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Array.from({ length: 15 }).map((_, i) => (
            <div
              key={i}
              className="h-12 rounded-2xl bg-surface border border-subtle animate-pulse"
            />
          ))}
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-8">
        <FetchError error={error} onRetry={retry} />
      </div>
    );
  }
  return <GenreFilterClient genreList={data || []} />;
}
