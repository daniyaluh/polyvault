import type { Asset, Purchase, UserProfile } from "@/types";

// Auto-generated Supabase type helpers.
// Replace with `supabase gen types typescript` output for full type-safety.

export type Database = {
  public: {
    Tables: {
      assets: {
        Row: Asset;
        Insert: Omit<Asset, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<Asset, "id" | "created_at">>;
      };
      purchases: {
        Row: Purchase;
        Insert: Omit<Purchase, "id" | "created_at">;
        Update: Partial<Omit<Purchase, "id" | "created_at">>;
      };
      user_profiles: {
        Row: UserProfile;
        Insert: Omit<UserProfile, "id" | "created_at" | "updated_at">;
        Update: Partial<Omit<UserProfile, "id" | "created_at">>;
      };
    };
  };
};
