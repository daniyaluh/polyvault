import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { GalleryFilters } from "@/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const filters: GalleryFilters = {
    category: searchParams.get("category") ?? undefined,
    format: searchParams.get("format") ?? undefined,
    search: searchParams.get("search") ?? undefined,
    sortBy: (searchParams.get("sortBy") as GalleryFilters["sortBy"]) ?? "newest",
    page: parseInt(searchParams.get("page") ?? "1", 10),
    limit: Math.min(parseInt(searchParams.get("limit") ?? "20", 10), 50),
  };

  const supabase = await createServerSupabaseClient();

  let query = supabase
    .from("assets")
    .select("*", { count: "exact" });

  // Apply filters
  if (filters.category) {
    query = query.eq("category", filters.category);
  }
  if (filters.format) {
    query = query.eq("format", filters.format);
  }
  if (filters.search) {
    // Search by name, description, and tags using OR
    const term = `%${filters.search}%`;
    query = query.or(`name.ilike.${term},description.ilike.${term},tags.cs.{${filters.search.toLowerCase()}}`);
  }
  if (filters.minPrice !== undefined) {
    query = query.gte("price_cents", filters.minPrice);
  }
  if (filters.maxPrice !== undefined) {
    query = query.lte("price_cents", filters.maxPrice);
  }

  // Sorting
  switch (filters.sortBy) {
    case "price_asc":
      query = query.order("price_cents", { ascending: true });
      break;
    case "price_desc":
      query = query.order("price_cents", { ascending: false });
      break;
    case "popular":
      query = query.order("is_featured", { ascending: false }).order("created_at", { ascending: false });
      break;
    default:
      query = query.order("created_at", { ascending: false });
  }

  // Pagination
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const from = (page - 1) * limit;
  query = query.range(from, from + limit - 1);

  const { data, count, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    data,
    total: count ?? 0,
    page,
    limit,
    hasMore: (count ?? 0) > from + limit,
  });
}
