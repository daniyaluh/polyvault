import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getStripeServer } from "@/lib/stripe/server";
import { fulfillCheckoutSession } from "@/lib/stripe/fulfillment";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const requestedSessionId = typeof body?.sessionId === "string" ? body.sessionId : undefined;

  const stripe = getStripeServer();

  try {
    let sessionId = requestedSessionId;

    if (!sessionId) {
      const { data: profile } = await supabase
        .from("user_profiles")
        .select("stripe_customer_id")
        .eq("id", user.id)
        .single();

      const customerId = profile?.stripe_customer_id;
      if (!customerId) {
        return NextResponse.json({ fulfilled: false, reason: "no_customer" });
      }

      const list = await stripe.checkout.sessions.list({ customer: customerId, limit: 10 });
      const candidate = list.data.find(
        (s) => s.payment_status === "paid" && s.metadata?.user_id === user.id
      );

      if (!candidate) {
        return NextResponse.json({ fulfilled: false, reason: "no_paid_session" });
      }

      sessionId = candidate.id;
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    if (session.metadata?.user_id !== user.id) {
      return NextResponse.json({ fulfilled: false, reason: "user_mismatch" }, { status: 403 });
    }

    const result = await fulfillCheckoutSession(session);
    return NextResponse.json({ fulfilled: result.ok, reason: result.reason, sessionId: session.id });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error("Checkout confirmation failed", message);
    return NextResponse.json({ error: "Unable to confirm checkout" }, { status: 500 });
  }
}
