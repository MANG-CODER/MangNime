"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const CLAUSES = [
  {
    num: "01",
    title: "Persetujuan Penggunaan",
    summary: "Berlaku saat mengakses MangNime",
    body: "Dengan mengakses dan menggunakan MangNime, kamu menyetujui seluruh ketentuan yang tertulis di halaman ini. Jika tidak setuju dengan sebagian atau seluruh isinya, silakan hentikan penggunaan situs.",
  },
  {
    num: "02",
    title: "Konten & Tautan Pihak Ketiga",
    summary: "Indeks publik, bukan penyimpan file",
    body: "MangNime hanya berfungsi sebagai antarmuka indeks dari penyedia publik pihak ketiga. Seluruh file video, subtitle, dan gambar komik tidak disimpan di server internal kami, sehingga ketersediaan dan kecepatan muat bergantung pada sumber asalnya.",
  },
  {
    num: "03",
    title: "Akun & Kolom Diskusi",
    summary: "Etika komentar & tanggung jawab akun",
    body: "Kamu bertanggung jawab penuh atas akun dan komentar yang kamu kirim. Dilarang mengirim spam, promosi ilegal, tautan berbahaya, ujaran kebencian, pelecehan, atau spoiler yang merusak kenyamanan pengguna lain. Komentar atau akun yang melanggar dapat dihapus sewaktu-waktu.",
  },
  {
    num: "04",
    title: "Penggunaan Wajar",
    summary: "Tanpa scraping otomatis & hormati batas akses",
    body: "Dilarang menjalankan bot scraping berlebihan, membebani layanan secara sengaja, atau mencoba mengakali batas buka halaman per menit yang dipakai untuk menjaga situs tetap stabil bagi semua pengunjung.",
  },
  {
    num: "05",
    title: "Batasan Tanggung Jawab",
    summary: "Layanan disediakan apa adanya",
    body: "MangNime disediakan sebagaimana adanya tanpa jaminan bebas gangguan setiap saat. Kami tidak bertanggung jawab atas konten atau iklan yang muncul dari player pihak ketiga maupun hilangnya data lokal di browser perangkatmu.",
  },
  {
    num: "06",
    title: "Perubahan Ketentuan",
    summary: "Dapat diperbarui mengikuti fitur",
    body: "Ketentuan ini dapat diperbarui sewaktu-waktu mengikuti perubahan fitur layanan dan langsung berlaku sejak ditampilkan di halaman ini.",
  },
];

export default function TermsPage() {
  const [openSet, setOpenSet] = useState(() => new Set(["01", "02"]));

  useEffect(() => {
    document.title = "Syarat & Ketentuan - MangNime";
  }, []);

  const allOpen = openSet.size === CLAUSES.length;

  const toggleItem = (num) => {
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const toggleAll = () => {
    setOpenSet(allOpen ? new Set() : new Set(CLAUSES.map((c) => c.num)));
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 md:px-6 pt-6 pb-20 space-y-8 animate-fade-in">
      {/* Header + Switcher */}
      <header className="pb-6 border-b border-subtle space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-full bg-surface border border-subtle">
            <span className="px-3.5 py-1 rounded-full bg-accent text-accent-ink text-[11px] font-bold shadow-vogue-blush">
              Ketentuan
            </span>
            <Link
              href="/policy"
              className="px-3.5 py-1 rounded-full text-[11px] font-bold text-muted hover:text-ink transition-colors"
            >
              Privasi &amp; DMCA
            </Link>
          </div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
            Diperbarui Des 2026
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
            Syarat &amp;{" "}
            <span className="font-serif italic font-normal text-accent">
              Ketentuan
            </span>
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Aturan dasar dalam menggunakan situs, pemutar pihak ketiga, dan
            kolom diskusi di MangNime.
          </p>
        </div>
      </header>

      {/* Kontrol daftar pasal */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
            {CLAUSES.length} Pasal Utama
          </span>
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-bold text-muted hover:text-accent transition-colors"
          >
            {allOpen ? "Tutup semua" : "Buka semua"}
          </button>
        </div>

        {/* Hairline Accordion (seragam dengan /guide) */}
        <div className="divide-y divide-subtle border-y border-subtle">
          {CLAUSES.map((clause) => {
            const isOpen = openSet.has(clause.num);
            return (
              <div key={clause.num}>
                <button
                  type="button"
                  onClick={() => toggleItem(clause.num)}
                  aria-expanded={isOpen}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-[11px] font-bold text-accent shrink-0">
                      {clause.num}
                    </span>
                    <div className="min-w-0">
                      <span className="text-sm sm:text-[15px] font-bold text-ink group-hover:text-accent transition-colors block">
                        {clause.title}
                      </span>
                      {!isOpen && (
                        <span className="text-[11px] text-muted truncate block mt-0.5">
                          {clause.summary}
                        </span>
                      )}
                    </div>
                  </div>
                  <span
                    className={`text-lg leading-none font-light text-muted group-hover:text-accent shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-45 text-accent" : "rotate-0"
                    }`}
                  >
                    +
                  </span>
                </button>

                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                    isOpen
                      ? "grid-rows-[1fr] opacity-100"
                      : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <p className="pb-4 pl-7 text-xs sm:text-sm text-muted leading-relaxed pr-4">
                      {clause.body}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
        <Link href="/policy" className="font-bold text-accent hover:underline">
          Baca Privasi &amp; DMCA &rarr;
        </Link>
        <Link
          href="/report"
          className="font-bold text-muted hover:text-ink transition-colors"
        >
          Lapor Masalah
        </Link>
      </footer>
    </div>
  );
}
