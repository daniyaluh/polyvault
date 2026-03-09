"use client";

import { useState } from "react";
import { FilterBar } from "@/components/gallery/FilterBar";
import { AssetGrid } from "@/components/gallery/AssetGrid";
import type { Asset, GalleryFilters } from "@/types";

// Placeholder data — replace with Supabase fetch
const DEMO_ASSETS: Asset[] = [
  {
    id: "1",
    slug: "mech-suit-alpha",
    name: "Mech Suit Alpha",
    description: "High-poly mech suit with PBR materials, optimised for Unreal Engine 5.",
    category: "3d-model",
    format: "glb",
    license: "commercial",
    price_cents: 4900,
    preview_url: "/placeholder/thumb-1.jpg",
    model_preview_url: "/placeholder/mech.glb",
    file_key: "assets/full/mech-suit-alpha.glb",
    file_size_bytes: 52_428_800,
    poly_count: 256_000,
    tags: ["mech", "sci-fi", "unreal"],
    is_featured: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "2",
    slug: "neon-bloom-vfx",
    name: "Neon Bloom VFX Pack",
    description: "12 cinematic bloom & glow transitions for post-production.",
    category: "vfx-filter",
    format: "mov",
    license: "personal",
    price_cents: 1900,
    preview_url: "/placeholder/thumb-2.jpg",
    video_preview_url: "/placeholder/neon-bloom.mp4",
    file_key: "assets/full/neon-bloom-pack.zip",
    file_size_bytes: 204_800_000,
    tags: ["neon", "bloom", "glow"],
    is_featured: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export default function GalleryPage() {
  const [filters, setFilters] = useState<GalleryFilters>({});

  const handleFilterChange = (patch: Partial<GalleryFilters>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  // Client-side filtering (swap with server-side Supabase query later)
  const filtered = DEMO_ASSETS.filter((a) => {
    if (filters.category && a.category !== filters.category) return false;
    if (filters.search) {
      const q = filters.search.toLowerCase();
      if (!a.name.toLowerCase().includes(q) && !a.tags.some((t) => t.includes(q)))
        return false;
    }
    return true;
  });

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

      <AssetGrid assets={filtered} />
    </div>
  );
}
