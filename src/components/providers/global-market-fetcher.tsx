"use client";

import { useEffect } from "react";
import { useMarketStore } from "@/stores/market-store";
import { createClient } from "@supabase/supabase-js";

export function GlobalMarketFetcher() {
  const initMarkets = useMarketStore((s) => s.initMarkets);
  const updateMarket = useMarketStore((s) => s.updateMarket);

  useEffect(() => {
    async function fetchMarkets() {
      try {
        const res = await fetch("/api/markets");
        if (res.ok) {
          const markets = await res.json();
          // Transform if necessary, or just init
          // Supabase returns snake_case, we need camelCase for our store
          const formattedMarkets = markets.map((m: { id: string; title: string; category: string; image_url: string; rules: string; options: unknown[]; total_volume_usd: number; total_volume_inr: number; end_date: string }) => ({
            id: m.id,
            title: m.title,
            category: m.category,
            imageUrl: m.image_url,
            rules: m.rules,
            options: m.options,
            totalVolumeUSD: m.total_volume_usd,
            totalVolumeINR: m.total_volume_inr,
            endDate: new Date(m.end_date).getTime(),
            recentBets: [], // Assuming we don't fetch all bets right now
          }));
          initMarkets(formattedMarkets);
        }
      } catch (error) {
        console.error("Failed to fetch markets globally", error);
      }
    }

    fetchMarkets();

    // Subscribe to realtime updates
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!supabaseUrl || !supabaseKey) return;

    const supabase = createClient(supabaseUrl, supabaseKey);
    const channel = supabase
      .channel("schema-db-changes")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "markets" },
        (payload) => {
          const m = payload.new;
          updateMarket(m.id, {
            title: m.title,
            category: m.category,
            imageUrl: m.image_url,
            rules: m.rules,
            options: m.options,
            totalVolumeUSD: m.total_volume_usd,
            totalVolumeINR: m.total_volume_inr,
            endDate: new Date(m.end_date).getTime(),
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [initMarkets, updateMarket]);

  return null;
}
