import PaginatedKomikList from "@/components/komik/PaginatedKomikList";

export const metadata = { title: "Komik Populer - MangNime" };

export default async function PopularKomikPage({ searchParams }) {
  const resolvedParams = await searchParams;
  const page = Math.max(1, parseInt(resolvedParams?.page || 1, 10) || 1);

  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-8 animate-fade-in">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-subtle">
        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
            04 // Top Ranked
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
            Komik{" "}
            <span className="font-serif italic font-normal text-accent">
              Populer
            </span>
          </h1>
          <p className="text-muted text-xs md:text-sm max-w-xl">
            Jajaran komik dengan peringkat tertinggi dan paling banyak dibaca.
          </p>
        </div>
      </header>

      <PaginatedKomikList
        key={page}
        source="popular"
        page={page}
        basePath="/komik/popular"
        emptyText="Belum ada komik populer."
      />
    </div>
  );
}
