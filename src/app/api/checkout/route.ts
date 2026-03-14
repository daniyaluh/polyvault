import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getStripeServer } from "@/lib/stripe/server";

/**
 * POST /api/checkout
 *
 * Creates a Stripe Checkout Session for one or more assets.
 * Body: { assetIds: string[] }
 *
 * Backwards-compatible: also accepts { assetId: string } for single-item.
 */
export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();

  const configuredSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto");
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedOrigin =
    forwardedProto && forwardedHost ? `${forwardedProto}://${forwardedHost}` : null;
  const requestOrigin = new URL(request.url).origin;
  const baseOrigin = (configuredSiteUrl || forwardedOrigin || requestOrigin).replace(/\/$/, "");

  // Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const assetIds: string[] = body.assetIds ?? (body.assetId ? [body.assetId] : []);

  if (assetIds.length === 0) {
    return NextResponse.json({ error: "No assets specified" }, { status: 400 });
  }

  // Fetch all assets
  const { data: assets, error } = await supabase
    .from("assets")
    .select("id, name, price_cents, preview_url")
    .in("id", assetIds);

  if (error || !assets || assets.length === 0) {
    return NextResponse.json({ error: "Assets not found" }, { status: 404 });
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

  // Create Checkout Session with one line item per asset
  const line_items = assets.map((asset) => ({
    price_data: {
      currency: "usd",
      unit_amount: asset.price_cents,
      product_data: {
        name: asset.name,
        images: asset.preview_url ? [`${baseOrigin}${asset.preview_url}`] : [],
      },
    },
    quantity: 1,
  }));

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "payment",
    line_items,
    metadata: {
      asset_ids: JSON.stringify(assets.map((a) => a.id)),
      user_id: user.id,
    },
    success_url: `${baseOrigin}/dashboard?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${baseOrigin}/cart?checkout=cancelled`,
  });

  return NextResponse.json({ url: session.url });
}
