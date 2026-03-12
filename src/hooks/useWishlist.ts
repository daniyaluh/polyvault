"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useAuth } from "./useAuth";
import type { WishlistItem } from "@/types";

/**
 * Hook to manage the user's wishlist (Supabase-backed).
 * Falls back to empty when not authenticated.
 */
export function useWishlist() {
  const { user } = useAuth();
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(false);

  // Fetch wishlist when user changes
  useEffect(() => {
    if (!user) {
      setItems([]);
      return;
    }
    setLoading(true);
    const supabase = createClient();
    supabase
      .from("wishlists")
      .select("*, assets(*)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setItems((data as WishlistItem[]) ?? []);
        setLoading(false);
      });
  }, [user]);

  const addToWishlist = useCallback(
    async (assetId: string) => {
      if (!user) return;
      const supabase = createClient();
      const { data, error } = await supabase
        .from("wishlists")
        .insert({ user_id: user.id, asset_id: assetId })
        .select("*, assets(*)")
        .single();
      if (!error && data) {
        setItems((prev) => [data as WishlistItem, ...prev]);
      }
    },
    [user]
  );

  const removeFromWishlist = useCallback(
    async (assetId: string) => {
      if (!user) return;
      const supabase = createClient();
      await supabase
        .from("wishlists")
        .delete()
        .eq("user_id", user.id)
        .eq("asset_id", assetId);
      setItems((prev) => prev.filter((w) => w.asset_id !== assetId));
    },
    [user]
  );

  const isWishlisted = useCallback(
    (assetId: string) => items.some((w) => w.asset_id === assetId),
    [items]
  );

  const toggleWishlist = useCallback(
    async (assetId: string) => {
      if (isWishlisted(assetId)) {
        await removeFromWishlist(assetId);
      } else {
        await addToWishlist(assetId);
      }
    },
    [isWishlisted, addToWishlist, removeFromWishlist]
  );

  return {
    items,
    loading,
    addToWishlist,
    removeFromWishlist,
    isWishlisted,
    toggleWishlist,
  };
}
