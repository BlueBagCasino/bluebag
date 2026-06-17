"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Activity, Radio } from "lucide-react";
import { cn, formatMoney } from "@/lib/utils";
import { useLiveBetsStore } from "@/stores/live-bets-store";
import type { LiveBet } from "@/types/game";

export function LiveBets() {
  const publishedBets = useLiveBetsStore((state) => state.bets);

  return (
    <section className="panel overflow-hidden">
      <div className="flex flex-col border-b border-white/5 px-4 py-3.5 gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Activity className="size-4 text-brand" />
            <h2 className="text-sm font-bold">My Bets</h2>
          </div>
          <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">
            <Radio className="size-3 animate-pulse text-brand" />
            Live
          </span>
        </div>
      </div>

      <div className="grid grid-cols-[1fr_.7fr_.75fr] border-b border-white/5 bg-black/10 px-4 py-2 text-[9px] font-bold uppercase tracking-wider text-muted/55">
        <span>Player / Game</span>
        <span className="text-right">Wager</span>
        <span className="text-right">Profit</span>
      </div>

      <div className="min-h-[280px] overflow-hidden">
        <AnimatePresence initial={false}>
          {publishedBets.map((bet) => (
            <motion.div
              layout
              key={bet.id}
              initial={{ opacity: 0, y: -16, backgroundColor: "rgba(0,231,1,.08)" }}
              animate={{ opacity: 1, y: 0, backgroundColor: "rgba(0,0,0,0)" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.35 }}
              className="grid min-h-14 grid-cols-[1fr_.7fr_.75fr] items-center border-b border-white/[0.035] px-4"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-white">{bet.user}</p>
                <p className="mt-0.5 text-[10px] capitalize text-muted/60">{bet.game}</p>
              </div>
              <p className="text-right font-mono text-[11px] tabular-nums text-muted">
                {formatMoney(bet.wager, bet.currency)}
              </p>
              <div className="text-right">
                <p
                  className={cn(
                    "font-mono text-[11px] font-bold tabular-nums",
                    bet.profit >= 0 ? "text-brand" : "text-danger",
                  )}
                >
                  {bet.profit >= 0 ? "+" : "-"}
                  {formatMoney(Math.abs(bet.profit), bet.currency)}
                </p>
                <p className="font-mono text-[9px] text-muted/50">
                  {bet.multiplier.toFixed(2)}×
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
