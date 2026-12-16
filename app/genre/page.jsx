import GenreGrid from "./GenreGrid";

export const metadata = {
  title: "Daftar Genre Anime - MangNime",
};

export default function GenreListPage() {
  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-8 animate-fade-in">
      <header className="pb-5 border-b border-subtle space-y-1.5">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
          Index // Anime Category
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
          Genre{" "}
          <span className="font-serif italic font-normal text-accent">
            Anime
          </span>
        </h1>
        <p className="text-muted text-xs md:text-sm max-w-xl">
          Temukan katalog anime berdasarkan kategori genre favoritmu.
        </p>
      </header>

      <GenreGrid />
    </div>
  );
}
