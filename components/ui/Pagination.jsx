import Link from "next/link";

export default function Pagination({
  pagination,
  basePath = "",
  queryParams = {},
}) {
  if (!pagination) return null;

  const currentPage = Number(
    pagination.currentPage || pagination.current_page || 1,
  );
  const totalPages = Number(
    pagination.totalPages || pagination.total_pages || 1,
  );

  if (totalPages <= 1 && !pagination.hasNextPage && !pagination.hasPrevPage) {
    return null;
  }

  const hasPrevPage =
    pagination.hasPrevPage !== undefined
      ? pagination.hasPrevPage
      : currentPage > 1;
  const hasNextPage =
    pagination.hasNextPage !== undefined
      ? pagination.hasNextPage
      : currentPage < totalPages;

  const prevPage = pagination.prevPage || currentPage - 1;
  const nextPage = pagination.nextPage || currentPage + 1;

  const buildUrl = (targetPage) => {
    const params = new URLSearchParams();
    Object.entries(queryParams).forEach(([key, val]) => {
      if (val) params.set(key, val);
    });
    params.set("page", targetPage);
    return `${basePath}?${params.toString()}`;
  };

  return (
    <nav
      aria-label="Navigasi Halaman"
      className="flex items-center justify-center gap-2 sm:gap-3 mt-10"
    >
      {hasPrevPage ? (
        <Link
          href={buildUrl(prevPage)}
          prefetch={false}
          className="px-4 sm:px-5 py-2.5 rounded-full bg-surface hover:bg-tint border border-strong/70 text-xs font-bold text-ink hover:text-accent transition-all active:scale-95"
        >
          &larr; <span className="hidden sm:inline">Sebelumnya</span>
          <span className="sm:hidden">Prev</span>
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="px-4 sm:px-5 py-2.5 rounded-full bg-surface/50 border border-subtle text-xs font-bold text-muted/45 cursor-not-allowed"
        >
          &larr; <span className="hidden sm:inline">Sebelumnya</span>
          <span className="sm:hidden">Prev</span>
        </button>
      )}

      <div className="px-5 py-2.5 rounded-full bg-surface border border-strong/70 font-mono text-xs font-bold text-ink flex items-center shadow-gfx-sm">
        <span className="text-muted mr-1.5 font-sans font-semibold">Hal.</span>
        <span className="text-accent">{currentPage}</span>
        {totalPages > 1 && (
          <>
            <span className="text-strong mx-1.5">/</span>
            <span>{totalPages}</span>
          </>
        )}
      </div>

      {hasNextPage ? (
        <Link
          href={buildUrl(nextPage)}
          prefetch={false}
          className="px-4 sm:px-5 py-2.5 rounded-full bg-accent hover:opacity-90 text-xs font-bold text-accent-ink shadow-vogue-blush transition-all active:scale-95"
        >
          <span className="hidden sm:inline">Selanjutnya</span>
          <span className="sm:hidden">Next</span> &rarr;
        </Link>
      ) : (
        <button
          type="button"
          disabled
          className="px-4 sm:px-5 py-2.5 rounded-full bg-surface/50 border border-subtle text-xs font-bold text-muted/45 cursor-not-allowed"
        >
          <span className="hidden sm:inline">Selanjutnya</span>
          <span className="sm:hidden">Next</span> &rarr;
        </button>
      )}
    </nav>
  );
}
