"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export function CheckoutSuccessFinalizer() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const checkout = searchParams.get("checkout");
    if (checkout !== "success") {
      return;
    }

    const sessionId = searchParams.get("session_id");

    const finalize = async () => {
      try {
        await fetch("/api/checkout/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
      } catch {
        // Keep page usable even if fallback fulfillment fails.
      } finally {
        router.replace("/dashboard");
        router.refresh();
      }
    };

    void finalize();
  }, [router, searchParams]);

  return null;
}
