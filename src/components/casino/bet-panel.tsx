"use client";

import { motion } from "framer-motion";
import { useState } from "react";
import { formatMoney } from "@/lib/utils";
import { useWalletStore } from "@/stores/wallet-store";
import type { GameId } from "@/types/game";

type BetPanelProps = {
  game: GameId;
};

export function BetPanel({ game }: BetPanelProps) {
  const [mode, setMode] = useState<"manual" | "auto">("manual");
  const defaultBet = useWalletStore((state) => state.defaultBet);
  const balance = useWalletStore((state) => state.balance);
  const currency = useWalletStore((state) => state.currency);
  const setDefaultBet = useWalletStore((state) => state.setDefaultBet);

  return (
    <section className="flex min-h-[460px] flex-col bg-panel p-4 sm:p-5 xl:min-h-[600px]">
      <div className="relative mb-6 grid grid-cols-2 rounded-full bg-canvas p-1">
        <motion.div
          layout
          className="absolute bottom-1 top-1 w-[calc(50%-4px)] rounded-full bg-elevated shadow"
          animate={{ x: mode === "manual" ? 0 : "100%" }}
          transition={{ type: "spring", stiffness: 420, damping: 34 }}
        />
        {(["manual", "auto"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setMode(tab)}
            className="relative z-10 h-9 text-xs font-bold capitalize text-white"
          >
            {tab}
          </button>
        ))}
      </div>

      <div>
        <label className="label" htmlFor="bet-amount">
          <span>Bet Amount</span>
          <span>{formatMoney(balance, currency)}</span>
        </label>
        <div className="flex overflow-hidden rounded-md bg-canvas">
          <input
            id="bet-amount"
            type="number"
            min="0"
            step="0.01"
            value={defaultBet}
            onChange={(event) => setDefaultBet(Number(event.target.value))}
            onFocus={(e) => e.target.select()}
            className="field rounded-r-none"
          />
          <button
            type="button"
            onClick={() => setDefaultBet(defaultBet / 2)}
            className="border-l border-line px-3 text-xs font-bold text-muted transition hover:text-white"
          >
            ½
          </button>
          <button
            type="button"
            onClick={() => setDefaultBet(Math.min(defaultBet * 2, balance))}
            className="border-l border-line px-3 text-xs font-bold text-muted transition hover:text-white"
          >
            2×
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div>
          <label className="label" htmlFor="profit-on-win">
            Profit on Win
          </label>
          <input
            id="profit-on-win"
            value={formatMoney(defaultBet * 0.98, currency)}
            readOnly
            className="field text-muted"
          />
        </div>
        <div>
          <label className="label" htmlFor="multiplier">
            Multiplier
          </label>
          <input
            id="multiplier"
            value="1.98×"
            readOnly
            className="field text-muted"
          />
        </div>
      </div>

      {mode === "auto" && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="mt-4"
        >
          <label className="label" htmlFor="number-of-bets">
            Number of Bets
          </label>
          <input
            id="number-of-bets"
            type="number"
            min="0"
            defaultValue="0"
            className="field"
            placeholder="0 = unlimited"
          />
        </motion.div>
      )}

      <button
        type="button"
        className="mt-auto h-14 rounded-md bg-brand text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 active:scale-[0.99]"
      >
        {mode === "auto" ? "Start Autobet" : `Bet on ${game}`}
      </button>
      <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted/50">
        Provably Fair · Secure
      </p>
    </section>
  );
}
