import Image from "next/image";
import Link from "next/link";

export const metadata = {
  title: "Tentang MangNime",
  description:
    "Tentang MangNime — katalog nonton anime subtitle Indonesia dan baca komik yang ringan dan rapi.",
};

const HIGHLIGHTS = [
  {
    num: "01",
    title: "Anime Sub Indo",
    desc: "Episode ongoing, arsip tamat, jadwal tayang harian, pilihan resolusi, multi-server, dan Mode Bioskop.",
  },
  {
    num: "02",
    title: "Manga, Manhwa & Manhua",
    desc: "Reader vertikal bersih dengan lompat chapter cepat, mode layar lebar, dan filter multi-genre.",
  },
  {
    num: "03",
    title: "Simpan & Riwayat Lokal",
    desc: "Bookmark dan posisi terakhir menonton/membaca tercatat otomatis di perangkatmu tanpa wajib login.",
  },
  {
    num: "04",
    title: "Ringan di HP & Desktop",
    desc: "Mendukung Light & Dark Mode adaptif dengan navigasi gestur yang nyaman dipakai satu tangan.",
  },
];

export default function AboutPage() {
  return (
    <div className="container mx-auto max-w-3xl px-4 md:px-6 pt-6 pb-20 space-y-8 animate-fade-in">
      {/* 1. Editorial Cover Artwork (utuh tanpa terpotong & tanpa teks menumpuk) */}
      <figure className="space-y-3">
        <div className="w-full rounded-3xl overflow-hidden border border-subtle bg-surface shadow-gfx-md">
          <Image
            src="/img/GFX.jpg"
            alt="MangNime"
            width={1600}
            height={900}
            priority
            sizes="(max-width: 768px) 100vw, 768px"
            className="w-full h-auto block"
          />
        </div>
        <figcaption className="flex items-center justify-between px-1 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
          <span className="text-accent">Tentang MangNime</span>
          <span>Anime &amp; Komik Sub Indo</span>
        </figcaption>
      </figure>

      {/* 2. Intro Singkat */}
      <header className="space-y-3 px-0.5">
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-ink tracking-tight leading-[1.08]">
          Nonton &amp; baca tanpa{" "}
          <span className="font-serif italic font-normal text-accent">
            ribet.
          </span>
        </h1>
        <p className="text-sm md:text-[15px] text-muted leading-relaxed">
          MangNime dibuat dengan satu tujuan sederhana: menyatukan katalog anime
          subtitle Indonesia dan komik (manga, manhwa, manhua) dalam antarmuka
          yang rapi, ringan dibuka di HP, dan bebas pop-up internal yang
          mengganggu.
        </p>

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <Link
            href="/ongoing"
            className="px-5 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
          >
            Jelajahi Anime
          </Link>
          <Link
            href="/komik/popular"
            className="px-5 py-2.5 rounded-full bg-surface hover:bg-tint border border-strong/70 text-ink text-xs font-bold transition-colors"
          >
            Jelajahi Komik
          </Link>
        </div>
      </header>

      {/* 3. Unified 2x2 Hairline Matrix (1 wadah bersih, bukan kartu terpisah) */}
      <section className="rounded-3xl bg-surface/90 border border-subtle overflow-hidden shadow-gfx-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 divide-y divide-subtle sm:divide-y-0">
          {HIGHLIGHTS.map((item, idx) => (
            <div
              key={item.num}
              className={`p-5 sm:p-6 space-y-2 ${
                idx < 2 ? "sm:border-b sm:border-subtle" : ""
              } ${idx % 2 === 0 ? "sm:border-r sm:border-subtle" : ""}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm sm:text-[15px] font-extrabold text-ink">
                  {item.title}
                </h2>
                <span className="font-mono text-[10px] font-bold text-accent">
                  {item.num}
                </span>
              </div>
              <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Catatan Sumber Konten (ringkas) */}
      <section className="px-1 py-4 border-y border-subtle flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent shrink-0">
          Sumber Konten
        </span>
        <p className="text-xs sm:text-[13px] text-muted leading-relaxed">
          MangNime hanya berfungsi sebagai indeks dari penyedia publik pihak
          ketiga dan tidak menyimpan file video maupun gambar komik di server
          sendiri. Permintaan penghapusan hak cipta resmi dapat dikirim lewat
          halaman laporan.
        </p>
      </section>

      {/* 5. Footer Links */}
      <footer className="flex flex-wrap items-center justify-between gap-4 px-1">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-bold text-muted">
          <Link href="/guide" className="hover:text-accent transition-colors">
            Panduan
          </Link>
          <Link href="/terms" className="hover:text-accent transition-colors">
            Ketentuan
          </Link>
          <Link href="/policy" className="hover:text-accent transition-colors">
            Privasi &amp; DMCA
          </Link>
        </div>

        <Link
          href="/report"
          className="text-xs font-bold text-accent hover:underline"
        >
          Lapor Masalah &rarr;
        </Link>
      </footer>
    </div>
  );
}
