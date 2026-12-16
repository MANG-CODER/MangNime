export default function GridSkeleton({
  count = 10,
  className = "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-5",
}) {
  return (
    <div className={className} aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2.5 animate-pulse">
          <div className="aspect-[2/3] rounded-2xl bg-surface border border-subtle" />
          <div className="h-2.5 w-1/3 rounded-full bg-surface" />
          <div className="h-3.5 w-4/5 rounded-full bg-surface" />
        </div>
      ))}
    </div>
  );
}
