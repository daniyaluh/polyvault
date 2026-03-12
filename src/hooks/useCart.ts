"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Asset, CartItem } from "@/types";

const CART_KEY = "polyvault_cart";

// ---------- External store for cross-component sync ----------

let listeners: Array<() => void> = [];
let cachedSnapshot: CartItem[] = [];
const EMPTY: CartItem[] = [];

function subscribe(cb: () => void) {
  listeners.push(cb);
  return () => {
    listeners = listeners.filter((l) => l !== cb);
  };
}
function emitChange() {
  // Invalidate cache so next getSnapshot reads fresh data
  cachedSnapshot = null as unknown as CartItem[];
  listeners.forEach((l) => l());
}
function getSnapshot(): CartItem[] {
  if (typeof window === "undefined") return EMPTY;
  if (cachedSnapshot) return cachedSnapshot;
  try {
    const raw = localStorage.getItem(CART_KEY);
    cachedSnapshot = raw ? JSON.parse(raw) : EMPTY;
  } catch {
    cachedSnapshot = EMPTY;
  }
  return cachedSnapshot;
}
function getServerSnapshot(): CartItem[] {
  return EMPTY;
}

function persist(items: CartItem[]) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  emitChange();
}

// ---------- Hook ----------

export function useCart() {
  const items = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const addItem = useCallback((asset: Asset) => {
    const current = getSnapshot();
    if (current.some((i) => i.asset.id === asset.id)) return; // already in cart
    persist([...current, { asset, addedAt: Date.now() }]);
  }, []);

  const removeItem = useCallback((assetId: string) => {
    const current = getSnapshot();
    persist(current.filter((i) => i.asset.id !== assetId));
  }, []);

  const clearCart = useCallback(() => {
    persist([]);
  }, []);

  const isInCart = useCallback(
    (assetId: string) => items.some((i) => i.asset.id === assetId),
    [items]
  );

  const totalCents = items.reduce((sum, i) => sum + i.asset.price_cents, 0);

  return {
    items,
    count: items.length,
    totalCents,
    addItem,
    removeItem,
    clearCart,
    isInCart,
  };
}
