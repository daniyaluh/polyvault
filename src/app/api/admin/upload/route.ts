import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { getPresignedUploadUrl } from "@/lib/r2/client";

/**
 * POST /api/admin/upload — Generate presigned R2 upload URL
 * Body: { key: string, contentType: string }
 */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { key, contentType } = body;

  if (!key || !contentType) {
    return NextResponse.json(
      { error: "key and contentType are required" },
      { status: 400 }
    );
  }

  try {
    const uploadUrl = await getPresignedUploadUrl(key, contentType);
    return NextResponse.json({ uploadUrl, key });
  } catch (err) {
    console.error("R2 presign error:", err);
    return NextResponse.json(
      { error: "Failed to generate upload URL" },
      { status: 500 }
    );
  }
}
