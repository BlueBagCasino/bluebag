function generateCrashPoint() {
  const roll = Math.random();
  if (roll < 0.06) return 1;
  return Math.min(50, Math.max(1.01, Math.floor((0.90 / (1 - roll)) * 100) / 100));
}

function simulate(iterations: number, cashoutStrategy: (index: number) => number) {
  let totalWager = 0;
  let totalPayout = 0;
  
  const wager = 100;
  
  for (let i = 0; i < iterations; i++) {
    const crashPoint = generateCrashPoint();
    const targetCashout = cashoutStrategy(i);
    
    totalWager += wager;
    
    if (crashPoint > targetCashout) {
      totalPayout += wager * targetCashout;
    }
  }
  
  return {
    totalWager,
    totalPayout,
    rtp: (totalPayout / totalWager) * 100,
  };
}

console.log("=== CRASH GAME SIMULATOR ===");

// Scenario 1: Always cash out at 1.5x
const s1 = simulate(1000000, () => 1.5);
console.log(`Scenario 1 (Always 1.5x): RTP = ${s1.rtp.toFixed(2)}%`);

// Scenario 2: Always cash out at 1.2x
const s2 = simulate(1000000, () => 1.2);
console.log(`Scenario 2 (Always 1.2x): RTP = ${s2.rtp.toFixed(2)}%`);

// Scenario 3: Random cash out between 1.1x and 1.5x
const s3 = simulate(1000000, () => 1.1 + Math.random() * 0.4);
console.log(`Scenario 3 (Random 1.1x - 1.5x): RTP = ${s3.rtp.toFixed(2)}%`);

// Scenario 4: Random cash out between 2.0x and 10.0x
const s4 = simulate(1000000, () => 2.0 + Math.random() * 8.0);
console.log(`Scenario 4 (Random 2.0x - 10.0x): RTP = ${s4.rtp.toFixed(2)}%`);
