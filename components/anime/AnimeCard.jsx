"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";

const FALLBACK_IMG = "https://placehold.co/300x450/F8E8EA/7A646D?text=No+Image";

export default function AnimeCard({ anime, index = 0, hideMeta = false }) {
  const targetUrl =
    anime.source === "alqanime"
      ? `/anime/alqanime/detail/${anime.slug}`
      : `/anime/${anime.animeId || anime.slug || anime.id}`;

  const primaryImage =
    anime.poster || anime.image || anime.thumb || FALLBACK_IMG;

  const [imgSrc, setImgSrc] = useState(primaryImage);
  const [bypassOpt, setBypassOpt] = useState(false);

  useEffect(() => {
    setImgSrc(primaryImage);
    setBypassOpt(false);
  }, [primaryImage]);

  const typeOrDay = anime.releaseDay || anime.type || anime.status;
  const score = anime.score || anime.rating;
  const episodes = anime.episodes || anime.episode;

  return (
    <Link
      href={targetUrl}
      prefetch={false}
      className="group flex flex-col select-none active:scale-[0.98] transition-transform duration-200"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-surface ring-1 ring-subtle group-hover:ring-strong shadow-gfx-sm group-hover:shadow-gfx-md transition-all duration-300">
        <Image
          src={imgSrc}
          alt={anime.title || "Anime Poster"}
          fill
          unoptimized={bypassOpt}
          sizes="(max-width: 640px) 44vw, (max-width: 1024px) 26vw, 240px"
          className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          priority={index < 2}
          onError={() => {
            if (!bypassOpt && imgSrc !== FALLBACK_IMG) {
              setBypassOpt(true);
            } else {
              setImgSrc(FALLBACK_IMG);
            }
          }}
        />

        {!hideMeta && episodes && episodes !== "?" && (
          <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-full bg-canvas/90 backdrop-blur-md border border-strong/50 font-mono text-[10px] font-bold text-ink">
            {String(episodes).toLowerCase().includes("ep")
              ? episodes
              : `EP ${episodes}`}
          </span>
        )}

        {!hideMeta && score && (
          <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-ink/80 backdrop-blur-md font-mono text-[10px] font-bold text-canvas">
            ★ {score}
          </span>
        )}
      </div>

      <div className="mt-2.5 px-0.5 space-y-0.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
          {typeOrDay || anime.studios || anime.studio || "Anime"}
        </p>
        <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-accent transition-colors line-clamp-2 leading-snug">
          {anime.title}
        </h3>
      </div>
    </Link>
  );
}
