import Stripe from "stripe";

// ---------------------------------------------------------------------------
// Server-side Stripe SDK (lazy singleton)
// ---------------------------------------------------------------------------
// Lazily initialized to avoid build-time errors when env vars aren't set.
// ---------------------------------------------------------------------------

let _stripe: Stripe | null = null;

export function getStripeServer(): Stripe {
  if (!_stripe) {
    _stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
      apiVersion: "2026-01-28.clover",
      typescript: true,
    });
  }
  return _stripe;
}

/** Webhook signature verification secret. */
export const STRIPE_WEBHOOK_SECRET = process.env.STRIPE_WEBHOOK_SECRET!;
