// Types for payment system

export type CryptoCoin = "USDT" | "BTC" | "ETH" | "BNB";

export type DepositStatus =
  | "idle"
  | "loading"
  | "awaiting_payment"
  | "verifying"
  | "confirmed"
  | "failed";

export type CryptoDepositAddress = {
  coin: CryptoCoin;
  address: string;
  network: string;
  memo?: string;
};

export type BinanceDepositRecord = {
  amount: string;
  coin: string;
  network: string;
  status: number; // 0=pending, 1=success, 6=credited
  address: string;
  txId: string;
  insertTime: number;
  confirmTimes: string;
};

export type UpiSubmitPayload = {
  amount: number;
  currency: "INR";
  utrNumber: string;
  userId?: string;
};

export type UpiSubmitResponse = {
  success: boolean;
  referenceId: string;
  message: string;
};
