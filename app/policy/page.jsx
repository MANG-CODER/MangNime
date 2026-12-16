"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const POLICIES = [
  {
    num: "01",
    title: "Data yang Disimpan di Perangkat",
    summary: "Tema, bookmark, dan riwayat tetap di browser kamu",
    body: "Pilihan tema (Light/Dark Mode), koleksi tersimpan (bookmark), riwayat tonton anime, riwayat baca komik, serta penghitung batas buka per menit disimpan langsung di browser perangkatmu (localStorage & sessionStorage). Data ini tidak dijual dan tidak dibagikan ke pihak ketiga.",
  },
  {
    num: "02",
    title: "Data Akun & Komentar",
    summary: "Opsional, hanya untuk profil & forum diskusi",
    body: "Pembuatan akun bersifat opsional untuk keperluan profil dan kolom diskusi. Informasi akun (email, nama tampilan, dan foto profil) dikelola lewat Supabase. Kamu dapat mengubah nama/foto atau keluar kapan saja melalui halaman Profil.",
  },
  {
    num: "03",
    title: "Embed & Tautan Eksternal",
    summary: "Kebijakan mengikuti penyedia video/unduhan",
    body: "Pemutar video anime dan tautan unduhan batch berasal dari layanan eksternal yang memiliki kebijakan privasi dan cookie masing-masing di luar kendali MangNime.",
  },
  {
    num: "04",
    title: "Penghapusan Hak Cipta (DMCA)",
    summary: "Prosedur resmi penghapusan tautan indeks",
    body: "MangNime menghormati hak cipta seluruh kreator, studio, dan penerbit. Karena kami tidak menyimpan file media di server kami sendiri, pemilik hak cipta atau perwakilan resminya dapat mengajukan penghapusan tautan indeks melalui halaman Laporan dengan menyertakan tautan halaman terkait serta bukti kepemilikan resmi.",
  },
];

export default function PolicyPage() {
  const [openSet, setOpenSet] = useState(() => new Set(["01", "04"]));

  useEffect(() => {
    document.title = "Kebijakan Privasi & DMCA - MangNime";
  }, []);

  const allOpen = openSet.size === POLICIES.length;

  const toggleItem = (num) => {
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (next.has(num)) next.delete(num);
      else next.add(num);
      return next;
    });
  };

  const toggleAll = () => {
    setOpenSet(allOpen ? new Set() : new Set(POLICIES.map((p) => p.num)));
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 md:px-6 pt-6 pb-20 space-y-8 animate-fade-in">
      {/* Header + Switcher */}
      <header className="pb-6 border-b border-subtle space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center p-1 rounded-full bg-surface border border-subtle">
            <Link
              href="/terms"
              className="px-3.5 py-1 rounded-full text-[11px] font-bold text-muted hover:text-ink transition-colors"
            >
              Ketentuan
            </Link>
            <span className="px-3.5 py-1 rounded-full bg-accent text-accent-ink text-[11px] font-bold shadow-vogue-blush">
              Privasi &amp; DMCA
            </span>
          </div>
          <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted">
            Diperbarui Des 2026
          </span>
        </div>

        <div className="space-y-2">
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
            Kebijakan{" "}
            <span className="font-serif italic font-normal text-accent">
              Privasi
            </span>
          </h1>
          <p className="text-sm text-muted leading-relaxed">
            Penjelasan ringkas mengenai penyimpanan lokal, akun diskusi, dan
            penanganan hak cipta (DMCA).
          </p>
        </div>
      </header>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
            {POLICIES.length} Bagian Utama
          </span>
          <button
            type="button"
            onClick={toggleAll}
            className="text-xs font-bold text-muted hover:text-accent transition-colors"
          >
            {allOpen ? "Tutup semua" : "Buka semua"}
          </button>
        </div>

        <div className="divide-y divide-subtle border-y border-subtle">
          {POLICIES.map((sec) => {
            const isOpen = openSet.has(sec.num);
            return (
              <div key={sec.num}>
                <button
                  type="button"
                  onClick={() => toggleItem(sec.num)}
                  aria-expanded={isOpen}
                  className="w-full py-4 flex items-center justify-between gap-4 text-left group"
                >
                  <div className="flex items-baseline gap-3 min-w-0">
                    <span className="font-mono text-[11px] font-bold text-accent shrink-0">
                      {sec.num}
                    </span>
                    <div className="min-w-0">
                      <span className="text-sm sm:text-[15px] font-bold text-ink group-hover:text-accent transition-colors block">
                        {sec.title}
                      </span>
                      {!isOpen && (
                        <span className="text-[11px] text-muted truncate block mt-0.5">
                          {sec.summary}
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
                      {sec.body}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-1">
        <Link
          href="/terms"
          className="text-xs font-bold text-muted hover:text-ink transition-colors"
        >
          &larr; Kembali ke Syarat &amp; Ketentuan
        </Link>
        <Link
          href="/report?category=dmca"
          className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
        >
          Template Laporan DMCA &rarr;
        </Link>
      </footer>
    </div>
  );
}
