"use client";

import Link from "next/link";

export default function GenreFilterClient({ genreList }) {
  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-8 animate-fade-in">
      <header className="pb-5 border-b border-subtle space-y-1.5">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
          Index // Comic Category
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
          Genre{" "}
          <span className="font-serif italic font-normal text-accent">
            Komik
          </span>
        </h1>
        <p className="text-muted text-xs md:text-sm max-w-xl">
          Telusuri ribuan judul manga, manhwa, dan manhua sesuai genre
          favoritmu.
        </p>
      </header>

      {genreList?.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-3">
          {genreList.map((genreItem, idx) => {
            const genreSlug = genreItem.slug;
            const name = genreItem.name || "Unknown";

            return (
              <Link
                key={genreSlug || idx}
                href={`/komik/genre/${genreSlug}`}
                prefetch={false}
                className="group bg-surface hover:bg-tint/70 border border-subtle hover:border-strong rounded-2xl px-4 py-3.5 flex items-center justify-between gap-2 shadow-gfx-sm active:scale-[0.98] transition-all"
              >
                <span className="font-bold text-xs md:text-sm text-ink group-hover:text-accent transition-colors truncate">
                  {name}
                </span>
                <span className="text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all text-xs shrink-0">
                  &rarr;
                </span>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-16 text-muted text-xs bg-surface/70 rounded-3xl border border-subtle">
          Data genre tidak tersedia.
        </div>
      )}
    </div>
  );
}
