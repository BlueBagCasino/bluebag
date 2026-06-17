export function simulateCrash(wager: number, target: number) {
  const roll = Math.random();
  const isInstantCrash = roll < 0.02; // 2% instant crash
  
  let crashPoint = 1.0;
  if (!isInstantCrash) {
    crashPoint = Math.min(1000, Math.max(1.01, Math.floor((0.98 / (1 - roll)) * 100) / 100));
  }

  const won = crashPoint >= target;
  const payout = won ? wager * target : 0;
  return { wager, payout, won, multiplier: won ? target : 0 };
}

export function simulateDice(wager: number, winChance: number) {
  const HOUSE_EDGE_FACTOR = 95; // 5% edge
  const multiplier = Math.round((HOUSE_EDGE_FACTOR / winChance) * 100) / 100;
  const target = Math.round((100 - winChance) * 100) / 100;
  
  const result = Math.round(Math.random() * 10000) / 100; // Roll from 0.00 to 100.00
  const won = result > target;
  
  const payout = won ? wager * multiplier : 0;
  return { wager, payout, won, multiplier: won ? multiplier : 0 };
}

export function simulateLimbo(wager: number, target: number) {
  const roll = Math.random();
  const resultRaw = 0.98 / Math.max(0.001, 1 - roll);
  const result = Math.min(1000, Math.max(1, Number(resultRaw.toFixed(2))));
  
  const won = result >= target;
  const payout = won ? wager * target : 0;
  
  return { wager, payout, won, multiplier: won ? target : 0 };
}

export function simulateMines(wager: number, mineCount: number, pickCount: number) {
  // Fair multiplier math
  let fairMultiplier = 1;
  for (let pick = 0; pick < pickCount; pick += 1) {
    fairMultiplier *= (25 - pick) / (25 - mineCount - pick);
  }
  const payoutMultiplier = Math.max(1, Number((fairMultiplier * 0.99).toFixed(4)));

  // Simulate picking
  let safeTilesRemaining = 25 - mineCount;
  let tilesRemaining = 25;
  let won = true;

  for (let i = 0; i < pickCount; i++) {
    const safeProb = safeTilesRemaining / tilesRemaining;
    if (Math.random() <= safeProb) {
      safeTilesRemaining--;
      tilesRemaining--;
    } else {
      won = false;
      break;
    }
  }

  const payout = won ? wager * payoutMultiplier : 0;
  return { wager, payout, won, multiplier: won ? payoutMultiplier : 0 };
}

export function simulatePlinko(wager: number, rows: number, risk: "low" | "medium" | "high") {
  const STAKE_MULTIPLIERS = {
    8: {
      low: [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6],
      medium: [13, 3, 1.3, 0.7, 0.4, 0.7, 1.3, 3, 13],
      high: [29, 4, 1.5, 0.3, 0.2, 0.3, 1.5, 4, 29],
    },
    9: {
      low: [5.6, 2, 1.6, 1, 0.7, 0.7, 1, 1.6, 2, 5.6],
      medium: [18, 4, 1.7, 0.9, 0.5, 0.5, 0.9, 1.7, 4, 18],
      high: [43, 7, 2, 0.6, 0.2, 0.2, 0.6, 2, 7, 43],
    },
    10: {
      low: [8.9, 3, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 3, 8.9],
      medium: [22, 5, 2, 1.4, 0.6, 0.4, 0.6, 1.4, 2, 5, 22],
      high: [76, 10, 3, 0.9, 0.3, 0.2, 0.3, 0.9, 3, 10, 76],
    },
    11: {
      low: [8.4, 3, 1.9, 1.3, 1, 0.7, 0.7, 1, 1.3, 1.9, 3, 8.4],
      medium: [24, 6, 3, 1.8, 0.7, 0.5, 0.5, 0.7, 1.8, 3, 6, 24],
      high: [120, 14, 5.2, 1.4, 0.4, 0.2, 0.2, 0.4, 1.4, 5.2, 14, 120],
    },
    12: {
      low: [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10],
      medium: [33, 11, 4, 2, 1.1, 0.6, 0.3, 0.6, 1.1, 2, 4, 11, 33],
      high: [170, 24, 8.1, 2, 0.7, 0.2, 0.2, 0.2, 0.7, 2, 8.1, 24, 170],
    },
    13: {
      low: [8.1, 4, 3, 1.9, 1.2, 0.9, 0.7, 0.7, 0.9, 1.2, 1.9, 3, 4, 8.1],
      medium: [43, 13, 6, 3, 1.3, 0.7, 0.4, 0.4, 0.7, 1.3, 3, 6, 13, 43],
      high: [260, 37, 11, 4, 1, 0.2, 0.2, 0.2, 0.2, 1, 4, 11, 37, 260],
    },
    14: {
      low: [7.1, 4, 1.9, 1.4, 1.3, 1.1, 1, 0.5, 1, 1.1, 1.3, 1.4, 1.9, 4, 7.1],
      medium: [58, 15, 7, 4, 1.9, 1, 0.5, 0.2, 0.5, 1, 1.9, 4, 7, 15, 58],
      high: [420, 53, 18, 5, 1.9, 0.3, 0.2, 0.2, 0.2, 0.3, 1.9, 5, 18, 53, 420],
    },
    15: {
      low: [7.1, 4, 1.9, 1.4, 1.3, 1.1, 1, 0.5, 0.5, 1, 1.1, 1.3, 1.4, 1.9, 4, 7.1],
      medium: [88, 18, 11, 5, 3, 1.3, 0.5, 0.3, 0.3, 0.5, 1.3, 3, 5, 11, 18, 88],
      high: [620, 83, 27, 8, 3, 0.5, 0.2, 0.2, 0.2, 0.2, 0.5, 3, 8, 27, 83, 620],
    },
    16: {
      low: [16, 9, 2, 1.4, 1.4, 1.2, 1.1, 1, 0.5, 1, 1.1, 1.2, 1.4, 1.4, 2, 9, 16],
      medium: [110, 41, 10, 5, 3, 1.5, 1, 0.5, 0.3, 0.5, 1, 1.5, 3, 5, 10, 41, 110],
      high: [1000, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1000],
    },
  };

  const multipliers = STAKE_MULTIPLIERS[rows as keyof typeof STAKE_MULTIPLIERS]?.[risk] || STAKE_MULTIPLIERS[16][risk];

  let bucket = 0;
  for (let i = 0; i < rows; i++) {
    if (Math.random() > 0.5) {
      bucket++;
    }
  }

  const multiplier = multipliers[bucket];
  const payout = wager * multiplier;
  const won = multiplier > 1;

  return { wager, payout, won, multiplier };
}
