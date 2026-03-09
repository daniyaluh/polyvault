// ============================================================================
// Core Domain Types — Digital Asset Portal
// ============================================================================

export type AssetCategory = "3d-model" | "vfx-filter" | "texture" | "hdri";
export type AssetFormat = "glb" | "gltf" | "obj" | "fbx" | "mp4" | "mov" | "exr" | "hdr" | "png";
export type AssetLicense = "personal" | "commercial" | "enterprise";
export type PurchaseStatus = "pending" | "completed" | "refunded" | "failed";

export interface Asset {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: AssetCategory;
  format: AssetFormat;
  license: AssetLicense;
  price_cents: number;
  preview_url: string;        // R2 public URL for thumbnail/preview
  model_preview_url?: string; // R2 URL for .glb preview (lightweight)
  video_preview_url?: string; // R2 URL for VFX video preview
  file_key: string;           // R2 object key for the full asset
  file_size_bytes: number;
  poly_count?: number;        // For 3D models
  resolution?: string;        // For textures/VFX (e.g., "4096x4096")
  tags: string[];
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  stripe_customer_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Purchase {
  id: string;
  user_id: string;
  asset_id: string;
  stripe_payment_intent_id: string;
  amount_cents: number;
  currency: string;
  status: PurchaseStatus;
  download_count: number;
  max_downloads: number;
  expires_at?: string;
  created_at: string;
}

// ---------- API / Component Props ----------

export interface GalleryFilters {
  category?: AssetCategory;
  format?: AssetFormat;
  license?: AssetLicense;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sortBy?: "price_asc" | "price_desc" | "newest" | "popular";
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface AssetViewerProps {
  modelUrl: string;
  autoRotate?: boolean;
  enableZoom?: boolean;
  className?: string;
}
