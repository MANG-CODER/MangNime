"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  canEmbed,
  pickFallbackServers,
  safeHttpUrl,
} from "@/services/core/embedPolicy";

function parseResolutionScore(label) {
  const m = String(label || "").match(/(\d{3,4})p/i);
  return m ? parseInt(m[1], 10) : 0;
}

function isQuirkyMobileHost(label) {
  return /vidhide/i.test(String(label || ""));
}

function BlockedNotice({ url }) {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-[#120D10]">
      <span className="px-3 py-1 rounded-full bg-[#F27898]/20 text-[#F27898] font-mono text-[10px] font-bold uppercase tracking-wider">
        Tidak Bisa Disematkan
      </span>
      <p className="text-sm font-bold text-[#FBF3F5]">
        Server ini tidak mengizinkan diputar di situs lain.
      </p>
      <p className="text-xs text-[#B29EA5] max-w-sm leading-relaxed">
        Pilih server lain di bawah, atau buka langsung di tab baru.
      </p>
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="px-5 py-2.5 rounded-full bg-[#F27898] hover:opacity-90 text-[#160E12] text-xs font-bold shadow-vogue-blush transition-all active:scale-95"
        >
          Buka di Tab Baru &#8599;
        </a>
      )}
    </div>
  );
}

export default function InteractivePlayer({
  defaultUrl,
  qualities,
  onFetchServer,
  theaterDim = false,
  onExitTheater,
  episodeLabel,
  reportUrl,
  belowVideoSlot = null,
}) {
  // Urutkan resolusi dari paling tinggi (1080p -> 720p -> 480p -> 360p)
  const sortedQualities = useMemo(() => {
    if (!Array.isArray(qualities)) return [];
    return [...qualities]
      .filter((q) => Array.isArray(q?.serverList) && q.serverList.length > 0)
      .sort(
        (a, b) => parseResolutionScore(b.title) - parseResolutionScore(a.title),
      );
  }, [qualities]);

  const [iframeSrc, setIframeSrc] = useState(defaultUrl);
  const [activeServerId, setActiveServerId] = useState("__default__");
  const [activeServer, setActiveServer] = useState("Default Server");
  const [selectedQualTitle, setSelectedQualTitle] = useState(
    () => sortedQualities[0]?.title || "",
  );
  const [isLoading, setIsLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [notice, setNotice] = useState(null);

  const stageRef = useRef(null);

  const blocked = Boolean(iframeSrc) && !canEmbed(iframeSrc);
  const externalUrl = safeHttpUrl(iframeSrc);

  // Pastikan tab resolusi aktif valid saat daftar qualities berubah
  useEffect(() => {
    if (sortedQualities.length === 0) return;
    if (!sortedQualities.some((q) => q.title === selectedQualTitle)) {
      setSelectedQualTitle(sortedQualities[0].title);
    }
  }, [sortedQualities, selectedQualTitle]);

  // Pusatkan player ke tengah layar saat Mode Bioskop aktif
  useEffect(() => {
    if (!theaterDim) return;
    const t = setTimeout(() => {
      stageRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
    return () => clearTimeout(t);
  }, [theaterDim]);

  // Auto-fallback: prioritaskan resolusi tertinggi & server non-vidhide terlebih dahulu
  useEffect(() => {
    if (!defaultUrl || canEmbed(defaultUrl)) return;
    const rawCandidates = pickFallbackServers(sortedQualities, 8);
    if (rawCandidates.length === 0) return;

    let preferredProvider = "";
    try {
      preferredProvider = sessionStorage.getItem("ms:pref_mirror") || "";
    } catch {}

    const candidates = [...rawCandidates]
      .sort((a, b) => {
        if (preferredProvider) {
          const aPref = Number(Boolean(a.rawTitle?.includes(preferredProvider)));
          const bPref = Number(Boolean(b.rawTitle?.includes(preferredProvider)));
          if (aPref !== bPref) return bPref - aPref;
        }
        const quirkyDiff =
          Number(isQuirkyMobileHost(a.title)) -
          Number(isQuirkyMobileHost(b.title));
        if (quirkyDiff !== 0) return quirkyDiff;
        return parseResolutionScore(b.title) - parseResolutionScore(a.title);
      })
      .slice(0, 4);

    let alive = true;
    setSearching(true);
    setIsLoading(true);
    (async () => {
      for (const c of candidates) {
        try {
          const url = await onFetchServer(c.serverId);
          if (!alive) return;
          if (url && canEmbed(url)) {
            setIframeSrc(url);
            setActiveServerId(c.serverId);
            setActiveServer(c.title);
            try {
              const key = String(c.rawTitle || "").trim();
              if (key) sessionStorage.setItem("ms:pref_mirror", key);
            } catch {}

            const ownerQual = sortedQualities.find((q) =>
              q.serverList.some((s) => s.serverId === c.serverId),
            );
            if (ownerQual) setSelectedQualTitle(ownerQual.title);

            setNotice(
              `Server bawaan tidak bisa disematkan, otomatis pindah ke ${c.title}.`,
            );
            return;
          }
        } catch {}
      }
    })().finally(() => {
      if (alive) {
        setSearching(false);
        setIsLoading(false);
      }
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultUrl]);

  const handleServerClick = async (serverId, serverLabel, qualTitle) => {
    if (isLoading || activeServerId === serverId) return;

    setIsLoading(true);
    setNotice(null);
    try {
      const newUrl = await onFetchServer(serverId);
      if (newUrl) {
        setIframeSrc(newUrl);
        setActiveServerId(serverId);
        setActiveServer(serverLabel);
        try {
          const key = String(serverLabel || "")
            .toLowerCase()
            .replace(/\s*\(.*?\)\s*/g, "")
            .trim();
          if (key) sessionStorage.setItem("ms:pref_mirror", key);
        } catch {}
        if (qualTitle) setSelectedQualTitle(qualTitle);
      } else {
        setNotice(
          `Server ${serverLabel} tidak merespons. Coba pilih server lain.`,
        );
      }
    } catch {
      setNotice(`Gagal menghubungkan ke ${serverLabel}. Coba server lain.`);
    } finally {
      setIsLoading(false);
    }
  };

  const activeQualityObj =
    sortedQualities.find((q) => q.title === selectedQualTitle) ||
    sortedQualities[0] ||
    null;

  return (
    <div className="space-y-4 w-full">
      {/* STAGE VIDEO — Hanya blok ini yang naik ke z-[80] saat Lampu Mati */}
      <div
        ref={stageRef}
        className={`transition-all duration-300 ${
          theaterDim ? "relative z-[80]" : "relative"
        }`}
      >
        {/* Bar Kontrol Bioskop */}
        <div
          className={`grid transition-[grid-template-rows,opacity,margin] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            theaterDim
              ? "grid-rows-[1fr] opacity-100 mb-3"
              : "grid-rows-[0fr] opacity-0 mb-0 pointer-events-none"
          }`}
        >
          <div className="overflow-hidden">
            <div className="flex items-center justify-between gap-3 px-4 py-2 rounded-full bg-[#1E171B]/95 backdrop-blur-md border border-[#362930] text-[#FBF3F5]">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-2 h-2 rounded-full bg-[#F27898] animate-pulse shrink-0" />
                <span className="font-mono text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#FBF3F5]/90 truncate">
                  Mode Bioskop{episodeLabel ? ` · Ep ${episodeLabel}` : ""}
                </span>
              </div>

              {onExitTheater && (
                <button
                  type="button"
                  onClick={onExitTheater}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F27898] hover:opacity-90 text-[#160E12] text-[11px] font-extrabold shrink-0 active:scale-95 transition-all"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <circle cx="12" cy="12" r="4" />
                    <path
                      strokeLinecap="round"
                      d="M12 2.5v2m0 15v2M5.28 5.28l1.42 1.42m10.6 10.6l1.42 1.42M2.5 12h2m15 0h2M5.28 18.72l1.42-1.42m10.6-10.6l1.42-1.42"
                    />
                  </svg>
                  <span>Nyalakan Lampu</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* VIDEO FRAME — Full-bleed di mobile (-mx-4) agar lega seperti native player */}
        <div
          className={`relative aspect-video bg-[#0B080A] overflow-hidden transition-shadow duration-300 ${
            theaterDim
              ? "w-full rounded-2xl sm:rounded-3xl ring-1 ring-[#362930] shadow-[0_25px_90px_rgba(0,0,0,0.95)]"
              : "-mx-4 sm:mx-0 w-[calc(100%+2rem)] sm:w-full rounded-none sm:rounded-3xl border-y sm:border border-subtle dark:border-[#2C2227] shadow-gfx-md"
          }`}
        >
          {isLoading && (
            <div className="absolute inset-0 z-10 bg-[#120D10]/90 flex flex-col items-center justify-center backdrop-blur-md">
              <span className="w-9 h-9 border-[3px] border-[#F27898] border-t-transparent rounded-full animate-spin mb-3" />
              <span className="text-[#FBF3F5] font-mono text-xs font-bold tracking-wide animate-pulse">
                {searching
                  ? "Mencari server yang bisa diputar..."
                  : `Menghubungkan ke ${activeServer}...`}
              </span>
            </div>
          )}

          {iframeSrc && !blocked ? (
            <iframe
              key={iframeSrc}
              src={iframeSrc}
              width="100%"
              height="100%"
              scrolling="no"
              allowFullScreen
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
              className="absolute inset-0 w-full h-full border-0 block"
              referrerPolicy="no-referrer"
            />
          ) : blocked && !searching ? (
            <BlockedNotice url={externalUrl} />
          ) : null}
        </div>
      </div>

      {/* Info status player + link tab baru / lapor */}
      {externalUrl && !blocked && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px]">
          <span className={notice ? "text-accent font-semibold" : "text-muted"}>
            {notice ||
              "Video macet atau ukurannya aneh? Coba pindah server di bawah."}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            {reportUrl && (
              <Link
                href={reportUrl}
                prefetch={false}
                className="font-bold text-muted hover:text-accent transition-colors"
              >
                Lapor
              </Link>
            )}
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-accent hover:underline"
            >
              Tab baru &#8599;
            </a>
          </div>
        </div>
      )}

      {/* SLOT JUDUL, AKSI & NAVIGASI PREV/NEXT (Tepat di bawah video!) */}
      {belowVideoSlot}

      {/* PILIHAN RESOLUSI (TAB) & SERVER — Ringkas 1 panel, hemat tinggi di mobile */}
      {sortedQualities.length > 0 && activeQualityObj && (
        <div className="bg-surface/90 dark:bg-[#191317] border border-subtle dark:border-[#2C2227] p-4 md:p-5 rounded-3xl shadow-gfx-sm space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-3 border-b border-subtle dark:border-[#2B2126]">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-extrabold text-ink">
                Server{" "}
                <span className="font-serif italic font-normal text-accent">
                  Video
                </span>
              </h3>
              <span className="font-mono text-[10px] font-bold text-muted px-2 py-0.5 rounded-full bg-canvas dark:bg-[#241B20]">
                {activeServer}
              </span>
            </div>

            {/* Resolution Tab Pills */}
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-canvas dark:bg-[#241B20] border border-subtle dark:border-[#32262C]">
              {sortedQualities.map((qual) => {
                const isTabSelected = qual.title === activeQualityObj.title;
                const hasActiveSrv = qual.serverList.some(
                  (s) => s.serverId === activeServerId,
                );
                return (
                  <button
                    key={qual.title}
                    type="button"
                    onClick={() => setSelectedQualTitle(qual.title)}
                    className={`relative px-3 py-1 rounded-full font-mono text-[11px] font-bold transition-all ${
                      isTabSelected
                        ? "bg-surface dark:bg-[#33272E] text-accent shadow-sm"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {qual.title}
                    {hasActiveSrv && !isTabSelected && (
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-accent ml-1 align-middle" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Server Buttons untuk Resolusi Terpilih */}
          <div className="flex flex-wrap gap-2">
            {activeQualityObj.serverList.map((srv, sIdx) => {
              const label =
                srv.label || `${srv.title} (${activeQualityObj.title})`;
              const isCurrent = activeServerId === srv.serverId;
              return (
                <button
                  key={srv.serverId || sIdx}
                  type="button"
                  disabled={isLoading || isCurrent}
                  onClick={() =>
                    handleServerClick(
                      srv.serverId,
                      label,
                      activeQualityObj.title,
                    )
                  }
                  className={`px-3.5 py-2 rounded-full text-xs font-bold transition-all border disabled:cursor-not-allowed capitalize active:scale-95 ${
                    isCurrent
                      ? "bg-accent text-accent-ink border-accent shadow-vogue-blush"
                      : "bg-canvas/80 dark:bg-[#241B20] text-ink/80 border-subtle dark:border-[#32262C] hover:bg-tint dark:hover:bg-[#30242B] hover:text-ink"
                  }`}
                >
                  {srv.title}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
