"use client";

import { useState, useEffect, useRef } from "react";
import type { Asset, AssetLicense, Category } from "@/types";
import { slugify, formatFileSize } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Loader2, Upload, CheckCircle2, X, Image as ImageIcon } from "lucide-react";

const LICENSES: AssetLicense[] = ["personal", "commercial", "enterprise"];

/** Upload a file to R2 via presigned URL, returns the R2 key */
async function uploadToR2(file: File, prefix: string): Promise<string> {
  const key = `${prefix}${Date.now()}-${file.name.replace(/\s+/g, "-").toLowerCase()}`;
  const presignRes = await fetch("/api/admin/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, contentType: file.type || "application/octet-stream" }),
  });
  if (!presignRes.ok) throw new Error("Failed to get upload URL");
  const { uploadUrl } = await presignRes.json();
  const uploadRes = await fetch(uploadUrl, {
    method: "PUT",
    headers: { "Content-Type": file.type || "application/octet-stream" },
    body: file,
  });
  if (!uploadRes.ok) throw new Error(`Upload failed: ${uploadRes.status}`);
  return key;
}

interface FileUploadFieldProps {
  label: string;
  value: string;
  prefix: string;
  accept?: string;
  required?: boolean;
  onChange: (key: string) => void;
  onSizeDetected?: (bytes: number) => void;
}

function FileUploadField({ label, value, prefix, accept, required, onChange, onSizeDetected }: FileUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setUploading(true);
    setFileName(file.name);
    try {
      const key = await uploadToR2(file, prefix);
      onChange(key);
      if (onSizeDetected) onSizeDetected(file.size);
    } catch {
      setFileName("");
    }
    setUploading(false);
  };

  return (
    <div>
      <Label>{label} {required && "*"}</Label>
      <div className="flex gap-2 mt-1">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Click upload or paste key..."
          required={required}
          className="flex-1"
        />
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          size="sm"
          variant={value ? "outline" : "default"}
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="shrink-0"
        >
          {uploading ? (
            <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />Uploading...</>
          ) : value ? (
            <><CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-green-400" />Replace</>
          ) : (
            <><Upload className="mr-1.5 h-3.5 w-3.5" />Upload</>
          )}
        </Button>
      </div>
      {fileName && value && (
        <p className="text-[11px] text-green-400 mt-1">✓ {fileName} uploaded</p>
      )}
    </div>
  );
}

function MultiImageUpload({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList) => {
    setUploading(true);
    const existing = value.split(",").map((s) => s.trim()).filter(Boolean);
    for (const file of Array.from(files)) {
      try {
        const key = await uploadToR2(file, "assets/previews/");
        existing.push(`/api/r2/${key}`);
      } catch { /* skip failed */ }
    }
    onChange(existing.join(", "));
    setUploading(false);
  };

  return (
    <div>
      <Label>{label}</Label>
      <div className="flex gap-2 mt-1">
        <Textarea
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Upload additional preview images..."
          rows={2}
          className="flex-1"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files?.length) handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="shrink-0 self-start"
        >
          {uploading ? (
            <><Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />Uploading...</>
          ) : (
            <><ImageIcon className="mr-1.5 h-3.5 w-3.5" />Add Images</>
          )}
        </Button>
      </div>
      <p className="text-[11px] text-muted-foreground mt-1">
        These images appear in the product carousel.
      </p>
    </div>
  );
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  asset?: Asset;
  onSaved: () => void;
}

export function AssetFormDialog({ open, onOpenChange, asset, onSaved }: Props) {
  const isEdit = !!asset;

  // Dynamic categories from DB
  const [categories, setCategories] = useState<Category[]>([]);
  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((j) => setCategories(j.data ?? []));
  }, []);

  const [name, setName] = useState(asset?.name ?? "");
  const [slug, setSlug] = useState(asset?.slug ?? "");
  const [description, setDescription] = useState(asset?.description ?? "");
  const [category, setCategory] = useState(asset?.category ?? "");
  const [format, setFormat] = useState(asset?.format ?? "");
  const [license, setLicense] = useState<AssetLicense>(asset?.license ?? "personal");
  const [priceDollars, setPriceDollars] = useState(
    asset ? (asset.price_cents / 100).toFixed(2) : ""
  );
  const [previewUrl, setPreviewUrl] = useState(asset?.preview_url ?? "");
  const [modelPreviewUrl, setModelPreviewUrl] = useState(asset?.model_preview_url ?? "");
  const [videoPreviewUrl, setVideoPreviewUrl] = useState(asset?.video_preview_url ?? "");
  const [fileKey, setFileKey] = useState(asset?.file_key ?? "");
  const [fileSizeBytes, setFileSizeBytes] = useState(
    asset?.file_size_bytes?.toString() ?? "0"
  );
  const [polyCount, setPolyCount] = useState(asset?.poly_count?.toString() ?? "");
  const [resolution, setResolution] = useState(asset?.resolution ?? "");
  const [tags, setTags] = useState(asset?.tags?.join(", ") ?? "");
  const [previewImages, setPreviewImages] = useState(
    asset?.preview_images?.join(", ") ?? ""
  );
  const [isFeatured, setIsFeatured] = useState(asset?.is_featured ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Auto-slug from name
  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEdit) setSlug(slugify(val));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSaving(true);

    const payload = {
      name,
      slug,
      description,
      category,
      format,
      license,
      price_cents: Math.round(parseFloat(priceDollars || "0") * 100),
      preview_url: previewUrl,
      model_preview_url: modelPreviewUrl || null,
      video_preview_url: videoPreviewUrl || null,
      file_key: fileKey,
      file_size_bytes: parseInt(fileSizeBytes || "0", 10),
      poly_count: polyCount ? parseInt(polyCount, 10) : null,
      resolution: resolution || null,
      tags: tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      preview_images: previewImages
        .split(",")
        .map((u) => u.trim())
        .filter(Boolean),
      is_featured: isFeatured,
    };

    const url = isEdit ? `/api/admin/assets/${asset.id}` : "/api/admin/assets";
    const method = isEdit ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const json = await res.json();
    setSaving(false);

    if (!res.ok) {
      setError(json.error ?? "Failed to save asset");
      return;
    }

    onSaved();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Asset" : "Create New Asset"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 mt-2">
          {error && (
            <p className="text-sm text-destructive bg-destructive/10 px-3 py-2 rounded">
              {error}
            </p>
          )}

          {/* Name & Slug */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Mech Suit Alpha"
                required
              />
            </div>
            <div>
              <Label htmlFor="slug">Slug *</Label>
              <Input
                id="slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="mech-suit-alpha"
                required
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the asset..."
              rows={3}
            />
          </div>

          {/* Category, Format, License */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label>Category *</Label>
              <Select value={category} onValueChange={(v) => setCategory(v ?? "")}>
                <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.slug} value={c.slug}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="format">Format *</Label>
              <Input
                id="format"
                value={format}
                onChange={(e) => setFormat(e.target.value.toLowerCase())}
                placeholder="glb, psd, mp4, zip..."
                required
              />
            </div>
            <div>
              <Label>License *</Label>
              <Select value={license} onValueChange={(v) => setLicense(v as AssetLicense)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {LICENSES.map((l) => (
                    <SelectItem key={l} value={l}>{l}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Price */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="price">Price (USD) *</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={priceDollars}
                onChange={(e) => setPriceDollars(e.target.value)}
                placeholder="49.00"
                required
              />
            </div>
            <div>
              <Label htmlFor="fileSize">File Size</Label>
              <Input
                id="fileSize"
                value={fileSizeBytes === "0" ? "" : formatFileSize(parseInt(fileSizeBytes || "0"))}
                disabled
                placeholder="Auto-detected on upload"
              />
            </div>
          </div>

          {/* Product File Upload */}
          <FileUploadField
            label="Product File (the downloadable asset)"
            value={fileKey}
            prefix="assets/full/"
            required
            onChange={setFileKey}
            onSizeDetected={(bytes) => setFileSizeBytes(bytes.toString())}
          />

          {/* Preview Image Upload */}
          <FileUploadField
            label="Preview / Thumbnail Image"
            value={previewUrl}
            prefix="assets/previews/"
            accept="image/*"
            required
            onChange={(key) => setPreviewUrl(`/api/r2/${key}`)}
          />

          {/* Additional Preview Images */}
          <MultiImageUpload
            label="Additional Preview Images (carousel)"
            value={previewImages}
            onChange={setPreviewImages}
          />

          {/* 3D Model Preview */}
          <FileUploadField
            label="3D Model Preview (optional .glb)"
            value={modelPreviewUrl}
            prefix="assets/models/"
            accept=".glb,.gltf"
            onChange={(key) => setModelPreviewUrl(`/api/r2/${key}`)}
          />

          {/* Video Preview */}
          <FileUploadField
            label="Video Preview (optional .mp4)"
            value={videoPreviewUrl}
            prefix="assets/videos/"
            accept="video/*"
            onChange={(key) => setVideoPreviewUrl(`/api/r2/${key}`)}
          />

          {/* 3D-specific fields */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="polyCount">Poly Count</Label>
              <Input
                id="polyCount"
                type="number"
                value={polyCount}
                onChange={(e) => setPolyCount(e.target.value)}
                placeholder="256000"
              />
            </div>
            <div>
              <Label htmlFor="resolution">Resolution</Label>
              <Input
                id="resolution"
                value={resolution}
                onChange={(e) => setResolution(e.target.value)}
                placeholder="4096x4096"
              />
            </div>
          </div>

          {/* Tags */}
          <div>
            <Label htmlFor="tags">Tags (comma-separated)</Label>
            <Input
              id="tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="mech, sci-fi, pbr, rigged"
            />
          </div>

          {/* Featured toggle */}
          <div className="flex items-center gap-3">
            <Switch
              id="featured"
              checked={isFeatured}
              onCheckedChange={setIsFeatured}
            />
            <Label htmlFor="featured">Featured asset (shown on homepage)</Label>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isEdit ? "Update Asset" : "Create Asset"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
