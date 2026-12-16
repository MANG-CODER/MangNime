"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";

const SEARCH_CACHE_TTL = 5 * 60 * 1000;

export default function SearchBar({ variant = "desktop" }) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [results, setResults] = useState([]);
  const [isLoading, setIsLoading] = useState(false);

  const router = useRouter();
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const searchCache = useRef(new Map());

  const isMobileModal = variant === "mobile";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isMobileModal) return;
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === "Escape") {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isMobileModal]);

  useEffect(() => {
    if (isMobileModal) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isMobileModal]);

  useEffect(() => {
    if (!isMobileModal || !isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus(), 70);

    const onEsc = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => {
      clearTimeout(t);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onEsc);
    };
  }, [isMobileModal, isOpen]);

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;

    const fetchSearchResults = async () => {
      const trimmed = query.trim();
      if (trimmed.length < 3) {
        setResults([]);
        setIsLoading(false);
        return;
      }

      const cacheKey = trimmed.toLowerCase();
      const cached = searchCache.current.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < SEARCH_CACHE_TTL) {
        setResults(cached.data);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      try {
        const [{ searchAllAnime }, { searchKomikServer }] = await Promise.all([
          import("@/services/animeAction.client"),
          import("@/services/searchAction.client"),
        ]);

        const [animeRes, komikRes] = await Promise.allSettled([
          searchAllAnime(trimmed),
          searchKomikServer(trimmed),
        ]);

        if (signal.aborted) return;

        const combined = [];
        if (animeRes.status === "fulfilled" && Array.isArray(animeRes.value)) {
          animeRes.value.slice(0, 6).forEach((item) => {
            combined.push({
              ...item,
              _type: "anime",
              slugHref:
                item.source === "alqanime"
                  ? `/anime/alqanime/detail/${item.slug}`
                  : `/anime/${item.animeId || item.id || item.slug}`,
            });
          });
        }

        if (komikRes.status === "fulfilled" && komikRes.value) {
          const kData = komikRes.value?.data || [];
          if (Array.isArray(kData)) {
            kData.slice(0, 5).forEach((item) => {
              combined.push({ ...item, _type: "komik" });
            });
          }
        }

        if (combined.length > 0) {
          searchCache.current.set(cacheKey, {
            data: combined,
            timestamp: Date.now(),
          });
        }

        setResults(combined);
      } catch {
        if (!signal.aborted) setResults([]);
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    };

    const timer = setTimeout(fetchSearchResults, 400);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleSearchSubmit = useCallback(
    (e) => {
      e.preventDefault();
      if (!query.trim()) return;
      setIsOpen(false);
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    },
    [query, router],
  );

  const clearAndClose = () => {
    setQuery("");
    setIsOpen(false);
  };

  const renderResultsList = () => {
    if (query.trim().length < 3) {
      return (
        <div className="px-4 py-8 text-center space-y-1">
          <p className="font-serif italic text-base text-ink">
            Cari judul favoritmu
          </p>
          <p className="text-xs text-muted">
            Ketik minimal 3 huruf untuk mencari anime atau komik.
          </p>
        </div>
      );
    }

    if (isLoading && results.length === 0) {
      return (
        <div className="p-3 space-y-2.5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 p-2 animate-pulse">
              <div className="w-10 h-14 rounded-lg bg-canvas shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-3/4 rounded bg-canvas" />
                <div className="h-2.5 w-1/3 rounded bg-canvas" />
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (results.length === 0) {
      return (
        <div className="px-4 py-8 text-center space-y-1">
          <p className="font-serif italic text-lg text-ink">Tidak ditemukan</p>
          <p className="text-xs text-muted">
            Nihil untuk{" "}
            <span className="font-semibold text-ink">
              &ldquo;{query}&rdquo;
            </span>
          </p>
        </div>
      );
    }

    return (
      <>
        <div className="divide-y divide-subtle/70">
          {results.map((item, idx) => {
            const isAnime = item._type === "anime";
            const href = isAnime ? item.slugHref : `/komik/${item.slug}`;
            const title = item.title || "Tanpa Judul";
            const image =
              item.cover ||
              item.poster ||
              item.image ||
              item.thumb ||
              item.thumbnail ||
              "https://placehold.co/100x140/F8E8EA/7A646D?text=No+Img";
            const subText = isAnime
              ? item.type || item.status || "Anime"
              : item.type || item.format || "Komik";

            return (
              <Link
                href={href}
                key={`${item._type}-${idx}`}
                onClick={clearAndClose}
                style={{ animationDelay: `${Math.min(idx, 6) * 32}ms` }}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-canvas/85 transition-colors group opacity-0 animate-fade-in"
              >
                <div className="w-10 h-[54px] relative rounded-lg bg-canvas border border-subtle shrink-0 overflow-hidden">
                  <Image
                    src={image}
                    alt={title}
                    fill
                    sizes="44px"
                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-ink line-clamp-1 group-hover:text-accent transition-colors">
                    {title}
                  </h4>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-[10px] font-bold uppercase text-accent">
                      {isAnime ? "Anime" : "Komik"}
                    </span>
                    <span className="text-strong">·</span>
                    <span className="text-[11px] text-muted truncate">
                      {subText}
                    </span>
                  </div>
                </div>
                <span className="text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all text-xs shrink-0">
                  &rarr;
                </span>
              </Link>
            );
          })}
        </div>

        <div className="p-2.5 border-t border-subtle bg-canvas/60">
          <button
            type="button"
            onClick={handleSearchSubmit}
            className="w-full py-2.5 px-4 rounded-full bg-accent text-accent-ink hover:opacity-90 text-xs font-bold transition-opacity active:scale-[0.98]"
          >
            Lihat Semua Hasil &rarr;
          </button>
        </div>
      </>
    );
  };

  if (isMobileModal) {
    const mobileModalNode =
      mounted &&
      createPortal(
        <div
          aria-hidden={!isOpen}
          className={`lg:hidden fixed inset-0 z-[100] flex items-start justify-center px-3 pt-[calc(env(safe-area-inset-top,0px)+4.25rem)] pb-4 transition-all duration-250 ${
            isOpen
              ? "bg-ink/25 dark:bg-black/65 backdrop-blur-[5px] opacity-100 pointer-events-auto"
              : "bg-transparent opacity-0 pointer-events-none"
          }`}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian"
            className={`w-full max-w-lg bg-surface/95 backdrop-blur-xl border border-strong/70 rounded-3xl shadow-gfx-md overflow-hidden flex flex-col max-h-[calc(100dvh-env(safe-area-inset-top,0px)-6.5rem)] origin-top transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isOpen
                ? "opacity-100 translate-y-0 scale-100"
                : "opacity-0 -translate-y-2 scale-[0.96]"
            }`}
          >
            <form
              onSubmit={handleSearchSubmit}
              className="flex items-center gap-2.5 px-4 py-3 border-b border-subtle"
            >
              <svg
                className="w-4 h-4 text-accent shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>

              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari anime, manga, manhwa..."
                className="flex-1 min-w-0 bg-transparent text-sm text-ink placeholder:text-muted outline-none"
              />

              {isLoading ? (
                <span className="w-4 h-4 border-2 border-accent border-t-transparent rounded-full animate-spin shrink-0" />
              ) : (
                query.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Bersihkan teks"
                    className="w-7 h-7 rounded-full hover:bg-canvas text-muted hover:text-ink flex items-center justify-center text-xs shrink-0"
                  >
                    ✕
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="text-xs font-bold text-muted hover:text-ink px-2 py-1 shrink-0"
              >
                Batal
              </button>
            </form>

            <div className="overflow-y-auto custom-scrollbar flex-1 min-h-0">
              {renderResultsList()}
            </div>
          </div>
        </div>,
        document.body,
      );

    return (
      <>
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Cari anime atau komik"
          className="w-9 h-9 rounded-full hover:bg-tint/80 active:scale-90 flex items-center justify-center text-ink/80 hover:text-ink transition-all shrink-0"
        >
          <svg
            className="w-[18px] h-[18px]"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </button>
        {mobileModalNode}
      </>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-48 lg:w-56 xl:w-64 focus-within:w-64 xl:focus-within:w-72 transition-[width] duration-300 z-50"
    >
      <form onSubmit={handleSearchSubmit} className="relative group">
        <input
          ref={inputRef}
          type="text"
          placeholder="Cari judul..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setIsOpen(true)}
          className="w-full h-9 bg-surface/90 border border-subtle text-ink placeholder:text-muted text-xs rounded-full pl-9 pr-12 outline-none focus:bg-surface focus:border-strong transition-all"
        />
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted group-focus-within:text-accent transition-colors pointer-events-none"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth={2.2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>

        {isLoading ? (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        ) : query.length > 0 ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full hover:bg-tint text-muted hover:text-ink text-[11px] flex items-center justify-center"
          >
            ✕
          </button>
        ) : (
          <kbd className="hidden xl:inline-flex absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-muted/80 pointer-events-none">
            ⌘K
          </kbd>
        )}
      </form>

      {isOpen && query.trim().length >= 3 && (
        <div className="absolute top-full right-0 mt-2.5 w-[380px] max-w-[calc(100vw-2rem)] bg-surface/95 backdrop-blur-xl border border-strong/70 rounded-2xl shadow-gfx-md overflow-hidden animate-fade-in flex flex-col max-h-[440px]">
          <div className="overflow-y-auto custom-scrollbar flex-1 min-h-0">
            {renderResultsList()}
          </div>
        </div>
      )}
    </div>
  );
}
