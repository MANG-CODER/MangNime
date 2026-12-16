import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "Halaman Tidak Ditemukan (404) - MangNime",
};

export default function NotFound() {
  return (
    <div className="container mx-auto max-w-xl px-4 py-16 md:py-24 text-center animate-fade-in">
      <div className="bg-surface/95 border border-subtle rounded-[32px] p-8 sm:p-12 shadow-gfx-md space-y-5">
        <div className="relative w-32 h-32 sm:w-40 sm:h-40 mx-auto">
          <Image
            src="/img/404icon.svg"
            alt="404 Not Found"
            fill
            priority
            className="object-contain"
          />
        </div>

        <div className="space-y-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-accent block">
            Error // 404
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight">
            Halaman{" "}
            <span className="font-serif italic font-normal text-accent">
              Tidak Ditemukan
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto leading-relaxed">
            Tautan yang kamu buka mungkin sudah berpindah, berubah alamat, atau
            memang belum pernah ada di MangNime.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="px-6 py-3 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
          >
            Kembali ke Beranda
          </Link>
          <Link
            href="/search"
            className="px-6 py-3 rounded-full bg-canvas hover:bg-tint border border-strong/70 text-ink text-xs font-bold transition-colors"
          >
            Cari Judul
          </Link>
        </div>
      </div>
    </div>
  );
}
