import ScheduleTabs from "@/components/schedule/ScheduleTabs";

export const metadata = {
  title: "Jadwal Rilis Anime - MangNime",
  description:
    "Pantau jadwal tayang episode terbaru anime favoritmu setiap harinya di MangNime.",
};

export default function SchedulePage() {
  return (
    <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16 space-y-6 md:space-y-8 animate-fade-in">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-subtle">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-accent">
            <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
            <span>05 // Weekly Timetable</span>
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-ink tracking-tight">
            Jadwal{" "}
            <span className="font-serif italic font-normal text-accent">
              Rilis Anime
            </span>
          </h1>
          <p className="text-muted text-xs md:text-sm max-w-xl">
            Pantau jadwal tayang episode terbaru anime favoritmu setiap harinya.
          </p>
        </div>
      </header>

      <ScheduleTabs />
    </div>
  );
}
