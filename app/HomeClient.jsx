"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import HeroCarousel from "@/components/home/HeroCarousel";
import AnimeCard from "@/components/anime/AnimeCard";
import KomikCard from "@/components/komik/KomikCard";
import CommentSection from "@/components/ui/CommentSection";
import FetchError from "@/components/ui/FetchError";
import { OtakudesuClient } from "@/services/providers/otakudesu.client";
import { KomikClient } from "@/services/komikApi.client";
import { useProvider } from "@/hooks/useProvider";

const QUICK_LINKS = [
  { label: "Ongoing", href: "/ongoing" },
  { label: "Completed", href: "/completed" },
  { label: "Jadwal", href: "/schedule" },
  { label: "Komik Populer", href: "/komik/popular" },
  { label: "Komik Terbaru", href: "/komik/latest" },
  { label: "Filter Komik", href: "/komik/advanced-search" },
  { label: "Genre Anime", href: "/genre" },
];

function SectionHeader({ issue, title, italicWord, href }) {
  return (
    <div className="flex items-end justify-between gap-4 mb-5 pb-3 border-b border-subtle">
      <div className="flex items-baseline gap-2.5 min-w-0">
        <span className="font-mono text-[11px] font-bold text-accent shrink-0">
          {issue}
        </span>
        <h2 className="text-xl md:text-3xl font-extrabold text-ink tracking-tight truncate">
          {title}{" "}
          <span className="font-serif italic font-normal text-accent">
            {italicWord}
          </span>
        </h2>
      </div>

      <Link
        href={href}
        prefetch={false}
        className="group inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-accent transition-colors shrink-0 pb-0.5"
      >
        <span>Semua</span>
        <span className="transition-transform group-hover:translate-x-0.5">
          &rarr;
        </span>
      </Link>
    </div>
  );
}

function RailSkeleton() {
  return (
    <div className="flex overflow-x-auto gap-3.5 pb-2 no-scrollbar md:grid md:grid-cols-4 lg:grid-cols-5 md:gap-5">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="w-[43vw] max-w-[170px] md:w-auto md:max-w-none shrink-0 space-y-2.5 animate-pulse"
        >
          <div className="aspect-[2/3] rounded-2xl bg-surface border border-subtle" />
          <div className="h-3 w-4/5 rounded bg-surface" />
          <div className="h-2.5 w-1/2 rounded bg-surface" />
        </div>
      ))}
    </div>
  );
}

function Rail({ state, items, emptyText, render }) {
  if (state.loading) return <RailSkeleton />;
  if (state.error) {
    return <FetchError error={state.error} onRetry={state.retry} compact />;
  }
  if (items.length === 0) {
    return (
      <div className="text-center py-10 text-muted text-xs border border-subtle rounded-2xl bg-surface/50">
        {emptyText}
      </div>
    );
  }

  return (
    <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 no-scrollbar md:grid md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 md:gap-5 md:overflow-visible">
      {items.slice(0, 10).map((item, idx) => (
        <div
          key={item.slug || item.animeId || item.mangaId || idx}
          className="w-[43vw] max-w-[172px] sm:w-[30vw] sm:max-w-[200px] md:w-auto md:max-w-none shrink-0 snap-start"
        >
          {render(item, idx)}
        </div>
      ))}
    </div>
  );
}

function ContinueRail() {
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    try {
      const raw = JSON.parse(localStorage.getItem("mangnime_history")) || {};
      const animeList = Object.entries(raw.anime || {}).map(([slug, v]) => ({
        key: `a-${slug}`,
        kind: "ANIME",
        title: v.title,
        sub: v.episodeNumber ? `Ep ${v.episodeNumber}` : "Lanjut nonton",
        image: v.image,
        url: v.url || `/anime/${slug}`,
        updatedAt: v.updatedAt || "",
      }));
      const komikList = Object.entries(raw.komik || {}).map(([slug, v]) => ({
        key: `k-${slug}`,
        kind: "KOMIK",
        title: v.title,
        sub: v.chapter || "Lanjut baca",
        image: v.image,
        url: v.url || `/komik/${slug}`,
        updatedAt: v.updatedAt || "",
      }));

      const merged = [...animeList, ...komikList]
        .filter((x) => x.title && !String(x.title).includes("{"))
        .sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""))
        .slice(0, 6);

      setRecent(merged);
    } catch {
      setRecent([]);
    }
  }, []);

  if (recent.length === 0) return null;

  return (
    <section>
      <div className="flex items-baseline justify-between mb-4 pb-2.5 border-b border-subtle">
        <div className="flex items-baseline gap-2.5">
          <span className="font-mono text-[11px] font-bold text-accent">
            00
          </span>
          <h2 className="text-lg md:text-2xl font-extrabold text-ink tracking-tight">
            Lanjutkan{" "}
            <span className="font-serif italic font-normal text-accent">
              Terakhir
            </span>
          </h2>
        </div>
        <span className="font-mono text-[10px] uppercase tracking-wider text-muted">
          Riwayat Lokal
        </span>
      </div>

      <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 no-scrollbar">
        {recent.map((item) => (
          <Link
            key={item.key}
            href={item.url}
            prefetch={false}
            className="group flex items-center gap-3 w-[250px] sm:w-[270px] shrink-0 snap-start p-2.5 rounded-2xl bg-surface/80 hover:bg-tint border border-subtle hover:border-strong transition-all active:scale-[0.98]"
          >
            <div className="w-12 h-16 relative rounded-xl overflow-hidden bg-canvas border border-subtle shrink-0">
              <Image
                src={
                  item.image ||
                  "https://placehold.co/120x160/F8E8EA/7A646D?text=No+Img"
                }
                alt={item.title}
                fill
                sizes="52px"
                className="object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="flex-1 min-w-0">
              <span className="font-mono text-[9px] font-bold uppercase tracking-wider text-accent">
                {item.kind}
              </span>
              <h3 className="text-xs font-bold text-ink group-hover:text-accent line-clamp-1 mt-0.5 transition-colors">
                {item.title}
              </h3>
              <p className="text-[11px] text-muted truncate mt-0.5">
                {item.sub}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

export default function HomeClient() {
  const animeHome = useProvider(() => OtakudesuClient.getHome(), []);
  const komikHome = useProvider(() => KomikClient.getHome(), []);

  const ongoingList = animeHome.data?.ongoing || [];
  const completedList = animeHome.data?.completed || [];
  const popularKomik = komikHome.data?.popular || [];
  const latestKomik = komikHome.data?.latest || [];

  return (
    <div className="pb-10 animate-fade-in">
      {ongoingList.length > 0 ? (
        <HeroCarousel items={ongoingList.slice(0, 5)} />
      ) : animeHome.loading ? (
        <div className="w-full h-[260px] md:h-[420px] bg-surface/60 border-b border-subtle animate-pulse" />
      ) : null}

      {/* Quick Filter Chips Bar */}
      <div className="container mx-auto px-4 md:px-8 max-w-[1400px] pt-5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {QUICK_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className="px-3.5 py-1.5 rounded-full bg-surface/85 hover:bg-tint border border-subtle hover:border-strong text-xs font-semibold text-ink/90 hover:text-accent whitespace-nowrap transition-colors shrink-0"
            >
              {item.label}
            </Link>
          ))}
        </div>
      </div>

      {/* Main Content Rails */}
      <div className="container mx-auto px-4 md:px-8 max-w-[1400px] space-y-12 md:space-y-16 mt-8 md:mt-10">
        <ContinueRail />

        <section>
          <SectionHeader
            issue="01"
            title="Anime"
            italicWord="Ongoing"
            href="/ongoing"
          />
          <Rail
            state={animeHome}
            items={ongoingList}
            emptyText="Belum ada anime ongoing."
            render={(item, idx) => <AnimeCard anime={item} index={idx} />}
          />
        </section>

        <section>
          <SectionHeader
            issue="02"
            title="Anime"
            italicWord="Completed"
            href="/completed"
          />
          <Rail
            state={animeHome}
            items={completedList}
            emptyText="Belum ada anime completed."
            render={(item, idx) => <AnimeCard anime={item} index={idx + 10} />}
          />
        </section>

        <section>
          <SectionHeader
            issue="03"
            title="Komik"
            italicWord="Populer"
            href="/komik/popular"
          />
          <Rail
            state={komikHome}
            items={popularKomik}
            emptyText="Belum ada komik populer."
            render={(item) => <KomikCard komik={item} />}
          />
        </section>

        <section>
          <SectionHeader
            issue="04"
            title="Komik"
            italicWord="Terbaru"
            href="/komik/latest"
          />
          <Rail
            state={komikHome}
            items={latestKomik}
            emptyText="Belum ada komik terbaru."
            render={(item) => <KomikCard komik={item} />}
          />
        </section>
      </div>

      <div className="container mx-auto px-4 md:px-8 max-w-[1400px] mt-12">
        <CommentSection
          topicId="komunitas-homepage"
          title="Komunitas MangNime"
        />
      </div>
    </div>
  );
}
