// ============================================================================
// Core Domain Types — Digital Asset Portal
// ============================================================================

/** Category is now a free-form slug stored in the `categories` table. */
export type AssetCategory = string;

/** Format is now a free-form string — no fixed enum. */
export type AssetFormat = string;

export type AssetLicense = "personal" | "commercial" | "enterprise";
export type PurchaseStatus = "pending" | "completed" | "refunded" | "failed";

export interface Category {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;          // Lucide icon name
  color: string;         // Tailwind color name
  sort_order: number;
  is_visible: boolean;
  created_at: string;
  updated_at: string;
}

export interface Asset {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;       // category slug (references categories table)
  format: string;         // free-form: glb, fbx, psd, mp4, etc.
  license: AssetLicense;
  price_cents: number;
  preview_url: string;
  preview_images: string[];  // multiple preview images for carousel
  model_preview_url?: string;
  video_preview_url?: string;
  file_key: string;
  file_size_bytes: number;
  poly_count?: number;
  resolution?: string;
  tags: string[];
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  asset_id: string;
  created_at: string;
  assets?: Asset;  // joined
}

export interface CartItem {
  asset: Asset;
  addedAt: number;  // timestamp
}

export type UserRole = "user" | "admin";

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string;
  stripe_customer_id?: string;
  role: UserRole;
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
  category?: string;
  format?: string;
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

/** Shape for creating / updating an asset (admin form). */
export interface AssetInput {
  name: string;
  slug: string;
  description: string;
  category: string;
  format: string;
  license: AssetLicense;
  price_cents: number;
  preview_url: string;
  model_preview_url?: string;
  video_preview_url?: string;
  file_key: string;
  file_size_bytes: number;
  poly_count?: number;
  resolution?: string;
  preview_images: string[];
  tags: string[];
  is_featured: boolean;
}
