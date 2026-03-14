import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/server";

type FulfillResult = {
  ok: boolean;
  reason?: string;
};

function extractAssetIds(session: Stripe.Checkout.Session): string[] {
  if (session.metadata?.asset_ids) {
    try {
      const parsed = JSON.parse(session.metadata.asset_ids);
      if (Array.isArray(parsed)) {
        return parsed.filter((v): v is string => typeof v === "string" && v.length > 0);
      }
    } catch {
      return [];
    }
  }

  if (session.metadata?.asset_id) {
    return [session.metadata.asset_id];
  }

  return [];
}

export async function fulfillCheckoutSession(session: Stripe.Checkout.Session): Promise<FulfillResult> {
  const userId = session.metadata?.user_id;
  const assetIds = extractAssetIds(session);

  if (!userId || assetIds.length === 0) {
    return { ok: false, reason: "missing_metadata" };
  }

  if (session.payment_status !== "paid") {
    return { ok: false, reason: "unpaid_session" };
  }

  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? session.id);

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

  const supabase = await createAdminClient();
  const { error } = await supabase
    .from("purchases")
    .upsert(rows, { onConflict: "user_id,asset_id", ignoreDuplicates: true });

  if (error) {
    console.error("Failed to fulfill checkout session", session.id, error.message);
    return { ok: false, reason: "db_error" };
  }

  return { ok: true };
}
