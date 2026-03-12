"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Download, Loader2, LogIn } from "lucide-react";

interface PurchaseButtonProps {
  assetId: string;
  assetName: string;
}

export function PurchaseButton({ assetId, assetName }: PurchaseButtonProps) {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handlePurchase() {
    if (!user) {
      router.push("/auth/login");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assetId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Checkout failed");
      }

      // Redirect to Stripe Checkout
      if (data.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error("Purchase error:", err);
      alert(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (authLoading) {
    return (
      <Button disabled className="w-full">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading...
      </Button>
    );
  }

  if (!user) {
    return (
      <Button onClick={() => router.push("/auth/login")} className="w-full">
        <LogIn className="mr-2 h-4 w-4" />
        Sign In to Purchase
      </Button>
    );
  }

  return (
    <Button onClick={handlePurchase} disabled={loading} className="w-full">
      {loading ? (
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      ) : (
        <Download className="mr-2 h-4 w-4" />
      )}
      {loading ? "Redirecting to Checkout..." : `Purchase ${assetName}`}
    </Button>
  );
}
