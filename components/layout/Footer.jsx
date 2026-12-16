import Link from "next/link";
import Image from "next/image";

const SOCIAL_LINKS = [
  {
    href: "mailto:pani131335@gmail.com",
    label: "Email",
    external: false,
    icon: (
      <svg
        className="w-[18px] h-[18px]"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="5" width="18" height="14" rx="3" />
        <path d="M3.5 7l8.5 6 8.5-6" />
      </svg>
    ),
  },
  {
    href: "https://instagram.com/vestiapani_",
    label: "Instagram",
    external: true,
    icon: (
      <svg
        className="w-[18px] h-[18px]"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.85" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    href: "https://facebook.com/vestiapani",
    label: "Facebook",
    external: true,
    icon: (
      <svg
        className="w-[18px] h-[18px]"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
      </svg>
    ),
  },
];

const ANIME_LINKS = [
  { label: "Ongoing", path: "/ongoing" },
  { label: "Completed", path: "/completed" },
  { label: "Jadwal Rilis", path: "/schedule" },
  { label: "Daftar Genre", path: "/genre" },
];

const KOMIK_LINKS = [
  { label: "Update Terbaru", path: "/komik/latest" },
  { label: "Komik Populer", path: "/komik/popular" },
  { label: "Daftar Genre", path: "/komik/genres" },
  { label: "Filter Lanjutan", path: "/komik/advanced-search" },
];

const INFO_LINKS = [
  { label: "Tentang", path: "/about" },
  { label: "Panduan", path: "/guide" },
  { label: "Ketentuan", path: "/terms" },
  { label: "Privasi & DMCA", path: "/policy" },
];

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative w-full mt-20 bg-surface/75 dark:bg-[#171115]/85 backdrop-blur-xl border-t border-black/[0.06] dark:border-white/[0.08] pt-12 pb-28 lg:pb-12 overflow-x-clip">
      {/* Subtle top optical hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-accent/35 to-transparent"
      />

      <div className="container mx-auto px-4 md:px-8 max-w-[1400px]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 pb-10 border-b border-black/[0.06] dark:border-white/[0.08]">
          {/* Brand & Socials */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                prefetch={false}
                className="inline-block relative h-8 w-32 sm:h-9 sm:w-36 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50 rounded-lg"
              >
                <Image
                  src="/img/logo.svg"
                  alt="MangNime"
                  fill
                  sizes="144px"
                  className="object-contain object-left brightness-[0.12] dark:brightness-100"
                />
              </Link>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-canvas/90 dark:bg-white/[0.05] border border-black/[0.06] dark:border-white/[0.09] font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                ID // Archive
              </span>
            </div>

            <p className="text-muted text-xs sm:text-sm leading-relaxed max-w-sm">
              Ruang nonton anime subtitle Indonesia dan baca komik dengan
              antarmuka editorial bersih tanpa iklan mengganggu.
            </p>

            {/* Social Icon Pills */}
            <div className="flex items-center gap-2.5 pt-1">
              {SOCIAL_LINKS.map((soc) => (
                <a
                  key={soc.label}
                  href={soc.href}
                  target={soc.external ? "_blank" : undefined}
                  rel={soc.external ? "noopener noreferrer" : undefined}
                  aria-label={soc.label}
                  title={soc.label}
                  className="group w-10 h-10 rounded-full bg-canvas/90 dark:bg-white/[0.05] hover:bg-accent/15 dark:hover:bg-accent/15 border border-black/[0.07] dark:border-white/[0.10] hover:border-accent/45 text-ink/80 hover:text-accent inline-flex items-center justify-center transition-[background-color,border-color,color,transform] duration-200 ease-out active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <span className="transition-transform duration-200 ease-out group-hover:scale-105">
                    {soc.icon}
                  </span>
                </a>
              ))}
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {/* 01 // Anime */}
            <div className="space-y-3.5">
              <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                01 // Anime
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-[13px] font-medium text-ink/80">
                {ANIME_LINKS.map((item) => (
                  <li key={item.path}>
                    <Link
                      href={item.path}
                      prefetch={false}
                      className="inline-flex items-center gap-1 hover:text-accent transition-colors focus-visible:outline-none focus-visible:text-accent"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* 02 // Komik */}
            <div className="space-y-3.5">
              <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                02 // Komik
              </h4>
              <ul className="space-y-2.5 text-xs sm:text-[13px] font-medium text-ink/80">
                {KOMIK_LINKS.map((item) => (
                  <li key={item.path}>
                    <Link
                      href={item.path}
                      prefetch={false}
                      className="inline-flex items-center gap-1 hover:text-accent transition-colors focus-visible:outline-none focus-visible:text-accent"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* 03 // Info & Report */}
            <div className="col-span-2 sm:col-span-1 space-y-3.5">
              <h4 className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
                03 // Info
              </h4>
              <ul className="flex flex-wrap sm:flex-col gap-x-5 gap-y-2.5 text-xs sm:text-[13px] font-medium text-ink/80">
                {INFO_LINKS.map((item) => (
                  <li key={item.path}>
                    <Link
                      href={item.path}
                      prefetch={false}
                      className="inline-flex items-center gap-1 hover:text-accent transition-colors focus-visible:outline-none focus-visible:text-accent"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>

              <div className="pt-1">
                <Link
                  href="/report"
                  prefetch={false}
                  className="group inline-flex items-center gap-2 px-4 py-2 rounded-full bg-accent/12 hover:bg-accent text-accent hover:text-accent-ink border border-accent/30 hover:border-accent text-[11px] font-bold whitespace-nowrap transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
                >
                  <span>Lapor Link Rusak</span>
                  <span className="transition-transform duration-200 group-hover:translate-x-0.5">
                    &rarr;
                  </span>
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Disclaimer & Bottom Meta */}
        <div className="pt-6 space-y-4">
          <p className="text-[11px] text-muted leading-relaxed max-w-3xl">
            <strong className="text-ink/90 font-semibold">Disclaimer:</strong>{" "}
            MangNime tidak menyimpan file media apa pun di server sendiri.
            Seluruh konten disediakan oleh pihak ketiga yang tidak berafiliasi
            dengan kami.
          </p>

          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pt-1 font-mono text-[11px] text-muted">
            <span>
              &copy; {year}{" "}
              <strong className="text-ink font-bold">MANGNIME</strong> — All
              rights reserved
            </span>
            <span>
              Crafted with{" "}
              <span className="font-serif italic text-accent text-[13px]">
                care
              </span>{" "}
              by{" "}
              <strong className="text-ink/90 font-semibold">Vestiapani - MangCoder</strong>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
