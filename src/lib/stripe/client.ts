import { loadStripe, type Stripe } from "@stripe/stripe-js";

// ---------------------------------------------------------------------------
// Browser-side Stripe.js (lazy singleton)
// ---------------------------------------------------------------------------

let stripePromise: Promise<Stripe | null>;

export function getStripe() {
  if (!stripePromise) {
    stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);
  }
  return stripePromise;
}
