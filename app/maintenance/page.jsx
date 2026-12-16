import Link from "next/link";

export const metadata = {
  title: "Sedang Pemeliharaan - MangNime",
};

export default function MaintenancePage() {
  return (
    <div className="container mx-auto max-w-xl px-4 py-24 text-center animate-fade-in">
      <div className="bg-surface/95 border border-subtle rounded-3xl p-8 sm:p-12 shadow-gfx-md space-y-5">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-tint dark:bg-accent/15 border border-strong/60 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
          <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
          <span>Maintenance Mode</span>
        </div>

        <h1 className="text-3xl sm:text-4xl font-extrabold text-ink tracking-tight">
          Sedang{" "}
          <span className="font-serif italic font-normal text-accent">
            Diperbaiki
          </span>
        </h1>

        <p className="text-xs sm:text-sm text-muted max-w-md mx-auto leading-relaxed">
          MangNime sedang melakukan pembaruan sistem dan sinkronisasi server
          agar pengalaman menonton dan membaca jadi lebih cepat. Silakan kembali
          beberapa saat lagi.
        </p>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-accent hover:opacity-90 text-accent-ink text-xs font-bold shadow-vogue-blush active:scale-95 transition-all"
          >
            Muat Ulang Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
