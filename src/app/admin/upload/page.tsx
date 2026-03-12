"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CheckCircle2,
  AlertCircle,
  FileUp,
  Loader2,
  Image as ImageIcon,
  Plus,
  Trash2,
  Rocket,
} from "lucide-react";
import { formatFileSize, slugify } from "@/lib/utils";
import type { Category } from "@/types";

/* ── Upload helper ─────────────────────────────────────────────────────────── */

async function uploadToR2(file: File, prefix: string): Promise<string> {
  const safeName = file.name.replace(/[^a-z0-9._-]/gi, "-").toLowerCase();
  const key = `${prefix}${Date.now()}-${safeName}`;
  const res = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, contentType: file.type || "application/octet-stream" }),
  });
  if (!res.ok) throw new Error("Failed to get upload URL");
  const { uploadUrl } = await res.json();
  const put = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  if (!put.ok) throw new Error(`Upload failed: ${put.status}`);
  return key;
}

/* ── Types ─────────────────────────────────────────────────────────────────── */

interface ProductDraft {
  id: string;
  productFile: File | null;
  productFileKey: string;
  productFileStatus: "idle" | "uploading" | "done" | "error";
  thumbnailFile: File | null;
  thumbnailKey: string;
  thumbnailStatus: "idle" | "uploading" | "done" | "error";
  name: string;
  slug: string;
  description: string;
  category: string;
  format: string;
  license: string;
  priceDollars: string;
  tags: string;
  fileSizeBytes: number;
  saveStatus: "draft" | "saving" | "saved" | "error";
  saveError: string;
}

function createDraft(file?: File): ProductDraft {
  const fileName = file?.name ?? "";
  const nameFromFile = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";

  return {
    id: crypto.randomUUID(),
    productFile: file ?? null,
    productFileKey: "",
    productFileStatus: "idle",
    thumbnailFile: null,
    thumbnailKey: "",
    thumbnailStatus: "idle",
    name: nameFromFile,
    slug: slugify(nameFromFile),
    description: "",
    category: "",
    format: ext,
    license: "personal",
    priceDollars: "",
    tags: "",
    fileSizeBytes: file?.size ?? 0,
    saveStatus: "draft",
    saveError: "",
  };
}

/* ── Page ──────────────────────────────────────────────────────────────────── */

export default function BulkUploadPage() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductDraft[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((j) => setCategories(j.data ?? []))
      .catch(() => {});
  }, []);

  const update = (id: string, patch: Partial<ProductDraft>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const addFiles = useCallback((incoming: FileList | File[]) => {
    const drafts = Array.from(incoming).map((f) => createDraft(f));
    setProducts((prev) => [...prev, ...drafts]);
  }, []);

  const removeProduct = (id: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== id));
  };

  /* Upload a single product's files to R2 */
  const uploadProductFiles = async (draft: ProductDraft): Promise<ProductDraft> => {
    let updated = { ...draft };

    if (draft.productFile && draft.productFileStatus !== "done") {
      update(draft.id, { productFileStatus: "uploading" });
      try {
        const key = await uploadToR2(draft.productFile, "assets/full/");
        updated = { ...updated, productFileKey: key, productFileStatus: "done" };
        update(draft.id, { productFileKey: key, productFileStatus: "done" });
      } catch {
        update(draft.id, { productFileStatus: "error" });
        return { ...updated, productFileStatus: "error" };
      }
    }

    if (draft.thumbnailFile && draft.thumbnailStatus !== "done") {
      update(draft.id, { thumbnailStatus: "uploading" });
      try {
        const key = await uploadToR2(draft.thumbnailFile, "assets/previews/");
        updated = { ...updated, thumbnailKey: key, thumbnailStatus: "done" };
        update(draft.id, { thumbnailKey: key, thumbnailStatus: "done" });
      } catch {
        update(draft.id, { thumbnailStatus: "error" });
        return { ...updated, thumbnailStatus: "error" };
      }
    }

    return updated;
  };

  /* Create asset record in DB */
  const saveProductToDB = async (draft: ProductDraft) => {
    const res = await fetch("/api/admin/assets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: draft.name,
        slug: draft.slug,
        description: draft.description,
        category: draft.category,
        format: draft.format,
        license: draft.license,
        price_cents: Math.round(parseFloat(draft.priceDollars || "0") * 100),
        preview_url: draft.thumbnailKey ? `/api/r2/${draft.thumbnailKey}` : "",
        file_key: draft.productFileKey,
        file_size_bytes: draft.fileSizeBytes,
        tags: draft.tags
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean),
        preview_images: [],
        is_featured: false,
      }),
    });
    if (!res.ok) {
      const json = await res.json().catch(() => ({ error: "Failed to save" }));
      throw new Error(json.error || "Failed to save");
    }
  };

  /* Publish all drafts */
  const publishAll = async () => {
    setPublishing(true);

    for (const product of products) {
      if (product.saveStatus === "saved") continue;

      if (!product.name || !product.category || !product.priceDollars) {
        update(product.id, { saveStatus: "error", saveError: "Fill in name, category, and price" });
        continue;
      }
      if (!product.productFile && !product.productFileKey) {
        update(product.id, { saveStatus: "error", saveError: "No product file" });
        continue;
      }

      update(product.id, { saveStatus: "saving", saveError: "" });

      try {
        const uploaded = await uploadProductFiles(product);
        if (uploaded.productFileStatus === "error" || uploaded.thumbnailStatus === "error") {
          update(product.id, { saveStatus: "error", saveError: "File upload failed" });
          continue;
        }
        await saveProductToDB(uploaded);
        update(product.id, { saveStatus: "saved" });
      } catch (err) {
        update(product.id, {
          saveStatus: "error",
          saveError: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }

    setPublishing(false);
  };

  const savedCount = products.filter((p) => p.saveStatus === "saved").length;
  const draftCount = products.filter((p) => p.saveStatus !== "saved").length;

  return (
    <div className="max-w-4xl">
      <h1 className="text-2xl font-bold tracking-tight mb-1">Add Products</h1>
      <p className="text-sm text-muted-foreground mb-6">
        Drop your product files, fill in the details, and publish — everything uploads automatically.
      </p>

      {/* Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
        }}
        className={`
          flex flex-col items-center justify-center rounded-xl
          border-2 border-dashed p-10 transition-colors cursor-pointer mb-6
          ${dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"}
        `}
        onClick={() => {
          const input = document.createElement("input");
          input.type = "file";
          input.multiple = true;
          input.onchange = () => {
            if (input.files) addFiles(input.files);
          };
          input.click();
        }}
      >
        <FileUp className="h-8 w-8 text-muted-foreground mb-2" />
        <p className="text-sm font-medium">Drop product files here, or click to browse</p>
        <p className="text-xs text-muted-foreground mt-1">
          Any file type — .zip, .glb, .fbx, .psd, .hdr, .mp4, etc.
        </p>
      </div>

      {/* Toolbar */}
      {products.length > 0 && (
        <div className="flex items-center justify-between mb-4">
          <p className="text-sm text-muted-foreground">
            {products.length} product(s) — {savedCount} published, {draftCount} draft(s)
          </p>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setProducts((prev) => [...prev, createDraft()])}
            >
              <Plus className="mr-1.5 h-3.5 w-3.5" />
              Add Blank
            </Button>
            <Button size="sm" disabled={publishing || draftCount === 0} onClick={publishAll}>
              {publishing ? (
                <>
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <Rocket className="mr-1.5 h-3.5 w-3.5" />
                  Publish All
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* All-done banner */}
      {savedCount > 0 && draftCount === 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-green-500/30 bg-green-500/10 p-4 mb-4">
          <CheckCircle2 className="h-5 w-5 text-green-400 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-green-300">
              All {savedCount} product(s) published!
            </p>
            <p className="text-xs text-green-400/70 mt-0.5">They&apos;re now live on the store.</p>
          </div>
          <Button size="sm" variant="outline" onClick={() => router.push("/gallery")}>
            View Gallery
          </Button>
        </div>
      )}

      {/* Product cards */}
      <div className="space-y-4">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            categories={categories}
            onUpdate={(patch) => update(product.id, patch)}
            onRemove={() => removeProduct(product.id)}
          />
        ))}
      </div>
    </div>
  );
}

/* ── Product Card ──────────────────────────────────────────────────────────── */

function ProductCard({
  product,
  categories,
  onUpdate,
  onRemove,
}: {
  product: ProductDraft;
  categories: Category[];
  onUpdate: (patch: Partial<ProductDraft>) => void;
  onRemove: () => void;
}) {
  const thumbInputRef = useRef<HTMLInputElement>(null);
  const isSaved = product.saveStatus === "saved";

  const thumbnailPreview = product.thumbnailFile
    ? URL.createObjectURL(product.thumbnailFile)
    : null;

  return (
    <Card className={`relative ${isSaved ? "border-green-500/30 bg-green-500/5" : ""}`}>
      {/* Remove */}
      {!isSaved && (
        <button
          onClick={onRemove}
          className="absolute top-3 right-3 p-1 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      )}

      <CardContent className="pt-5 pb-4">
        {/* Status */}
        {product.saveStatus === "saved" && (
          <div className="flex items-center gap-2 text-green-400 text-xs font-medium mb-3">
            <CheckCircle2 className="h-3.5 w-3.5" /> Published
          </div>
        )}
        {product.saveStatus === "saving" && (
          <div className="flex items-center gap-2 text-primary text-xs font-medium mb-3">
            <Loader2 className="h-3.5 w-3.5 animate-spin" /> Publishing…
          </div>
        )}
        {product.saveStatus === "error" && (
          <div className="flex items-center gap-2 text-destructive text-xs font-medium mb-3">
            <AlertCircle className="h-3.5 w-3.5" /> {product.saveError}
          </div>
        )}

        <div className="flex gap-4">
          {/* Thumbnail */}
          <div className="shrink-0">
            <input
              ref={thumbInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUpdate({ thumbnailFile: f, thumbnailStatus: "idle" });
                if (e.target) e.target.value = "";
              }}
            />
            <div
              onClick={() => !isSaved && thumbInputRef.current?.click()}
              className={`
                w-28 h-28 rounded-lg border-2 border-dashed flex flex-col items-center justify-center
                overflow-hidden transition-colors
                ${isSaved ? "cursor-default" : "cursor-pointer hover:border-primary/50"}
                ${thumbnailPreview ? "border-solid border-border" : "border-border"}
              `}
            >
              {thumbnailPreview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbnailPreview} alt="Thumbnail" className="w-full h-full object-cover" />
              ) : (
                <>
                  <ImageIcon className="h-6 w-6 text-muted-foreground mb-1" />
                  <span className="text-[10px] text-muted-foreground">Add Thumbnail</span>
                </>
              )}
            </div>
          </div>

          {/* Fields */}
          <div className="flex-1 min-w-0 space-y-3">
            {/* Row 1: Name + Price */}
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <div>
                <Label className="text-xs">Product Name *</Label>
                <Input
                  value={product.name}
                  onChange={(e) =>
                    onUpdate({ name: e.target.value, slug: slugify(e.target.value) })
                  }
                  placeholder="Product name"
                  disabled={isSaved}
                  className="h-8 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">Price (USD) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={product.priceDollars}
                  onChange={(e) => onUpdate({ priceDollars: e.target.value })}
                  placeholder="29.00"
                  disabled={isSaved}
                  className="h-8 text-sm"
                />
              </div>
            </div>

            {/* Row 2: Category + Format + License */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label className="text-xs">Category *</Label>
                <Select
                  value={product.category}
                  onValueChange={(v) => onUpdate({ category: v ?? "" })}
                  disabled={isSaved}
                >
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue placeholder="Select…" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.slug} value={c.slug}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Format</Label>
                <Input
                  value={product.format}
                  onChange={(e) => onUpdate({ format: e.target.value.toLowerCase() })}
                  placeholder="zip, glb…"
                  disabled={isSaved}
                  className="h-8 text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">License</Label>
                <Select
                  value={product.license}
                  onValueChange={(v) => onUpdate({ license: v ?? "personal" })}
                  disabled={isSaved}
                >
                  <SelectTrigger className="h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="personal">Personal</SelectItem>
                    <SelectItem value="commercial">Commercial</SelectItem>
                    <SelectItem value="enterprise">Enterprise</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Row 3: Description + Tags */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Description</Label>
                <Textarea
                  value={product.description}
                  onChange={(e) => onUpdate({ description: e.target.value })}
                  placeholder="Short description…"
                  rows={2}
                  disabled={isSaved}
                  className="text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">Tags (comma-separated)</Label>
                <Input
                  value={product.tags}
                  onChange={(e) => onUpdate({ tags: e.target.value })}
                  placeholder="sci-fi, prop, pbr"
                  disabled={isSaved}
                  className="h-8 text-sm"
                />
                {product.productFile && (
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    📦 {product.productFile.name} ({formatFileSize(product.productFile.size)})
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
