"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import { DetailBackLink } from "@/components/ui/BackButton";
import CommentSection from "@/components/ui/CommentSection";
import ChapterHistoryTracker from "@/components/komik/ChapterHistoryTracker";
import ReaderStickyBar from "@/components/komik/ReaderStickyBar";
import FetchError from "@/components/ui/FetchError";
import { KomikClient } from "@/services/komikApi.client";
import { useProvider } from "@/hooks/useProvider";

const SHEET_WINDOW_HALF = 30;
const SHEET_STEP = 60;

function prettifySlug(s = "") {
  return String(s)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (l) => l.toUpperCase());
}

function ReaderSkeleton() {
  return (
    <div className="min-h-screen pb-24">
      <div className="container mx-auto max-w-2xl px-0 sm:px-4 pt-4">
        <div className="w-full aspect-[2/3] bg-surface animate-pulse sm:rounded-2xl border border-subtle" />
      </div>
    </div>
  );
}

export default function ChapterReaderClient({ slug, chapterSlug }) {
  const {
    data: chapterData,
    error,
    loading,
    retry,
  } = useProvider(
    () => KomikClient.getChapter(slug, chapterSlug),
    [slug, chapterSlug],
  );
  const meta = useProvider(
    () => KomikClient.getDetail(slug).catch(() => null),
    [slug],
  );
  const komikData = meta.data;
  const metaReady = !meta.loading;

  const [mounted, setMounted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [readWidth, setReadWidth] = useState("normal");
  const [hudHidden, setHudHidden] = useState(false);

  // State Shared-Element FLIP Morph untuk Chapter Switcher
  // "closed" -> "entering" -> "open" -> "closing" -> "closed"
  const [sheetPhase, setSheetPhase] = useState("closed");
  const [chapterSearch, setChapterSearch] = useState("");
  const [windowRange, setWindowRange] = useState({ start: 0, end: 60 });

  const canvasRef = useRef(null);
  const sheetCardRef = useRef(null);
  const originElRef = useRef(null);
  const originRectRef = useRef(null);
  const closeTimerRef = useRef(null);
  const activeChapterItemRef = useRef(null);

  useEffect(() => {
    setMounted(true);
    return () => {
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const allChapters = useMemo(
    () => komikData?.chapters || [],
    [komikData?.chapters],
  );

  // Reset saat berpindah chapter
  useEffect(() => {
    setSheetPhase("closed");
    setChapterSearch("");
  }, [chapterSlug]);

  useEffect(() => {
    if (!chapterData || !metaReady) return;
    const komikTitle = komikData?.title || prettifySlug(slug);
    document.title = `${komikTitle} ${chapterData.chapterTitle || ""} Bahasa Indonesia | MangNime`;
  }, [chapterData, metaReady, komikData, slug]);

  // Progress bar membaca
  useEffect(() => {
    const updateProgress = () => {
      const el = canvasRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const totalScrollable = rect.height - window.innerHeight;
      if (totalScrollable <= 0) {
        setProgress(100);
        return;
      }
      const scrolled = Math.min(Math.max(-rect.top, 0), totalScrollable);
      setProgress(Math.round((scrolled / totalScrollable) * 100));
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [chapterData]);

  // Hitung delta FLIP dari tombol pemicu ke posisi akhir modal
  const computeFlipTransform = useCallback((cardEl) => {
    const cardRect = cardEl.getBoundingClientRect();
    let btnRect = null;
    if (originElRef.current && document.body.contains(originElRef.current)) {
      const fresh = originElRef.current.getBoundingClientRect();
      if (fresh.width > 0 && fresh.height > 0) btnRect = fresh;
    }
    if (!btnRect) btnRect = originRectRef.current;

    if (!btnRect || cardRect.width === 0 || cardRect.height === 0) {
      return "translate3d(0, 28px, 0) scale(0.92)";
    }

    const dx =
      btnRect.left + btnRect.width / 2 - (cardRect.left + cardRect.width / 2);
    const dy =
      btnRect.top + btnRect.height / 2 - (cardRect.top + cardRect.height / 2);
    const sx = Math.max(0.18, Math.min(0.95, btnRect.width / cardRect.width));
    const sy = Math.max(0.08, Math.min(0.95, btnRect.height / cardRect.height));

    return `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`;
  }, []);

  const closeChapterSheet = useCallback(() => {
    if (sheetPhase === "closed" || sheetPhase === "closing") return;
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);

    setSheetPhase("closing");
    const card = sheetCardRef.current;
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (card && !reduced) {
      const targetTransform = computeFlipTransform(card);
      card.style.transition =
        "transform 260ms cubic-bezier(0.4, 0, 0.2, 1), border-radius 260ms cubic-bezier(0.4, 0, 0.2, 1), opacity 210ms ease-in, filter 220ms ease-in";
      card.style.transform = targetTransform;
      card.style.borderRadius = "999px";
      card.style.opacity = "0";
      card.style.filter = "blur(4px)";
    }

    closeTimerRef.current = setTimeout(
      () => {
        setSheetPhase("closed");
      },
      reduced ? 10 : 270,
    );
  }, [sheetPhase, computeFlipTransform]);

  const openChapterSheet = useCallback(
    (triggerEl) => {
      if (sheetPhase === "open" || sheetPhase === "entering") {
        closeChapterSheet();
        return;
      }
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);

      originElRef.current = triggerEl || null;
      originRectRef.current = triggerEl
        ? triggerEl.getBoundingClientRect()
        : null;

      // Center window 60 chapter di sekitar chapter yang sedang dibaca (anti-lag 950+ chapter)
      const activeIdx = allChapters.findIndex((c) => c.slug === chapterSlug);
      if (activeIdx !== -1) {
        const start = Math.max(0, activeIdx - SHEET_WINDOW_HALF);
        const end = Math.min(allChapters.length, activeIdx + SHEET_WINDOW_HALF);
        setWindowRange({ start, end });
      } else {
        setWindowRange({
          start: 0,
          end: Math.min(allChapters.length, SHEET_STEP),
        });
      }

      setSheetPhase("entering");
    },
    [sheetPhase, closeChapterSheet, allChapters, chapterSlug],
  );

  // FLIP Morph Enter (berjalan sebelum paint pertama agar tidak ada kedip)
  useLayoutEffect(() => {
    if (sheetPhase !== "entering") return;
    const card = sheetCardRef.current;
    if (!card) return;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduced) {
      setSheetPhase("open");
      return;
    }

    const fromTransform = computeFlipTransform(card);
    card.style.transition = "none";
    card.style.transform = fromTransform;
    card.style.borderRadius = "999px";
    card.style.opacity = "0.25";
    card.style.filter = "blur(4px)";

    // Paksa reflow agar browser mengunci frame awal di posisi tombol
    void card.getBoundingClientRect();

    const raf = requestAnimationFrame(() => {
      card.style.transition =
        "transform 420ms cubic-bezier(0.22, 1, 0.36, 1), border-radius 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease-out, filter 280ms ease-out";
      card.style.transform = "translate3d(0, 0, 0) scale(1, 1)";
      card.style.borderRadius = "24px";
      card.style.opacity = "1";
      card.style.filter = "blur(0px)";
      setSheetPhase("open");
    });

    return () => cancelAnimationFrame(raf);
  }, [sheetPhase, computeFlipTransform]);

  // Lock scroll + Escape + auto-scroll ke chapter aktif setelah morph selesai
  useEffect(() => {
    if (sheetPhase === "closed") return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onEsc = (e) => {
      if (e.key === "Escape") closeChapterSheet();
    };
    window.addEventListener("keydown", onEsc);

    let scrollTimer = null;
    if (sheetPhase === "open") {
      scrollTimer = setTimeout(() => {
        activeChapterItemRef.current?.scrollIntoView({
          block: "center",
          behavior: "smooth",
        });
      }, 140);
    }

    return () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onEsc);
    };
  }, [sheetPhase, closeChapterSheet]);

  const displayedChapters = useMemo(() => {
    const q = chapterSearch.trim().toLowerCase();
    if (q) {
      return allChapters
        .filter((ch) =>
          String(ch.chapterNumber ?? ch.title)
            .toLowerCase()
            .includes(q),
        )
        .slice(0, 80);
    }
    return allChapters.slice(windowRange.start, windowRange.end);
  }, [allChapters, chapterSearch, windowRange]);

  if (loading) return <ReaderSkeleton />;
  if (error && error.status !== 404) {
    return (
      <div className="container mx-auto max-w-2xl px-4 pt-8">
        <FetchError error={error} onRetry={retry} />
      </div>
    );
  }

  if (!chapterData) {
    return (
      <div className="min-h-[65vh] flex flex-col items-center justify-center text-center px-4 space-y-3">
        <h1 className="text-2xl md:text-3xl font-extrabold text-accent">
          Chapter Tidak Ditemukan
        </h1>
        <p className="text-muted text-xs max-w-sm">
          Lembaran komik ini mungkin belum rilis atau terjadi kesalahan.
          <span className="font-mono text-[10px] text-muted/70 mt-1 block">
            ID: {chapterSlug}
          </span>
        </p>
        <DetailBackLink
          href={`/komik/${slug}`}
          className="bg-accent px-6 py-2.5 rounded-full font-bold text-xs text-accent-ink shadow-vogue-blush"
        >
          Kembali ke Detail Komik
        </DetailBackLink>
      </div>
    );
  }

  const images = chapterData.images || [];
  const komikTitle = komikData?.title || prettifySlug(slug);
  const chapterLabel = chapterData.chapterTitle || prettifySlug(chapterSlug);
  const komikCover = komikData?.image || images[0] || "";

  const prevChapterUrl = chapterData.prevChapterSlug
    ? `/komik/${slug}/${chapterData.prevChapterSlug}`
    : null;
  const nextChapterUrl = chapterData.nextChapterSlug
    ? `/komik/${slug}/${chapterData.nextChapterSlug}`
    : null;

  const isSheetOpen = sheetPhase === "open";
  const isSheetMounted = sheetPhase !== "closed";

  const chapterModalPortal =
    mounted &&
    isSheetMounted &&
    createPortal(
      <div
        onClick={closeChapterSheet}
        className={`fixed inset-0 z-[100] flex items-center justify-center p-4 transition-[background-color,backdrop-filter] duration-300 ${
          isSheetOpen
            ? "bg-ink/35 dark:bg-black/75 backdrop-blur-[5px]"
            : "bg-transparent backdrop-blur-0 pointer-events-none"
        }`}
      >
        <div
          ref={sheetCardRef}
          onClick={(e) => e.stopPropagation()}
          role="dialog"
          aria-modal="true"
          aria-label="Pilih Chapter"
          className="w-full max-w-md bg-surface border border-strong/70 rounded-3xl shadow-gfx-md overflow-hidden flex flex-col max-h-[76dvh] will-change-transform"
        >
          {/* Header (Stagger 1) */}
          <div
            style={{ transitionDelay: isSheetOpen ? "70ms" : "0ms" }}
            className={`px-4 py-3.5 border-b border-subtle flex items-center justify-between gap-2 transition-all duration-300 ${
              isSheetOpen
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-2"
            }`}
          >
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-accent">
                Pilih Chapter · {allChapters.length} Total
              </p>
              <p className="text-xs sm:text-sm font-extrabold text-ink truncate">
                {komikTitle}
              </p>
            </div>
            <button
              type="button"
              onClick={closeChapterSheet}
              aria-label="Tutup daftar chapter"
              className="w-8 h-8 rounded-full bg-canvas hover:bg-tint border border-subtle text-muted hover:text-ink flex items-center justify-center text-xs shrink-0 transition-transform active:scale-90"
            >
              ✕
            </button>
          </div>

          {/* Search Input (Stagger 2) */}
          <div
            style={{ transitionDelay: isSheetOpen ? "115ms" : "0ms" }}
            className={`px-4 py-2.5 border-b border-subtle bg-canvas/60 transition-all duration-300 ${
              isSheetOpen
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-2"
            }`}
          >
            <input
              type="text"
              value={chapterSearch}
              onChange={(e) => setChapterSearch(e.target.value)}
              placeholder="Cari nomor chapter (mis. 120)..."
              className="w-full px-3.5 py-2 rounded-full bg-surface border border-subtle text-xs text-ink placeholder:text-muted outline-none focus:border-strong"
            />
          </div>

          {/* Windowed Chapter List (Stagger 3 — ringan 60fps meski 950+ chapter) */}
          <div
            style={{ transitionDelay: isSheetOpen ? "155ms" : "0ms" }}
            className={`flex-1 overflow-y-auto custom-scrollbar p-3 space-y-1.5 transition-all duration-300 ${
              isSheetOpen
                ? "opacity-100 translate-y-0"
                : "opacity-0 translate-y-3"
            }`}
          >
            {!chapterSearch.trim() && windowRange.start > 0 && (
              <button
                type="button"
                onClick={() =>
                  setWindowRange((r) => ({
                    ...r,
                    start: Math.max(0, r.start - SHEET_STEP),
                  }))
                }
                className="w-full py-2 rounded-2xl bg-canvas hover:bg-tint border border-strong/50 font-mono text-[11px] font-bold text-accent transition-colors"
              >
                ↑ Muat chapter lebih baru ({windowRange.start} tersembunyi)
              </button>
            )}

            {displayedChapters.length > 0 ? (
              displayedChapters.map((ch) => {
                const active = ch.slug === chapterSlug;
                return (
                  <Link
                    key={ch.chapterId || ch.slug}
                    ref={active ? activeChapterItemRef : undefined}
                    href={`/komik/${slug}/${ch.slug}`}
                    replace
                    prefetch={false}
                    onClick={closeChapterSheet}
                    className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl border text-xs font-bold transition-all active:scale-[0.98] ${
                      active
                        ? "bg-accent border-accent text-accent-ink shadow-vogue-blush"
                        : "bg-canvas/85 dark:bg-canvas/65 border-subtle text-ink hover:bg-tint/60"
                    }`}
                  >
                    <span className="truncate">{ch.title}</span>
                    {active ? (
                      <span className="font-mono text-[9px] uppercase px-2 py-0.5 rounded-full bg-accent-ink/15 shrink-0">
                        Dibaca
                      </span>
                    ) : (
                      <span className="text-muted text-xs shrink-0">
                        &rarr;
                      </span>
                    )}
                  </Link>
                );
              })
            ) : (
              <div className="py-10 text-center text-xs text-muted">
                Chapter &ldquo;{chapterSearch}&rdquo; tidak ditemukan.
              </div>
            )}

            {!chapterSearch.trim() && windowRange.end < allChapters.length && (
              <button
                type="button"
                onClick={() =>
                  setWindowRange((r) => ({
                    ...r,
                    end: Math.min(allChapters.length, r.end + SHEET_STEP),
                  }))
                }
                className="w-full py-2 rounded-2xl bg-canvas hover:bg-tint border border-strong/50 font-mono text-[11px] font-bold text-accent transition-colors"
              >
                ↓ Muat chapter lebih lama (
                {allChapters.length - windowRange.end} lagi)
              </button>
            )}
          </div>
        </div>
      </div>,
      document.body,
    );

  return (
    <div className="min-h-screen pb-10 relative">
      {metaReady && (
        <ChapterHistoryTracker
          slug={slug}
          title={komikTitle}
          image={komikCover}
          chapterSlug={chapterSlug}
          chapterLabel={chapterLabel}
        />
      )}

      <ReaderStickyBar
        slug={slug}
        currentChapter={chapterSlug}
        seriesTitle={komikTitle}
        chapterLabel={chapterLabel}
        firstImage={images[0] ?? ""}
        progress={progress}
        readWidth={readWidth}
        onToggleWidth={() =>
          setReadWidth((w) => (w === "normal" ? "wide" : "normal"))
        }
        onOpenChapterList={openChapterSheet}
        isChapterSheetOpen={isSheetOpen || sheetPhase === "entering"}
        hasChapterList={allChapters.length > 0}
        forceHidden={hudHidden}
      />

      {/* READER CANVAS (tap untuk menyembunyikan/menampilkan bar baca) */}
      <div
        ref={canvasRef}
        onClick={() => setHudHidden((v) => !v)}
        className={`container mx-auto px-0 sm:px-4 flex flex-col items-center transition-[max-width] duration-300 ${
          readWidth === "wide" ? "max-w-4xl" : "max-w-2xl"
        }`}
      >
        {images.length > 0 ? (
          <div className="w-full flex flex-col items-center sm:rounded-2xl overflow-hidden shadow-gfx-md sm:border border-subtle bg-[#0B090D]">
            {images.map((imgUrl, idx) => (
              <Image
                key={idx}
                src={imgUrl}
                alt={`Page ${idx + 1}`}
                width={800}
                height={1200}
                quality={75}
                sizes="(max-width: 768px) 100vw, 768px"
                loading={idx < 2 ? "eager" : "lazy"}
                priority={idx === 0}
                className="w-full h-auto block m-0 p-0 select-none"
                style={{ width: "100%", height: "auto" }}
                unoptimized={true}
              />
            ))}
          </div>
        ) : (
          <div className="py-24 text-center text-muted text-xs bg-surface rounded-3xl w-full border border-subtle">
            Gambar gagal dimuat dari server. Coba muat ulang halaman.
          </div>
        )}
      </div>

      {/* SINGLE-ROW ERGONOMIC CHAPTER NAVIGATOR */}
      <div className="container mx-auto max-w-2xl px-4 mt-6">
        <div className="bg-surface/95 border border-subtle rounded-full p-1.5 shadow-gfx-sm flex items-center justify-between gap-1.5">
          {prevChapterUrl ? (
            <Link
              href={prevChapterUrl}
              replace
              prefetch={false}
              className="flex-1 py-2.5 px-3 rounded-full bg-canvas hover:bg-tint text-ink hover:text-accent border border-subtle text-xs font-bold flex items-center justify-center gap-1.5 transition-transform active:scale-95"
            >
              <span>&larr;</span>
              <span>Prev</span>
            </Link>
          ) : (
            <span className="flex-1 py-2.5 px-3 rounded-full bg-canvas/45 border border-subtle/60 text-muted/45 text-xs font-bold text-center cursor-not-allowed">
              &larr; Awal
            </span>
          )}

          {allChapters.length > 0 ? (
            <button
              type="button"
              onClick={(e) => openChapterSheet(e.currentTarget)}
              className="px-4 py-2.5 rounded-full bg-canvas hover:bg-tint text-ink border border-subtle text-xs font-bold shrink-0 transition-transform active:scale-95"
            >
              {chapterLabel}
            </button>
          ) : (
            <DetailBackLink
              href={`/komik/${slug}`}
              className="px-4 py-2.5 rounded-full bg-canvas hover:bg-tint text-ink border border-subtle text-xs font-bold shrink-0"
            >
              Daftar
            </DetailBackLink>
          )}

          {nextChapterUrl ? (
            <Link
              href={nextChapterUrl}
              replace
              prefetch={false}
              className="flex-1 py-2.5 px-3 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold flex items-center justify-center gap-1.5 shadow-vogue-blush transition-transform active:scale-95"
            >
              <span>Next</span>
              <span>&rarr;</span>
            </Link>
          ) : (
            <span className="flex-1 py-2.5 px-3 rounded-full bg-canvas/45 border border-subtle/60 text-muted/45 text-xs font-bold text-center cursor-not-allowed">
              Terbaru &rarr;
            </span>
          )}
        </div>
      </div>

      {/* DISKUSI CHAPTER */}
      <div className="container mx-auto max-w-4xl px-4">
        <CommentSection
          topicId={`chapter-${slug}-${chapterSlug}`}
          title="Diskusi Chapter Ini"
        />
      </div>

      {chapterModalPortal}
    </div>
  );
}
