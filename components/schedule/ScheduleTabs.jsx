"use client";

import { useMemo, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import FetchError from "@/components/ui/FetchError";
import { OtakudesuClient } from "@/services/providers/otakudesu.client";
import { useProvider } from "@/hooks/useProvider";

const DAYS_ORDER = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
  "Random",
];

function getInitials(title = "") {
  const words = title.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "AN";
  if (words.length === 1) return words[0].slice(0, 2);
  return `${words[0][0]}${words[1][0]}`;
}

function normalizeKey(str = "") {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .trim();
}

function ScheduleThumb({ src, title }) {
  const [bypassOpt, setBypassOpt] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setBypassOpt(false);
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="w-10 h-14 rounded-lg bg-canvas border border-subtle group-hover:border-strong flex items-center justify-center font-serif italic text-sm font-semibold text-accent shrink-0 transition-colors">
        {getInitials(title)}
      </div>
    );
  }

  return (
    <div className="w-10 h-14 relative rounded-lg overflow-hidden bg-canvas border border-subtle shrink-0">
      <Image
        src={src}
        alt={title || "Poster"}
        fill
        unoptimized={bypassOpt}
        sizes="44px"
        className="object-cover group-hover:scale-105 transition-transform duration-300"
        onError={() => {
          if (!bypassOpt) {
            setBypassOpt(true);
          } else {
            setFailed(true);
          }
        }}
      />
    </div>
  );
}

function ScheduleSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="grid grid-cols-4 md:grid-cols-8 gap-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="h-14 rounded-2xl bg-surface border border-subtle"
          />
        ))}
      </div>
      <div className="rounded-3xl bg-surface border border-subtle p-4 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3.5 py-2">
            <div className="w-6 h-4 rounded bg-canvas" />
            <div className="w-10 h-14 rounded-lg bg-canvas shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-3/4 rounded bg-canvas" />
              <div className="h-2.5 w-1/4 rounded bg-canvas" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ScheduleTabs({ scheduleData: propScheduleData }) {
  const scheduleReq = useProvider(
    () =>
      propScheduleData
        ? Promise.resolve(propScheduleData)
        : OtakudesuClient.getSchedule(),
    [propScheduleData],
  );

  // Ambil home + ongoing halaman 1 & 2 secara paralel (ter-cache di browser & Worker)
  // untuk melengkapi poster & nomor episode yang tidak dikirim endpoint /schedule.
  const catalogReq = useProvider(async () => {
    const [homeRes, ong1Res, ong2Res] = await Promise.allSettled([
      OtakudesuClient.getHome(),
      OtakudesuClient.getOngoing(1),
      OtakudesuClient.getOngoing(2),
    ]);

    const items = [];
    if (homeRes.status === "fulfilled" && homeRes.value) {
      items.push(
        ...(homeRes.value.ongoing || []),
        ...(homeRes.value.completed || []),
      );
    }
    if (ong1Res.status === "fulfilled" && ong1Res.value?.data) {
      items.push(...ong1Res.value.data);
    }
    if (ong2Res.status === "fulfilled" && ong2Res.value?.data) {
      items.push(...ong2Res.value.data);
    }
    return items;
  }, []);

  const scheduleData = useMemo(
    () =>
      Array.isArray(propScheduleData)
        ? propScheduleData
        : Array.isArray(scheduleReq.data)
          ? scheduleReq.data
          : [],
    [propScheduleData, scheduleReq.data],
  );

  const { bySlug, byTitle } = useMemo(() => {
    const slugMap = new Map();
    const titleMap = new Map();
    const items = Array.isArray(catalogReq.data) ? catalogReq.data : [];

    for (const item of items) {
      const meta = {
        poster: item.poster || item.image || item.thumb || "",
        episodes: item.episodes || item.episode || "",
      };
      if (!meta.poster && !meta.episodes) continue;

      const slug = item.animeId || item.slug;
      if (slug && !slugMap.has(slug)) {
        slugMap.set(slug, meta);
      }

      const normTitle = normalizeKey(item.title);
      if (normTitle && !titleMap.has(normTitle)) {
        titleMap.set(normTitle, meta);
      }
    }
    return { bySlug: slugMap, byTitle: titleMap };
  }, [catalogReq.data]);

  const todayRaw = new Date().toLocaleDateString("id-ID", { weekday: "long" });
  const today = todayRaw.charAt(0).toUpperCase() + todayRaw.slice(1);

  const defaultTab = DAYS_ORDER.includes(today) ? today : "Senin";
  const [activeTab, setActiveTab] = useState(defaultTab);

  if (!propScheduleData && scheduleReq.loading) return <ScheduleSkeleton />;
  if (!propScheduleData && scheduleReq.error) {
    return <FetchError error={scheduleReq.error} onRetry={scheduleReq.retry} />;
  }

  const countByDay = new Map(
    scheduleData.map((d) => [d.day, d.anime_list?.length || 0]),
  );
  const activeData =
    scheduleData.find((d) => d.day === activeTab)?.anime_list || [];

  return (
    <div className="space-y-5">
      {/* Compact Day Matrix: 4x2 di mobile, 8 kolom di desktop */}
      <div className="grid grid-cols-4 md:grid-cols-8 gap-1.5 sm:gap-2">
        {DAYS_ORDER.map((day) => {
          const isActive = activeTab === day;
          const isToday = day === today;
          const count = countByDay.get(day) ?? 0;

          return (
            <button
              key={day}
              type="button"
              onClick={() => setActiveTab(day)}
              className={`relative flex flex-col items-center justify-center py-2.5 px-2 rounded-2xl border transition-all duration-200 active:scale-95 ${
                isActive
                  ? "bg-accent text-accent-ink border-accent shadow-vogue-blush"
                  : "bg-surface/90 text-ink border-subtle hover:border-strong hover:bg-tint/60"
              }`}
            >
              {isToday && (
                <span
                  title="Hari Ini"
                  className={`absolute top-1.5 right-2 w-1.5 h-1.5 rounded-full ${
                    isActive ? "bg-accent-ink" : "bg-accent"
                  }`}
                />
              )}
              <span className="text-xs font-extrabold tracking-tight leading-none">
                {day}
              </span>
              <span
                className={`font-mono text-[10px] font-bold mt-1 leading-none ${
                  isActive ? "text-accent-ink/85" : "text-muted"
                }`}
              >
                {String(count).padStart(2, "0")}
              </span>
            </button>
          );
        })}
      </div>

      {/* Editorial Hairline Timetable */}
      <div className="bg-surface/90 border border-subtle rounded-3xl overflow-hidden shadow-gfx-sm">
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-subtle bg-canvas/45">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="text-lg sm:text-2xl font-extrabold text-ink truncate">
              Hari{" "}
              <span className="font-serif italic font-normal text-accent">
                {activeTab}
              </span>
            </h2>
            {activeTab === today && (
              <span className="bg-tint dark:bg-accent/15 border border-strong/60 text-accent font-mono text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shrink-0">
                Hari Ini
              </span>
            )}
          </div>

          <span className="font-mono text-[11px] font-bold text-muted shrink-0">
            {activeData.length} Judul
          </span>
        </div>

        {activeData.length > 0 ? (
          <div
            key={`schedule-${activeTab}`}
            className="divide-y divide-subtle/80 md:grid md:grid-cols-2 md:divide-y-0 animate-fade-in"
          >
            {activeData.map((anime, idx) => {
              const slug = anime.animeId || anime.slug || anime.id;
              const num = String(idx + 1).padStart(2, "0");
              const matched =
                bySlug.get(slug) || byTitle.get(normalizeKey(anime.title));
              const poster =
                anime.poster || anime.image || anime.thumb || matched?.poster;
              const ep = anime.episodes || anime.episode || matched?.episodes;

              return (
                <Link
                  key={slug || idx}
                  href={`/anime/${slug}`}
                  prefetch={false}
                  className="group flex items-center gap-3.5 px-4 sm:px-6 py-3.5 hover:bg-tint/50 md:border-b md:border-subtle/75 md:odd:border-r transition-colors active:bg-tint/80"
                >
                  <span className="font-mono text-[11px] font-bold text-muted/70 group-hover:text-accent w-5 shrink-0 transition-colors">
                    {num}
                  </span>

                  <ScheduleThumb src={poster} title={anime.title} />

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <h3 className="text-xs sm:text-sm font-bold text-ink group-hover:text-accent line-clamp-2 leading-snug transition-colors">
                      {anime.title}
                    </h3>
                    <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted">
                      {ep ? (
                        <span className="text-accent">EP {ep}</span>
                      ) : (
                        <span>Ongoing</span>
                      )}
                      <span className="text-strong">·</span>
                      <span>Sub Indo</span>
                    </div>
                  </div>

                  <span className="text-muted group-hover:text-accent group-hover:translate-x-0.5 transition-all text-sm shrink-0">
                    &rarr;
                  </span>
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-14 px-4 space-y-1">
            <p className="font-serif italic text-base text-ink">
              Jadwal kosong
            </p>
            <p className="text-muted text-xs">
              Tidak ada anime yang dijadwalkan tayang hari {activeTab}.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
