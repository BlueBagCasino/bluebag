"use client";

import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { WinPopup } from "@/components/ui/win-popup";
import { playBetSound, playLoseSound, playTickSound, playWinSound } from "@/lib/audio";
import { cn, formatMoney } from "@/lib/utils";
import { useLiveBetsStore } from "@/stores/live-bets-store";
import { useWalletStore } from "@/stores/wallet-store";
import { AutoControls, type AutoConfig, defaultAutoConfig } from "@/components/games/auto-controls";

type CrashPhase = "betting" | "flying" | "crashed";

type ActiveCrashBet = {
  id: string;
  wager: number;
};

function generateCrashPoint() {
  const roll = Math.random();
  // Reduce instant crash from 9% down to 8%
  if (roll < 0.08) return 1;
  // Increase RTP from 80% up to 90%, and increase max multiplier from 5x to 6.52x
  return Math.min(6.52, Math.max(1.01, Math.floor((0.90 / (1 - roll)) * 100) / 100));
}

export function CrashGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const multiplierTextRef = useRef<HTMLSpanElement>(null);
  const cashoutAmountRef = useRef<HTMLSpanElement>(null);
  const playersTextRef = useRef<HTMLSpanElement>(null);
  const poolTextRef = useRef<HTMLSpanElement>(null);
  const phaseRef = useRef<CrashPhase>("betting");
  const multiplierRef = useRef(1);
  const activeBetRef = useRef<ActiveCrashBet | null>(null);
  const [phase, setPhase] = useState<CrashPhase>("betting");
  const [countdown, setCountdown] = useState(5);
  const [crashedAt, setCrashedAt] = useState<number | null>(null);
  const [cashedOutAt, setCashedOutAt] = useState<number | null>(null);
  const [hasActiveBet, setHasActiveBet] = useState(false);
  const [activeTab, setActiveTab] = useState<"manual" | "auto">("manual");
  const [autoConfig, setAutoConfig] = useState<AutoConfig>(defaultAutoConfig);
  const [isAutoRunning, setIsAutoRunning] = useState(false);
  const [autoCashout, setAutoCashout] = useState(2.00);

  const autoStateRef = useRef({
    isRunning: false,
    betsRemaining: 0,
    profit: 0,
    initialBet: 0,
    placedBetThisRound: false,
    processedResultThisRound: false,
  });
  
  const balance = useWalletStore((state) => state.balance);
  const currency = useWalletStore((state) => state.currency);
  const betAmount = useWalletStore((state) => state.defaultBet);
  const setBetAmount = useWalletStore((state) => state.setDefaultBet);

  const latest = useRef({ autoCashout, autoConfig });

  useEffect(() => {
    latest.current = { autoCashout, autoConfig };
  });

  const stopAutoBet = useCallback(() => {
    autoStateRef.current.isRunning = false;
    setIsAutoRunning(false);
  }, []);

  const processAutoResult = useCallback((won: boolean, wager: number, payout: number = 0) => {
    autoStateRef.current.processedResultThisRound = true;
    const { autoConfig: lockedConfig } = latest.current;
    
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
    }
  }, [stopAutoBet]);

  function startAutoBet() {
    autoStateRef.current = {
      isRunning: true,
      betsRemaining: autoConfig.numBets,
      profit: 0,
      initialBet: betAmount,
      placedBetThisRound: false,
      processedResultThisRound: false,
    };
    setIsAutoRunning(true);
  }

  const publishResult = useCallback(
    (bet: ActiveCrashBet, multiplier: number, payout: number) => {
      useLiveBetsStore.getState().pushBet({
        id: bet.id,
        user: "You",
        game: "crash",
        wager: bet.wager,
        multiplier,
        profit: payout - bet.wager,
        currency: useWalletStore.getState().currency,
      });
    },
    [],
  );

  function handlePrimaryAction() {
    if (phaseRef.current === "betting") {
      if (activeBetRef.current) return;
      const id = useWalletStore.getState().placeBet("crash", betAmount);
      if (id) {
        activeBetRef.current = { id, wager: betAmount };
        setHasActiveBet(true);
        setCashedOutAt(null);
        playBetSound();
      }
      return;
    }

    if (phaseRef.current === "flying" && activeBetRef.current) {
      const bet = activeBetRef.current;
      const multiplier = multiplierRef.current;
      const payout = bet.wager * multiplier;
      activeBetRef.current = null;
      setHasActiveBet(false);
      useWalletStore.getState().settleBet(bet.id, payout);
      publishResult(bet, multiplier, payout);
      setCashedOutAt(multiplier);
      
      // Hide the popup after 2 seconds
      setTimeout(() => {
        setCashedOutAt((prev) => (prev === multiplier ? null : prev));
      }, 2000);

      if (autoStateRef.current.isRunning && !autoStateRef.current.processedResultThisRound) {
        processAutoResult(true, bet.wager, payout);
      }

      playWinSound();
      window.dispatchEvent(new Event("wallet:win"));
    }
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const canvasElement = canvas;
    const containerElement = container;
    const canvasContext = canvasElement.getContext("2d");
    if (!canvasContext) return;
    const context: CanvasRenderingContext2D = canvasContext;

    let width = 800;
    let height = 620;
    let dpr = 1;
    let frameId = 0;
    let roundStart = performance.now();
    let flyingStart = 0;
    let crashedStart = 0;
    let crashPoint = generateCrashPoint();
    let lastCountdown = -1;
    let targetPlayers = 0;
    let targetPool = 0;
    let currentPlayers = 0;
    let disposed = false;

    function enterPhase(nextPhase: CrashPhase, now: number) {
      phaseRef.current = nextPhase;
      setPhase(nextPhase);

      if (nextPhase === "betting") {
        roundStart = now;
        crashPoint = generateCrashPoint();
        multiplierRef.current = 1;
        targetPlayers = Math.floor(Math.random() * 71) + 120;
        targetPool = Math.floor(Math.random() * 501) + 300;
        currentPlayers = 0;
        if (multiplierTextRef.current) {
          multiplierTextRef.current.textContent = "1.00×";
        }
        setCountdown(5);
        setCrashedAt(null);
        setCashedOutAt(null);
        autoStateRef.current.placedBetThisRound = false;
        autoStateRef.current.processedResultThisRound = false;
      } else if (nextPhase === "flying") {
        flyingStart = now;
        multiplierRef.current = 1;
      } else {
        crashedStart = now;
        setCrashedAt(crashPoint);
        const bet = activeBetRef.current;
        if (bet) {
          activeBetRef.current = null;
          setHasActiveBet(false);
          useWalletStore.getState().settleBet(bet.id, 0);
          publishResult(bet, crashPoint, 0);
          playLoseSound();
          if (autoStateRef.current.isRunning && !autoStateRef.current.processedResultThisRound) {
            processAutoResult(false, bet.wager, 0);
          }
        }
      }
    }

    function resize() {
      width = Math.max(320, Math.floor(containerElement.clientWidth));
      height = Math.max(320, Math.floor(containerElement.clientHeight));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasElement.width = Math.floor(width * dpr);
      canvasElement.height = Math.floor(height * dpr);
      canvasElement.style.width = `${width}px`;
      canvasElement.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const observer = new ResizeObserver(() => resize());
    observer.observe(containerElement);
    resize();

    function roundedRect(
      context: CanvasRenderingContext2D,
      x: number,
      y: number,
      w: number,
      h: number,
      radius: number,
    ) {
      context.beginPath();
      context.roundRect(x, y, w, h, radius);
      context.fill();
    }

    function drawGrid(context: CanvasRenderingContext2D) {
      const left = 54;
      const top = 48;
      const right = width - 28;
      const bottom = height - 56;
      context.strokeStyle = "rgba(177, 186, 211, .16)";
      context.lineWidth = 1;
      context.font = "600 10px var(--font-roboto-mono)";
      context.fillStyle = "rgba(177, 186, 211, .42)";

      for (let index = 0; index <= 5; index += 1) {
        const x = left + ((right - left) / 5) * index;
        const y = top + ((bottom - top) / 5) * index;
        context.beginPath();
        context.moveTo(x, top);
        context.lineTo(x, bottom);
        context.stroke();
        context.beginPath();
        context.moveTo(left, y);
        context.lineTo(right, y);
        context.stroke();
        if (index < 5) {
          context.fillText(`${index * 2}s`, x + 4, bottom + 20);
          context.fillText(`${(6 - index).toFixed(1)}×`, 10, y + 3);
        }
      }
    }

    function drawCurve(
      context: CanvasRenderingContext2D,
      elapsed: number,
      multiplier: number,
    ) {
      const left = 54;
      const bottom = height - 56;
      const graphWidth = width - left - 28;
      const graphHeight = height - 104;
      const progress = Math.min(elapsed / 11000, 0.96);
      const normalizedMultiplier = Math.min(
        Math.log(Math.max(multiplier, 1)) / Math.log(8),
        0.92,
      );
      const tipX = left + graphWidth * Math.max(0.02, progress);
      const tipY = bottom - graphHeight * Math.max(0.02, normalizedMultiplier);

      context.beginPath();
      context.moveTo(left, bottom);
      context.bezierCurveTo(
        left + (tipX - left) * 0.42,
        bottom - (bottom - tipY) * 0.02,
        left + (tipX - left) * 0.76,
        bottom - (bottom - tipY) * 0.42,
        tipX,
        tipY,
      );
      context.lineCap = "round";
      context.lineWidth = 5;
      context.strokeStyle = phaseRef.current === "crashed" ? "#ff4d4d" : "#00e701";
      context.shadowColor = context.strokeStyle;
      context.shadowBlur = 18;
      context.stroke();
      context.shadowBlur = 0;

      if (phaseRef.current === "flying") {
        for (let particle = 0; particle < 9; particle += 1) {
          const age = (performance.now() / 22 + particle * 9) % 55;
          const size = Math.max(1, 4 - age * 0.055);
          context.beginPath();
          context.arc(
            tipX - age * 0.65,
            tipY + age * 0.24 + Math.sin(particle) * 4,
            size,
            0,
            Math.PI * 2,
          );
          context.fillStyle = `rgba(0, 231, 1, ${Math.max(0, 0.8 - age / 65)})`;
          context.fill();
        }

        context.save();
        context.translate(tipX, tipY);
        context.rotate(-0.48);
        context.fillStyle = "#f5f7fa";
        context.shadowColor = "#00e701";
        context.shadowBlur = 18;
        roundedRect(context, -8, -5, 19, 10, 5);
        context.fillStyle = "#00e701";
        context.beginPath();
        context.moveTo(-9, -4);
        context.lineTo(-18, 0);
        context.lineTo(-9, 4);
        context.fill();
        context.restore();
      } else if (phaseRef.current === "crashed") {
        context.beginPath();
        context.moveTo(left, tipY);
        context.lineTo(width, tipY);
        context.setLineDash([8, 8]);
        context.lineWidth = 2;
        context.strokeStyle = "rgba(255, 77, 77, 0.4)";
        context.stroke();
        context.setLineDash([]);
        
        context.beginPath();
        context.moveTo(tipX - 10, tipY - 10);
        context.lineTo(tipX + 10, tipY + 10);
        context.moveTo(tipX + 10, tipY - 10);
        context.lineTo(tipX - 10, tipY + 10);
        context.lineWidth = 4;
        context.strokeStyle = "#ff4d4d";
        context.stroke();
      }
    }

    function draw(now: number) {
      if (disposed) return;

      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const background = context.createLinearGradient(0, 0, 0, height);
      background.addColorStop(0, "#0a1d29");
      background.addColorStop(1, "#071824");
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
      // drawGrid(context);

      if (phaseRef.current === "betting") {
        const remaining = Math.max(0, 5000 - (now - roundStart));
        const nextCountdown = Math.ceil(remaining / 1000);
        const waitingElapsed = Math.min(now - roundStart, 5000);
        
        const progress = waitingElapsed / 5000;
        currentPlayers = Math.floor(targetPlayers * progress);
        const currentPool = targetPool * progress;
        
        if (playersTextRef.current) playersTextRef.current.textContent = `${currentPlayers} Playing`;
        if (poolTextRef.current) poolTextRef.current.textContent = `$${currentPool.toFixed(2)}`;

        drawCurve(
          context,
          450 + waitingElapsed * 0.08,
          1 + waitingElapsed * 0.000006,
        );
        
        if (autoStateRef.current.isRunning && !autoStateRef.current.placedBetThisRound && remaining <= 4800) {
          autoStateRef.current.placedBetThisRound = true;
          handlePrimaryAction();
        }

        if (nextCountdown !== lastCountdown) {
          lastCountdown = nextCountdown;
          setCountdown(nextCountdown);
          if (nextCountdown > 0 && nextCountdown <= 5) playTickSound();
        }
        if (remaining <= 0) enterPhase("flying", now);
      } else if (phaseRef.current === "flying") {
        const elapsed = now - flyingStart;
        const multiplier = Math.exp(elapsed * 0.00018);
        multiplierRef.current = Math.min(multiplier, crashPoint);

        const speedFactor = Math.max(1, 4 / Math.max(1.1, crashPoint));
        const floorPlayers = Math.floor(targetPlayers * (0.4 / multiplier));
        if (Math.random() < (0.1 * speedFactor) && currentPlayers > floorPlayers) {
           const dropAmount = Math.floor(Math.random() * 4 * speedFactor) + 1;
           currentPlayers = Math.max(floorPlayers, currentPlayers - dropAmount);
        }
        
        if (playersTextRef.current) playersTextRef.current.textContent = `${currentPlayers} Playing`;
        if (poolTextRef.current) poolTextRef.current.textContent = `$${targetPool.toFixed(2)}`;

        if (multiplierTextRef.current) {
          multiplierTextRef.current.textContent = `${multiplierRef.current.toFixed(2)}×`;
        }
        const bet = activeBetRef.current;
        if (cashoutAmountRef.current && bet) {
          cashoutAmountRef.current.textContent = formatMoney(
            bet.wager * multiplierRef.current,
            useWalletStore.getState().currency,
          );
        }

        if (autoStateRef.current.isRunning && activeBetRef.current && multiplierRef.current >= latest.current.autoCashout) {
          handlePrimaryAction();
        }

        drawCurve(context, elapsed, multiplierRef.current);
        if (multiplier >= crashPoint) enterPhase("crashed", now);
      } else {
        if (multiplierTextRef.current) {
          multiplierTextRef.current.textContent = `${crashPoint.toFixed(2)}×`;
        }
        drawCurve(context, Math.log(crashPoint) / 0.00018, crashPoint);
        context.fillStyle = "rgba(255, 32, 32, .14)";
        context.fillRect(0, 0, width, height);
        if (now - crashedStart > 2500) enterPhase("betting", now);
      }

      frameId = requestAnimationFrame(draw);
    }

    frameId = requestAnimationFrame(draw);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      observer.disconnect();
      const pendingBet = activeBetRef.current;
      if (pendingBet) {
        useWalletStore.getState().refundBet(pendingBet.id);
        activeBetRef.current = null;
        setHasActiveBet(false);
      }
    };
  }, [publishResult]);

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

        <label className="label" htmlFor="crash-bet">
          <span>Bet Amount</span>
          <span>{formatMoney(balance, currency)}</span>
        </label>
        <div className="flex overflow-hidden rounded-md bg-canvas">
          <input
            id="crash-bet"
            type="number"
            min="0"
            step="0.01"
            disabled={phase !== "betting" || hasActiveBet}
            value={betAmount}
            onChange={(event) => setBetAmount(Number(event.target.value))}
            onFocus={(e) => e.target.select()}
            className="field rounded-r-none disabled:opacity-60"
          />
          <button
            type="button"
            disabled={phase !== "betting" || hasActiveBet}
            onClick={() => setBetAmount(betAmount / 2)}
            className="border-l border-line px-3 text-xs font-bold text-muted disabled:opacity-40"
          >
            ½
          </button>
          <button
            type="button"
            disabled={phase !== "betting" || hasActiveBet}
            onClick={() => setBetAmount(Math.min(betAmount * 2, balance))}
            className="border-l border-line px-3 text-xs font-bold text-muted disabled:opacity-40"
          >
            2×
          </button>
        </div>

        {activeTab === "auto" && (
          <>
            <label className="label mt-5" htmlFor="crash-auto-cashout">
              <span>Auto Cashout</span>
            </label>
            <div className="relative">
              <input
                id="crash-auto-cashout"
                type="number"
                min="1.01"
                step="0.01"
                disabled={isAutoRunning}
                value={autoCashout}
                onChange={(event) => setAutoCashout(Math.max(1.01, Number(event.target.value)))}
                className="field pr-10 disabled:opacity-60"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-muted">
                ×
              </span>
            </div>
            <AutoControls 
              config={autoConfig} 
              onChange={setAutoConfig} 
              disabled={isAutoRunning}
            />
          </>
        )}

        <div className="mt-5 rounded-lg border border-white/5 bg-canvas/60 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted">Round status</span>
            <span
              className={cn(
                "font-mono text-xs font-black uppercase",
                phase === "flying"
                  ? "text-brand"
                  : phase === "crashed"
                    ? "text-danger"
                    : "text-white",
              )}
            >
              {phase}
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs font-semibold text-muted">
              {phase === "betting" ? "Launch in" : "Your position"}
            </span>
            <span className="font-mono text-sm font-bold tabular-nums">
              {phase === "betting"
                ? `${countdown}s`
                : cashedOutAt
                  ? `${cashedOutAt.toFixed(2)}×`
                  : hasActiveBet
                    ? "Active"
                    : "No bet"}
            </span>
          </div>
        </div>

        <div className="mt-auto">
          {activeTab === "manual" ? (
            <button
              type="button"
              disabled={
                phase === "crashed" ||
                (phase === "betting" && hasActiveBet) ||
                (phase === "flying" && !hasActiveBet)
              }
              onClick={handlePrimaryAction}
              className={cn(
                "h-16 w-full rounded-md text-sm font-extrabold text-[#071824] shadow-lg transition active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-45",
                phase === "flying"
                  ? "bg-[#ff9d00] shadow-orange-500/20"
                  : "bg-brand shadow-brand",
              )}
            >
              {phase === "betting" ? (
                hasActiveBet ? (
                  "Bet Placed"
                ) : (
                  "Place Bet"
                )
              ) : phase === "flying" ? (
                <span className="flex flex-col items-center leading-tight">
                  <span>Cash Out</span>
                  <span
                    ref={cashoutAmountRef}
                    className="mt-1 font-mono text-[11px] tabular-nums"
                  >
                    {formatMoney(betAmount, currency)}
                  </span>
                </span>
              ) : (
                "Round Crashed"
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={isAutoRunning ? stopAutoBet : startAutoBet}
              className={cn(
                "w-full h-16 rounded-md text-sm font-extrabold shadow-brand transition hover:brightness-110 active:scale-[0.985]",
                isAutoRunning ? "bg-white text-[#071824]" : "bg-brand text-[#071824]"
              )}
            >
              {isAutoRunning ? "Stop Auto Bet" : "Start Auto Bet"}
            </button>
          )}
          <p className="mt-3 text-center text-[10px] font-semibold uppercase tracking-[0.14em] text-muted/50">
            New round every few seconds · Provably Fair
          </p>
        </div>
      </section>

      <div
        ref={containerRef}
        className="relative min-h-[400px] sm:min-h-[520px] overflow-hidden bg-[#071824] xl:min-h-[640px]"
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block size-full bg-[#0f212e]"
        />
        <div className="absolute right-4 top-4 flex gap-2 z-10 pointer-events-none sm:gap-3 sm:right-6 sm:top-6">
          <div className="flex h-9 items-center gap-2 rounded-full bg-[#1b2b36] px-4 shadow-lg border border-transparent">
            <span className="size-2 rounded-full bg-brand animate-pulse shadow-[0_0_8px_rgba(0,231,1,0.8)]" />
            <span ref={playersTextRef} className="font-mono text-[13px] font-black text-white">0 Playing</span>
          </div>
          <div className="flex h-9 items-center rounded-full bg-[#1b2b36] px-4 shadow-lg border border-transparent">
            <span ref={poolTextRef} className="font-mono text-[13px] font-black text-brand">$0.00</span>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="text-center">
            <span
              ref={multiplierTextRef}
              className={cn(
                "block font-mono text-5xl font-black tabular-nums tracking-[-0.06em] drop-shadow-2xl sm:text-7xl",
                phase === "crashed" ? "text-danger" : "text-white",
              )}
            >
              1.00×
            </span>
            {phase === "betting" && (
              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-3 font-mono text-sm font-bold uppercase tracking-[0.16em] text-brand"
              >
                Starting in {countdown}
              </motion.p>
            )}
            {phase === "crashed" && crashedAt && (
              <motion.p
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-3 font-mono text-sm font-black uppercase tracking-[0.14em] text-danger"
              >
                Crashed at {crashedAt.toFixed(2)}×
              </motion.p>
            )}
            <WinPopup 
              show={cashedOutAt !== null} 
              multiplier={cashedOutAt ?? undefined} 
              label="Cashed Out" 
            />
          </div>
        </div>
      </div>
    </div>
  );
}
