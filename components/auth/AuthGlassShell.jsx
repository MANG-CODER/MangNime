"use client";

import Image from "next/image";
import Link from "next/link";

// Bisa diganti ke "/img/Banner.jpg" atau ilustrasi sakura polos kapan saja
const AUTH_ARTWORK = "/img/GFX.jpg";

export function GoogleIcon() {
  return (
    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

export default function AuthGlassShell({
  mode = "login", // "login" | "register"
  nextPath = "/",
  badgeText = "SAKURA // ARCHIVE",
  noteTitle = "Ruang Nonton & Baca Tanpa Gangguan",
  noteBody = "Ikut diskusi di tiap episode maupun chapter, simpan reaksi, dan atur profilmu di satu tempat.",
  children,
}) {
  const isLogin = mode === "login";
  const nextQuery =
    nextPath && nextPath !== "/" ? `?next=${encodeURIComponent(nextPath)}` : "";

  return (
    <section className="relative -mb-16 min-h-[calc(100dvh-56px)] md:min-h-[calc(100dvh-68px)] w-full flex items-center justify-center px-4 py-8 sm:py-12 pb-28 lg:pb-16 overflow-hidden">
      {/* 1. VIVID FULL-BLEED SAKURA BACKDROP (Tajam agar kaca frosted punya tekstur untuk dibiaskan) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Mobile: fokus tajam ke sisi kanan (karakter + bunga sakura, tanpa teks kepotong) */}
        <Image
          src={AUTH_ARTWORK}
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="lg:hidden object-cover object-right scale-[1.04] saturate-125 brightness-95 dark:brightness-[0.65] dark:contrast-105"
        />

        {/* Desktop: detail sakura & kolam tetap terlihat jelas dengan shallow DOF tipis */}
        <Image
          src={AUTH_ARTWORK}
          alt=""
          fill
          priority
          unoptimized
          sizes="100vw"
          className="hidden lg:block object-cover object-center scale-[1.06] blur-[1.5px] saturate-125 brightness-95 dark:brightness-[0.62] dark:contrast-105"
        />

        {/* Tinting tipis (bukan wash pekat) + vignette lembut di tepi atas & bawah saja */}
        <div className="absolute inset-0 bg-[#F5E9EC]/20 dark:bg-[#120D10]/30" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-canvas/85 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-canvas/90 to-transparent" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(18,13,16,0.45)_100%)] dark:bg-[radial-gradient(ellipse_at_center,transparent_38%,rgba(12,8,10,0.68)_100%)]" />
      </div>

      {/* 2. FLOATING LIQUID GLASS SPLIT CARD */}
      <div className="relative z-10 w-full max-w-[420px] lg:max-w-[900px] rounded-[30px] sm:rounded-[34px] p-2.5 sm:p-3 bg-[#FDFAFA]/60 dark:bg-[#161014]/60 backdrop-blur-2xl backdrop-saturate-150 border border-white/80 dark:border-white/[0.14] shadow-[0_24px_64px_-16px_rgba(68,36,48,0.28),inset_0_1px_0.5px_rgba(255,255,255,0.92)] dark:shadow-[0_28px_72px_-14px_rgba(0,0,0,0.82),inset_0_1px_0.5px_rgba(255,224,232,0.18)] animate-fade-in">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 lg:gap-3 items-stretch">
          {/* KIRI: FROSTED GLASS FORM COLUMN */}
          <div className="lg:col-span-6 px-4 sm:px-7 py-5 sm:py-7 lg:py-8 flex flex-col justify-between gap-6">
            {/* Compact Mode Switcher */}
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center p-1 rounded-full bg-black/[0.06] dark:bg-black/30 border border-black/[0.04] dark:border-white/[0.08]">
                <Link
                  href={`/login${nextQuery}`}
                  replace
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                    isLogin
                      ? "bg-[#FDFAFA] dark:bg-[#2F2329] text-accent shadow-sm"
                      : "text-ink/70 dark:text-muted hover:text-ink"
                  }`}
                >
                  Masuk
                </Link>
                <Link
                  href={`/register${nextQuery}`}
                  replace
                  className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                    !isLogin
                      ? "bg-[#FDFAFA] dark:bg-[#2F2329] text-accent shadow-sm"
                      : "text-ink/70 dark:text-muted hover:text-ink"
                  }`}
                >
                  Daftar
                </Link>
              </div>
            </div>

            {/* Form Content */}
            <div className="flex-1 flex flex-col justify-center">
              {children}
            </div>
          </div>

          {/* KANAN (DESKTOP): CLEAR CUTOUT GLASS WINDOW */}
          <div className="hidden lg:block lg:col-span-6 relative min-h-[520px] rounded-[24px] overflow-hidden ring-1 ring-inset ring-black/[0.06] dark:ring-white/[0.12] group">
            <Image
              src={AUTH_ARTWORK}
              alt="MangNime Sakura"
              fill
              priority
              unoptimized
              sizes="480px"
              className="object-cover object-right scale-[1.28] origin-[96%_30%] dark:brightness-[0.86] dark:contrast-[1.04] transition-transform duration-700 ease-out group-hover:scale-[1.32]"
            />

            {/* Soft Tonal Blend */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A1216]/75 via-[#1A1216]/10 to-[#1A1216]/15 dark:from-[#120D10]/85 dark:via-[#120D10]/15 dark:to-[#120D10]/20" />

            {/* Top-Right Translucent Pill Tag */}
            <div className="absolute top-4 right-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#FDFAFA]/75 dark:bg-[#191317]/65 backdrop-blur-xl border border-white/80 dark:border-white/[0.15] shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-ink">
                {badgeText}
              </span>
            </div>

            {/* Bottom-Left Translucent Glass Caption */}
            <div className="absolute bottom-4 left-4 right-4 max-w-[320px] rounded-[20px] p-4 bg-[#FDFAFA]/75 dark:bg-[#191317]/65 backdrop-blur-xl border border-white/80 dark:border-white/[0.14] shadow-[0_12px_32px_-8px_rgba(18,13,16,0.35)] space-y-1">
              <p className="text-xs font-extrabold text-ink tracking-tight">
                {noteTitle}
              </p>
              <p className="text-[11px] text-ink/75 dark:text-[#DDD0D5] leading-relaxed">
                {noteBody}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
