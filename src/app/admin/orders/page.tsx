import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default async function AdminOrdersPage() {
  const supabase = await createServerSupabaseClient();

  // Fetch all purchases with asset and user info
  const { data: purchases } = await supabase
    .from("purchases")
    .select(`
      *,
      user_profiles:user_id ( email, display_name ),
      assets:asset_id ( name, slug )
    `)
    .order("created_at", { ascending: false })
    .limit(100);

  const statusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-500/20 text-green-300";
      case "pending":
        return "bg-amber-500/20 text-amber-300";
      case "refunded":
        return "bg-blue-500/20 text-blue-300";
      case "failed":
        return "bg-red-500/20 text-red-300";
      default:
        return "";
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-2">Orders</h1>
      <p className="text-sm text-muted-foreground mb-6">
        All purchases across the platform.
      </p>

      {!purchases || purchases.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <p className="text-sm">No orders yet.</p>
        </div>
      ) : (
        <div className="rounded-lg border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Customer</TableHead>
                <TableHead>Asset</TableHead>
                <TableHead className="text-right">Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Downloads</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchases.map((p: Record<string, unknown>) => {
                const user = p.user_profiles as Record<string, string> | null;
                const asset = p.assets as Record<string, string> | null;
                return (
                  <TableRow key={p.id as string}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">
                          {user?.display_name ?? "Unknown"}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {user?.email ?? "—"}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm">
                      {asset?.name ?? "Deleted asset"}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatPrice(p.amount_cents as number)}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="secondary"
                        className={statusColor(p.status as string)}
                      >
                        {p.status as string}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {p.download_count as number}/{p.max_downloads as number}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(p.created_at as string).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
