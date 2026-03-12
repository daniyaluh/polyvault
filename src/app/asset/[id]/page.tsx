import { notFound } from "next/navigation";
import { DynamicAssetViewer } from "@/components/canvas/DynamicAssetViewer";
import { PurchaseButton } from "@/components/shared/PurchaseButton";
import { PriceTag } from "@/components/shared/PriceTag";
import { VFXPlayer } from "@/components/shared/VFXPlayer";
import { ImageCarousel } from "@/components/shared/ImageCarousel";
import { WishlistButton } from "@/components/shared/WishlistButton";
import { AddToCartButton } from "@/components/shared/AddToCartButton";
import { formatFileSize } from "@/lib/utils";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ShieldCheck, Tag } from "lucide-react";
import Image from "next/image";
import type { Asset } from "@/types";

function ViewerSkeleton() {
  return (
    <div className="aspect-[4/3] animate-pulse rounded-xl bg-muted" />
  );
}

async function getAsset(id: string): Promise<Asset | null> {
  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase
    .from("assets")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !data) return null;
  return data as Asset;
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
            <>
              {asset.preview_images && asset.preview_images.length > 0 ? (
                <ImageCarousel
                  images={[asset.preview_url, ...asset.preview_images]}
                  alt={asset.name}
                />
              ) : (
                <div className="relative aspect-[4/3] overflow-hidden rounded-xl border border-border bg-muted">
                  <Image
                    src={asset.preview_url}
                    alt={asset.name}
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
              )}
            </>
          )}

          {/* Extra images below 3D / video viewer */}
          {(is3D || isVideo) && asset.preview_images && asset.preview_images.length > 0 && (
            <div className="mt-4">
              <ImageCarousel
                images={[asset.preview_url, ...asset.preview_images]}
                alt={asset.name}
              />
            </div>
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

          {/* Action buttons */}
          <div className="space-y-2">
            <PurchaseButton assetId={asset.id} assetName={asset.name} />
            <div className="flex gap-2">
              <AddToCartButton asset={asset} className="flex-1" />
              <WishlistButton assetId={asset.id} size="md" className="border border-border rounded-lg px-3" />
            </div>
          </div>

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
