"use client";

import { useEffect, useState } from "react";
import type { Category } from "@/types";

/**
 * Fetches visible categories from /api/categories.
 * Used by Header nav, FilterBar, Footer, etc.
 */
export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => res.json())
      .then((json) => {
        setCategories(json.data ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return { categories, loading };
}
