import { simulateCrash, simulateDice, simulateLimbo, simulateMines, simulatePlinko } from "./games";

const ROUNDS = 1_000_000;
const WAGER = 10;

type SimResult = {
  totalWagered: number;
  totalPayout: number;
  netProfit: number;
  expectedHouseEdge: number;
  actualHouseEdge: number;
  highestMultiplier: number;
};

function runSimulation(
  name: string,
  simFn: () => { wager: number; payout: number; multiplier: number; won: boolean },
  expectedEdge: number
): SimResult {
  let totalWagered = 0;
  let totalPayout = 0;
  let highestMultiplier = 0;

  for (let i = 0; i < ROUNDS; i++) {
    const { wager, payout, multiplier } = simFn();
    totalWagered += wager;
    totalPayout += payout;
    if (multiplier > highestMultiplier) highestMultiplier = multiplier;
  }

  const netProfit = totalWagered - totalPayout;
  const actualHouseEdge = (netProfit / totalWagered) * 100;

  return {
    totalWagered,
    totalPayout,
    netProfit,
    expectedHouseEdge: expectedEdge,
    actualHouseEdge,
    highestMultiplier,
  };
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);
}

function printResult(name: string, result: SimResult) {
  console.log(`\n=== ${name} (${ROUNDS.toLocaleString()} rounds | ${formatCurrency(WAGER)} bet) ===`);
  console.log(`Total Wagered:     ${formatCurrency(result.totalWagered)}`);
  console.log(`Total Payout:      ${formatCurrency(result.totalPayout)}`);
  console.log(`Net Casino Profit: ${formatCurrency(result.netProfit)}`);
  console.log(`Expected Edge:     ${result.expectedHouseEdge.toFixed(2)}%`);
  console.log(`Actual Edge:       ${result.actualHouseEdge.toFixed(4)}%`);
  console.log(`Max Multiplier:    ${result.highestMultiplier.toFixed(2)}x`);
}

function main() {
  console.log("Starting Casino Simulation...");
  console.time("Simulation Time");

  // Crash: Target 2.0x
  const crashResult = runSimulation("Crash (Target 2.0x)", () => simulateCrash(WAGER, 2.0), 2.00);
  printResult("Crash", crashResult);

  // Dice: 49.5% win chance
  const diceResult = runSimulation("Dice (49.5% Win Chance)", () => simulateDice(WAGER, 49.5), 5.00);
  printResult("Dice", diceResult);

  // Limbo: Target 100x
  const limboResult = runSimulation("Limbo (Target 100x)", () => simulateLimbo(WAGER, 100.0), 1.00);
  printResult("Limbo", limboResult);

  // Mines: 3 mines, pick 5 safe tiles
  const minesResult = runSimulation("Mines (3 Mines, 5 Picks)", () => simulateMines(WAGER, 3, 5), 1.00);
  printResult("Mines", minesResult);

  // Plinko: 16 rows, High Risk
  const plinkoResult = runSimulation("Plinko (16 Rows, High Risk)", () => simulatePlinko(WAGER, 16, "high"), 1.00); // Approximation
  printResult("Plinko", plinkoResult);

  console.log("\n=========================================");
  const totalProfit = crashResult.netProfit + diceResult.netProfit + limboResult.netProfit + minesResult.netProfit + plinkoResult.netProfit;
  console.log(`TOTAL NET CASINO PROFIT: ${formatCurrency(totalProfit)}`);
  console.timeEnd("Simulation Time");
}

main();
