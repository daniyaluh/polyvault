"use client";

import Image from "next/image";
import Link from "next/link";
import { ShoppingCart, Trash2, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { useCart } from "@/hooks/useCart";
import { useAuth } from "@/hooks/useAuth";
import { formatPrice } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function CartPage() {
  const { items, totalCents, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [checkingOut, setCheckingOut] = useState(false);

  async function handleCheckout() {
    if (!user) {
      router.push("/auth/login");
      return;
    }

    if (items.length === 0) return;

    setCheckingOut(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetIds: items.map((i) => i.asset.id) }),
      });
      const data = await res.json();
      if (data.url) {
        clearCart();
        window.location.href = data.url;
      }
    } catch (err) {
      console.error("Checkout error:", err);
      alert("Something went wrong. Please try again.");
    } finally {
      setCheckingOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <ShoppingCart className="h-6 w-6" />
          Shopping Cart
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {items.length === 0
            ? "Your cart is empty."
            : `${items.length} item${items.length !== 1 ? "s" : ""} in your cart.`}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-border bg-card/50 p-12 text-center">
          <ShoppingCart className="mx-auto h-12 w-12 text-muted-foreground/30" />
          <p className="mt-4 text-muted-foreground">Nothing here yet.</p>
          <Link href="/gallery">
            <Button variant="outline" className="mt-4">
              Browse Gallery
            </Button>
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
          {/* Cart Items */}
          <div className="space-y-3">
            {items.map((item) => (
              <div
                key={item.asset.id}
                className="flex items-center gap-4 rounded-xl border border-border bg-card/50 p-4"
              >
                <Link
                  href={`/asset/${item.asset.id}`}
                  className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-muted"
                >
                  <Image
                    src={item.asset.preview_url}
                    alt={item.asset.name}
                    fill
                    className="object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <Link
                    href={`/asset/${item.asset.id}`}
                    className="text-sm font-medium hover:text-primary transition-colors truncate block"
                  >
                    {item.asset.name}
                  </Link>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {item.asset.category.replace("-", " ")} •{" "}
                    {item.asset.format.toUpperCase()}
                  </p>
                </div>

                <span className="text-sm font-semibold shrink-0">
                  {formatPrice(item.asset.price_cents)}
                </span>

                <button
                  onClick={() => removeItem(item.asset.id)}
                  className="rounded-md p-1.5 text-muted-foreground hover:text-destructive transition-colors"
                  aria-label="Remove item"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}

            <button
              onClick={clearCart}
              className="text-xs text-muted-foreground hover:text-destructive transition-colors"
            >
              Clear cart
            </button>
          </div>

          {/* Order Summary */}
          <div className="rounded-xl border border-border bg-card/50 p-6 h-fit">
            <h3 className="text-sm font-semibold mb-4">Order Summary</h3>

            <div className="space-y-2 text-sm">
              {items.map((item) => (
                <div key={item.asset.id} className="flex justify-between">
                  <span className="text-muted-foreground truncate mr-4">
                    {item.asset.name}
                  </span>
                  <span>{formatPrice(item.asset.price_cents)}</span>
                </div>
              ))}
            </div>

            <Separator className="my-4" />

            <div className="flex justify-between text-sm font-semibold">
              <span>Total</span>
              <span>{formatPrice(totalCents)}</span>
            </div>

            <Button
              onClick={handleCheckout}
              disabled={checkingOut}
              className="w-full mt-4"
            >
              {checkingOut ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <ArrowRight className="mr-2 h-4 w-4" />
              )}
              {checkingOut ? "Processing…" : "Checkout"}
            </Button>

            {!user && (
              <p className="mt-2 text-center text-xs text-muted-foreground">
                You&apos;ll need to sign in to complete your purchase.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
