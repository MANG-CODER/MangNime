import Link from "next/link";
import PaginatedKomikList from "@/components/komik/PaginatedKomikList";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const genreName = (slug || "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
  return { title: `Komik Genre ${genreName} - MangNime` };
}

export default async function KomikGenreDetailPage({ params, searchParams }) {
  const { slug: genreSlug } = await params;
  const resolvedSearchParams = await searchParams;
  const page = Math.max(1, parseInt(resolvedSearchParams?.page || 1, 10) || 1);

  const displayTitle = (genreSlug || "")
    .replace(/-/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());

  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-8 animate-fade-in">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-subtle">
        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
            Kategori Genre Komik
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
            Genre{" "}
            <span className="font-serif italic font-normal text-accent">
              {displayTitle}
            </span>
          </h1>
          <p className="text-muted text-xs md:text-sm">
            Menampilkan daftar komik pilihan dengan genre {displayTitle}.
          </p>
        </div>

        <Link
          href="/komik/genres"
          prefetch={false}
          className="self-start sm:self-auto inline-flex items-center gap-2 bg-surface hover:bg-tint border border-strong/70 text-ink hover:text-accent px-4 py-2 rounded-full text-xs font-bold transition-all active:scale-95 shrink-0"
        >
          <span>&larr;</span>
          <span>Semua Genre</span>
        </Link>
      </header>

      <PaginatedKomikList
        key={`${genreSlug}-${page}`}
        source="genre"
        genreSlug={genreSlug}
        page={page}
        basePath={`/komik/genre/${genreSlug}`}
        emptyText="Tidak ada komik ditemukan untuk genre ini."
      />
    </div>
  );
}
