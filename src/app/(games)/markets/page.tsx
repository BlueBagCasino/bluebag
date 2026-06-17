"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useMarketStore } from "@/stores/market-store";
import { MarketCard } from "@/components/casino/markets/market-card";
import { MarketDetail } from "@/components/casino/markets/market-detail";
import { Globe } from "lucide-react";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  "All",
  "Politics",
  "Cricket",
  "Bollywood/Celebrities",
  "Religion",
  "Job & Exam",
  "Finance/Money",
  "Tech",
  "AI",
  "Geopolitics",
  "Trending",
  "Stock Market",
  "Elections"
];

export default function MarketsPage() {
  const markets = useMarketStore((s) => s.markets);

  const [selectedMarketId, setSelectedMarketId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState("All");

  const selectedMarket = markets.find(m => m.id === selectedMarketId);

  if (selectedMarket) {
    return (
      <div className="mx-auto w-full max-w-6xl p-4 sm:p-6 lg:p-8">
        <MarketDetail market={selectedMarket} onBack={() => setSelectedMarketId(null)} />
      </div>
    );
  }

  const filteredMarkets = activeCategory === "All" 
    ? markets 
    : markets.filter(m => m.category === activeCategory);

  return (
    <div className="mx-auto w-full max-w-[1600px] p-4 sm:p-6 lg:p-8">
      {/* Top Category Bar */}
      <div className="mb-8 flex overflow-x-auto hide-scrollbar gap-2 pb-2">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setActiveCategory(cat)}
            className={cn(
              "whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-bold transition",
              activeCategory === cat 
                ? "bg-white text-black" 
                : "bg-black/20 text-muted hover:text-white hover:bg-black/40"
            )}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredMarkets.map((market, index) => (
          <motion.div
            key={market.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: Math.min(index * 0.05, 0.5) }}
          >
            <MarketCard market={market} onClick={() => setSelectedMarketId(market.id)} />
          </motion.div>
        ))}
      </div>

      {filteredMarkets.length === 0 && (
        <div className="mt-12 rounded-2xl border border-white/5 bg-[#142632]/50 p-6 text-center">
          <Globe className="size-8 mx-auto mb-3 text-muted/50" />
          <h3 className="text-lg font-bold text-white">No markets in this category</h3>
          <p className="text-sm text-muted mt-1 max-w-md mx-auto">
            Check back later for more opportunities.
          </p>
        </div>
      )}
    </div>
  );
}
