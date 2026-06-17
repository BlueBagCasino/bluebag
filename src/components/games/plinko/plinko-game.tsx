"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/utils";
import { useWalletStore } from "@/stores/wallet-store";
import { AutoControls, type AutoConfig, defaultAutoConfig } from "@/components/games/auto-controls";
import { cn } from "@/lib/utils";
import {
  type PlinkoBoardHandle,
  PlinkoBoard,
} from "./plinko-board";
import type { PlinkoRisk } from "./plinko-config";

export function PlinkoGame() {
  const boardRef = useRef<PlinkoBoardHandle>(null);
  const [activeTab, setActiveTab] = useState<"manual" | "auto">("manual");
  const [autoConfig, setAutoConfig] = useState<AutoConfig>(defaultAutoConfig);
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [risk, setRisk] = useState<PlinkoRisk>("medium");
  const [rows, setRows] = useState(16);
  
  const autoStateRef = useRef({
    isRunning: false,
    betsRemaining: 0,
    profit: 0,
    initialBet: 0,
    inFlight: 0,
  });

  const balance = useWalletStore((state) => state.balance);
  const currency = useWalletStore((state) => state.currency);
  const betAmount = useWalletStore((state) => state.defaultBet);
  const setBetAmount = useWalletStore((state) => state.setDefaultBet);

  const latest = useRef({ autoConfig });

  useEffect(() => {
    latest.current = { autoConfig };
  });

  const stopAutoBet = useCallback(() => {
    autoStateRef.current.isRunning = false;
    setIsAutoRunning(false);
  }, []);

  const handleDropComplete = useCallback((payout: number, wager: number) => {
    autoStateRef.current.inFlight = Math.max(0, autoStateRef.current.inFlight - 1);
    
    if (!autoStateRef.current.isRunning) return;

    const { autoConfig: lockedConfig } = latest.current;
    const profit = payout - wager;
    const won = payout > wager;

    autoStateRef.current.profit += profit;

    let nextBet = wager;
    if (won) {
      if (lockedConfig.onWin.type === "reset") nextBet = autoStateRef.current.initialBet;
      else nextBet += nextBet * (lockedConfig.onWin.percent / 100);
    } else {
      if (lockedConfig.onLoss.type === "reset") nextBet = autoStateRef.current.initialBet;
      else nextBet += nextBet * (lockedConfig.onLoss.percent / 100);
    }
    
    const shouldStop = 
      (lockedConfig.numBets > 0 && autoStateRef.current.betsRemaining <= 0 && autoStateRef.current.inFlight <= 0) ||
      (lockedConfig.stopProfit > 0 && autoStateRef.current.profit >= lockedConfig.stopProfit) ||
      (lockedConfig.stopLoss > 0 && autoStateRef.current.profit <= -lockedConfig.stopLoss);

    if (shouldStop) {
      stopAutoBet();
    } else {
      useWalletStore.getState().setDefaultBet(Number(nextBet.toFixed(2)));
    }
  }, [stopAutoBet]);

  function startAutoBet() {
    autoStateRef.current = {
      isRunning: true,
      betsRemaining: autoConfig.numBets,
      profit: 0,
      initialBet: betAmount,
      inFlight: 0,
    };
    setIsAutoRunning(true);
  }

  function drop() {
    if (isAutoRunning) return false;
    return boardRef.current?.drop(betAmount) ?? false;
  }

  useEffect(() => {
    if (!isAutoRunning) return;
    
    const timer = window.setInterval(() => {
      const { autoConfig: lockedConfig } = latest.current;
      
      if (lockedConfig.numBets > 0 && autoStateRef.current.betsRemaining <= 0) {
        if (autoStateRef.current.inFlight <= 0) stopAutoBet();
        return; 
      }
      
      if (useWalletStore.getState().balance < useWalletStore.getState().defaultBet) {
        stopAutoBet();
        return;
      }

      if (boardRef.current?.drop(useWalletStore.getState().defaultBet)) {
        autoStateRef.current.inFlight += 1;
        if (autoStateRef.current.betsRemaining > 0) {
          autoStateRef.current.betsRemaining -= 1;
        }
      } else {
        stopAutoBet();
      }
    }, 260);

    return () => window.clearInterval(timer);
  }, [isAutoRunning, stopAutoBet]);

  return (
    <div className="flex flex-col-reverse xl:grid xl:grid-cols-[320px_minmax(0,1fr)]">
      <section className="flex min-h-[400px] sm:min-h-[520px] flex-col bg-panel p-4 sm:p-5 xl:min-h-[640px] overflow-y-auto max-h-[80vh] xl:max-h-none custom-scrollbar">
        <div className="mb-6 flex rounded-full bg-canvas p-1 text-center">
          <button
            type="button"
            onClick={() => setActiveTab("manual")}
            disabled={isAutoRunning}
            className={cn(
              "flex-1 h-9 rounded-full text-xs font-bold transition",
              activeTab === "manual" ? "bg-elevated text-white shadow" : "text-muted hover:text-white"
            )}
          >
            Manual
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("auto")}
            disabled={isAutoRunning}
            className={cn(
              "flex-1 h-9 rounded-full text-xs font-bold transition",
              activeTab === "auto" ? "bg-elevated text-white shadow" : "text-muted hover:text-white"
            )}
          >
            Auto
          </button>
        </div>

        <label className="label" htmlFor="plinko-bet">
          <span>Bet Amount</span>
          <span>{formatMoney(balance, currency)}</span>
        </label>
        <div className="flex overflow-hidden rounded-md bg-canvas">
          <input
            id="plinko-bet"
            type="number"
            min="0"
            step="0.01"
            disabled={isAutoRunning}
            value={betAmount}
            onChange={(event) => setBetAmount(Number(event.target.value))}
            onFocus={(e) => e.target.select()}
            className="field rounded-r-none disabled:opacity-60"
          />
          <button
            type="button"
            disabled={isAutoRunning}
            onClick={() => setBetAmount(betAmount / 2)}
            className="border-l border-line px-3 text-xs font-bold text-muted disabled:opacity-40"
          >
            ½
          </button>
          <button
            type="button"
            disabled={isAutoRunning}
            onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}
            className="border-l border-line px-3 text-xs font-bold text-muted disabled:opacity-40"
          >
            2×
          </button>
        </div>

        <label className="label mt-5" htmlFor="plinko-risk">
          Risk
        </label>
        <select
          id="plinko-risk"
          value={risk}
          disabled={isAutoRunning}
          onChange={(event) => setRisk(event.target.value as PlinkoRisk)}
          className="field capitalize disabled:opacity-60"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>

        <label className="label mt-5" htmlFor="plinko-rows">
          <span>Rows</span>
          <span className="font-mono text-white">{rows}</span>
        </label>
        <input
          id="plinko-rows"
          type="range"
          min="8"
          max="16"
          value={rows}
          disabled={isAutoRunning}
          onChange={(event) => setRows(Number(event.target.value))}
          className="h-2 cursor-pointer appearance-none rounded-full bg-canvas accent-brand disabled:opacity-60"
        />
        <div className="mt-2 flex justify-between font-mono text-[10px] text-muted/60">
          <span>8</span>
          <span>12</span>
          <span>16</span>
        </div>

        {activeTab === "auto" && (
          <AutoControls 
            config={autoConfig} 
            onChange={setAutoConfig} 
            disabled={isAutoRunning}
          />
        )}

        <div className="order-first mb-5 xl:order-none xl:mt-5 xl:mb-0">
          {activeTab === "manual" ? (
            <button
              type="button"
              onClick={drop}
              className="w-full h-14 rounded-md bg-brand text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 active:scale-[0.985]"
            >
              Play
            </button>
          ) : (
            <button
              type="button"
              onClick={isAutoRunning ? stopAutoBet : startAutoBet}
              className={cn(
                "w-full h-14 rounded-md text-sm font-extrabold shadow-brand transition hover:brightness-110 active:scale-[0.985]",
                isAutoRunning ? "bg-white text-[#071824]" : "bg-brand text-[#071824]"
              )}
            >
              {isAutoRunning ? "Stop Auto Bet" : "Start Auto Bet"}
            </button>
          )}
        </div>
        <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted/50">
          Multi-drop enabled · Provably Fair
        </p>
      </section>
      <PlinkoBoard ref={boardRef} rows={rows} risk={risk} onDropComplete={handleDropComplete} />
    </div>
  );
}
