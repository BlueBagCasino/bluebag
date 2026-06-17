import { NextRequest, NextResponse } from "next/server";
import { getDepositAddress } from "@/lib/binance";

// Map each supported coin to its preferred network
const COIN_NETWORKS: Record<string, string> = {
  USDT: "TRX", // USDT on TRON (TRC-20) — lowest fees
  BTC: "BTC",
  ETH: "ETH",
  BNB: "BSC", // BEP-20
};

// Network label shown to the user
const COIN_NETWORK_LABELS: Record<string, string> = {
  USDT: "TRC-20",
  BTC: "BTC",
  ETH: "ERC-20",
  BNB: "BEP-20",
};

// Static fallback addresses from .env.local
// Set these if your Binance API key doesn't have withdrawal/deposit permissions
const STATIC_ADDRESSES: Record<string, string | undefined> = {
  USDT: process.env.STATIC_USDT_ADDRESS,
  BTC:  process.env.STATIC_BTC_ADDRESS,
  ETH:  process.env.STATIC_ETH_ADDRESS,
  BNB:  process.env.STATIC_BNB_ADDRESS,
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const coin = searchParams.get("coin")?.toUpperCase();

  if (!coin || !COIN_NETWORKS[coin]) {
    return NextResponse.json(
      { error: "Unsupported coin. Use USDT, BTC, ETH, or BNB." },
      { status: 400 },
    );
  }

  // 1. Try live Binance API first
  try {
    const network = COIN_NETWORKS[coin];
    const data = await getDepositAddress(coin, network);
    return NextResponse.json({
      coin,
      network: COIN_NETWORK_LABELS[coin],
      address: data.address,
      memo: data.memo,
      source: "binance_api",
    });
  } catch (apiErr) {
    console.warn(
      `[binance/deposit-address] Binance API failed for ${coin}, trying static fallback. Error:`,
      (apiErr as Error).message,
    );
  }

  // 2. Fall back to static address from .env.local
  const staticAddr = STATIC_ADDRESSES[coin];
  if (staticAddr) {
    console.log(`[binance/deposit-address] Using static address for ${coin}`);
    return NextResponse.json({
      coin,
      network: COIN_NETWORK_LABELS[coin],
      address: staticAddr,
      source: "static",
    });
  }

  // 3. Both failed — return a helpful error
  return NextResponse.json(
    {
      error:
        "Could not load deposit address. Please enable 'Enable Reading' permission on your Binance API key, or add STATIC_USDT_ADDRESS / STATIC_BTC_ADDRESS etc. to .env.local as a fallback.",
    },
    { status: 502 },
  );
}
