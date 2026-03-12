"use client";

import { cn } from "@/lib/utils";
import type { GalleryFilters } from "@/types";
import { useCategories } from "@/hooks/useCategories";

interface FilterBarProps {
  filters: GalleryFilters;
  onFilterChange: (filters: Partial<GalleryFilters>) => void;
  className?: string;
}

const sortOptions = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "popular", label: "Popular" },
] as const;

export function FilterBar({ filters, onFilterChange, className }: FilterBarProps) {
  const { categories } = useCategories();

  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      {/* Category pills — dynamic from DB */}
      <div className="flex items-center gap-1.5 rounded-lg bg-secondary/50 p-1 overflow-x-auto">
        <button
          onClick={() => onFilterChange({ category: undefined })}
          className={cn(
            "rounded-md px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap",
            !filters.category
              ? "bg-primary text-primary-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          All
        </button>
        {categories.map((cat) => {
          const active = filters.category === cat.slug;
          return (
            <button
              key={cat.slug}
              onClick={() =>
                onFilterChange({ category: cat.slug })
              }
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Sort dropdown */}
      <select
        value={filters.sortBy ?? "newest"}
        onChange={(e) =>
          onFilterChange({ sortBy: e.target.value as GalleryFilters["sortBy"] })
        }
        className="rounded-md border border-border bg-secondary/50 px-3 py-1.5 text-xs text-foreground outline-none focus:ring-1 focus:ring-ring"
      >
        {sortOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>

      {/* Search input */}
      <input
        type="text"
        placeholder="Search assets…"
        value={filters.search ?? ""}
        onChange={(e) => onFilterChange({ search: e.target.value })}
        className="ml-auto rounded-md border border-border bg-secondary/50 px-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:ring-1 focus:ring-ring w-48"
      />
    </div>
  );
}
