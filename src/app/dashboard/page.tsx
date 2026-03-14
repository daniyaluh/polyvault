import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatPrice, formatFileSize } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Download, Package, User, Library, Clock, Heart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getStripeServer } from "@/lib/stripe/server";
import { fulfillCheckoutSession } from "@/lib/stripe/fulfillment";

type DashboardSearchParams = {
  checkout?: string;
  session_id?: string;
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<DashboardSearchParams>;
}) {
  const supabase = await createServerSupabaseClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login");
  }

  const resolvedSearchParams = searchParams ? await searchParams : undefined;
  const checkoutParam = resolvedSearchParams?.checkout;
  const sessionIdParam = resolvedSearchParams?.session_id;

  if (checkoutParam === "success") {
    try {
      const stripe = getStripeServer();
      let candidateSessionId = sessionIdParam;

      if (!candidateSessionId) {
        const { data: profileForSession } = await supabase
          .from("user_profiles")
          .select("stripe_customer_id")
          .eq("id", user.id)
          .single();

        const customerId = profileForSession?.stripe_customer_id;
        if (customerId) {
          const list = await stripe.checkout.sessions.list({ customer: customerId, limit: 10 });
          const candidate = list.data.find(
            (s) => s.payment_status === "paid" && s.metadata?.user_id === user.id
          );
          candidateSessionId = candidate?.id;
        }
      }

      if (candidateSessionId) {
        const session = await stripe.checkout.sessions.retrieve(candidateSessionId);
        if (session.metadata?.user_id === user.id) {
          await fulfillCheckoutSession(session);
        }
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown error";
      console.error("Dashboard checkout fulfillment fallback failed", message);
    }
  }

  // Fetch profile
  const { data: profile } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Fetch purchases with asset details
  const { data: purchases } = await supabase
    .from("purchases")
    .select("*, assets(*)")
    .eq("user_id", user.id)
    .eq("status", "completed")
    .order("created_at", { ascending: false });

  // Fetch wishlist count
  const { count: wishlistCount } = await supabase
    .from("wishlists")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id);

  const totalSpent = (purchases ?? []).reduce(
    (sum: number, p: Record<string, unknown>) => sum + (p.amount_cents as number),
    0
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Profile header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <User className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-xl font-bold">
            {profile?.display_name || "User"}
          </h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <div className="rounded-xl border border-border bg-card/50 p-4 text-center">
          <p className="text-2xl font-bold">{purchases?.length ?? 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Purchases</p>
        </div>
        <div className="rounded-xl border border-border bg-card/50 p-4 text-center">
          <p className="text-2xl font-bold">{formatPrice(totalSpent)}</p>
          <p className="text-xs text-muted-foreground mt-1">Total Spent</p>
        </div>
        <div className="rounded-xl border border-border bg-card/50 p-4 text-center">
          <p className="text-2xl font-bold">{wishlistCount ?? 0}</p>
          <p className="text-xs text-muted-foreground mt-1">Wishlist Items</p>
        </div>
        <div className="rounded-xl border border-border bg-card/50 p-4 text-center">
          <p className="text-2xl font-bold">
            {new Date(user.created_at).toLocaleDateString("en-US", {
              month: "short",
              year: "numeric",
            })}
          </p>
          <p className="text-xs text-muted-foreground mt-1">Member Since</p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="flex gap-3 mb-8">
        <Link href="/wishlist">
          <Button variant="outline" size="sm">
            <Heart className="mr-1.5 h-3.5 w-3.5" />
            Wishlist
          </Button>
        </Link>
        <Link href="/cart">
          <Button variant="outline" size="sm">
            <Package className="mr-1.5 h-3.5 w-3.5" />
            Cart
          </Button>
        </Link>
        <Link href="/gallery">
          <Button variant="outline" size="sm">
            <Library className="mr-1.5 h-3.5 w-3.5" />
            Browse Gallery
          </Button>
        </Link>
      </div>

      <Separator className="mb-8" />

      {/* My Downloads / Library */}
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold mb-4">
          <Download className="h-5 w-5" />
          My Downloads
        </h2>
        <p className="text-sm text-muted-foreground mb-6">
          Access your purchased assets. Each purchase includes up to 5 downloads.
        </p>

        {!purchases || purchases.length === 0 ? (
          <div className="rounded-xl border border-border bg-card/50 p-8 text-center">
            <Library className="mx-auto h-10 w-10 text-muted-foreground/30" />
            <p className="mt-3 text-muted-foreground">No purchases yet.</p>
            <Link href="/gallery">
              <Button variant="outline" className="mt-4">
                Browse Gallery
              </Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {purchases.map((purchase: Record<string, unknown>) => {
              const asset = purchase.assets as Record<string, unknown> | null;
              const downloadsLeft =
                (purchase.max_downloads as number) - (purchase.download_count as number);
              const dateStr = new Date(purchase.created_at as string).toLocaleDateString(
                "en-US",
                { month: "short", day: "numeric", year: "numeric" }
              );

              return (
                <div
                  key={purchase.id as string}
                  className="flex gap-4 rounded-xl border border-border bg-card/50 p-4"
                >
                  {/* Asset thumbnail */}
                  <Link
                    href={`/asset/${purchase.asset_id as string}`}
                    className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-muted"
                  >
                    {asset?.preview_url ? (
                      <Image
                        src={asset.preview_url as string}
                        alt={(asset?.name as string) || "Asset"}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Package className="h-6 w-6 text-muted-foreground" />
                      </div>
                    )}
                  </Link>

                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/asset/${purchase.asset_id as string}`}
                      className="font-medium text-sm hover:text-primary transition-colors truncate block"
                    >
                      {(asset?.name as string) || "Unknown Asset"}
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {(asset?.format as string)?.toUpperCase()} •{" "}
                      {formatFileSize((asset?.file_size_bytes as number) || 0)}
                    </p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {dateStr}
                      </span>
                      <Badge variant="secondary" className="text-[10px]">
                        {downloadsLeft > 0
                          ? `${downloadsLeft} download${downloadsLeft !== 1 ? "s" : ""} left`
                          : "Limit reached"}
                      </Badge>
                    </div>
                    <Link
                      href={`/api/download/${purchase.asset_id as string}`}
                      className="mt-2 inline-block"
                    >
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={downloadsLeft <= 0}
                      >
                        <Download className="h-3.5 w-3.5 mr-1" />
                        Download
                      </Button>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
