import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getStripeServer } from "@/lib/stripe/server";

/**
 * POST /api/checkout
 *
 * Creates a Stripe Checkout Session for a single asset.
 * Body: { assetId: string }
 */
export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { assetId } = (await request.json()) as { assetId: string };

  // Fetch asset
  const { data: asset, error } = await supabase
    .from("assets")
    .select("id, name, price_cents, preview_url")
    .eq("id", assetId)
    .single();

  if (error || !asset) {
    return NextResponse.json({ error: "Asset not found" }, { status: 404 });
  }

  // Resolve or create Stripe customer
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  const stripe = getStripeServer();

  let customerId = profile?.stripe_customer_id;

  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email!,
      metadata: { supabase_uid: user.id },
    });
    customerId = customer.id;

    await supabase
      .from("user_profiles")
      .update({ stripe_customer_id: customerId })
      .eq("id", user.id);
  }

  // Create Checkout Session
  const origin = new URL(request.url).origin;

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "payment",
    line_items: [
      {
        price_data: {
          currency: "usd",
          unit_amount: asset.price_cents,
          product_data: {
            name: asset.name,
            images: asset.preview_url ? [`${origin}${asset.preview_url}`] : [],
          },
        },
        quantity: 1,
      },
    ],
    metadata: {
      asset_id: asset.id,
      user_id: user.id,
    },
    success_url: `${origin}/asset/${asset.id}?checkout=success`,
    cancel_url: `${origin}/asset/${asset.id}?checkout=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
