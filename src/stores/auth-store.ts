"use client";

import { create } from "zustand";
import type { User, Session } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";

type AuthState = {
  user: User | null;
  session: Session | null;
  isGuest: boolean;
  isLoading: boolean;
  // Actions
  initialize: () => Promise<void>;
  signInWithEmail: (email: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
};

import { useWalletStore } from "@/stores/wallet-store";

async function syncWalletBalance() {
  try {
    const res = await fetch("/api/wallet/balance");
    if (res.ok) {
      const data = await res.json();
      const balance = data.currency === "INR" ? data.balance_inr : data.balance_usd;
      useWalletStore.setState({ balance: Number(balance), currency: data.currency });
    }
  } catch (err) {
    console.error("Failed to sync wallet balance", err);
  }
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  session: null,
  isGuest: true,
  isLoading: true,

  initialize: async () => {
    const supabase = createClient();

    // Get initial session
    const { data: { session } } = await supabase.auth.getSession();
    set({
      user: session?.user ?? null,
      session,
      isGuest: !session,
      isLoading: false,
    });
    
    if (session) {
      await syncWalletBalance();
    }

    // Listen for auth state changes
    supabase.auth.onAuthStateChange(async (_event, session) => {
      set({
        user: session?.user ?? null,
        session,
        isGuest: !session,
        isLoading: false,
      });
      if (session) {
        await syncWalletBalance();
      }
    });
  },

  signInWithEmail: async (email: string) => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback`
          : undefined,
      },
    });
    return { error: error?.message ?? null };
  },

  signInWithGoogle: async () => {
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback`
          : undefined,
      },
    });
    return { error: error?.message ?? null };
  },

  signOut: async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    set({ user: null, session: null, isGuest: true });
  },
}));
