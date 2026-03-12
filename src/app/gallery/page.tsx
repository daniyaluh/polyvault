"use client";

import { Suspense } from "react";
import { FilterBar } from "@/components/gallery/FilterBar";
import { AssetGrid } from "@/components/gallery/AssetGrid";
import { useAssets } from "@/hooks/useAssets";
import type { GalleryFilters } from "@/types";
import { Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

function GalleryContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? undefined;
  const initialSearch = searchParams.get("search") ?? undefined;
  const initialSort = (searchParams.get("sortBy") as GalleryFilters["sortBy"]) ?? undefined;

  const { data, loading, error, filters, updateFilters } = useAssets({
    category: initialCategory,
    search: initialSearch,
    sortBy: initialSort,
  });

  // Sync URL params on change
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    // When URL search params change externally (e.g., from nav links), apply them
    const cat = searchParams.get("category") ?? undefined;
    const q = searchParams.get("search") ?? undefined;
    if (cat !== filters.category || q !== filters.search) {
      updateFilters({ category: cat, search: q });
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleFilterChange = (patch: Partial<GalleryFilters>) => {
    updateFilters(patch);
  };

  const page = filters.page ?? 1;
  const totalPages = data ? Math.ceil(data.total / (filters.limit ?? 20)) : 1;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">Asset Gallery</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Browse our curated collection of studio-grade digital assets.
        </p>
      </div>

      <FilterBar
        filters={filters}
        onFilterChange={handleFilterChange}
        className="mb-8"
      />

      {loading && (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <p className="text-sm text-destructive">{error}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Make sure Supabase is configured and the schema has been applied.
          </p>
        </div>
      )}

      {!loading && !error && data && <AssetGrid assets={data.data} />}

      {/* Pagination */}
      {data && data.total > 0 && (
        <div className="mt-8 flex items-center justify-center gap-4">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => updateFilters({ page: page - 1 })}
          >
            <ChevronLeft className="mr-1 h-4 w-4" />
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages} — {data.total} asset{data.total !== 1 && "s"}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={!data.hasMore}
            onClick={() => updateFilters({ page: page + 1 })}
          >
            Next
            <ChevronRight className="ml-1 h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

export default function GalleryPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      }
    >
      <GalleryContent />
    </Suspense>
  );
}
