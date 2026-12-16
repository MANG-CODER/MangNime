"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

const SECTIONS = [
  {
    id: "anime",
    label: "Anime",
    items: [
      {
        title: "Video macet atau tidak bisa diputar",
        body: "Pilih resolusi (360p, 480p, 720p) dan server alternatif tepat di bawah layar pemutar. Jika server bawaan menolak embed, sistem akan otomatis mencoba server lain, atau kamu bisa klik tautan 'Buka di tab baru'.",
      },
      {
        title: "Mode Bioskop (Lampu Mati)",
        body: "Tekan tombol Lampu Mati di halaman episode untuk meredupkan seluruh layar selain video. Ketuk area gelap, klik Nyalakan Lampu, atau tekan Esc untuk kembali normal.",
      },
      {
        title: "Cari episode cepat",
        body: "Di halaman detail anime yang episodenya banyak, ketik langsung nomor episode di kolom pencarian daftar episode tanpa perlu scroll panjang.",
      },
    ],
  },
  {
    id: "komik",
    label: "Komik",
    items: [
      {
        title: "Sembunyikan bar atas saat baca",
        body: "Ketuk sekali di area gambar komik untuk menyembunyikan bar atas supaya bacaan lebih lega. Ketuk lagi kapan saja untuk memunculkannya kembali.",
      },
      {
        title: "Pindah chapter tanpa balik ke halaman detail",
        body: "Tekan tombol List di bar atas atau tombol nomor chapter di bagian bawah untuk langsung loncat ke chapter mana pun.",
      },
      {
        title: "Mulai dari Chapter 1 & Filter Genre",
        body: "Di halaman detail komik, pakai tombol Baru ↓ / Ch.1 ↑ untuk membalik urutan chapter. Kalau ingin menyaring Manga, Manhwa, atau Manhua beserta genrenya, buka menu Filter.",
      },
    ],
  },
  {
    id: "simpan",
    label: "Simpan & Akun",
    items: [
      {
        title: "Koleksi Simpan & Riwayat Terakhir",
        body: "Semua anime, komik, episode, atau chapter yang kamu tandai pakai tombol Simpan tersimpan lokal di browser perangkatmu. Riwayat terakhir juga tercatat otomatis di Beranda dan Profil.",
      },
      {
        title: "Perlu login atau tidak?",
        body: "Nonton, baca, dan simpan koleksi bisa langsung dipakai tanpa akun. Login hanya dibutuhkan kalau kamu ingin ikut komentar di kolom diskusi atau mengatur foto & nama profil.",
      },
    ],
  },
  {
    id: "batas",
    label: "Batas Akses",
    items: [
      {
        title: "Kenapa ada hitungan batas buka per menit?",
        body: "Supaya server tetap stabil buat semua pengunjung, ada batas jumlah halaman baru yang dibuka per menit (terpisah antara Anime dan Komik). Halaman yang baru saja dibuka tidak dihitung ulang.",
      },
      {
        title: "Apa yang harus dilakukan jika batas penuh?",
        body: "Cukup tunggu beberapa detik tanpa perlu refresh berulang kali. Hitungan otomatis turun kembali ke nol.",
      },
    ],
  },
];

export default function GuidePage() {
  const [activeTab, setActiveTab] = useState("all");
  const [openKey, setOpenKey] = useState("anime-0");

  useEffect(() => {
    document.title = "Panduan - MangNime";
  }, []);

  const visibleSections =
    activeTab === "all" ? SECTIONS : SECTIONS.filter((s) => s.id === activeTab);

  return (
    <div className="container mx-auto max-w-3xl px-4 md:px-6 pt-6 pb-20 space-y-8 animate-fade-in">
      {/* Header */}
      <header className="pb-6 border-b border-subtle space-y-2.5">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
          Bantuan
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
          Panduan{" "}
          <span className="font-serif italic font-normal text-accent">
            Singkat
          </span>
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          Hal-hal yang sering ditanyakan soal player anime, baca komik, koleksi
          tersimpan, dan batas akses.
        </p>
      </header>

      {/* Filter Topik Ringkas */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1">
        {[
          { id: "all", label: "Semua" },
          ...SECTIONS.map((s) => ({ id: s.id, label: s.label })),
        ].map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition-all active:scale-95 ${
                active
                  ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                  : "bg-surface border-subtle text-muted hover:text-ink hover:border-strong"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Daftar Panduan dengan Hairline Accordion */}
      <div className="space-y-8">
        {visibleSections.map((section) => (
          <section key={section.id} className="space-y-2">
            <h2 className="font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-accent pb-1">
              {section.label}
            </h2>

            <div className="divide-y divide-subtle border-y border-subtle">
              {section.items.map((item, idx) => {
                const key = `${section.id}-${idx}`;
                const isOpen = openKey === key;

                return (
                  <div key={key}>
                    <button
                      type="button"
                      onClick={() => setOpenKey(isOpen ? "" : key)}
                      aria-expanded={isOpen}
                      className="w-full py-4 flex items-center justify-between gap-4 text-left group"
                    >
                      <span className="text-sm sm:text-[15px] font-bold text-ink group-hover:text-accent transition-colors">
                        {item.title}
                      </span>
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
                        <p className="pb-4 text-xs sm:text-sm text-muted leading-relaxed pr-6">
                          {item.body}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Footer CTA sederhana */}
      <footer className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Masalahnya belum beres atau ada link rusak?
        </p>
        <Link
          href="/report"
          className="self-start sm:self-auto px-5 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
        >
          Kirim Laporan &rarr;
        </Link>
      </footer>
    </div>
  );
}
