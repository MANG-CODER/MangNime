import PaginatedAnimeList from "@/components/anime/PaginatedAnimeList";

export const metadata = { title: "Anime Ongoing - MangNime" };

export default async function OngoingPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const page = Math.max(1, parseInt(resolvedParams?.page || 1, 10) || 1);

  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-8 animate-fade-in">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-subtle">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span>01 // Simulcast Lineup</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
            Anime{" "}
            <span className="font-serif italic font-normal text-accent">
              Ongoing
            </span>
          </h1>
          <p className="text-muted text-xs md:text-sm max-w-xl">
            Daftar episode terbaru dari anime yang sedang tayang musim ini.
          </p>
        </div>

        <span className="self-start sm:self-auto px-3.5 py-1.5 rounded-full bg-surface border border-subtle font-mono text-[11px] font-bold text-muted shrink-0">
          HAL. <span className="text-accent">{page}</span>
        </span>
      </header>

      <PaginatedAnimeList
        key={page}
        source="ongoing"
        page={page}
        basePath="/ongoing"
        keyPrefix="ong"
        emptyText="Tidak ada anime ongoing tersedia."
      />
    </div>
  );
}
