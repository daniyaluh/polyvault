import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

/**
 * PUT /api/admin/assets/[id] — Update an asset
 */
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const body = await request.json();
  const supabase = await createServerSupabaseClient();

  const { data, error } = await supabase
    .from("assets")
    .update({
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
      is_featured: body.is_featured ?? false,
    })
    .eq("id", id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

/**
 * DELETE /api/admin/assets/[id] — Delete an asset
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const { error } = await supabase.from("assets").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
