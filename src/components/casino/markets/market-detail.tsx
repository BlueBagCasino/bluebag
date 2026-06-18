"use client";

import { useState } from "react";
import Image from "next/image";
import { formatMoney, cn } from "@/lib/utils";
import { type Market, useMarketStore, type MarketOutcome } from "@/stores/market-store";
import { useWalletStore } from "@/stores/wallet-store";
import { useAuthStore } from "@/stores/auth-store";
import { ArrowLeft, Clock, AlertCircle, TrendingUp } from "lucide-react";

export function MarketDetail({ market, onBack }: { market: Market; onBack: () => void }) {
  const currency = useWalletStore((s) => s.currency);
  const balance = useWalletStore((s) => s.balance);
  const addBalance = useWalletStore((s) => s.addBalance);
  const isGuest = useAuthStore((s) => s.isGuest);
  const placeBet = useMarketStore((s) => s.placeBet);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(market.options[0]?.id || null);
  const [selectedOutcome, setSelectedOutcome] = useState<MarketOutcome | null>(null);
  const [betAmount, setBetAmount] = useState<string>("10");
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const totalVol = currency === "USD" ? market.totalVolumeUSD : market.totalVolumeINR;

  const handlePlaceBet = async () => {
    setError(null);
    if (isGuest) {
      setError("Please log in to bet.");
      return;
    }
    const amount = parseFloat(betAmount);
    if (isNaN(amount) || amount <= 0) {
      setError("Invalid amount.");
      return;
    }
    if (amount > balance) {
      setError("Insufficient balance.");
      return;
    }
    if (!selectedOptionId || !selectedOutcome) {
      setError("Select an option and outcome.");
      return;
    }

    const user = useAuthStore.getState().user;
    if (!user) {
      setError("Please log in to bet.");
      return;
    }

    setIsLoading(true);

    try {
      const res = await fetch("/api/markets/bet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          marketId: market.id,
          optionId: selectedOptionId,
          outcome: selectedOutcome,
          amount,
          currency
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to place bet");

      // Update wallet balance locally
      addBalance(-amount);

      setSelectedOutcome(null);
      setBetAmount("10");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setIsLoading(false);
    }
  };

  const selectedOpt = market.options.find(o => o.id === selectedOptionId);

  const getPotentialReturn = () => {
    if (!selectedOpt || !selectedOutcome || isNaN(parseFloat(betAmount))) return 0;
    const price = selectedOutcome === "YES" ? selectedOpt.yesPrice : selectedOpt.noPrice;
    return parseFloat(betAmount) / price;
  };

  return (
    <div className="flex flex-col gap-6">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-sm font-bold text-muted hover:text-white transition w-fit"
      >
        <ArrowLeft className="size-4" /> Back to Markets
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Details & Options */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="flex items-start gap-4 p-6 rounded-xl border border-white/10 bg-[#142632]/80 backdrop-blur-xl">
            <div className="size-24 shrink-0 rounded-2xl overflow-hidden bg-white/5 border border-white/10 sm:size-32">
              <img src={market.imageUrl} alt={market.title} width={128} height={128} className="object-cover w-full h-full" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <img src="/bluebaglogo-processed.png" alt="Icon" width={16} height={16} className="rounded-full" />
                <span className="text-xs font-bold text-muted">Bluebag</span>
              </div>
              <h1 className="text-2xl font-black text-white leading-tight mb-3">
                {market.title}
              </h1>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-muted">
                <span className="flex items-center gap-1.5 text-brand">
                  <TrendingUp className="size-4" />
                  {formatMoney(totalVol, currency)} Vol.
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="size-4" />
                  Ends {new Date(market.endDate).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-panel shadow-lg overflow-hidden">
            <div className="grid grid-cols-12 gap-4 p-4 border-b border-white/5 bg-white/[0.02] text-xs font-bold uppercase tracking-wider text-muted">
              <div className="col-span-6">Outcome</div>
              <div className="col-span-2 text-center">%</div>
              <div className="col-span-4 text-right">Action</div>
            </div>
            
            <div className="flex flex-col divide-y divide-white/5">
              {market.options.map((opt) => {
                const vol = currency === "USD" ? opt.volumeUSD : opt.volumeINR;
                return (
                  <div key={opt.id} className="grid grid-cols-12 gap-4 p-4 items-center hover:bg-white/[0.02] transition">
                    <div className="col-span-6">
                      <div className="font-bold text-sm text-white">{opt.name}</div>
                      <div className="text-xs text-muted font-medium mt-1">{formatMoney(vol, currency)} Vol.</div>
                    </div>
                    <div className="col-span-2 text-center">
                      <span className="text-lg font-black text-white">{Math.round(opt.yesPrice * 100)}%</span>
                    </div>
                    <div className="col-span-4 flex justify-end gap-2">
                      <button 
                        onClick={() => {
                          setSelectedOptionId(opt.id);
                          setSelectedOutcome("YES");
                        }}
                        className="flex items-center justify-center px-4 py-2 rounded bg-[#27ae60] text-white font-bold hover:brightness-110 transition text-sm"
                      >
                        Buy Yes {Math.round(opt.yesPrice * 100)}¢
                      </button>
                      <button 
                        onClick={() => {
                          setSelectedOptionId(opt.id);
                          setSelectedOutcome("NO");
                        }}
                        className="flex items-center justify-center px-4 py-2 rounded bg-[#3a1d1d] text-[#e04545] font-bold hover:brightness-110 transition text-sm"
                      >
                        Buy No {Math.round(opt.noPrice * 100)}¢
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-panel shadow-lg p-6">
            <h3 className="text-lg font-bold text-white mb-4">Rules & Market Context</h3>
            <div className="text-sm text-muted whitespace-pre-wrap leading-relaxed">
              {market.rules || "No specific rules provided for this market."}
            </div>
          </div>
        </div>

        {/* Right Column - Bet Slip */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 rounded-xl border border-white/10 bg-panel shadow-lg overflow-hidden">
            <div className="p-4 border-b border-white/5 bg-white/[0.02]">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <img src={market.imageUrl} alt={market.title} width={24} height={24} className="rounded object-cover" />
                {market.title}
              </h3>
            </div>
            
            <div className="p-5 flex flex-col gap-5">
              <div className="flex items-center justify-between text-sm font-bold text-muted">
                <span>Selected Option</span>
                <span className="text-white">{selectedOpt?.name || "None"}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSelectedOutcome("YES")}
                  className={cn(
                    "flex flex-col items-center justify-center p-3 rounded-xl border transition-all",
                    selectedOutcome === "YES" 
                      ? "bg-[#27ae60] border-[#27ae60] text-white shadow-[0_0_15px_rgba(39,174,96,0.4)]" 
                      : "bg-[#1e3427]/40 border-transparent text-[#27ae60] hover:bg-[#27ae60] hover:text-white"
                  )}
                >
                  <span className="text-xs font-bold mb-1">Buy YES</span>
                  <span className="text-lg font-black">{selectedOpt ? Math.round(selectedOpt.yesPrice * 100) : 0}¢</span>
                </button>
                <button
                  onClick={() => setSelectedOutcome("NO")}
                  className={cn(
                    "flex flex-col items-center justify-center p-3 rounded-xl border transition-all",
                    selectedOutcome === "NO" 
                      ? "bg-[#3a1d1d] border-[#3a1d1d] text-[#e04545] shadow-[0_0_15px_rgba(224,69,69,0.4)]" 
                      : "bg-[#3a1d1d]/40 border-transparent text-[#e04545] hover:bg-[#3a1d1d] hover:text-[#e04545]"
                  )}
                >
                  <span className="text-xs font-bold mb-1">Buy NO</span>
                  <span className="text-lg font-black">{selectedOpt ? Math.round(selectedOpt.noPrice * 100) : 0}¢</span>
                </button>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between text-xs font-bold text-muted">
                  <span>Amount</span>
                  <span>Balance: {formatMoney(balance, currency)}</span>
                </div>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-muted">
                    {currency === "USD" ? "$" : "₹"}
                  </span>
                  <input
                    type="number"
                    value={betAmount}
                    onChange={(e) => setBetAmount(e.target.value)}
                    className="w-full bg-[#071824] border border-white/10 rounded-lg py-3 pl-8 pr-3 text-sm font-bold text-white focus:outline-none focus:border-brand/50 transition-colors"
                    placeholder="0.00"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-white/5">
                <span className="text-sm font-bold text-muted">To Win</span>
                <span className="text-2xl font-black text-emerald-400">
                  {formatMoney(getPotentialReturn(), currency)}
                </span>
              </div>

              {error && (
                <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-400 bg-rose-500/10 p-2 rounded">
                  <AlertCircle className="size-3" />
                  {error}
                </div>
              )}

              <button
                onClick={handlePlaceBet}
                disabled={!selectedOutcome || !selectedOpt || isLoading}
                className="w-full py-3.5 rounded-lg bg-brand text-[#071824] text-sm font-extrabold shadow-brand transition hover:brightness-110 active:scale-[0.98] disabled:opacity-50 disabled:grayscale"
              >
                {isLoading ? "Processing..." : "Place Bet"}
              </button>
              
              <div className="text-[10px] text-center text-muted font-medium">
                By trading, you agree to the Terms of Use.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
