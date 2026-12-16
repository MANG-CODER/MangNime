import Image from "next/image";
import Link from "next/link";

const FALLBACK_IMG = "https://placehold.co/300x400/F8E8EA/7A646D?text=No+Image";

export default function RecommendationSidebar({
  items = [],
  type = "anime",
  title = "Rekomendasi",
  subtitle = "Curated Picks",
}) {
  const isAnime = type === "anime";

  const normalizeItem = (item) => {
    const slug = item.animeId || item.slug || item.id;
    return {
      href: isAnime ? `/anime/${slug}` : `/komik/${slug}`,
      title: item.title || "Judul Tidak Diketahui",
      image: item.poster || item.image || FALLBACK_IMG,
      badge: isAnime
        ? item.score
          ? `★ ${item.score}`
          : item.status || "Pilihan"
        : item.chapter || item.type || "Pilihan",
      subLabel: isAnime ? "TV Series · Sub Indo" : item.type || "Baca Online",
    };
  };

  if (!items || items.length === 0) {
    return (
      <aside className="bg-surface/80 border border-subtle p-7 rounded-3xl text-center text-muted text-xs">
        Belum ada rekomendasi tersedia.
      </aside>
    );
  }

  const topPick = normalizeItem(items[0]);
  const chartItems = items.slice(1, 6);

  return (
    <aside className="space-y-4">
      {/* Editorial Header */}
      <div className="flex items-end justify-between pb-3 border-b border-subtle">
        <div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block mb-0.5">
            {subtitle}
          </span>
          <h2 className="text-xl md:text-2xl font-extrabold text-ink tracking-tight">
            {title}{" "}
            <span className="font-serif italic font-normal text-accent">
              Pilihan
            </span>
          </h2>
        </div>
        <span className="px-2.5 py-0.5 rounded-full bg-surface border border-subtle font-mono text-[10px] font-bold text-muted">
          TOP 0{Math.min(items.length, 6)}
        </span>
      </div>

      {/* #01 SPOTLIGHT CARD */}
      <Link
        href={topPick.href}
        prefetch={false}
        className="group relative block rounded-3xl bg-surface border border-strong/60 hover:border-accent/60 p-3.5 overflow-hidden shadow-gfx-sm hover:shadow-gfx-md transition-all duration-300 active:scale-[0.99]"
      >
        <div className="flex items-center gap-3.5">
          <div className="w-20 aspect-[2/3] shrink-0 relative rounded-2xl overflow-hidden bg-canvas ring-1 ring-subtle">
            <Image
              src={topPick.image}
              alt={topPick.title}
              fill
              sizes="90px"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-tint dark:bg-accent/15 border border-strong/50">
              <span className="font-mono font-bold text-[10px] text-accent">
                #01
              </span>
              <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-ink">
                Top Pick
              </span>
            </div>

            <h3 className="text-sm font-extrabold text-ink group-hover:text-accent transition-colors line-clamp-2 leading-snug">
              {topPick.title}
            </h3>

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="font-mono text-[10px] font-bold text-muted bg-canvas px-2.5 py-0.5 rounded-full border border-subtle truncate">
                {topPick.badge}
              </span>
              <span className="text-xs font-bold text-accent group-hover:translate-x-0.5 transition-transform shrink-0">
                Buka &rarr;
              </span>
            </div>
          </div>
        </div>
      </Link>

      {/* #02 - #06 NUMBERED LIST */}
      <div className="flex flex-col gap-2">
        {chartItems.map((rawItem, idx) => {
          const item = normalizeItem(rawItem);
          const rankNum = String(idx + 2).padStart(2, "0");

          return (
            <Link
              key={idx}
              href={item.href}
              prefetch={false}
              className="group flex items-center gap-3 p-2.5 rounded-2xl bg-surface/85 hover:bg-tint/60 border border-subtle hover:border-strong transition-all active:scale-[0.99]"
            >
              <span className="w-6 text-center font-serif italic text-base font-bold text-muted/70 group-hover:text-accent transition-colors shrink-0">
                {rankNum}
              </span>

              <div className="w-11 aspect-[2/3] shrink-0 relative rounded-xl overflow-hidden bg-canvas ring-1 ring-subtle">
                <Image
                  src={item.image}
                  alt={item.title}
                  fill
                  sizes="48px"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>

              <div className="flex-1 min-w-0">
                <h4 className="text-xs font-bold text-ink group-hover:text-accent transition-colors line-clamp-1">
                  {item.title}
                </h4>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="font-mono text-[10px] font-bold text-accent shrink-0">
                    {item.badge}
                  </span>
                  <span className="text-strong">·</span>
                  <span className="text-[10px] text-muted truncate">
                    {item.subLabel}
                  </span>
                </div>
              </div>

              <span className="w-7 h-7 rounded-full bg-canvas group-hover:bg-accent text-muted group-hover:text-accent-ink border border-subtle flex items-center justify-center shrink-0 transition-colors text-xs">
                &rarr;
              </span>
            </Link>
          );
        })}
      </div>
    </aside>
  );
}
