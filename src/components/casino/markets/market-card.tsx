"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { formatMoney } from "@/lib/utils";
import { type Market } from "@/stores/market-store";
import { useWalletStore } from "@/stores/wallet-store";
import { TrendingUp, Clock, MessageSquare } from "lucide-react";

type MarketCardProps = {
  market: Market;
  onClick: () => void;
};

export function MarketCard({ market, onClick }: MarketCardProps) {
  const currency = useWalletStore((s) => s.currency);
  const volume = currency === "USD" ? market.totalVolumeUSD : market.totalVolumeINR;

  const displayOptions = market.options.slice(0, 2);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      onClick={onClick}
      className="group cursor-pointer flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-[#0d1b26] hover:bg-[#07131c] shadow-lg transition-all hover:border-white/20"
    >
      <div className="p-5 flex gap-4">
        <div className="size-12 shrink-0 rounded-lg overflow-hidden bg-white/5 border border-white/10">
          <img src={market.imageUrl} alt={market.title} width={48} height={48} className="object-cover w-full h-full" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-white leading-snug line-clamp-2 group-hover:text-brand transition-colors">
            {market.title}
          </h3>
        </div>
      </div>

      <div className="px-5 pb-5 flex flex-col gap-3 flex-1">
        {displayOptions.map(opt => (
          <div key={opt.id} className="flex items-center justify-between">
            <span className="text-sm font-semibold text-white/80 truncate pr-2">{opt.name}</span>
            <div className="flex items-center gap-3 shrink-0">
              <span className="text-base font-black text-white">{Math.round(opt.yesPrice * 100)}%</span>
              <div className="flex gap-1.5">
                <span className="px-2.5 py-1 rounded bg-[#27ae60] text-white text-xs font-bold">Yes</span>
                <span className="px-2.5 py-1 rounded bg-[#3a1d1d] text-[#e04545] text-xs font-bold">No</span>
              </div>
            </div>
          </div>
        ))}
        {market.options.length > 2 && (
          <div className="text-[10px] font-semibold text-muted text-center pt-1">
            + {market.options.length - 2} more options
          </div>
        )}
      </div>

      <div className="mt-auto px-5 py-3 border-t border-white/5 bg-black/20 flex items-center justify-between text-xs font-semibold text-muted">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <TrendingUp className="size-4" />
            {formatMoney(volume, currency)}
          </div>
          <div className="flex items-center gap-1.5">
            <MessageSquare className="size-4" />
            {market.category}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="size-4" />
          {new Date(market.endDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </div>
      </div>
    </motion.div>
  );
}
