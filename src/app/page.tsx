import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Search, Sparkles, Package, Star, TrendingUp } from "lucide-react";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { formatPrice } from "@/lib/utils";
import type { Asset, Category } from "@/types";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createServerSupabaseClient();

  // Fetch categories, featured assets, and latest assets in parallel
  const [catRes, featuredRes, latestRes] = await Promise.all([
    supabase
      .from("categories")
      .select("*")
      .eq("is_visible", true)
      .order("sort_order"),
    supabase
      .from("assets")
      .select("*")
      .eq("is_featured", true)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("assets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const categories: Category[] = catRes.data ?? [];
  const featured: Asset[] = featuredRes.data ?? [];
  const latest: Asset[] = latestRes.data ?? [];

  return (
    <div className="relative">
      {/* ─── Hero + Search ─── */}
      <section className="relative flex flex-col items-center justify-center overflow-hidden px-4 pt-16 pb-12 sm:pt-24 sm:pb-16">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(167,139,250,0.10),transparent_70%)]" />
        <div className="relative z-10 mx-auto max-w-2xl text-center">
          <p className="mb-4 inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary/60 px-3 py-1 text-xs text-muted-foreground backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-primary" />
            Premium Digital Assets
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
            Everything You Need to{" "}
            <span className="bg-gradient-to-r from-primary to-violet-300 bg-clip-text text-transparent">
              Create
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm text-muted-foreground sm:text-base">
            Browse premium digital assets — themes, brushes, textures, templates &amp; more — ready for production.
          </p>
        </div>

        {/* Search Bar */}
        <form
          action="/gallery"
          method="GET"
          className="relative z-10 mt-8 w-full max-w-lg"
        >
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              name="search"
              type="text"
              placeholder="Search assets — brushes, textures, themes..."
              className="w-full rounded-xl border border-border bg-card/80 py-3 pl-10 pr-4 text-sm shadow-sm backdrop-blur-sm placeholder:text-muted-foreground outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/20 transition-all"
            />
          </div>
        </form>
      </section>

      {/* ─── Categories ─── */}
      {categories.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <SectionHeader
            icon={<Package className="h-5 w-5" />}
            title="Browse Categories"
            href="/gallery"
          />
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link
                key={cat.slug}
                href={`/gallery?category=${cat.slug}`}
                className="group flex flex-col items-center rounded-xl border border-border bg-card/60 p-5 text-center transition-all hover:border-primary/40 hover:shadow-md hover:shadow-primary/5"
              >
                <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary transition-transform group-hover:scale-110">
                  <Package className="h-5 w-5" />
                </div>
                <span className="text-sm font-semibold">{cat.name}</span>
                {cat.description && (
                  <span className="mt-0.5 text-[11px] text-muted-foreground line-clamp-1">
                    {cat.description}
                  </span>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ─── Featured Products ─── */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6">
          <SectionHeader
            icon={<Star className="h-5 w-5" />}
            title="Featured"
            href="/gallery"
          />
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featured.map((asset) => (
              <ProductCard key={asset.id} asset={asset} />
            ))}
          </div>
        </section>
      )}

      {/* ─── Latest Products ─── */}
      {latest.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
          <SectionHeader
            icon={<TrendingUp className="h-5 w-5" />}
            title="Latest Additions"
            href="/gallery"
          />
          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {latest.map((asset) => (
              <ProductCard key={asset.id} asset={asset} />
            ))}
          </div>
        </section>
      )}

      {/* ─── Empty state ─── */}
      {latest.length === 0 && categories.length === 0 && (
        <section className="mx-auto max-w-lg px-4 pb-24 text-center">
          <Package className="mx-auto h-12 w-12 text-muted-foreground/30" />
          <p className="mt-4 text-muted-foreground">No products yet.</p>
          <p className="mt-1 text-sm text-muted-foreground/60">
            Assets will appear here once an admin publishes them.
          </p>
        </section>
      )}
    </div>
  );
}

/* ── Section Header ────────────────────────────────────────────────────────── */

function SectionHeader({
  icon,
  title,
  href,
}: {
  icon: React.ReactNode;
  title: string;
  href: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight">
        {icon}
        {title}
      </h2>
      <Link
        href={href}
        className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
      >
        View all
        <ArrowRight className="h-3 w-3" />
      </Link>
    </div>
  );
}

/* ── Product Card (server-rendered, no motion) ─────────────────────────────── */

function ProductCard({ asset }: { asset: Asset }) {
  return (
    <Link
      href={`/asset/${asset.id}`}
      className="group relative block overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/40 hover:shadow-lg hover:shadow-primary/5"
    >
      {/* Thumbnail */}
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        {asset.preview_url ? (
          <Image
            src={asset.preview_url}
            alt={asset.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Package className="h-8 w-8 text-muted-foreground/30" />
          </div>
        )}

        {/* Category badge */}
        <span className="absolute left-3 top-3 rounded-md bg-background/80 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide backdrop-blur-sm">
          {asset.category.replace("-", " ")}
        </span>

        {asset.is_featured && (
          <span className="absolute right-3 top-3 rounded-md bg-primary/90 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary-foreground">
            Featured
          </span>
        )}
      </div>

      {/* Info */}
      <div className="p-4">
        <h3 className="truncate text-sm font-semibold group-hover:text-primary transition-colors">
          {asset.name}
        </h3>
        <div className="mt-1.5 flex items-center justify-between text-xs text-muted-foreground">
          <span className="uppercase">{asset.format}</span>
          <span className="font-semibold text-foreground">
            {formatPrice(asset.price_cents)}
          </span>
        </div>
        {asset.tags && asset.tags.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {asset.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </Link>
  );
}
