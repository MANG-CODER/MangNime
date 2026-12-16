import { Suspense } from "react";
import AdvancedSearchClient from "@/components/komik/AdvancedSearchClient";
import GridSkeleton from "@/components/ui/GridSkeleton";

export const metadata = {
  title: "Filter Lanjutan Komik - MangNime",
  description:
    "Cari dan saring manga, manhwa, dan manhua berdasarkan format, status, dan genre di MangNime.",
};

export default function AdvancedSearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto max-w-[1400px] px-4 md:px-8 pt-6 pb-16">
          <GridSkeleton count={10} />
        </div>
      }
    >
      <AdvancedSearchClient />
    </Suspense>
  );
}
