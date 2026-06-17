import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as {
    betId: string;
    payout: number;
    exploreMode?: boolean;
    currency?: string;
  };

  const { betId, payout, exploreMode, currency: reqCurrency } = body;

  // Explore mode (0-bet): nothing to settle server-side
  if (exploreMode) {
    return NextResponse.json({ settled: true, newBalance: null });
  }

  if (!betId || typeof payout !== "number" || payout < 0) {
    return NextResponse.json({ error: "Invalid parameters." }, { status: 400 });
  }

  const admin = createAdminClient();

  // Verify the bet belongs to this user and is still pending
  const { data: bet } = await admin
    .from("bets")
    .select("id, user_id, wager, status")
    .eq("id", betId)
    .eq("user_id", user.id)
    .eq("status", "pending")
    .single();

  if (!bet) {
    return NextResponse.json({ error: "Bet not found or already settled." }, { status: 404 });
  }

  // Fetch wallet to credit payout
  const { data: wallet } = await admin
    .from("wallets")
    .select("balance_inr, balance_usd, currency")
    .eq("user_id", user.id)
    .single();

  if (!wallet) {
    return NextResponse.json({ error: "Wallet not found." }, { status: 404 });
  }

  const payoutCurrency = reqCurrency || wallet.currency;
  let finalPayout = payout;
  if (payoutCurrency !== wallet.currency) {
    if (wallet.currency === "INR" && payoutCurrency === "USD") finalPayout = payout * 83.5;
    else if (wallet.currency === "USD" && payoutCurrency === "INR") finalPayout = payout / 83.5;
  }

  const balanceField = wallet.currency === "INR" ? "balance_inr" : "balance_usd";
  const currentBalance = parseFloat(
    (wallet.currency === "INR" ? wallet.balance_inr : wallet.balance_usd).toString()
  );
  const newBalance = currentBalance + finalPayout;
  const status = finalPayout >= bet.wager ? "won" : finalPayout > 0 ? "won" : "lost";

  await Promise.all([
    admin.from("bets").update({
      payout,
      status,
      resolved_at: new Date().toISOString(),
    }).eq("id", betId),
    admin.from("wallets").update({ [balanceField]: newBalance }).eq("user_id", user.id),
  ]);

  return NextResponse.json({ settled: true, newBalance, currency: wallet.currency });
}
