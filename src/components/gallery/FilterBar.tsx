"use client";

import { cn } from "@/lib/utils";
import type { AssetCategory, AssetFormat, GalleryFilters } from "@/types";

interface FilterBarProps {
  filters: GalleryFilters;
  onFilterChange: (filters: Partial<GalleryFilters>) => void;
  className?: string;
}

const categories: { value: AssetCategory | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "3d-model", label: "3D Models" },
  { value: "vfx-filter", label: "VFX Filters" },
  { value: "texture", label: "Textures" },
  { value: "hdri", label: "HDRI" },
];

const sortOptions = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low → High" },
  { value: "price_desc", label: "Price: High → Low" },
  { value: "popular", label: "Popular" },
] as const;

export function FilterBar({ filters, onFilterChange, className }: FilterBarProps) {
  return (
    <div className={cn("flex flex-wrap items-center gap-3", className)}>
      {/* Category pills */}
      <div className="flex items-center gap-1.5 rounded-lg bg-secondary/50 p-1">
        {categories.map((cat) => {
          const active =
            cat.value === "all"
              ? !filters.category
              : filters.category === cat.value;
          return (
            <button
              key={cat.value}
              onClick={() =>
                onFilterChange({
                  category: cat.value === "all" ? undefined : (cat.value as AssetCategory),
                })
              }
              className={cn(
                "rounded-md px-3 py-1.5 text-xs font-medium transition-all",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {cat.label}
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
