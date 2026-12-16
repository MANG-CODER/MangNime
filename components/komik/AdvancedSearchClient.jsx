"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import KomikCard from "@/components/komik/KomikCard";
import Pagination from "@/components/ui/Pagination";
import GridSkeleton from "@/components/ui/GridSkeleton";
import FetchError from "@/components/ui/FetchError";
import { KomikClient } from "@/services/komikApi.client";
import { useProvider } from "@/hooks/useProvider";

const FORMAT_OPTIONS = [
  { value: "", label: "Semua Format", hint: "Manga, Manhwa & Manhua" },
  { value: "manga", label: "Manga", hint: "Komik Jepang" },
  { value: "manhwa", label: "Manhwa", hint: "Webtoon Korea" },
  { value: "manhua", label: "Manhua", hint: "Komik China" },
];

const STATUS_OPTIONS = [
  { value: "", label: "Semua Status" },
  { value: "ongoing", label: "Ongoing" },
  { value: "completed", label: "Tamat" },
];

const SORT_OPTIONS = [
  { value: "latest", label: "Update Terbaru" },
  { value: "popular", label: "Paling Populer" },
  { value: "rating", label: "Rating Tertinggi" },
  { value: "title", label: "Judul A–Z" },
];

function FilterDropdown({
  label,
  value,
  options,
  onChange,
  isOpen,
  onToggle,
  onClose,
}) {
  const containerRef = useRef(null);
  const selected = options.find((opt) => opt.value === value) || options[0];

  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        onClose();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  const hasCustomValue = value !== "" && value !== "latest";

  return (
    <div
      ref={containerRef}
      className={`relative space-y-1.5 ${isOpen ? "z-30" : "z-10"}`}
    >
      <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted pl-2 block">
        {label}
      </span>

      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={`w-full h-[42px] px-4 rounded-full border text-xs sm:text-sm font-bold flex items-center justify-between gap-2 transition-all active:scale-[0.99] ${
          isOpen
            ? "bg-surface dark:bg-[#241B20] border-accent/60 text-ink shadow-gfx-sm"
            : hasCustomValue
              ? "bg-accent/10 dark:bg-accent/15 border-accent/40 text-accent"
              : "bg-canvas dark:bg-[#241B20] border-subtle dark:border-[#32262C] text-ink hover:border-strong dark:hover:border-[#46363F]"
        }`}
      >
        <span className="truncate">{selected?.label}</span>
        <svg
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOpen ? "rotate-180 text-accent" : "rotate-0 text-muted"
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2.4}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      <div
        role="listbox"
        aria-label={label}
        className={`absolute left-0 right-0 top-full mt-2 origin-top rounded-2xl p-1.5 bg-[#FDFAFA]/95 dark:bg-[#191317]/95 backdrop-blur-2xl border border-[#E5D4D8] dark:border-[#32262C] shadow-[0_18px_40px_-12px_rgba(102,58,72,0.22)] dark:shadow-[0_22px_50px_-10px_rgba(0,0,0,0.85)] transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen
            ? "opacity-100 translate-y-0 scale-100 pointer-events-auto"
            : "opacity-0 -translate-y-1.5 scale-[0.97] pointer-events-none"
        }`}
      >
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value || "__all__"}
              type="button"
              role="option"
              aria-selected={active}
              onClick={() => {
                onChange(opt.value);
                onClose();
              }}
              className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition-colors ${
                active
                  ? "bg-accent/15 text-accent"
                  : "text-ink/90 hover:bg-[#F5E9EC] dark:hover:bg-[#261D22]"
              }`}
            >
              <div className="min-w-0">
                <span className="text-xs font-bold block truncate">
                  {opt.label}
                </span>
                {opt.hint && (
                  <span className="text-[10px] text-muted block truncate">
                    {opt.hint}
                  </span>
                )}
              </div>

              {active && (
                <svg
                  className="w-3.5 h-3.5 text-accent shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.6}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function AdvancedSearchClient() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const activeQuery = (searchParams.get("q") || "").trim();
  const activeFormat = (searchParams.get("format") || "").toLowerCase();
  const activeStatus = (searchParams.get("status") || "").toLowerCase();
  const activeSort = searchParams.get("sort") || "latest";
  const activeGenre = searchParams.get("genre") || "";
  const activePage = Math.max(
    1,
    parseInt(searchParams.get("page") || "1", 10) || 1,
  );

  const [query, setQuery] = useState(activeQuery);
  const [format, setFormat] = useState(activeFormat);
  const [status, setStatus] = useState(activeStatus);
  const [sort, setSort] = useState(activeSort);
  const [selectedGenres, setSelectedGenres] = useState(() =>
    activeGenre ? activeGenre.split(",").filter(Boolean) : [],
  );
  const [showGenres, setShowGenres] = useState(Boolean(activeGenre));
  const [genreQuery, setGenreQuery] = useState("");
  const [openDropdown, setOpenDropdown] = useState(null);

  useEffect(() => {
    setQuery(activeQuery);
    setFormat(activeFormat);
    setStatus(activeStatus);
    setSort(activeSort);
    setSelectedGenres(
      activeGenre ? activeGenre.split(",").filter(Boolean) : [],
    );
  }, [activeQuery, activeFormat, activeStatus, activeSort, activeGenre]);

  const genresReq = useProvider(
    () => KomikClient.getGenres().catch(() => []),
    [],
  );
  const genreList = useMemo(
    () => (Array.isArray(genresReq.data) ? genresReq.data : []),
    [genresReq.data],
  );

  const filteredGenreList = useMemo(() => {
    const q = genreQuery.trim().toLowerCase();
    if (!q) return genreList;
    return genreList.filter((g) =>
      String(g.name || g.title || "")
        .toLowerCase()
        .includes(q),
    );
  }, [genreList, genreQuery]);

  const resultsReq = useProvider(async () => {
    let res;

    if (activeQuery) {
      res = await KomikClient.search(activeQuery, activePage, 24);
    } else if (
      activeSort === "popular" &&
      !activeFormat &&
      !activeStatus &&
      !activeGenre &&
      activePage === 1
    ) {
      res = await KomikClient.getPopular({ filter: "all_time", limit: 24 });
    } else {
      // Pakai method asli di KomikClient (komikApi.shared.js)
      res = await KomikClient.getAdvancedSearch(
        activeFormat,
        activePage,
        activeStatus,
        activeGenre,
      );
    }

    let items = Array.isArray(res) ? [...res] : [...(res?.data || [])];

    // Saat pakai keyword search, saring format & status di sisi klien
    if (activeQuery) {
      if (activeFormat) {
        items = items.filter(
          (it) => String(it.type || "").toLowerCase() === activeFormat,
        );
      }
      if (activeStatus) {
        items = items.filter(
          (it) => String(it.status || "").toLowerCase() === activeStatus,
        );
      }
    }

    // Urutkan hasil di sisi klien untuk rating & abjad
    if (activeSort === "rating") {
      items.sort(
        (a, b) => (parseFloat(b.score) || 0) - (parseFloat(a.score) || 0),
      );
    } else if (activeSort === "title") {
      items.sort((a, b) =>
        String(a.title || "").localeCompare(String(b.title || ""), "id"),
      );
    }

    return {
      data: items,
      pagination: res?.pagination || null,
    };
  }, [
    activeQuery,
    activeFormat,
    activeStatus,
    activeSort,
    activeGenre,
    activePage,
  ]);

  const komikList = resultsReq.data?.data || [];
  const pagination = resultsReq.data?.pagination || null;

  const toggleGenre = (slug) => {
    setSelectedGenres((prev) =>
      prev.includes(slug) ? prev.filter((g) => g !== slug) : [...prev, slug],
    );
  };

  const applyFilters = (e) => {
    if (e) e.preventDefault();
    setOpenDropdown(null);

    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (format) params.set("format", format);
    if (status) params.set("status", status);
    if (sort && sort !== "latest") params.set("sort", sort);
    if (selectedGenres.length > 0) {
      params.set("genre", selectedGenres.join(","));
    }

    const qs = params.toString();
    router.push(qs ? `/komik/advanced-search?${qs}` : "/komik/advanced-search");
  };

  const resetFilters = () => {
    setQuery("");
    setFormat("");
    setStatus("");
    setSort("latest");
    setSelectedGenres([]);
    setGenreQuery("");
    setOpenDropdown(null);
    router.push("/komik/advanced-search");
  };

  const activeFilterCount =
    (activeQuery ? 1 : 0) +
    (activeFormat ? 1 : 0) +
    (activeStatus ? 1 : 0) +
    (activeSort && activeSort !== "latest" ? 1 : 0) +
    (activeGenre ? activeGenre.split(",").filter(Boolean).length : 0);

  const paginationQuery = {
    q: activeQuery,
    format: activeFormat,
    status: activeStatus,
    sort: activeSort !== "latest" ? activeSort : "",
    genre: activeGenre,
  };

  const genreNameMap = useMemo(() => {
    const map = {};
    for (const g of genreList) {
      const slug = g.slug || g.genreId;
      if (slug) map[slug] = g.name || g.title || slug;
    }
    return map;
  }, [genreList]);

  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-28 lg:pb-16 space-y-8 animate-fade-in">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-subtle dark:border-[#2B2126]">
        <div className="space-y-1.5">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent block">
            Comic Discovery // Advanced Filter
          </span>
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
            Filter{" "}
            <span className="font-serif italic font-normal text-accent">
              Komik
            </span>
          </h1>
          <p className="text-muted text-xs md:text-sm max-w-xl">
            Saring koleksi manga, manhwa, dan manhua sesuai format, status, dan
            genre pilihanmu.
          </p>
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetFilters}
            className="self-start sm:self-auto px-4 py-2 rounded-full bg-surface dark:bg-[#1E171B] hover:bg-tint dark:hover:bg-[#292025] border border-strong/70 dark:border-[#362930] text-xs font-bold text-accent transition-all active:scale-95 shrink-0"
          >
            Reset Filter ({activeFilterCount})
          </button>
        )}
      </header>

      {/* Filter Panel */}
      <form
        onSubmit={applyFilters}
        className="relative z-20 bg-surface/95 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] rounded-3xl p-4 sm:p-6 shadow-gfx-sm space-y-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5">
          {/* Keyword */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-1.5">
            <label
              htmlFor="komik-filter-q"
              className="font-mono text-[10px] font-bold uppercase tracking-wider text-muted pl-2 block"
            >
              Kata Kunci
            </label>
            <div className="relative">
              <svg
                className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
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
                id="komik-filter-q"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari judul komik..."
                className="w-full h-[42px] pl-10 pr-9 rounded-full bg-canvas dark:bg-[#241B20] border border-subtle dark:border-[#32262C] focus:border-accent/60 text-xs sm:text-sm text-ink placeholder:text-muted outline-none transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Hapus kata kunci"
                  className="w-6 h-6 rounded-full hover:bg-tint dark:hover:bg-[#32262C] text-muted hover:text-ink flex items-center justify-center text-[11px] absolute right-2 top-1/2 -translate-y-1/2"
                >
                  ✕
                </button>
              )}
            </div>
          </div>

          {/* Format Dropdown */}
          <div className="lg:col-span-2">
            <FilterDropdown
              label="Format"
              value={format}
              options={FORMAT_OPTIONS}
              onChange={setFormat}
              isOpen={openDropdown === "format"}
              onToggle={() =>
                setOpenDropdown((v) => (v === "format" ? null : "format"))
              }
              onClose={() => setOpenDropdown(null)}
            />
          </div>

          {/* Status Dropdown */}
          <div className="lg:col-span-2">
            <FilterDropdown
              label="Status"
              value={status}
              options={STATUS_OPTIONS}
              onChange={setStatus}
              isOpen={openDropdown === "status"}
              onToggle={() =>
                setOpenDropdown((v) => (v === "status" ? null : "status"))
              }
              onClose={() => setOpenDropdown(null)}
            />
          </div>

          {/* Sort Dropdown */}
          <div className="sm:col-span-2 lg:col-span-3">
            <FilterDropdown
              label="Urutkan"
              value={sort}
              options={SORT_OPTIONS}
              onChange={setSort}
              isOpen={openDropdown === "sort"}
              onToggle={() =>
                setOpenDropdown((v) => (v === "sort" ? null : "sort"))
              }
              onClose={() => setOpenDropdown(null)}
            />
          </div>
        </div>

        {/* Selected Genre Chips Preview */}
        {!showGenres && selectedGenres.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {selectedGenres.map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => toggleGenre(slug)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-accent/15 border border-accent/35 text-accent text-[11px] font-bold hover:bg-accent hover:text-accent-ink transition-colors"
              >
                <span>{genreNameMap[slug] || slug}</span>
                <span className="text-[10px] opacity-80">✕</span>
              </button>
            ))}
          </div>
        )}

        {/* Genre Accordion & Action Buttons */}
        <div className="pt-3 border-t border-subtle dark:border-[#2B2126] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => setShowGenres((v) => !v)}
              aria-expanded={showGenres}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-canvas dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#30242B] border border-subtle dark:border-[#32262C] text-xs font-bold text-ink hover:text-accent transition-colors"
            >
              <span>
                Pilih Genre
                {selectedGenres.length > 0 && (
                  <span className="text-accent ml-1">
                    ({selectedGenres.length})
                  </span>
                )}
              </span>
              <svg
                className={`w-3.5 h-3.5 transition-transform duration-200 ${
                  showGenres ? "rotate-180 text-accent" : "rotate-0 text-muted"
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19 9l-7 7-7-7"
                />
              </svg>
            </button>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 rounded-full bg-canvas dark:bg-[#241B20] hover:bg-tint dark:hover:bg-[#30242B] border border-subtle dark:border-[#32262C] text-xs font-bold text-muted hover:text-ink transition-colors"
              >
                Reset
              </button>
              <button
                type="submit"
                className="px-6 py-2 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
              >
                Terapkan Filter
              </button>
            </div>
          </div>

          <div
            className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              showGenres
                ? "grid-rows-[1fr] opacity-100"
                : "grid-rows-[0fr] opacity-0 pointer-events-none"
            }`}
          >
            <div className="overflow-hidden">
              {genreList.length > 0 && (
                <div className="pt-2 space-y-3">
                  <input
                    type="text"
                    value={genreQuery}
                    onChange={(e) => setGenreQuery(e.target.value)}
                    placeholder="Filter daftar genre (mis. action, romance)..."
                    className="w-full sm:w-72 px-3.5 py-2 rounded-full bg-canvas dark:bg-[#241B20] border border-subtle dark:border-[#32262C] focus:border-accent/60 text-xs text-ink placeholder:text-muted outline-none transition-colors"
                  />

                  <div className="flex flex-wrap gap-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                    {filteredGenreList.map((g, idx) => {
                      const gSlug = g.slug || g.genreId;
                      const active = selectedGenres.includes(gSlug);
                      return (
                        <button
                          key={gSlug || idx}
                          type="button"
                          onClick={() => toggleGenre(gSlug)}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all active:scale-95 ${
                            active
                              ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                              : "bg-canvas dark:bg-[#241B20] border-subtle dark:border-[#32262C] text-muted hover:text-ink hover:border-strong dark:hover:border-[#46363F]"
                          }`}
                        >
                          {g.name || g.title}
                        </button>
                      );
                    })}
                    {filteredGenreList.length === 0 && (
                      <p className="text-xs text-muted py-2">
                        Genre &ldquo;{genreQuery}&rdquo; tidak ditemukan.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </form>

      {/* Results Grid */}
      {resultsReq.loading ? (
        <GridSkeleton count={10} />
      ) : resultsReq.error ? (
        <FetchError error={resultsReq.error} onRetry={resultsReq.retry} />
      ) : komikList.length === 0 ? (
        <div className="py-16 px-5 text-center rounded-3xl bg-surface/85 border border-subtle shadow-gfx-sm space-y-2">
          <p className="font-serif italic text-xl text-ink">
            Tidak ada komik yang cocok
          </p>
          <p className="text-xs text-muted">
            Coba longgarkan pilihan format, status, atau kombinasi genrenya.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5">
            {komikList.map((komik, idx) => (
              <KomikCard
                key={`${komik.mangaId || komik.slug}-${idx}`}
                komik={komik}
              />
            ))}
          </div>

          <Pagination
            pagination={pagination}
            basePath="/komik/advanced-search"
            queryParams={paginationQuery}
          />
        </>
      )}
    </div>
  );
}
