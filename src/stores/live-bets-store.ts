"use client";

import { create } from "zustand";
import type { LiveBet } from "@/types/game";

type LiveBetsState = {
  bets: LiveBet[];
  pushBet: (bet: LiveBet) => void;
};

export const useLiveBetsStore = create<LiveBetsState>((set) => ({
  bets: [],
  pushBet: (bet) =>
    set((state) => ({
      bets: [bet, ...state.bets].slice(0, 12),
    })),
}));
