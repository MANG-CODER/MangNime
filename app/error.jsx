"use client";

import { useEffect } from "react";
import Link from "next/link";

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container mx-auto max-w-xl px-4 py-24 text-center animate-fade-in">
      <div className="bg-surface/90 border border-subtle rounded-3xl p-8 sm:p-12 shadow-gfx-sm space-y-5">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-accent block">
          System Notice
        </span>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-ink tracking-tight">
          Terjadi{" "}
          <span className="font-serif italic font-normal text-accent">
            Gangguan
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-muted max-w-sm mx-auto leading-relaxed">
          Halaman gagal dimuat karena kesalahan tak terduga. Coba muat ulang
          sebentar lagi.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-6 py-3 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
          >
            Coba Lagi
          </button>
          <Link
            href="/"
            className="px-6 py-3 rounded-full bg-canvas hover:bg-tint border border-strong/70 text-ink text-xs font-bold transition-colors"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
