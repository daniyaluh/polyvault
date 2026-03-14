import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getStripeServer, STRIPE_WEBHOOK_SECRET } from "@/lib/stripe/server";
import { fulfillCheckoutSession } from "@/lib/stripe/fulfillment";
import type Stripe from "stripe";

/**
 * POST /api/webhooks/stripe
 *
 * Handles Stripe webhook events.
 * Primary event: checkout.session.completed → create purchase record.
 */
export async function POST(request: Request) {
  const body = await request.text();
  const headersList = await headers();
  const signature = headersList.get("stripe-signature")!;

  let event: Stripe.Event;

  const stripe = getStripeServer();

  try {
    event = stripe.webhooks.constructEvent(body, signature, STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`Stripe webhook verification failed: ${message}`);
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;

    const result = await fulfillCheckoutSession(session);
    if (!result.ok) {
      console.error("Checkout fulfillment skipped/failed", session.id, result.reason);
    }
  }

  return NextResponse.json({ received: true });
}
