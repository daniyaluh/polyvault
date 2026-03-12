"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, Loader2, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWishlist } from "@/hooks/useWishlist";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { formatPrice } from "@/lib/utils";
import type { Asset } from "@/types";

export default function WishlistPage() {
  const { user, loading: authLoading } = useAuth();
  const { items, loading, removeFromWishlist } = useWishlist();
  const { addItem, isInCart } = useCart();

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-xl border border-border bg-card/50 p-12 text-center">
          <Heart className="mx-auto h-12 w-12 text-muted-foreground/30" />
          <p className="mt-4 text-muted-foreground">Sign in to view your wishlist.</p>
          <Link href="/auth/login">
            <Button variant="outline" className="mt-4">
              Sign In
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Heart className="h-6 w-6" />
          My Wishlist
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {items.length === 0
            ? "You haven't saved any assets yet."
            : `${items.length} saved item${items.length !== 1 ? "s" : ""}.`}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card/50 p-12 text-center">
          <Heart className="mx-auto h-12 w-12 text-muted-foreground/30" />
          <p className="mt-4 text-muted-foreground">
            Tap the heart icon on any asset to save it here.
          </p>
          <Link href="/gallery">
            <Button variant="outline" className="mt-4">
              Browse Gallery
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((wishItem) => {
            const asset = wishItem.assets as Asset | undefined;
            if (!asset) return null;

            return (
              <div
                key={wishItem.id}
                className="overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
              >
                <Link href={`/asset/${asset.id}`}>
                  <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                    <Image
                      src={asset.preview_url}
                      alt={asset.name}
                      fill
                      className="object-cover transition-transform duration-500 hover:scale-105"
                    />
                  </div>
                </Link>

                <div className="p-4">
                  <Link
                    href={`/asset/${asset.id}`}
                    className="text-sm font-semibold hover:text-primary transition-colors truncate block"
                  >
                    {asset.name}
                  </Link>
                  <p className="text-xs text-muted-foreground mt-1">
                    {asset.category.replace("-", " ")} • {formatPrice(asset.price_cents)}
                  </p>
                  <div className="flex items-center gap-2 mt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      disabled={isInCart(asset.id)}
                      onClick={() => addItem(asset)}
                    >
                      <ShoppingCart className="mr-1 h-3.5 w-3.5" />
                      {isInCart(asset.id) ? "In Cart" : "Add to Cart"}
                    </Button>
                    <button
                      onClick={() => removeFromWishlist(asset.id)}
                      className="rounded-md p-1.5 text-red-500 hover:text-red-400 transition-colors"
                      aria-label="Remove from wishlist"
                    >
                      <Heart className="h-4 w-4 fill-current" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
