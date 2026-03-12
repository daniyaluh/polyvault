"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { cn, formatPrice, formatFileSize } from "@/lib/utils";
import { WishlistButton } from "@/components/shared/WishlistButton";
import type { Asset } from "@/types";

interface AssetCardProps {
  asset: Asset;
  index?: number;
}

export function AssetCard({ asset, index = 0 }: AssetCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.35, ease: "easeOut" }}
    >
      <Link
        href={`/asset/${asset.id}`}
        className={cn(
          "group relative block overflow-hidden rounded-xl border border-border bg-card transition-all",
          "hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5",
          asset.is_featured && "glow-ring"
        )}
      >
        {/* Thumbnail */}
        <div className="relative aspect-[4/3] overflow-hidden bg-muted">
          <Image
            src={asset.preview_url}
            alt={asset.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />

          {/* Category badge */}
          <span className="absolute left-3 top-3 rounded-md bg-background/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide backdrop-blur-sm">
            {asset.category.replace("-", " ")}
          </span>

          {asset.is_featured && (
            <span className="absolute right-3 top-3 rounded-md bg-primary/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
              Featured
            </span>
          )}

          {/* Wishlist heart */}
          <div className="absolute right-3 bottom-3 rounded-full bg-background/80 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity">
            <WishlistButton assetId={asset.id} />
          </div>
        </div>

        {/* Info */}
        <div className="p-4">
          <h3 className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
            {asset.name}
          </h3>
          <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
            <span>{asset.format.toUpperCase()} • {formatFileSize(asset.file_size_bytes)}</span>
            <span className="font-semibold text-foreground">
              {formatPrice(asset.price_cents)}
            </span>
          </div>
          {asset.tags.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1">
              {asset.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </Link>
    </motion.div>
  );
}
