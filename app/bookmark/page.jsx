"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";

const FILTER_TABS = [
  { id: "all", label: "Semua" },
  { id: "anime", label: "Anime" },
  { id: "komik", label: "Komik" },
  { id: "saved-part", label: "Ep & Ch" },
];

const TYPE_LABELS = {
  anime: "Anime",
  komik: "Komik",
  episode: "Episode",
  chapter: "Chapter",
};

function isValidImgSrc(src) {
  if (!src || typeof src !== "string") return false;
  if (/\{[^}]+\}/.test(src)) return false;
  return /^https?:\/\//i.test(src) || src.startsWith("/");
}

function getInitials(title = "") {
  const words = String(title).trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "MN";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

const FAILED_IMG_CACHE = new Set();

function BookmarkCover({ src, title, compact = false }) {
  const valid = isValidImgSrc(src);
  const [failed, setFailed] = useState(
    () => !valid || FAILED_IMG_CACHE.has(src),
  );
  const [imgLoaded, setImgLoaded] = useState(false);

  useEffect(() => {
    const alreadyFailed = !isValidImgSrc(src) || FAILED_IMG_CACHE.has(src);
    setFailed(alreadyFailed);
    setImgLoaded(false);
  }, [src]);

  return (
    <div className="absolute inset-0 bg-gradient-to-br from-tint/70 via-surface to-canvas dark:from-[#292025] dark:via-[#1E171B] dark:to-[#151013] flex flex-col items-center justify-center p-3 text-center select-none overflow-hidden">
      <span
        className={`font-serif italic font-bold text-accent/85 leading-none ${
          compact ? "text-base" : "text-2xl sm:text-3xl"
        }`}
      >
        {getInitials(title)}
      </span>
      {!compact && (
        <span className="mt-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-muted/80">
          Tersimpan
        </span>
      )}

      {!failed && valid && (
        <Image
          src={src}
          alt=""
          fill
          unoptimized
          sizes={compact ? "64px" : "(max-width: 640px) 46vw, 220px"}
          onLoad={() => setImgLoaded(true)}
          onError={() => {
            FAILED_IMG_CACHE.add(src);
            setFailed(true);
          }}
          className={`object-cover object-center group-hover:scale-[1.04] transition-[opacity,transform] duration-300 ease-out ${
            imgLoaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}

export default function BookmarkPage() {
  const [bookmarks, setBookmarks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState("grid"); // "grid" | "list"
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    document.title = "Koleksi Tersimpan - MangNime";

    const loadBookmarks = () => {
      try {
        const raw =
          JSON.parse(localStorage.getItem("mangnime_bookmarks")) || [];
        setBookmarks(Array.isArray(raw) ? [...raw].reverse() : []);
      } catch {
        setBookmarks([]);
      } finally {
        setLoaded(true);
      }
    };

    loadBookmarks();
    window.addEventListener("bookmarksUpdated", loadBookmarks);
    window.addEventListener("storage", loadBookmarks);
    return () => {
      window.removeEventListener("bookmarksUpdated", loadBookmarks);
      window.removeEventListener("storage", loadBookmarks);
    };
  }, []);

  const removeBookmark = (slug) => {
    try {
      const current =
        JSON.parse(localStorage.getItem("mangnime_bookmarks")) || [];
      const next = current.filter((b) => b.slug !== slug);
      localStorage.setItem("mangnime_bookmarks", JSON.stringify(next));
      setBookmarks([...next].reverse());
      window.dispatchEvent(new Event("bookmarksUpdated"));
    } catch {}
  };

  const clearAll = () => {
    localStorage.setItem("mangnime_bookmarks", JSON.stringify([]));
    setBookmarks([]);
    setConfirmClear(false);
    window.dispatchEvent(new Event("bookmarksUpdated"));
  };

  const counts = useMemo(() => {
    let anime = 0;
    let komik = 0;
    let part = 0;
    for (const item of bookmarks) {
      if (item.type === "anime") anime++;
      else if (item.type === "komik") komik++;
      else part++;
    }
    return { all: bookmarks.length, anime, komik, "saved-part": part };
  }, [bookmarks]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookmarks.filter((item) => {
      if (filter === "anime" && item.type !== "anime") return false;
      if (filter === "komik" && item.type !== "komik") return false;
      if (
        filter === "saved-part" &&
        item.type !== "episode" &&
        item.type !== "chapter"
      ) {
        return false;
      }
      if (
        q &&
        !String(item.title || "")
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookmarks, filter, search]);

  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-5 lg:pt-6 pb-28 lg:pb-16 space-y-6 animate-fade-in">
      {/* Compact Header */}
      <header className="pb-4 border-b border-subtle dark:border-[#2B2126] space-y-1.5">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
            Library // {bookmarks.length} Tersimpan
          </span>

          {bookmarks.length > 0 && (
            <div className="flex items-center gap-1.5 shrink-0">
              {confirmClear ? (
                <>
                  <button
                    type="button"
                    onClick={clearAll}
                    className="px-3 py-1 rounded-full bg-accent text-accent-ink text-[11px] font-bold shadow-vogue-blush active:scale-95 transition-all"
                  >
                    Hapus Semua
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-3 py-1 rounded-full bg-surface dark:bg-[#1E171B] border border-subtle dark:border-[#32262C] text-[11px] font-bold text-muted hover:text-ink"
                  >
                    Batal
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="px-3 py-1 rounded-full bg-surface/90 dark:bg-[#1E171B] hover:bg-tint dark:hover:bg-[#292025] border border-subtle dark:border-[#32262C] text-[11px] font-bold text-muted hover:text-accent transition-colors"
                >
                  Bersihkan
                </button>
              )}
            </div>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
          Koleksi{" "}
          <span className="font-serif italic font-normal text-accent">
            Tersimpan
          </span>
        </h1>

        <p className="text-muted text-xs md:text-sm max-w-xl">
          Anime, komik, episode, dan chapter yang kamu tandai di perangkat ini.
        </p>
      </header>

      {/* Filter Pills + Search & View Switcher */}
      {bookmarks.length > 0 && (
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex overflow-x-auto no-scrollbar gap-1.5 pb-0.5">
            {FILTER_TABS.map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all flex items-center gap-1.5 active:scale-95 ${
                    active
                      ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                      : "bg-surface dark:bg-[#191317] border-subtle dark:border-[#2C2227] text-muted hover:text-ink hover:border-strong"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full leading-none ${
                      active
                        ? "bg-accent-ink/15 text-accent-ink"
                        : "bg-canvas dark:bg-[#241B20] text-muted"
                    }`}
                  >
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <svg
                className="w-3.5 h-3.5 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
                />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari di koleksi..."
                className="w-full h-9 pl-9 pr-8 rounded-full bg-surface dark:bg-[#191317] border border-subtle dark:border-[#2C2227] focus:border-accent/60 text-xs text-ink placeholder:text-muted outline-none transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Hapus pencarian"
                  className="w-5 h-5 rounded-full hover:bg-tint dark:hover:bg-[#292025] text-muted hover:text-ink flex items-center justify-center text-[10px] absolute right-2 top-1/2 -translate-y-1/2"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Grid / List Toggle */}
            <div className="inline-flex items-center p-0.5 rounded-full bg-surface dark:bg-[#191317] border border-subtle dark:border-[#2C2227] shrink-0">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Tampilan Grid"
                title="Tampilan Grid"
                className={`w-8 h-8 rounded-full flex items-center justify-center outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 transition-colors ${
                  viewMode === "grid"
                    ? "bg-canvas dark:bg-[#2B2127] text-accent shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.1}
                >
                  <rect x="3" y="3" width="7" height="7" rx="1.5" />
                  <rect x="14" y="3" width="7" height="7" rx="1.5" />
                  <rect x="3" y="14" width="7" height="7" rx="1.5" />
                  <rect x="14" y="14" width="7" height="7" rx="1.5" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                aria-label="Tampilan List"
                title="Tampilan List"
                className={`w-8 h-8 rounded-full flex items-center justify-center outline-none focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 transition-colors ${
                  viewMode === "list"
                    ? "bg-canvas dark:bg-[#2B2127] text-accent shadow-sm"
                    : "text-muted hover:text-ink"
                }`}
              >
                <svg
                  className="w-3.5 h-3.5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.1}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Content */}
      {!loaded ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-5 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2">
              <div className="aspect-[2/3] rounded-2xl bg-surface border border-subtle" />
              <div className="h-3 w-4/5 rounded bg-surface" />
            </div>
          ))}
        </div>
      ) : bookmarks.length === 0 ? (
        <div className="py-16 px-5 text-center rounded-3xl bg-surface/85 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] shadow-gfx-sm space-y-4">
          <div className="space-y-1.5">
            <p className="font-serif italic text-xl text-ink">
              Belum ada koleksi tersimpan
            </p>
            <p className="text-xs text-muted max-w-sm mx-auto leading-relaxed">
              Tekan tombol Simpan di halaman Anime, Komik, Episode, atau Chapter
              untuk menandainya di sini.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href="/ongoing"
              className="px-5 py-2.5 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush transition-all active:scale-95"
            >
              Jelajahi Anime
            </Link>
            <Link
              href="/komik/popular"
              className="px-5 py-2.5 rounded-full bg-canvas dark:bg-[#241B20] hover:bg-tint border border-strong/70 dark:border-[#32262C] text-ink text-xs font-bold transition-all"
            >
              Jelajahi Komik
            </Link>
          </div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="py-14 text-center rounded-3xl bg-surface/80 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] text-xs text-muted">
          Tidak ada item yang cocok dengan filter saat ini.
        </div>
      ) : viewMode === "list" ? (
        /* COMPACT LIST VIEW */
        <div
          key="view-list"
          className="grid grid-cols-1 md:grid-cols-2 gap-2.5 animate-fade-in"
        >
          {filtered.map((item, idx) => {
            const href =
              item.url ||
              (item.type === "komik"
                ? `/komik/${item.slug}`
                : item.type === "episode"
                  ? `/episode/${item.slug}`
                  : `/anime/${item.slug}`);
            const typeText = TYPE_LABELS[item.type] || item.type || "Item";

            return (
              <div
                key={item.slug || idx}
                className="group flex items-center gap-3 p-2.5 rounded-2xl bg-surface/90 dark:bg-[#191317] hover:bg-tint/45 dark:hover:bg-[#221A1F] border border-subtle dark:border-[#2C2227] transition-colors"
              >
                <Link
                  href={href}
                  prefetch={false}
                  className="relative w-12 h-16 rounded-xl overflow-hidden bg-canvas border border-subtle dark:border-[#32262C] shrink-0"
                >
                  <BookmarkCover src={item.image} title={item.title} compact />
                </Link>

                <Link
                  href={href}
                  prefetch={false}
                  className="min-w-0 flex-1 space-y-1"
                >
                  <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-wider">
                    <span className="text-accent">{typeText}</span>
                    {item.status && item.status !== "Tersimpan" && (
                      <>
                        <span className="text-muted/50">·</span>
                        <span className="text-muted truncate">
                          {item.status}
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-accent line-clamp-2 leading-snug transition-colors">
                    {item.title}
                  </h3>
                </Link>

                <button
                  type="button"
                  onClick={() => removeBookmark(item.slug)}
                  aria-label={`Hapus ${item.title}`}
                  title="Hapus dari koleksi"
                  className="w-8 h-8 rounded-full bg-canvas dark:bg-[#241B20] hover:bg-accent text-muted hover:text-accent-ink border border-subtle dark:border-[#32262C] flex items-center justify-center text-xs font-bold shrink-0 transition-all active:scale-90"
                >
                  ✕
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        /* CLEAN EDITORIAL POSTER GRID */
        <div
          key="view-grid"
          className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3.5 sm:gap-5 animate-fade-in"
        >
          {filtered.map((item, idx) => {
            const href =
              item.url ||
              (item.type === "komik"
                ? `/komik/${item.slug}`
                : item.type === "episode"
                  ? `/episode/${item.slug}`
                  : `/anime/${item.slug}`);
            const typeText = TYPE_LABELS[item.type] || item.type || "Item";

            return (
              <div
                key={item.slug || idx}
                className="group flex flex-col select-none"
              >
                <div className="relative aspect-[2/3] w-full rounded-2xl overflow-hidden bg-surface ring-1 ring-subtle dark:ring-[#2C2227] group-hover:ring-strong shadow-gfx-sm group-hover:shadow-gfx-md transition-all duration-300">
                  <Link
                    href={href}
                    prefetch={false}
                    className="block absolute inset-0"
                  >
                    <BookmarkCover src={item.image} title={item.title} />
                  </Link>

                  {/* Top-Left Type Pill */}
                  <span className="pointer-events-none absolute top-2 left-2 z-10 px-2 py-0.5 rounded-full bg-canvas/90 dark:bg-[#161013]/85 backdrop-blur-md border border-subtle dark:border-[#32262C] font-mono text-[9.5px] font-bold uppercase tracking-wider text-accent">
                    {typeText}
                  </span>

                  {/* Top-Right Delete Button */}
                  <button
                    type="button"
                    onClick={() => removeBookmark(item.slug)}
                    aria-label={`Hapus ${item.title}`}
                    title="Hapus dari koleksi"
                    className="absolute top-2 right-2 z-10 w-7 h-7 rounded-full bg-canvas/90 dark:bg-[#161013]/85 hover:bg-accent text-ink hover:text-accent-ink backdrop-blur-md border border-subtle dark:border-[#32262C] flex items-center justify-center text-[11px] font-bold shadow-sm transition-all active:scale-90"
                  >
                    ✕
                  </button>
                </div>

                {/* Title & Subtitle di bawah poster (anti-sesak di layar HP) */}
                <Link
                  href={href}
                  prefetch={false}
                  className="mt-2.5 px-0.5 space-y-0.5"
                >
                  {item.status && item.status !== "Tersimpan" && (
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted truncate">
                      {item.status}
                    </p>
                  )}
                  <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-accent line-clamp-2 leading-snug transition-colors">
                    {item.title}
                  </h3>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
