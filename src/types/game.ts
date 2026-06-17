export type GameId = "lobby" | "dice" | "mines" | "plinko" | "crash" | "limbo" | "markets";

export type LiveBet = {
  id: string;
  user: string;
  game: GameId;
  wager: number;
  multiplier: number;
  profit: number;
  currency: "USD" | "INR";
};
