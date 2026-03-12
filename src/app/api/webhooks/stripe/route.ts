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

    const userId = session.metadata?.user_id;

    // Support both multi-asset (asset_ids JSON array) and legacy single-asset (asset_id)
    let assetIds: string[] = [];
    if (session.metadata?.asset_ids) {
      try {
        assetIds = JSON.parse(session.metadata.asset_ids);
      } catch {
        console.error("Failed to parse asset_ids metadata", session.id);
      }
    } else if (session.metadata?.asset_id) {
      assetIds = [session.metadata.asset_id];
    }

    if (assetIds.length === 0 || !userId) {
      console.error("Missing metadata in checkout session", session.id);
      return NextResponse.json({ received: true });
    }

    const supabase = await createAdminClient();
    const paymentIntentId = session.payment_intent as string;

    // Idempotency: skip if any purchase with this payment intent already exists
    const { data: existing } = await supabase
      .from("purchases")
      .select("id")
      .eq("stripe_payment_intent_id", paymentIntentId)
      .limit(1);

    if (!existing || existing.length === 0) {
      // Split total evenly or attribute full amount to each (total for reporting)
      const perAssetCents = Math.round((session.amount_total ?? 0) / assetIds.length);

      const rows = assetIds.map((assetId) => ({
        user_id: userId,
        asset_id: assetId,
        stripe_payment_intent_id: paymentIntentId,
        amount_cents: perAssetCents,
        currency: session.currency ?? "usd",
        status: "completed",
        download_count: 0,
        max_downloads: 5,
      }));

      await supabase.from("purchases").insert(rows);
    }
  }

  return NextResponse.json({ received: true });
}
