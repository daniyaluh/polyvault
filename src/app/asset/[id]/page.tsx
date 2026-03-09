import { notFound } from "next/navigation";
import { DynamicAssetViewer } from "@/components/canvas/DynamicAssetViewer";
import { PriceTag } from "@/components/shared/PriceTag";
import { VFXPlayer } from "@/components/shared/VFXPlayer";
import { formatFileSize } from "@/lib/utils";
import { Download, ShieldCheck, Tag } from "lucide-react";

function ViewerSkeleton() {
  return (
    <div className="aspect-[4/3] animate-pulse rounded-xl bg-muted" />
  );
}

// TODO: Replace with real Supabase query
async function getAsset(id: string) {
  // Placeholder
  const demo = {
    id,
    slug: "mech-suit-alpha",
    name: "Mech Suit Alpha",
    description:
      "Highly detailed mech suit — 256K polys with PBR materials. Includes diffuse, normal, roughness, and metallic maps. Rigged for Unreal Engine 5 Mannequin skeleton.\n\nPerfect for AAA-quality cinematics, game assets, or architectural visualization.",
    category: "3d-model" as const,
    format: "glb" as const,
    license: "commercial" as const,
    price_cents: 4900,
    preview_url: "/placeholder/thumb-1.jpg",
    model_preview_url: "/placeholder/mech.glb",
    video_preview_url: undefined as string | undefined,
    file_key: "assets/full/mech-suit-alpha.glb",
    file_size_bytes: 52_428_800,
    poly_count: 256_000,
    tags: ["mech", "sci-fi", "unreal", "pbr", "rigged"],
    is_featured: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };
  return demo;
}

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AssetDetailPage({ params }: PageProps) {
  const { id } = await params;
  const asset = await getAsset(id);
  if (!asset) notFound();

  const is3D = ["glb", "gltf", "obj"].includes(asset.format);
  const isVideo = ["mp4", "mov"].includes(asset.format);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        {/* ─── Preview Column ─── */}
        <div>
          {is3D && asset.model_preview_url && (
            <DynamicAssetViewer modelUrl={asset.model_preview_url} />
          )}
          {isVideo && asset.video_preview_url && (
            <VFXPlayer
              src={asset.video_preview_url}
              poster={asset.preview_url}
              className="aspect-video rounded-xl overflow-hidden border border-border"
            />
          )}
          {!is3D && !isVideo && (
            <ViewerSkeleton />
          )}
        </div>

        {/* ─── Info Column ─── */}
        <aside className="flex flex-col gap-6">
          <div>
            <span className="mb-2 inline-block rounded-md bg-secondary px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {asset.category.replace("-", " ")}
            </span>
            <h1 className="text-2xl font-bold tracking-tight">{asset.name}</h1>
          </div>

          <PriceTag cents={asset.price_cents} className="self-start text-lg" />

          {/* Purchase CTA */}
          <button className="flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98]">
            <Download className="h-4 w-4" />
            Purchase &amp; Download
          </button>

          {/* Metadata */}
          <div className="space-y-3 rounded-xl border border-border bg-card/50 p-4 text-sm">
            <MetaRow label="Format" value={asset.format.toUpperCase()} />
            <MetaRow label="File Size" value={formatFileSize(asset.file_size_bytes)} />
            {asset.poly_count && (
              <MetaRow label="Polygons" value={asset.poly_count.toLocaleString()} />
            )}
            <MetaRow
              label="License"
              value={
                <span className="inline-flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  {asset.license.charAt(0).toUpperCase() + asset.license.slice(1)}
                </span>
              }
            />
          </div>

          {/* Tags */}
          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <Tag className="h-3 w-3" /> Tags
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {asset.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-border bg-secondary/50 px-2.5 py-0.5 text-[11px] text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="mb-2 text-xs font-medium text-muted-foreground">
              Description
            </h4>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {asset.description}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

function MetaRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  );
}
