import { create } from "zustand";

export type MarketOutcome = "YES" | "NO";

export type MarketBet = {
  id: string;
  user: string;
  optionId: string;
  outcome: MarketOutcome;
  amount: number;
  currency: "USD" | "INR";
  timestamp: number;
};

export type MarketOption = {
  id: string;
  name: string; // e.g., "June 15", "Yes"
  yesPrice: number;
  noPrice: number;
  volumeUSD: number;
  volumeINR: number;
};

export type Market = {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  rules: string;
  options: MarketOption[];
  totalVolumeUSD: number;
  totalVolumeINR: number;
  recentBets: MarketBet[];
  endDate: number;
};

const INITIAL_MARKETS: Market[] = [
  {
    id: "m-1",
    title: "US x Iran permanent peace deal by...?",
    category: "Geopolitics",
    imageUrl: "/bluebaglogo-processed.png",
    rules: "This market will resolve to 'Yes' if Iran and the United States agree to a permanent peace deal by the specified date, 11:59 PM ET. Otherwise, this market will resolve to 'No'.",
    options: [
      { id: "opt-1", name: "June 15", yesPrice: 0.20, noPrice: 0.85, volumeUSD: 45105969, volumeINR: 0 },
      { id: "opt-2", name: "June 30", yesPrice: 0.49, noPrice: 0.56, volumeUSD: 29897918, volumeINR: 0 },
      { id: "opt-3", name: "July 31", yesPrice: 0.62, noPrice: 0.43, volumeUSD: 7412350, volumeINR: 0 },
      { id: "opt-4", name: "August 31", yesPrice: 0.71, noPrice: 0.34, volumeUSD: 1400894, volumeINR: 0 },
    ],
    totalVolumeUSD: 314042398,
    totalVolumeINR: 0,
    recentBets: [],
    endDate: new Date("2026-12-31T23:59:59Z").getTime(),
  },
  {
    id: "m-2",
    title: "Peru Presidential Election Winner",
    category: "Elections",
    imageUrl: "/bluebaglogo-processed.png",
    rules: "Resolves to the officially declared winner of the 2026 Peru Presidential Election.",
    options: [
      { id: "opt-5", name: "Keiko Fujimori", yesPrice: 0.99, noPrice: 0.05, volumeUSD: 101000000, volumeINR: 0 },
      { id: "opt-6", name: "Roberto Sánchez", yesPrice: 0.01, noPrice: 0.99, volumeUSD: 100000, volumeINR: 0 },
    ],
    totalVolumeUSD: 101100000,
    totalVolumeINR: 0,
    recentBets: [],
    endDate: new Date("2026-06-30T23:59:59Z").getTime(),
  },
  {
    id: "m-3",
    title: "Will PM Modi announce a new major defense deal with France?",
    category: "Politics",
    imageUrl: "/bluebaglogo-processed.png",
    rules: "Resolves to YES if a defense deal is officially announced during the current Europe visit.",
    options: [
      { id: "opt-7", name: "Yes", yesPrice: 0.72, noPrice: 0.45, volumeUSD: 142500, volumeINR: 11827500 },
    ],
    totalVolumeUSD: 142500,
    totalVolumeINR: 11827500,
    recentBets: [],
    endDate: new Date("2026-06-18T23:59:59Z").getTime(),
  },
  {
    id: "m-4",
    title: "Will India A win the Tri-Series in Sri Lanka?",
    category: "Cricket",
    imageUrl: "/bluebaglogo-processed.png",
    rules: "Resolves to YES if India A lifts the trophy.",
    options: [
      { id: "opt-8", name: "Yes", yesPrice: 0.58, noPrice: 0.55, volumeUSD: 85200, volumeINR: 7071600 },
    ],
    totalVolumeUSD: 85200,
    totalVolumeINR: 7071600,
    recentBets: [],
    endDate: new Date("2026-06-25T23:59:59Z").getTime(),
  },
  {
    id: "m-5",
    title: "Will the movie 'Peddi' cross ₹500 crores globally by June 30?",
    category: "Bollywood",
    imageUrl: "/bluebaglogo-processed.png",
    rules: "Based on official box office reporting via Sacnilk.",
    options: [
      { id: "opt-9", name: "Yes", yesPrice: 0.60, noPrice: 0.55, volumeUSD: 120500, volumeINR: 10001500 },
    ],
    totalVolumeUSD: 120500,
    totalVolumeINR: 10001500,
    recentBets: [],
    endDate: new Date("2026-06-30T23:59:59Z").getTime(),
  }
];



type MarketStore = {
  markets: Market[];
  placeBet: (marketId: string, optionId: string, outcome: MarketOutcome, amount: number, currency: "USD" | "INR") => void;
  initMarkets: (markets: Market[]) => void;
  updateMarket: (marketId: string, payload: Partial<Market>) => void;
  removeMarket: (id: string) => void;
  addMarket: (marketData: Omit<Market, "id" | "totalVolumeUSD" | "totalVolumeINR" | "recentBets">) => void;
};

export const useMarketStore = create<MarketStore>((set) => ({
  markets: INITIAL_MARKETS,

  initMarkets: (fetchedMarkets) => {
    set((state) => {
      // Merge fetched markets with INITIAL_MARKETS
      // Usually fetchedMarkets might already contain what we need, but for now we combine them
      // We can deduplicate by ID just in case
      const merged = [...fetchedMarkets, ...INITIAL_MARKETS];
      const uniqueMarkets = Array.from(new Map(merged.map(m => [m.id, m])).values());
      return { markets: uniqueMarkets };
    });
  },

  placeBet: (marketId, optionId, outcome, amount, currency) => {
    set((state) => ({
      markets: state.markets.map((m) => {
        if (m.id !== marketId) return m;

        const newBet: MarketBet = {
          id: Math.random().toString(36).substring(7),
          user: "You",
          optionId,
          outcome,
          amount,
          currency,
          timestamp: Date.now(),
        };

        const addedVolUSD = currency === "USD" ? amount : amount / 83;
        const addedVolINR = currency === "INR" ? amount : amount * 83;

        return {
          ...m,
          totalVolumeUSD: m.totalVolumeUSD + addedVolUSD,
          totalVolumeINR: m.totalVolumeINR + addedVolINR,
          options: m.options.map(opt => {
            if (opt.id !== optionId) return opt;
            return {
              ...opt,
              volumeUSD: opt.volumeUSD + addedVolUSD,
              volumeINR: opt.volumeINR + addedVolINR,
            };
          }),
          recentBets: [newBet, ...m.recentBets].slice(0, 15),
        };
      }),
    }));
  },

  updateMarket: (marketId, payload) => {
    set((state) => ({
      markets: state.markets.map((m) =>
        m.id === marketId ? { ...m, ...payload } : m
      ),
    }));
  },

  addMarket: (marketData: Omit<Market, "id" | "totalVolumeUSD" | "totalVolumeINR" | "recentBets">) => {
    set((state) => ({
      markets: [
        {
          id: `m-${Date.now()}`,
          totalVolumeUSD: 0,
          totalVolumeINR: 0,
          recentBets: [],
          ...marketData,
        } as Market,
        ...state.markets,
      ],
    }));
  },

  removeMarket: (id) => {
    set((state) => ({
      markets: state.markets.filter(m => m.id !== id)
    }));
  },
}));
