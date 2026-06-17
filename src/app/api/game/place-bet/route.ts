import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json()) as { id: string; game: string; wager: number; currency?: string };
  const { id, game, wager, currency: reqCurrency } = body;

  // Allow 0-bet (explore mode) — just skip server deduction
  if (wager === 0) {
    return NextResponse.json({ betId: id, explorMode: true });
  }

  if (!game || typeof wager !== "number" || wager < 0) {
    return NextResponse.json({ error: "Invalid bet parameters." }, { status: 400 });
  }

  const admin = createAdminClient();

  // Fetch current balance
  const { data: wallet } = await admin
    .from("wallets")
    .select("balance_inr, balance_usd, currency")
    .eq("user_id", user.id)
    .single();

  if (!wallet) {
    // Auto-create wallet
    await admin.from("wallets").insert({ user_id: user.id, balance_inr: 0, balance_usd: 0, currency: "INR" });
    return NextResponse.json({ error: "Insufficient balance." }, { status: 402 });
  }

  const wagerCurrency = reqCurrency || wallet.currency;
  let finalWager = wager;
  if (wagerCurrency !== wallet.currency) {
    if (wallet.currency === "INR" && wagerCurrency === "USD") finalWager = wager * 83.5;
    else if (wallet.currency === "USD" && wagerCurrency === "INR") finalWager = wager / 83.5;
  }

  const currentBalance = wallet.currency === "INR" ? wallet.balance_inr : wallet.balance_usd;
  if (currentBalance < finalWager) {
    return NextResponse.json({ error: "Insufficient balance." }, { status: 402 });
  }

  // Deduct wager and update wallet FIRST to prevent race condition with settle-bet
  const balanceField = wallet.currency === "INR" ? "balance_inr" : "balance_usd";
  const newBalance = parseFloat(currentBalance.toString()) - finalWager;

  const { error: walletError } = await admin
    .from("wallets")
    .update({ [balanceField]: newBalance })
    .eq("user_id", user.id);

  if (walletError) {
    return NextResponse.json({ error: "Failed to deduct balance." }, { status: 500 });
  }

  // Insert bet SECOND so settle-bet cannot find it until the balance is safely deducted
  const { data: betResult, error: betError } = await admin
    .from("bets")
    .insert({
      id,
      user_id: user.id,
      game,
      wager,
      status: "pending",
    })
    .select("id")
    .single();

  if (betError || !betResult) {
    // Ideally we should refund the wallet here, but for now just error out
    return NextResponse.json({ error: "Failed to place bet." }, { status: 500 });
  }

  return NextResponse.json({
    betId: betResult.id,
    newBalance,
    currency: wallet.currency,
  });
}
