"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { UserProfile } from "@/types";
import type { User } from "@supabase/supabase-js";

/**
 * Hook for authentication state & user profile.
 */
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();

    // Get initial session
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ?? null);
      setLoading(false);
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        setUser(null);
        setProfile(null);
      } else {
        setUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Fetch profile when user changes
  useEffect(() => {
    if (!user) {
      setProfile(null);
      return;
    }

    const supabase = createClient();

    // Try full profile first
    supabase
      .from("user_profiles")
      .select("*")
      .eq("id", user.id)
      .single()
      .then(({ data, error }) => {
        if (data) {
          setProfile(data as UserProfile);
        } else if (error) {
          // RLS might block the full query — build a minimal profile from auth data
          // and try to fetch just the role via RPC
          const fallback: UserProfile = {
            id: user.id,
            email: user.email ?? "",
            display_name: user.user_metadata?.display_name ?? user.email?.split("@")[0] ?? "User",
            role: "user",
            created_at: user.created_at,
            updated_at: user.created_at,
          };

          // Try fetching admin status via the is_admin() function
          supabase
            .rpc("is_admin")
            .then(({ data: isAdmin }) => {
              if (isAdmin) fallback.role = "admin";
              setProfile(fallback);
            }, () => {
              setProfile(fallback);
            });
        }
      });
  }, [user]);

  return { user, profile, loading };
}
