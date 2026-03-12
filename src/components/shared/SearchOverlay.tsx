"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Search, X, Loader2 } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import type { Asset } from "@/types";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    } else {
      setQuery("");
      setResults([]);
    }
  }, [open]);

  // Close on Escape
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (open) window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  // Debounced search
  const doSearch = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`/api/assets?search=${encodeURIComponent(q)}&limit=8`);
      if (res.ok) {
        const json = await res.json();
        setResults(json.data ?? []);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const handleInputChange = (value: string) => {
    setQuery(value);
    clearTimeout(debounceRef.current);
    if (value.trim().length >= 2) {
      setLoading(true);
      debounceRef.current = setTimeout(() => doSearch(value), 300);
    } else {
      setResults([]);
      setLoading(false);
    }
  };

  const navigateToAsset = (assetId: string) => {
    onClose();
    router.push(`/asset/${assetId}`);
  };

  const navigateToGallery = () => {
    onClose();
    router.push(`/gallery?search=${encodeURIComponent(query)}`);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Search Panel */}
      <div className="relative mx-auto mt-20 w-full max-w-2xl px-4">
        <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          {/* Input */}
          <div className="flex items-center gap-3 border-b border-border px-4 py-3">
            <Search className="h-5 w-5 text-muted-foreground shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => handleInputChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && query.trim()) navigateToGallery();
              }}
              placeholder="Search assets by name, tag, or category…"
              className="flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
            <button
              onClick={onClose}
              className="rounded-md p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Results */}
          {results.length > 0 && (
            <div className="max-h-[400px] overflow-y-auto">
              {results.map((asset) => (
                <button
                  key={asset.id}
                  onClick={() => navigateToAsset(asset.id)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-secondary/50 transition-colors"
                >
                  <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
                    <Image
                      src={asset.preview_url}
                      alt={asset.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{asset.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {asset.category.replace("-", " ")} • {asset.format.toUpperCase()}
                    </p>
                  </div>
                  <span className="text-sm font-semibold shrink-0">
                    {formatPrice(asset.price_cents)}
                  </span>
                </button>
              ))}

              {/* View all link */}
              {query.trim() && (
                <button
                  onClick={navigateToGallery}
                  className="w-full px-4 py-3 text-center text-xs text-primary hover:bg-secondary/50 transition-colors border-t border-border"
                >
                  View all results for &ldquo;{query}&rdquo;
                </button>
              )}
            </div>
          )}

          {/* Empty state */}
          {!loading && query.trim().length >= 2 && results.length === 0 && (
            <div className="px-4 py-8 text-center">
              <p className="text-sm text-muted-foreground">
                No assets found for &ldquo;{query}&rdquo;
              </p>
            </div>
          )}

          {/* Hints */}
          {query.trim().length < 2 && results.length === 0 && (
            <div className="px-4 py-6 text-center">
              <p className="text-xs text-muted-foreground">
                Type at least 2 characters to search
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
