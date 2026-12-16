import Image from "next/image";

export default function Loading() {
  const skeletonCards = Array(10).fill(null);

  return (
    <div className="relative min-h-screen bg-canvas overflow-hidden">
      {/* BACKGROUND SKELETON */}
      <div className="absolute inset-0 z-0 opacity-50">
        <div className="w-full h-[38vh] bg-surface border-b border-subtle animate-pulse" />

        <div className="container mx-auto px-4 md:px-8 max-w-[1400px] mt-10">
          <div className="w-52 h-8 bg-surface border border-subtle rounded-full mb-7 animate-pulse" />

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-5">
            {skeletonCards.map((_, index) => (
              <div key={index} className="w-full">
                <div className="aspect-[2/3] w-full bg-surface border border-subtle rounded-2xl animate-pulse mb-3" />
                <div className="w-3/4 h-4 bg-surface rounded-full mb-2 animate-pulse" />
                <div className="w-1/2 h-3 bg-surface rounded-full animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* FOREGROUND SPINNER */}
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-canvas/70 backdrop-blur-md gap-4">
        <div className="relative flex items-center justify-center w-20 h-20">
          <div className="absolute inset-0 border-[3px] border-transparent border-t-accent border-b-accent/40 rounded-full animate-spin" />
          <div className="relative w-10 h-10">
            <Image
              src="/img/Icon.svg"
              alt="Loading Icon"
              fill
              className="object-contain"
              priority
            />
          </div>
        </div>
        <span className="font-serif italic text-xs tracking-widest text-accent animate-pulse">
          Memuat halaman...
        </span>
      </div>
    </div>
  );
}
