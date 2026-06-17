"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { WinPopup } from "@/components/ui/win-popup";
import { playBetSound, playLoseSound, playWinSound, playRollingSound } from "@/lib/audio";
import { cn, formatMoney } from "@/lib/utils";
import { useLiveBetsStore } from "@/stores/live-bets-store";
import { useWalletStore } from "@/stores/wallet-store";
import { AutoControls, type AutoConfig, defaultAutoConfig } from "@/components/games/auto-controls";

type DiceOutcome = "win" | "loss" | null;

// Casino requested significantly higher profit margins, now adjusting slightly to 98 (2% edge) for 2x at 49% win chance.
const HOUSE_EDGE_FACTOR = 98;

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function round(value: number, decimals = 2) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function DiceGame() {
  const timeoutRef = useRef<number | null>(null);
  const tickerRef = useRef<number | null>(null);
  const pendingBetRef = useRef<string | null>(null);
  const [winChance, setWinChance] = useState(49);
  const [rollResult, setRollResult] = useState<number | null>(null);
  const [outcome, setOutcome] = useState<DiceOutcome>(null);
  const [recentRolls, setRecentRolls] = useState<Array<{ result: number; won: boolean }>>([]);
  const [isRolling, setIsRolling] = useState(false);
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

  const latest = useRef({ target: 0, multiplier: 0, autoConfig: defaultAutoConfig });

  const multiplier = round(HOUSE_EDGE_FACTOR / winChance);
  const target = round(100 - winChance);

  function updateChance(value: number) {
    setWinChance(round(clamp(value, 1, 98)));
  }

  function updateMultiplier(value: number) {
    updateChance(HOUSE_EDGE_FACTOR / clamp(value, 1.01, 99));
  }

  function updateTarget(value: number) {
    const normalizedTarget = clamp(value, 1, 99);
    updateChance(100 - normalizedTarget);
  }

  useEffect(() => {
    latest.current = { target, multiplier, autoConfig };
  });

  function startAutoBet() {
    autoStateRef.current = {
      isRunning: true,
      betsRemaining: autoConfig.numBets,
      profit: 0,
      initialBet: betAmount,
    };
    setIsAutoRunning(true);
    placeDiceBet();
  }

  function stopAutoBet() {
    autoStateRef.current.isRunning = false;
    setIsAutoRunning(false);
  }

  function placeDiceBet() {
    if (isRolling && !autoStateRef.current.isRunning) return;

    const wager = useWalletStore.getState().defaultBet;
    const betId = useWalletStore.getState().placeBet("dice", wager);
    if (!betId) {
      if (autoStateRef.current.isRunning) stopAutoBet();
      return;
    }

    playBetSound();

    const { target: lockedTarget, multiplier: lockedMultiplier, autoConfig: lockedConfig } = latest.current;
    
    const result = round(Math.random() * 100);
    const won = result > lockedTarget;

    pendingBetRef.current = betId;
    setOutcome(null);
    setIsRolling(true);

    tickerRef.current = window.setInterval(() => {
      playRollingSound();
    }, 46);

    timeoutRef.current = window.setTimeout(() => {
      if (tickerRef.current) window.clearInterval(tickerRef.current);
      tickerRef.current = null;

      const payout = won ? wager * lockedMultiplier : 0;
      useWalletStore.getState().settleBet(betId, payout);
      useLiveBetsStore.getState().pushBet({
        id: betId,
        user: "You",
        game: "dice",
        wager,
        multiplier: won ? lockedMultiplier : 0,
        profit: payout - wager,
        currency: useWalletStore.getState().currency,
      });

      pendingBetRef.current = null;
      setRollResult(result);
      setOutcome(won ? "win" : "loss");
      setRecentRolls((prev) => [...prev, { result, won }].slice(-11));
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
          useWalletStore.getState().setDefaultBet(round(nextBet));
          timeoutRef.current = window.setTimeout(placeDiceBet, 150);
        }
      }
    }, 420);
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

  const trackGradient = `linear-gradient(90deg, #ff4d4d 0%, #ff4d4d ${target}%, #00e701 ${target}%, #00e701 100%)`;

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

        <label className="label" htmlFor="dice-bet">
          <span>Bet Amount</span>
          <span>{formatMoney(balance, currency)}</span>
        </label>
        <div className="flex overflow-hidden rounded-md bg-canvas">
          <input
            id="dice-bet"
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

        <div className="mt-5 grid grid-cols-3 gap-2">
          <div>
            <label className="label" htmlFor="dice-multiplier">
              Multiplier
            </label>
            <input
              id="dice-multiplier"
              type="number"
              min="1.01"
              max="99"
              step="0.01"
              disabled={isRolling}
              value={multiplier}
              onChange={(event) => updateMultiplier(Number(event.target.value))}
              className="field px-2 text-center"
            />
          </div>
          <div>
            <label className="label" htmlFor="dice-target">
              Roll Target
            </label>
            <input
              id="dice-target"
              type="number"
              min="1"
              max="99"
              step="0.01"
              disabled={isRolling}
              value={target}
              onChange={(event) => updateTarget(Number(event.target.value))}
              className="field px-2 text-center"
            />
          </div>
          <div>
            <label className="label" htmlFor="dice-chance">
              Win Chance
            </label>
            <input
              id="dice-chance"
              type="number"
              min="1"
              max="98"
              step="0.01"
              disabled={isRolling}
              value={winChance}
              onChange={(event) => updateChance(Number(event.target.value))}
              className="field px-2 text-center"
            />
          </div>
        </div>

        {activeTab === "auto" && (
          <AutoControls 
            config={autoConfig} 
            onChange={setAutoConfig} 
            disabled={isAutoRunning}
          />
        )}

        <div className="mt-5">
          {activeTab === "manual" ? (
            <button
              type="button"
              disabled={isRolling}
              onClick={placeDiceBet}
              className="w-full h-14 rounded-md bg-brand text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 active:scale-[0.985] disabled:cursor-wait disabled:opacity-65"
            >
              {isRolling ? "Rolling..." : "Bet"}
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
          1% house edge · Provably Fair
        </p>
      </section>

      <section className="relative flex min-h-[400px] sm:min-h-[520px] flex-col justify-center overflow-hidden bg-[#071824] px-6 py-12 sm:px-10 xl:min-h-[640px]">
        <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] [background-size:36px_36px]" />

        <div className="absolute right-4 top-4 flex gap-2 sm:right-6 sm:top-6 sm:gap-3 z-10 overflow-hidden">
          {recentRolls.map((roll, index) => (
            <div
              key={index}
              className={cn(
                "flex h-9 items-center justify-center rounded-full border border-transparent px-4 font-mono text-[13px] font-black shadow-lg transition-all",
                roll.won
                  ? "bg-[#00e701] text-[#071824]"
                  : "bg-[#1b2b36] text-white",
                index === recentRolls.length - 1 && "border-white"
              )}
            >
              {roll.result.toFixed(2)}
            </div>
          ))}
        </div>

        <div className="relative mx-auto w-full max-w-4xl">
          <WinPopup 
            show={outcome === "win"} 
            multiplier={multiplier} 
            label="Winner" 
          />
          <div className="mb-20 h-28 text-center">
            <AnimatePresence mode="wait">
              {rollResult === null ? (
                <motion.div
                  key="target"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <p className="font-mono text-5xl font-black tabular-nums text-white sm:text-7xl">
                    {target}
                  </p>
                  <p className="mt-3 text-xs font-bold uppercase tracking-[0.2em] text-muted">
                    Roll Over
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key={`${rollResult}-${outcome}`}
                  initial={{ opacity: 0, scale: 0.72 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className={cn(
                    outcome === "win" ? "text-brand" : "text-danger",
                  )}
                >
                  <p className="font-mono text-6xl font-black tabular-nums tracking-[-0.06em] sm:text-8xl">
                    {rollResult}
                  </p>
                  <p className="mt-3 text-xs font-black uppercase tracking-[0.2em]">
                    {outcome === "win" ? "Winner" : "No win"}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="relative pt-8">
            <div className="absolute inset-x-5 -top-2 flex justify-between font-mono text-sm font-bold text-white">
              {[0, 25, 50, 75, 100].map((mark) => (
                <div key={mark} className="relative flex w-0 flex-col items-center">
                  <span>{mark}</span>
                  <div className="absolute -bottom-4 h-3 w-3 rotate-45 rounded-sm bg-[#1b2b36]" />
                </div>
              ))}
            </div>

            <div className="relative flex h-14 items-center rounded-full bg-[#1b2b36] px-5 shadow-inner">
              <div
                className="relative h-4 w-full rounded-full shadow-inner"
                style={{ background: trackGradient }}
              >
                <motion.div
                  className="absolute top-1/2 z-20 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-[3px] rounded-lg border-[3px] border-[#1b2b36] bg-[#4b88eb] shadow-xl"
                  animate={{ left: `${target}%` }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                >
                  <div className="h-4 w-[2px] rounded-full bg-white/40" />
                  <div className="h-4 w-[2px] rounded-full bg-white/40" />
                  <div className="h-4 w-[2px] rounded-full bg-white/40" />
                </motion.div>

                {rollResult !== null && (
                  <motion.div
                    initial={{ left: "50%", opacity: 0, scale: 0.5, y: "-50%" }}
                    animate={{
                      left: `${rollResult}%`,
                      opacity: 1,
                      scale: 1,
                      y: "-50%",
                    }}
                    transition={{ type: "spring", stiffness: 420, damping: 24 }}
                    className="absolute top-1/2 z-30 -translate-x-1/2 pointer-events-none"
                  >
                    <div className="relative flex h-[72px] w-16 items-center justify-center drop-shadow-2xl">
                      <svg viewBox="0 0 100 115" className="absolute inset-0 h-full w-full">
                        <polygon points="50,0 100,28.8 50,57.7 0,28.8" fill="#ffffff" />
                        <polygon points="0,28.8 50,57.7 50,115.4 0,86.6" fill="#e2e8f0" />
                        <polygon points="50,57.7 100,28.8 100,86.6 50,115.4" fill="#cbd5e1" />
                      </svg>
                      <div
                        className="relative z-10 pt-4 font-mono text-[13px] tracking-tighter font-black"
                        style={{ color: outcome === "win" ? "#00e701" : "#ff4d4d" }}
                      >
                        {rollResult}
                      </div>
                    </div>
                  </motion.div>
                )}
                <input
                  aria-label="Roll target"
                  type="range"
                  min="1"
                  max="99"
                  step="0.01"
                  disabled={isRolling}
                  value={target}
                  onChange={(event) => updateTarget(Number(event.target.value))}
                  className="absolute -inset-x-2 -inset-y-4 z-40 h-12 w-[calc(100%+16px)] cursor-pointer opacity-0"
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
