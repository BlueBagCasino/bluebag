import { NextRequest, NextResponse } from "next/server";
import { getDepositHistory } from "@/lib/binance";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      coin: string;
      expectedAmount: number;
      since: number; // timestamp (ms) when the user initiated the deposit
    };

    if (!body.coin || !body.expectedAmount || !body.since) {
      return NextResponse.json({ error: "Missing required fields." }, { status: 400 });
    }

    const history = await getDepositHistory(
      body.coin.toUpperCase(),
      body.since - 5 * 60 * 1000, // look back 5 min before initiation to handle clock drift
    );

    // Find a matching deposit: same coin, status=1 (success), amount >= expected
    const match = history.find(
      (d) =>
        d.coin === body.coin.toUpperCase() &&
        d.status === 1 &&
        parseFloat(d.amount) >= body.expectedAmount * 0.995, // 0.5% tolerance for network fees
    );

    if (match) {
      return NextResponse.json({
        confirmed: true,
        txId: match.txId,
        amount: match.amount,
        coin: match.coin,
      });
    }

    return NextResponse.json({ confirmed: false });
  } catch (err) {
    console.error("[binance/verify]", err);
    return NextResponse.json(
      { error: "Verification check failed." },
      { status: 502 },
    );
  }
}
