"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Currency = "USD" | "INR";
export type LedgerStatus = "pending" | "won" | "lost" | "refunded";

export type LedgerEntry = {
  id: string;
  game: string;
  wager: number;
  payout: number;
  status: LedgerStatus;
  createdAt: number;
  resolvedAt?: number;
};

type WalletState = {
  balance: number;
  currency: Currency;
  defaultBet: number;
  countryCode: string | null;
  isInitialized: boolean;
  ledger: LedgerEntry[];
  initialize: (countryCode: string) => void;
  setCurrency: (currency: Currency) => void;
  setDefaultBet: (amount: number) => void;
  placeBet: (game: string, wager: number) => string | null;
  settleBet: (betId: string, payout: number) => void;
  refundBet: (betId: string) => void;
  addBalance: (amount: number) => void;
};

const INR_PER_USD = 83.5;

function roundCurrency(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

// Queue to prevent race conditions when settleBet fires before placeBet finishes
const pendingServerBets = new Map<string, Promise<unknown>>();

export const useWalletStore = create<WalletState>()(
  persist(
    (set, get) => ({
      balance: 100,
      currency: "USD",
      defaultBet: 1,
      countryCode: null,
      isInitialized: false,
      ledger: [],

      initialize: (countryCode) => {
        if (get().isInitialized) return;

        const isIndia = countryCode.toUpperCase() === "IN";
        set({
          balance: isIndia ? 1000 : 100,
          currency: isIndia ? "INR" : "USD",
          defaultBet: isIndia ? 10 : 1,
          countryCode: countryCode.toUpperCase(),
          isInitialized: true,
        });
      },

      setCurrency: (currency) => {
        const state = get();
        if (currency === state.currency) return;

        const rate = currency === "INR" ? INR_PER_USD : 1 / INR_PER_USD;
        set({
          currency,
          balance: roundCurrency(state.balance * rate),
          defaultBet: roundCurrency(state.defaultBet * rate),
        });

        fetch("/api/wallet/set-currency", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ currency }),
        }).catch(console.error);
      },

      setDefaultBet: (amount) =>
        set({ defaultBet: Math.max(0, roundCurrency(amount)) }),

      placeBet: (game, wager) => {
        const state = get();
        const normalizedWager = roundCurrency(wager);

        // Allow 0-bet (explore mode). Only reject negatives or over-balance bets.
        if (
          !Number.isFinite(normalizedWager) ||
          normalizedWager < 0 ||
          (normalizedWager > 0 && normalizedWager > state.balance)
        ) {
          return null;
        }

        const id = crypto.randomUUID();
        const entry: LedgerEntry = {
          id,
          game,
          wager: normalizedWager,
          payout: 0,
          status: "pending",
          createdAt: Date.now(),
        };

        set({
          balance: roundCurrency(state.balance - normalizedWager),
          ledger: [entry, ...state.ledger].slice(0, 100),
        });

        // Sync with server in background (fails silently if guest)
        const promise = fetch("/api/game/place-bet", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, game, wager: normalizedWager, currency: state.currency }),
        });
        
        pendingServerBets.set(id, promise);
        promise.catch(console.error).finally(() => {
          // Cleanup memory if settleBet is never called
          setTimeout(() => pendingServerBets.delete(id), 60000);
        });

        return id;
      },

      settleBet: (betId, payout) => {
        const state = get();
        const entry = state.ledger.find((item) => item.id === betId);
        if (!entry || entry.status !== "pending") return;

        const normalizedPayout = Math.max(0, roundCurrency(payout));
        set({
          balance: roundCurrency(state.balance + normalizedPayout),
          ledger: state.ledger.map((item) =>
            item.id === betId
              ? {
                  ...item,
                  payout: normalizedPayout,
                  status: normalizedPayout >= entry.wager ? "won" : "lost",
                  resolvedAt: Date.now(),
                }
              : item,
          ),
        });

        // Sync with server in background (fails silently if guest or explore mode)
        const settle = async () => {
          const placePromise = pendingServerBets.get(betId);
          if (placePromise) {
            try { await placePromise; } catch (e) {}
            pendingServerBets.delete(betId);
          }
          
          await fetch("/api/game/settle-bet", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              betId,
              payout: normalizedPayout,
              exploreMode: entry.wager === 0,
              currency: state.currency,
            }),
          });
        };
        settle().catch(console.error);
      },

      refundBet: (betId) => {
        const state = get();
        const entry = state.ledger.find((item) => item.id === betId);
        if (!entry || entry.status !== "pending") return;

        set({
          balance: roundCurrency(state.balance + entry.wager),
          ledger: state.ledger.map((item) =>
            item.id === betId
              ? {
                  ...item,
                  payout: item.wager,
                  status: "refunded",
                  resolvedAt: Date.now(),
                }
              : item,
          ),
        });
      },

      addBalance: (amount) =>
        set((state) => ({
          balance: roundCurrency(state.balance + amount),
        })),
    }),
    {
      name: "blue-bag-wallet",
      partialize: (state) => ({
        balance: state.balance,
        currency: state.currency,
        defaultBet: state.defaultBet,
        countryCode: state.countryCode,
        isInitialized: state.isInitialized,
        ledger: state.ledger,
      }),
    },
  ),
);
