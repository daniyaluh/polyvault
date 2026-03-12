import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Package, DollarSign, Users, TrendingUp } from "lucide-react";
import { formatPrice } from "@/lib/utils";

export default async function AdminDashboard() {
  const supabase = await createServerSupabaseClient();

  // Parallel data fetching
  const [assetsRes, purchasesRes, usersRes] = await Promise.all([
    supabase.from("assets").select("*", { count: "exact", head: true }),
    supabase.from("purchases").select("amount_cents, status"),
    supabase.from("user_profiles").select("*", { count: "exact", head: true }),
  ]);

  const totalAssets = assetsRes.count ?? 0;
  const totalUsers = usersRes.count ?? 0;

  const purchases = purchasesRes.data ?? [];
  const completedPurchases = purchases.filter((p) => p.status === "completed");
  const totalRevenue = completedPurchases.reduce(
    (sum, p) => sum + p.amount_cents,
    0
  );

  const stats = [
    {
      label: "Total Assets",
      value: totalAssets.toString(),
      icon: Package,
      color: "text-blue-400",
    },
    {
      label: "Revenue",
      value: formatPrice(totalRevenue),
      icon: DollarSign,
      color: "text-green-400",
    },
    {
      label: "Orders",
      value: completedPurchases.length.toString(),
      icon: TrendingUp,
      color: "text-violet-400",
    },
    {
      label: "Users",
      value: totalUsers.toString(),
      icon: Users,
      color: "text-amber-400",
    },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-6">Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="bg-card/60 backdrop-blur">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.label}
              </CardTitle>
              <stat.icon className={cn("h-4 w-4", stat.color)} />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card className="bg-card/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-base">Recent Orders</CardTitle>
          </CardHeader>
          <CardContent>
            {completedPurchases.length === 0 ? (
              <p className="text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <p className="text-sm text-muted-foreground">
                {completedPurchases.length} completed order(s) —{" "}
                {formatPrice(totalRevenue)} total.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <a
              href="/admin/upload"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Package className="h-4 w-4" /> Upload new asset
            </a>
            <a
              href="/admin/assets"
              className="inline-flex items-center gap-2 text-sm text-primary hover:underline"
            >
              <Package className="h-4 w-4" /> Manage assets
            </a>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}
