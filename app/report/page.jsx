"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

// Hanya dipakai di mailto: & Gmail compose (tidak ditampilkan di UI)
const REPORT_EMAIL =
  process.env.NEXT_PUBLIC_REPORT_EMAIL || "pani131335@gmail.com";

const TEMPLATES = [
  {
    id: "broken-video",
    label: "Link Video Rusak",
    subjectPrefix: "Laporan Video / Server Rusak",
    urlPlaceholder: "Contoh: One Piece Episode 1120 atau link episodenya",
    detailPlaceholder:
      "Contoh: Server Vidhide 720p tidak mau diputar / layar hitam",
    buildBody: ({ target, detail, extra }) =>
      [
        "Halo Tim MangNime,",
        "",
        "Saya ingin melaporkan episode anime yang bermasalah:",
        `• Judul / Episode : ${target || "[isi judul & nomor episode]"}`,
        `• Server / Reso   : ${extra || "[misal: Vidhide 720p / semua server]"}`,
        `• Kendala         : ${detail || "[jelaskan error yang muncul]"}`,
        "",
        "Terima kasih.",
      ].join("\n"),
    extraLabel: "Server / Resolusi (Opsional)",
    extraPlaceholder: "Misal: Vidhide 720p, Ondesuhd, atau semua server",
  },
  {
    id: "broken-comic",
    label: "Gambar Komik Rusak",
    subjectPrefix: "Laporan Chapter Komik Bermasalah",
    urlPlaceholder: "Contoh: Demonic Emperor Chapter 948 atau link chapternya",
    detailPlaceholder:
      "Contoh: Gambar halaman 4 sampai 7 gagal dimuat / kosong",
    buildBody: ({ target, detail, extra }) =>
      [
        "Halo Tim MangNime,",
        "",
        "Saya ingin melaporkan chapter komik yang bermasalah:",
        `• Judul / Chapter : ${target || "[isi judul & nomor chapter]"}`,
        `• Halaman / Bagian: ${extra || "[misal: halaman 3-5 / semua halaman]"}`,
        `• Kendala         : ${detail || "[gambar kosong, patah, atau urutan salah]"}`,
        "",
        "Terima kasih.",
      ].join("\n"),
    extraLabel: "Nomor Halaman (Opsional)",
    extraPlaceholder: "Misal: Halaman 3-5 atau seluruh chapter",
  },
  {
    id: "bug",
    label: "Bug Tampilan",
    subjectPrefix: "Laporan Bug Situs",
    urlPlaceholder: "Contoh: Halaman /schedule atau /profile",
    detailPlaceholder:
      "Contoh: Tombol tidak merespons saat diklik di mode gelap",
    buildBody: ({ target, detail, extra }) =>
      [
        "Halo Tim MangNime,",
        "",
        "Saya menemukan bug tampilan / fungsi di MangNime:",
        `• Lokasi Halaman  : ${target || "[isi halaman tempat bug muncul]"}`,
        `• Perangkat       : ${extra || "[misal: HP Android / iPhone / Chrome PC]"}`,
        `• Detail Bug      : ${detail || "[jelaskan langkah sampai bug muncul]"}`,
        "",
        "Terima kasih.",
      ].join("\n"),
    extraLabel: "Perangkat & Browser (Opsional)",
    extraPlaceholder: "Misal: iPhone Safari, Android Chrome, atau Desktop",
  },
  {
    id: "dmca",
    label: "Hak Cipta (DMCA)",
    subjectPrefix: "Permintaan Penghapusan DMCA",
    urlPlaceholder: "Tautan halaman MangNime yang dimaksud",
    detailPlaceholder:
      "Jelaskan karya berhak cipta beserta bukti/tautan kepemilikan resmi",
    buildBody: ({ target, detail, extra }) =>
      [
        "Halo Tim MangNime,",
        "",
        "Saya mengajukan permintaan penghapusan tautan terkait hak cipta (DMCA):",
        `• Tautan Terkait  : ${target || "[tempel URL halaman di MangNime]"}`,
        `• Pemilik / Pihak : ${extra || "[nama pemegang hak cipta / perwakilan]"}`,
        `• Keterangan      : ${detail || "[sertakan detail karya & bukti kepemilikan]"}`,
        "",
        "Terima kasih atas kerja samanya.",
      ].join("\n"),
    extraLabel: "Nama Pemegang Hak / Instansi",
    extraPlaceholder: "Nama kreator, studio, atau perwakilan resmi",
  },
  {
    id: "suggestion",
    label: "Saran",
    subjectPrefix: "Saran untuk MangNime",
    urlPlaceholder: "Topik / bagian fitur (opsional)",
    detailPlaceholder: "Tulis masukan atau fitur yang kamu harapkan",
    buildBody: ({ target, detail }) =>
      [
        "Halo Tim MangNime,",
        "",
        "Saya punya masukan untuk MangNime:",
        target ? `• Bagian / Fitur  : ${target}` : null,
        `• Masukan         : ${detail || "[tulis saran kamu di sini]"}`,
        "",
        "Terima kasih.",
      ]
        .filter((line) => line !== null)
        .join("\n"),
    extraLabel: "",
    extraPlaceholder: "",
  },
];

function ReportTemplateInner() {
  const searchParams = useSearchParams();
  const initialCat = searchParams.get("category") || "broken-video";
  const initialUrl = searchParams.get("url") || "";

  const [categoryId, setCategoryId] = useState(
    TEMPLATES.some((t) => t.id === initialCat) ? initialCat : "broken-video",
  );
  const [target, setTarget] = useState(initialUrl);
  const [extra, setExtra] = useState("");
  const [detail, setDetail] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.title = "Lapor Masalah - MangNime";
  }, []);

  const tpl = TEMPLATES.find((t) => t.id === categoryId) || TEMPLATES[0];

  const subject = `[MangNime] ${tpl.subjectPrefix}${
    target.trim() ? ` — ${target.trim().slice(0, 50)}` : ""
  }`;

  const body = tpl.buildBody({
    target: target.trim(),
    detail: detail.trim(),
    extra: extra.trim(),
  });

  const mailtoUrl = `mailto:${encodeURIComponent(REPORT_EMAIL)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const gmailWebUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(REPORT_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(`Subjek: ${subject}\n\n${body}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="container mx-auto max-w-3xl px-4 md:px-6 pt-6 pb-20 space-y-8 animate-fade-in">
      {/* Header bersih tanpa menampilkan alamat email */}
      <header className="pb-6 border-b border-subtle space-y-2">
        <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
          Template Laporan
        </span>
        <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight leading-[1.1]">
          Lapor{" "}
          <span className="font-serif italic font-normal text-accent">
            Masalah
          </span>
        </h1>
        <p className="text-xs sm:text-sm text-muted leading-relaxed">
          Pilih jenis kendala lalu lengkapi seperlunya—template email di bawah
          otomatis siap dikirim lewat aplikasi email kamu.
        </p>
      </header>

      {/* Pilih Jenis Template */}
      <div className="flex overflow-x-auto no-scrollbar gap-2 pb-1">
        {TEMPLATES.map((item) => {
          const active = item.id === categoryId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setCategoryId(item.id);
                setExtra("");
              }}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition-all active:scale-95 ${
                active
                  ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                  : "bg-surface border-subtle text-muted hover:text-ink hover:border-strong"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Isi Cepat (opsional — langsung mengisi template di bawahnya secara live) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className={tpl.extraLabel ? "" : "sm:col-span-2"}>
          <label
            htmlFor="tpl-target"
            className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted pl-1 mb-1.5 block"
          >
            Judul / Tautan
          </label>
          <input
            id="tpl-target"
            type="text"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder={tpl.urlPlaceholder}
            className="w-full px-4 py-2.5 rounded-2xl bg-surface border border-subtle focus:border-strong text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-colors"
          />
        </div>

        {tpl.extraLabel && (
          <div>
            <label
              htmlFor="tpl-extra"
              className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted pl-1 mb-1.5 block"
            >
              {tpl.extraLabel}
            </label>
            <input
              id="tpl-extra"
              type="text"
              value={extra}
              onChange={(e) => setExtra(e.target.value)}
              placeholder={tpl.extraPlaceholder}
              className="w-full px-4 py-2.5 rounded-2xl bg-surface border border-subtle focus:border-strong text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-colors"
            />
          </div>
        )}

        <div className="sm:col-span-2">
          <label
            htmlFor="tpl-detail"
            className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted pl-1 mb-1.5 block"
          >
            Detail Kendala
          </label>
          <textarea
            id="tpl-detail"
            rows={3}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder={tpl.detailPlaceholder}
            className="w-full px-4 py-2.5 rounded-2xl bg-surface border border-subtle focus:border-strong text-xs sm:text-sm text-ink placeholder:text-muted outline-none resize-y transition-colors"
          />
        </div>
      </section>

      {/* Live Email Template Preview (inti halaman) */}
      <section className="rounded-3xl bg-surface/95 border border-subtle overflow-hidden shadow-gfx-sm">
        <div className="px-5 py-3.5 border-b border-subtle bg-canvas/55 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent block">
              Pratinjau Template Email
            </span>
            <p className="text-xs font-bold text-ink truncate mt-0.5">
              {subject}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopy}
            className="px-3.5 py-1.5 rounded-full bg-surface hover:bg-tint border border-subtle text-[11px] font-bold text-ink hover:text-accent shrink-0 transition-colors active:scale-95"
          >
            {copied ? "Tersalin" : "Salin Teks"}
          </button>
        </div>

        <pre className="p-5 font-mono text-[11.5px] sm:text-xs text-ink/90 whitespace-pre-wrap break-words leading-relaxed">
          {body}
        </pre>

        {/* Action Bar langsung ke mailto: */}
        <div className="px-5 py-4 border-t border-subtle bg-canvas/40 flex flex-wrap items-center justify-between gap-2.5">
          <Link
            href="/guide"
            className="text-xs font-bold text-muted hover:text-accent transition-colors"
          >
            Cek Panduan dulu &rarr;
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={gmailWebUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2.5 rounded-full bg-surface hover:bg-tint border border-strong/70 text-ink text-xs font-bold transition-colors"
            >
              Gmail Web &#8599;
            </a>
            <a
              href={mailtoUrl}
              className="px-6 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
            >
              Kirim via Email
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function ReportPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-3xl px-4 md:px-6 pt-6 pb-20">
          <div className="h-[420px] rounded-3xl bg-surface border border-subtle animate-pulse" />
        </div>
      }
    >
      <ReportTemplateInner />
    </Suspense>
  );
}
