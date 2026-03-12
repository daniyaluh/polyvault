import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * GET /api/admin/assets — List all assets (admin only)
 */
export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("assets")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

/**
 * POST /api/admin/assets — Create a new asset
 */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("assets")
    .insert({
      name: body.name,
      slug: body.slug,
      description: body.description,
      category: body.category,
      format: body.format,
      license: body.license,
      price_cents: body.price_cents,
      preview_url: body.preview_url,
      model_preview_url: body.model_preview_url || null,
      video_preview_url: body.video_preview_url || null,
      file_key: body.file_key,
      file_size_bytes: body.file_size_bytes,
      poly_count: body.poly_count || null,
      resolution: body.resolution || null,
      tags: body.tags ?? [],
      preview_images: body.preview_images ?? [],
      is_featured: body.is_featured ?? false,
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data }, { status: 201 });
}
