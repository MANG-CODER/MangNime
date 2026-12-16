"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

function classify(error) {
  if (error?.emptyUpstream) return "empty";
  const status = error?.status;
  if (error?.rateLimited || status === 429) return "rate";
  if (status === 403) return "forbidden";
  if (status === 404) return "notfound";
  if (typeof status === "number" && status >= 500) return "server";
  if (error?.name === "AbortError") return "timeout";
  if (
    error instanceof TypeError ||
    /failed to fetch|networkerror|load failed/i.test(error?.message || "")
  ) {
    return "network";
  }
  return "unknown";
}

const COPY = {
  empty: {
    chip: "Data Kosong",
    title: "Server penyedia mengirim data kosong",
    body: (bucket) =>
      `Server data ${bucket || ""} sedang mengirim daftar kosong. Ini terjadi di sisi penyedia data, bukan karena koneksi kamu.`.replace(
        /\s+/g,
        " ",
      ),
    hint: "Biasanya sementara. Coba lagi beberapa saat lagi.",
  },
  rate: {
    chip: "Rehat Sejenak",
    title: "Terlalu banyak request",
    body: (bucket) =>
      `Jatah request ${bucket || "data"} sedang penuh. Tunggu sebentar, nanti dicoba lagi otomatis.`,
    hint: null,
  },
  forbidden: {
    chip: "Akses Ditolak",
    title: "Server penyedia menolak akses",
    body: () =>
      "Koneksi internet kamu mungkin sedang dibatasi oleh penyedia data.",
    hint: "Coba ganti jaringan (misalnya dari WiFi ke data seluler) atau tunggu beberapa menit.",
  },
  server: {
    chip: "Server Bermasalah",
    title: "Server penyedia sedang bermasalah",
    body: () =>
      "Ini bukan salah kamu. Server data sedang error atau kelebihan beban.",
    hint: "Tunggu beberapa saat lalu coba lagi.",
  },
  timeout: {
    chip: "Terlalu Lama",
    title: "Permintaan terlalu lama",
    body: () => "Server penyedia tidak menjawab tepat waktu.",
    hint: "Periksa koneksi internet kamu, lalu coba lagi.",
  },
  network: {
    chip: "Koneksi Terputus",
    title: "Tidak bisa terhubung ke server data",
    body: () => "Periksa koneksi internet kamu.",
    hint: "Kalau koneksi normal, bisa jadi penyedia data sedang down atau terblokir ISP.",
  },
  notfound: {
    chip: "Tidak Ditemukan",
    title: "Data tidak ditemukan",
    body: () => "Data yang kamu cari tidak ada di server penyedia.",
    hint: null,
  },
  unknown: {
    chip: "Pemberitahuan",
    title: "Gagal memuat data",
    body: () => "Terjadi kesalahan saat mengambil data. Silakan coba lagi.",
    hint: null,
  },
};

export default function FetchError({ error, onRetry, compact = false }) {
  const kind = classify(error);
  const copy = COPY[kind];
  const waitMs = kind === "rate" ? Number(error?.retryAfterMs) || 0 : 0;
  const [left, setLeft] = useState(Math.ceil(waitMs / 1000));
  const fired = useRef(false);

  useEffect(() => {
    fired.current = false;
    if (!waitMs) {
      setLeft(0);
      return;
    }
    const end = Date.now() + waitMs;
    setLeft(Math.ceil(waitMs / 1000));
    const timer = setInterval(() => {
      const rest = Math.max(0, end - Date.now());
      setLeft(Math.ceil(rest / 1000));
      if (rest <= 0) {
        clearInterval(timer);
        if (onRetry && !fired.current) {
          fired.current = true;
          onRetry();
        }
      }
    }, 250);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [error]);

  const warm = kind === "rate";
  const detail = [
    typeof error?.status === "number" ? `HTTP ${error.status}` : null,
    error?.bucket || null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div
      className={`flex flex-col items-center justify-center ${
        compact ? "py-10" : "py-16"
      } border border-subtle rounded-3xl bg-surface/85 text-center px-5 shadow-gfx-sm`}
    >
      <div className="max-w-md space-y-3">
        <span
          className={`inline-flex px-3 py-1 rounded-full font-mono text-[10px] font-bold uppercase tracking-[0.16em] border ${
            warm
              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30"
              : "bg-accent/10 text-accent border-accent/30"
          }`}
        >
          {copy.chip}
        </span>

        <h3 className="text-lg font-extrabold text-ink">{copy.title}</h3>

        <p className="text-xs leading-relaxed text-muted">
          {copy.body(error?.bucket)}
        </p>

        {copy.hint && (
          <p className="text-xs leading-relaxed text-ink/85 font-medium">
            {copy.hint}
          </p>
        )}

        {kind === "rate" && left > 0 && (
          <p className="font-mono text-xs font-bold text-amber-600 dark:text-amber-400">
            Mencoba otomatis dalam {left} detik...
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={kind === "rate" && left > 0}
              className="px-5 py-2.5 rounded-full bg-accent hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed text-accent-ink font-bold text-xs shadow-vogue-blush transition-all active:scale-95"
            >
              {kind === "rate" && left > 0
                ? `Coba Lagi (${left})`
                : "Coba Lagi"}
            </button>
          )}
          {!compact && (
            <Link
              href="/"
              prefetch={false}
              className="px-5 py-2.5 rounded-full bg-canvas hover:bg-tint border border-strong/70 text-ink font-bold text-xs transition-all"
            >
              Ke Beranda
            </Link>
          )}
        </div>

        {detail && (
          <p className="font-mono text-[10px] uppercase tracking-widest text-muted/70 pt-1">
            {detail}
          </p>
        )}
      </div>
    </div>
  );
}
