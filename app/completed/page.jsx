import PaginatedAnimeList from "@/components/anime/PaginatedAnimeList";

export const metadata = { title: "Anime Completed - MangNime" };

export default async function CompletedPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const page = Math.max(1, parseInt(resolvedParams?.page || 1, 10) || 1);

  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-8 animate-fade-in">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-subtle">
        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
            02 // Complete Archive
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
            Anime{" "}
            <span className="font-serif italic font-normal text-accent">
              Completed
            </span>
          </h1>
          <p className="text-muted text-xs md:text-sm max-w-xl">
            Tonton anime favoritmu sampai tamat tanpa perlu menunggu rilis
            mingguan.
          </p>
        </div>

        <span className="self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-surface border border-subtle font-mono text-[11px] font-bold text-muted shrink-0">
          HAL. <span className="text-accent">{page}</span>
        </span>
      </header>

      <PaginatedAnimeList
        key={page}
        source="completed"
        page={page}
        basePath="/completed"
        keyPrefix="comp"
        emptyText="Tidak ada anime completed tersedia."
      />
    </div>
  );
}
