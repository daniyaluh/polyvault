import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AdminSettingsPage() {
  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight mb-2">Settings</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Platform configuration and environment status.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="bg-card/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-base">Supabase</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-1">
            <p>
              <span className="font-medium text-foreground">URL: </span>
              {process.env.NEXT_PUBLIC_SUPABASE_URL ? "✓ Configured" : "✗ Missing"}
            </p>
            <p>
              <span className="font-medium text-foreground">Anon key: </span>
              {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? "✓ Configured" : "✗ Missing"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-base">Cloudflare R2</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-1">
            <p>
              <span className="font-medium text-foreground">Bucket: </span>
              {process.env.R2_BUCKET_NAME ?? "Not set"}
            </p>
            <p>
              <span className="font-medium text-foreground">Endpoint: </span>
              {process.env.R2_ACCOUNT_ID ? "✓ Configured" : "✗ Missing"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-base">Stripe</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-1">
            <p>
              <span className="font-medium text-foreground">Mode: </span>
              {process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_test")
                ? "Test"
                : "Live"}
            </p>
            <p>
              <span className="font-medium text-foreground">Webhook: </span>
              {process.env.STRIPE_WEBHOOK_SECRET &&
              process.env.STRIPE_WEBHOOK_SECRET !== "whsec_REPLACE_ME"
                ? "✓ Configured"
                : "⚠ Not set"}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-card/60 backdrop-blur">
          <CardHeader>
            <CardTitle className="text-base">Webhook Setup</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>For local testing, run:</p>
            <code className="block rounded bg-secondary px-3 py-2 text-xs font-mono">
              stripe listen --forward-to localhost:3000/api/webhooks/stripe
            </code>
            <p className="text-xs">
              Copy the <code className="text-primary">whsec_...</code> secret
              into your .env.local file.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
