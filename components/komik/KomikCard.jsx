"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

const FALLBACK_IMG = "https://placehold.co/300x450/F8E8EA/7A646D?text=No+Image";

export default function KomikCard({ komik }) {
  const itemData = komik.data ? komik.data : komik;

  const slug = itemData.slug || "";
  const title = itemData.title || "Judul Tidak Diketahui";
  const primaryImage = itemData.image || FALLBACK_IMG;

  const [imgSrc, setImgSrc] = useState(primaryImage);
  const [bypassOpt, setBypassOpt] = useState(false);

  useEffect(() => {
    setImgSrc(primaryImage);
    setBypassOpt(false);
  }, [primaryImage]);

  const latestChapter = itemData.chapter || "";
  const score = itemData.score || "";
  const type = itemData.type || "";

  return (
    <Link
      href={`/komik/${slug}`}
      prefetch={false}
      className="group flex flex-col select-none active:scale-[0.98] transition-transform duration-200"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl bg-surface ring-1 ring-subtle group-hover:ring-strong shadow-gfx-sm group-hover:shadow-gfx-md transition-all duration-300">
        <Image
          src={imgSrc}
          alt={title}
          fill
          unoptimized={bypassOpt}
          sizes="(max-width: 640px) 44vw, (max-width: 1024px) 26vw, 240px"
          className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          onError={() => {
            if (!bypassOpt && imgSrc !== FALLBACK_IMG) {
              setBypassOpt(true);
            } else {
              setImgSrc(FALLBACK_IMG);
            }
          }}
        />

        {latestChapter && (
          <span className="absolute bottom-2.5 left-2.5 z-10 px-2.5 py-0.5 rounded-full bg-canvas/90 backdrop-blur-md border border-strong/50 font-mono text-[10px] font-bold text-ink">
            {latestChapter}
          </span>
        )}

        {score && (
          <span className="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-ink/80 backdrop-blur-md font-mono text-[10px] font-bold text-canvas">
            ★ {score}
          </span>
        )}
      </div>

      <div className="mt-2.5 px-0.5 space-y-0.5">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
          {type || "Komik"}
        </p>
        <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-accent transition-colors line-clamp-2 leading-snug">
          {title}
        </h3>
      </div>
    </Link>
  );
}
