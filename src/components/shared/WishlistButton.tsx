"use client";

import { Heart, Loader2 } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";
import { useWishlist } from "@/hooks/useWishlist";

interface WishlistButtonProps {
  assetId: string;
  className?: string;
  size?: "sm" | "md";
}

export function WishlistButton({ assetId, className, size = "sm" }: WishlistButtonProps) {
  const { user } = useAuth();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const wishlisted = isWishlisted(assetId);

  async function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      router.push("/auth/login");
      return;
    }

    setBusy(true);
    await toggleWishlist(assetId);
    setBusy(false);
  }

  const iconSize = size === "sm" ? "h-4 w-4" : "h-5 w-5";

  return (
    <button
      onClick={handleClick}
      disabled={busy}
      aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
      className={cn(
        "rounded-full p-1.5 transition-all",
        wishlisted
          ? "text-red-500 hover:text-red-400"
          : "text-muted-foreground hover:text-red-400",
        className
      )}
    >
      {busy ? (
        <Loader2 className={cn(iconSize, "animate-spin")} />
      ) : (
        <Heart
          className={cn(iconSize, wishlisted && "fill-current")}
        />
      )}
    </button>
  );
}
