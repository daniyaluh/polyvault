import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getStripeServer, STRIPE_WEBHOOK_SECRET } from "@/lib/stripe/server";
import { createAdminClient } from "@/lib/supabase/server";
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

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    const assetId = session.metadata?.asset_id;
    const userId = session.metadata?.user_id;

    if (!assetId || !userId) {
      console.error("Missing metadata in checkout session", session.id);
      return NextResponse.json({ received: true });
    }

    const supabase = await createAdminClient();

    // Idempotency: skip if purchase already exists
    const { data: existing } = await supabase
      .from("purchases")
      .select("id")
      .eq("stripe_payment_intent_id", session.payment_intent as string)
      .single();

    if (!existing) {
      await supabase.from("purchases").insert({
        user_id: userId,
        asset_id: assetId,
        stripe_payment_intent_id: session.payment_intent as string,
        amount_cents: session.amount_total ?? 0,
        currency: session.currency ?? "usd",
        status: "completed",
        download_count: 0,
        max_downloads: 5,
      });
    }
  }

  return NextResponse.json({ received: true });
}
