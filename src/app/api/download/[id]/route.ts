import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getPresignedDownloadUrl } from "@/lib/r2/client";

/**
 * GET /api/download/[id]
 *
 * Generates a secure, time-limited download URL for a purchased asset.
 * Requirements:
 *   1. User must be authenticated.
 *   2. A completed purchase record must exist.
 *   3. Download count must not exceed max_downloads.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: assetId } = await params;
  const supabase = await createServerSupabaseClient();

  // 1 — Auth check
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // 2 — Verify purchase
  const { data: purchase, error: purchaseErr } = await supabase
    .from("purchases")
    .select("*")
    .eq("user_id", user.id)
    .eq("asset_id", assetId)
    .eq("status", "completed")
    .single();

  if (purchaseErr || !purchase) {
    return NextResponse.json(
      { error: "No valid purchase found for this asset." },
      { status: 403 }
    );
  }

  // 3 — Download limit
  if (purchase.download_count >= purchase.max_downloads) {
    return NextResponse.json(
      { error: "Download limit reached. Contact support for assistance." },
      { status: 403 }
    );
  }

  // 4 — Get asset file_key
  const { data: asset, error: assetErr } = await supabase
    .from("assets")
    .select("file_key, name, format")
    .eq("id", assetId)
    .single();

  if (assetErr || !asset) {
    return NextResponse.json({ error: "Asset not found." }, { status: 404 });
  }

  // 5 — Generate presigned URL (1-hour expiry)
  const downloadUrl = await getPresignedDownloadUrl(asset.file_key, 3600);

  // 6 — Increment download count
  await supabase
    .from("purchases")
    .update({ download_count: purchase.download_count + 1 })
    .eq("id", purchase.id);

  return NextResponse.json({
    url: downloadUrl,
    filename: `${asset.name}.${asset.format}`,
  });
}
