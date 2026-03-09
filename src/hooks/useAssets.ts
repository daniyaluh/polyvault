"use client";

import { useCallback, useEffect, useState } from "react";
import type { Asset, GalleryFilters, PaginatedResponse } from "@/types";

/**
 * Hook to fetch assets from the API with pagination & filtering.
 * Abstracts the gallery data layer — swap implementation to SWR/React Query later.
 */
export function useAssets(initialFilters?: GalleryFilters) {
  const [filters, setFilters] = useState<GalleryFilters>(initialFilters ?? {});
  const [data, setData] = useState<PaginatedResponse<Asset> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAssets = useCallback(async () => {
    setLoading(true);
    setError(null);

    const params = new URLSearchParams();
    if (filters.category) params.set("category", filters.category);
    if (filters.format) params.set("format", filters.format);
    if (filters.search) params.set("search", filters.search);
    if (filters.sortBy) params.set("sortBy", filters.sortBy);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.limit) params.set("limit", String(filters.limit));

    try {
      const res = await fetch(`/api/assets?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch assets");
      const json: PaginatedResponse<Asset> = await res.json();
      setData(json);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchAssets();
  }, [fetchAssets]);

  const updateFilters = useCallback((patch: Partial<GalleryFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch, page: 1 }));
  }, []);

  const nextPage = useCallback(() => {
    if (data?.hasMore) {
      setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }));
    }
  }, [data?.hasMore]);

  return { data, loading, error, filters, updateFilters, nextPage, refetch: fetchAssets };
}
