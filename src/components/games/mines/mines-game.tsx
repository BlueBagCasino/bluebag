"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { WinPopup } from "@/components/ui/win-popup";
import { playBetSound, playLoseSound, playTickSound, playWinSound } from "@/lib/audio";
import { cn, formatMoney } from "@/lib/utils";
import { useLiveBetsStore } from "@/stores/live-bets-store";
import { useWalletStore } from "@/stores/wallet-store";

type MinesStatus = "idle" | "active" | "lost" | "cashed";

function createMineSet(count: number) {
  const indexes = Array.from({ length: 25 }, (_, index) => index);
  for (let index = indexes.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [indexes[index], indexes[swapIndex]] = [
      indexes[swapIndex],
      indexes[index],
    ];
  }
  return new Set(indexes.slice(0, count));
}

function calculateMultiplier(mines: number, safePicks: number) {
  if (safePicks <= 0) return 1;
  let fairMultiplier = 1;
  for (let pick = 0; pick < safePicks; pick += 1) {
    fairMultiplier *= (25 - pick) / (25 - mines - pick);
  }
  return Math.max(1, Number((fairMultiplier * 0.98).toFixed(4)));
}

export function MinesGame() {
  const pendingBetRef = useRef<string | null>(null);
  const wagerRef = useRef(0);
  const [mineCount, setMineCount] = useState(3);
  const [mines, setMines] = useState<Set<number>>(new Set());
  const [revealed, setRevealed] = useState<Set<number>>(new Set());
  const [status, setStatus] = useState<MinesStatus>("idle");
  const [hitMine, setHitMine] = useState<number | null>(null);
  const balance = useWalletStore((state) => state.balance);
  const currency = useWalletStore((state) => state.currency);
  const betAmount = useWalletStore((state) => state.defaultBet);
  const setBetAmount = useWalletStore((state) => state.setDefaultBet);

  const safePicks = revealed.size;
  const currentMultiplier = calculateMultiplier(mineCount, safePicks);
  const nextMultiplier = calculateMultiplier(mineCount, safePicks + 1);
  const cashoutAmount = wagerRef.current * currentMultiplier;
  const nextPayout = wagerRef.current * nextMultiplier;
  const isActive = status === "active";
  const isFinished = status === "lost" || status === "cashed";

  const safeTilesRemaining = useMemo(
    () => 25 - mineCount - safePicks,
    [mineCount, safePicks],
  );

  function startGame() {
    if (isActive) return;
    const betId = useWalletStore.getState().placeBet("mines", betAmount);
    if (!betId) return;

    pendingBetRef.current = betId;
    wagerRef.current = betAmount;
    setMines(createMineSet(mineCount));
    setRevealed(new Set());
    setHitMine(null);
    setStatus("active");
    playBetSound();
  }

  function publishResult(
    betId: string,
    multiplier: number,
    payout: number,
  ) {
    useLiveBetsStore.getState().pushBet({
      id: betId,
      user: "You",
      game: "mines",
      wager: wagerRef.current,
      multiplier,
      profit: payout - wagerRef.current,
      currency: useWalletStore.getState().currency,
    });
  }

  function revealTile(index: number) {
    if (!isActive || revealed.has(index)) return;
    const betId = pendingBetRef.current;
    if (!betId) return;

    if (mines.has(index)) {
      setHitMine(index);
      setStatus("lost");
      pendingBetRef.current = null;
      useWalletStore.getState().settleBet(betId, 0);
      publishResult(betId, 0, 0);
      playLoseSound();
      return;
    }

    const nextRevealed = new Set(revealed);
    nextRevealed.add(index);
    setRevealed(nextRevealed);

    if (nextRevealed.size === 25 - mineCount) {
      const multiplier = calculateMultiplier(mineCount, nextRevealed.size);
      const payout = wagerRef.current * multiplier;
      setStatus("cashed");
      pendingBetRef.current = null;
      useWalletStore.getState().settleBet(betId, payout);
      publishResult(betId, multiplier, payout);
      playWinSound();
      window.dispatchEvent(new Event("wallet:win"));
    } else {
      playTickSound();
    }
  }

  function cashOut() {
    const betId = pendingBetRef.current;
    if (!isActive || !betId || safePicks === 0) return;

    pendingBetRef.current = null;
    setStatus("cashed");
    useWalletStore.getState().settleBet(betId, cashoutAmount);
    publishResult(betId, currentMultiplier, cashoutAmount);
    playWinSound();
    window.dispatchEvent(new Event("wallet:win"));
  }

  useEffect(() => {
    return () => {
      if (pendingBetRef.current) {
        useWalletStore.getState().refundBet(pendingBetRef.current);
        pendingBetRef.current = null;
      }
    };
  }, []);

  return (
    <div className="flex flex-col-reverse xl:grid xl:grid-cols-[320px_minmax(0,1fr)]">
      <section className="flex min-h-[400px] sm:min-h-[520px] flex-col bg-panel p-4 sm:p-5 xl:min-h-[640px]">
        <label className="label" htmlFor="mines-bet">
          <span>Bet Amount</span>
          <span>{formatMoney(balance, currency)}</span>
        </label>
        <div className="flex overflow-hidden rounded-md bg-canvas">
          <input
            id="mines-bet"
            type="number"
            min="0"
            step="0.01"
            disabled={isActive}
            value={betAmount}
            onChange={(event) => setBetAmount(Number(event.target.value))}
            onFocus={(e) => e.target.select()}
            className="field rounded-r-none disabled:opacity-60"
          />
          <button
            type="button"
            disabled={isActive}
            onClick={() => setBetAmount(betAmount / 2)}
            className="border-l border-line px-3 text-xs font-bold text-muted disabled:opacity-40"
          >
            ½
          </button>
          <button
            type="button"
            disabled={isActive}
            onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}
            className="border-l border-line px-3 text-xs font-bold text-muted disabled:opacity-40"
          >
            2×
          </button>
        </div>

        <label className="label mt-5" htmlFor="mine-count">
          Mines
        </label>
        <select
          id="mine-count"
          disabled={isActive}
          value={mineCount}
          onChange={(event) => setMineCount(Number(event.target.value))}
          className="field disabled:opacity-60"
        >
          {Array.from({ length: 24 }, (_, index) => index + 1).map((count) => (
            <option key={count} value={count}>
              {count}
            </option>
          ))}
        </select>

        <div className="mt-5 space-y-3 rounded-lg border border-white/5 bg-canvas/60 p-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">Current payout</span>
            <span className="font-mono font-bold text-white">
              {formatMoney(
                isActive ? cashoutAmount : betAmount,
                currency,
              )}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">Next tile payout</span>
            <span className="font-mono font-bold text-brand">
              {isActive && safeTilesRemaining > 0
                ? formatMoney(nextPayout, currency)
                : "—"}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-muted">Multiplier</span>
            <span className="font-mono font-bold text-white">
              {currentMultiplier.toFixed(2)}×
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={isActive && safePicks === 0}
          onClick={isActive ? cashOut : startGame}
          className="order-first mb-5 xl:order-none xl:mt-auto xl:mb-0 h-14 rounded-md bg-brand text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {isActive
            ? `Cash Out ${formatMoney(cashoutAmount, currency)}`
            : "Bet"}
        </button>
        <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted/50">
          Pick gems, avoid mines · Provably Fair
        </p>
      </section>

      <section
        className={cn(
          "relative flex min-h-[400px] sm:min-h-[520px] items-center justify-center overflow-hidden bg-[#071824] p-5 transition-colors sm:p-8 xl:min-h-[640px]",
          status === "cashed" && "bg-brand/[0.06]",
          status === "lost" && "bg-danger/[0.05]",
        )}
      >
        <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(rgba(255,255,255,.12)_1px,transparent_1px)] [background-size:24px_24px]" />
        
        <WinPopup 
          show={status === "cashed"} 
          multiplier={currentMultiplier} 
          label="Cashed Out" 
        />

        <div className="relative w-full max-w-[590px]">


          <div className="grid grid-cols-5 gap-2 sm:gap-3">
            {Array.from({ length: 25 }, (_, index) => {
              const isMine = mines.has(index);
              const isRevealed = revealed.has(index);
              const showFinished = isFinished;
              const showMine = showFinished && isMine;
              const showSafe = showFinished && !isMine;
              const isHit = hitMine === index;

              return (
                <motion.button
                  key={index}
                  type="button"
                  disabled={!isActive || isRevealed}
                  onClick={() => revealTile(index)}
                  whileHover={isActive && !isRevealed ? { y: -3 } : undefined}
                  whileTap={isActive && !isRevealed ? { scale: 0.94 } : undefined}
                  animate={
                    isRevealed || showFinished
                      ? { rotateY: 180, scale: isHit ? [1, 1.16, 1] : 1 }
                      : { rotateY: 0, scale: 1 }
                  }
                  transition={{
                    type: "tween",
                    duration: 0.05,
                  }}
                  className={cn(
                    "relative aspect-square rounded-lg border-b-4 border-black/25 bg-[#2a3a48] shadow-lg transition-colors [transform-style:preserve-3d]",
                    isActive && !isRevealed && "cursor-pointer hover:bg-[#354a5a]",
                    isRevealed && "bg-[#173d36]",
                    isHit && "bg-[#2a3a48]",
                    showMine && !isHit && "bg-[#2a3a48]",
                    showSafe && "border-transparent bg-[#173d36]/30",
                  )}
                >
                  <AnimatePresence>
                    {(isRevealed || showFinished) && (
                      <motion.span
                        initial={{ opacity: 0, scale: 0.45 }}
                        animate={{
                          opacity:
                            showFinished && !isRevealed && !isHit ? 0.5 : 1,
                          scale: 1,
                          rotateY: 180,
                        }}
                        transition={{
                          type: "tween",
                          duration: 0.05,
                        }}
                        className="absolute inset-0 grid place-items-center"
                      >
                        {isMine ? (
                          <div className={cn("relative size-[80%]", isHit && "drop-shadow-[0_0_15px_rgba(255,0,0,0.8)]")}>
                            <Image
                              src="/mines/mine_logo.png"
                              alt="Mine"
                              fill
                              className="object-contain"
                              unoptimized
                            />
                          </div>
                        ) : (
                          <div className={cn("relative size-[65%]", isRevealed && "drop-shadow-[0_0_15px_rgba(0,255,0,0.6)]")}>
                            <Image
                              src="/mines/gem_logo.png"
                              alt="Gem"
                              fill
                              className="object-contain"
                              unoptimized
                            />
                          </div>
                        )}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
