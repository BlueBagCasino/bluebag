"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { WinPopup } from "@/components/ui/win-popup";
import { playBetSound, playLoseSound, playWinSound, playRollingSound } from "@/lib/audio";
import { cn, formatMoney } from "@/lib/utils";
import { useLiveBetsStore } from "@/stores/live-bets-store";
import { useWalletStore } from "@/stores/wallet-store";
import { AutoControls, type AutoConfig, defaultAutoConfig } from "@/components/games/auto-controls";

type LimboOutcome = "win" | "loss" | null;

function generateLimboResult() {
  const roll = Math.random();
  const result = 0.88 / Math.max(0.001, 1 - roll);
  return Math.min(1000, Math.max(1, Number(result.toFixed(2))));
}

export function LimboGame() {
  const timeoutRef = useRef<number | null>(null);
  const tickerRef = useRef<number | null>(null);
  const pendingBetRef = useRef<string | null>(null);
  const [target, setTarget] = useState(2);
  const [isRolling, setIsRolling] = useState(false);
  const [displayResult, setDisplayResult] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<LimboOutcome>(null);
  const [activeTab, setActiveTab] = useState<"manual" | "auto">("manual");
  const [autoConfig, setAutoConfig] = useState<AutoConfig>(defaultAutoConfig);
  const [isAutoRunning, setIsAutoRunning] = useState(false);

  const autoStateRef = useRef({
    isRunning: false,
    betsRemaining: 0,
    profit: 0,
    initialBet: 0,
  });

  const balance = useWalletStore((state) => state.balance);
  const currency = useWalletStore((state) => state.currency);
  const betAmount = useWalletStore((state) => state.defaultBet);
  const setBetAmount = useWalletStore((state) => state.setDefaultBet);

  const latest = useRef({ target: 2, autoConfig: defaultAutoConfig });

  useEffect(() => {
    latest.current = { target, autoConfig };
  });

  function startAutoBet() {
    autoStateRef.current = {
      isRunning: true,
      betsRemaining: autoConfig.numBets,
      profit: 0,
      initialBet: betAmount,
    };
    setIsAutoRunning(true);
    placeLimboBet();
  }

  function stopAutoBet() {
    autoStateRef.current.isRunning = false;
    setIsAutoRunning(false);
  }

  function placeLimboBet() {
    if (isRolling && !autoStateRef.current.isRunning) return;

    const { target: lockedTarget, autoConfig: lockedConfig } = latest.current;
    const normalizedTarget = Math.min(1000, Math.max(1.01, lockedTarget));
    
    const wager = useWalletStore.getState().defaultBet;
    const betId = useWalletStore.getState().placeBet("limbo", wager);
    if (!betId) {
      if (autoStateRef.current.isRunning) stopAutoBet();
      return;
    }

    playBetSound();

    const result = generateLimboResult();
    pendingBetRef.current = betId;
    setTarget(normalizedTarget);
    setOutcome(null);
    setDisplayResult(1);
    setIsRolling(true);

    tickerRef.current = window.setInterval(() => {
      setDisplayResult(generateLimboResult());
      playRollingSound();
    }, 46);

    timeoutRef.current = window.setTimeout(() => {
      if (tickerRef.current) window.clearInterval(tickerRef.current);
      tickerRef.current = null;

      const won = result >= normalizedTarget;
      const payout = won ? wager * normalizedTarget : 0;
      useWalletStore.getState().settleBet(betId, payout);
      useLiveBetsStore.getState().pushBet({
        id: betId,
        user: "You",
        game: "limbo",
        wager,
        multiplier: won ? normalizedTarget : result,
        profit: payout - wager,
        currency: useWalletStore.getState().currency,
      });

      pendingBetRef.current = null;
      setDisplayResult(result);
      setOutcome(won ? "win" : "loss");
      setIsRolling(false);
      
      if (won) {
        playWinSound();
        window.dispatchEvent(new Event("wallet:win"));
      } else {
        playLoseSound();
      }

      if (autoStateRef.current.isRunning) {
        const profit = payout - wager;
        autoStateRef.current.profit += profit;
        
        let nextBet = wager;
        if (won) {
          if (lockedConfig.onWin.type === "reset") nextBet = autoStateRef.current.initialBet;
          else nextBet += nextBet * (lockedConfig.onWin.percent / 100);
        } else {
          if (lockedConfig.onLoss.type === "reset") nextBet = autoStateRef.current.initialBet;
          else nextBet += nextBet * (lockedConfig.onLoss.percent / 100);
        }
        
        if (autoStateRef.current.betsRemaining > 0) {
          autoStateRef.current.betsRemaining -= 1;
        }

        const shouldStop = 
          (lockedConfig.numBets > 0 && autoStateRef.current.betsRemaining <= 0) ||
          (lockedConfig.stopProfit > 0 && autoStateRef.current.profit >= lockedConfig.stopProfit) ||
          (lockedConfig.stopLoss > 0 && autoStateRef.current.profit <= -lockedConfig.stopLoss) ||
          useWalletStore.getState().balance < nextBet;

        if (shouldStop) {
          stopAutoBet();
        } else {
          useWalletStore.getState().setDefaultBet(Number(nextBet.toFixed(2)));
          timeoutRef.current = window.setTimeout(placeLimboBet, 150);
        }
      }
    }, 720);
  }

  useEffect(() => {
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      if (tickerRef.current) window.clearInterval(tickerRef.current);
      if (pendingBetRef.current) {
        useWalletStore.getState().refundBet(pendingBetRef.current);
        pendingBetRef.current = null;
      }
    };
  }, []);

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

        <label className="label" htmlFor="limbo-bet">
          <span>Bet Amount</span>
          <span>{formatMoney(balance, currency)}</span>
        </label>
        <div className="flex overflow-hidden rounded-md bg-canvas">
          <input
            id="limbo-bet"
            type="number"
            min="0"
            step="0.01"
            disabled={isRolling}
            value={betAmount}
            onChange={(event) => setBetAmount(Number(event.target.value))}
            onFocus={(e) => e.target.select()}
            className="field rounded-r-none disabled:opacity-60"
          />
          <button
            type="button"
            disabled={isRolling}
            onClick={() => setBetAmount(betAmount / 2)}
            className="border-l border-line px-3 text-xs font-bold text-muted disabled:opacity-40"
          >
            ½
          </button>
          <button
            type="button"
            disabled={isRolling}
            onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}
            className="border-l border-line px-3 text-xs font-bold text-muted disabled:opacity-40"
          >
            2×
          </button>
        </div>

        <label className="label mt-5" htmlFor="limbo-target">
          <span>Target Multiplier</span>
          <span className="font-mono text-white">
            {(98 / Math.max(target, 1.01)).toFixed(2)}% chance
          </span>
        </label>
        <div className="relative">
          <input
            id="limbo-target"
            type="number"
            min="1.01"
            max="1000"
            step="0.01"
            disabled={isRolling}
            value={target}
            onChange={(event) => setTarget(Number(event.target.value))}
            className="field pr-10 disabled:opacity-60"
          />
          <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-muted">
            ×
          </span>
        </div>

        <div className="mt-5 rounded-lg border border-white/5 bg-canvas/60 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">Payout on win</span>
            <span className="font-mono font-bold text-white">
              {formatMoney(betAmount * Math.max(target, 1.01), currency)}
            </span>
          </div>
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
              disabled={isRolling}
              onClick={placeLimboBet}
              className="w-full h-14 rounded-md bg-brand text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 active:scale-[0.985] disabled:cursor-wait disabled:opacity-65"
            >
              {isRolling ? "Rolling..." : "Bet on Limbo"}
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
          Instant result · Provably Fair
        </p>
      </section>

      <section className="relative flex min-h-[400px] sm:min-h-[520px] items-center justify-center overflow-hidden bg-[#071824] p-6 xl:min-h-[640px]">
        <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] [background-size:36px_36px]" />
        <div
          className={cn(
            "absolute left-1/2 top-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors",
            outcome === "win"
              ? "bg-brand/10"
              : outcome === "loss"
                ? "bg-danger/10"
                : "bg-white/[0.025]",
          )}
        />
        <WinPopup 
          show={outcome === "win"} 
          multiplier={target} 
          label="Target Hit" 
        />

        <AnimatePresence mode="wait">
          {displayResult === null ? (
            <motion.div
              key="idle"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative text-center"
            >
              <p className="font-mono text-6xl font-black tabular-nums tracking-[-0.06em] text-white sm:text-8xl">
                {target.toFixed(2)}×
              </p>
              <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-muted">
                Target multiplier
              </p>
            </motion.div>
          ) : (
            <motion.div
              key="result"
              initial={{ opacity: 0, scale: 0.88 }}
              animate={{
                opacity: 1,
                scale: isRolling ? [0.98, 1.04, 0.98] : 1,
              }}
              transition={
                isRolling
                  ? { scale: { duration: 0.25, repeat: Infinity } }
                  : { type: "spring", stiffness: 320, damping: 20 }
              }
              className="relative text-center"
            >
              <p
                className={cn(
                  "font-mono text-6xl font-black tabular-nums tracking-[-0.07em] drop-shadow-2xl sm:text-8xl",
                  isRolling
                    ? "text-white"
                    : outcome === "win"
                      ? "text-brand"
                      : "text-danger",
                )}
              >
                {displayResult.toFixed(2)}×
              </p>
              <p
                className={cn(
                  "mt-4 text-xs font-black uppercase tracking-[0.2em]",
                  isRolling
                    ? "text-muted"
                    : outcome === "win"
                      ? "text-brand"
                      : "text-danger",
                )}
              >
                {isRolling
                  ? "Generating result"
                  : outcome === "win"
                    ? `Target ${target.toFixed(2)}× hit`
                    : `Missed ${target.toFixed(2)}× target`}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </section>
    </div>
  );
}
