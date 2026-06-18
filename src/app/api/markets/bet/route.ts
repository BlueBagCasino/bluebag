import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, marketId, optionId, outcome, amount, currency } = body;

    if (!userId || !marketId || !optionId || !outcome || amount <= 0) {
      return NextResponse.json({ error: "Invalid bet parameters" }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json({ error: "Missing Supabase env vars" }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    });

    // 1. Fetch Wallet
    const { data: wallet, error: walletErr } = await supabase
      .from("wallets")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (walletErr || !wallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    const balanceField = currency === "USD" ? "balance_usd" : "balance_inr";
    if (wallet[balanceField] < amount) {
      return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
    }

    // 2. Fetch Market
    const { data: market, error: marketErr } = await supabase
      .from("markets")
      .select("*")
      .eq("id", marketId)
      .single();

    if (marketErr || !market) {
      return NextResponse.json({ error: "Market not found" }, { status: 404 });
    }

    const addedVolUSD = currency === "USD" ? amount : amount / 83;
    const addedVolINR = currency === "INR" ? amount : amount * 83;

    // 3. Apply CPMM Logic (x * y = k)
    // 5% margin is extracted as Casino Fee *before* giving shares
    const casinoFeeUSD = addedVolUSD * 0.05;
    const betAmountUSD = addedVolUSD - casinoFeeUSD;
    
    // Convert to INR for records if needed
    const casinoFeeINR = addedVolINR * 0.05;

    let sharesToUser = 0;
    let targetOptionFound = false;

    const updatedOptions = market.options.map((opt: { id: string; poolYes?: string; poolNo?: string; volumeUSD?: number; volumeINR?: number; [key: string]: unknown }) => {
      if (opt.id !== optionId) return opt;
      targetOptionFound = true;

      const Y = parseFloat(opt.poolYes || "1000");
      const N = parseFloat(opt.poolNo || "1000");
      const k = Y * N;

      let newY = Y;
      let newN = N;

      if (outcome === "YES") {
        // User puts money into the pool. Pool gives them YES shares.
        // N pool increases by the bet amount.
        newN = N + betAmountUSD;
        newY = k / newN;
        sharesToUser = Y + betAmountUSD - newY;
      } else {
        // User puts money into the pool. Pool gives them NO shares.
        // Y pool increases by the bet amount.
        newY = Y + betAmountUSD;
        newN = k / newY;
        sharesToUser = N + betAmountUSD - newN;
      }

      const newYesPrice = newN / (newY + newN);
      const newNoPrice = newY / (newY + newN);

      return {
        ...opt,
        poolYes: parseFloat(newY.toFixed(6)),
        poolNo: parseFloat(newN.toFixed(6)),
        yesPrice: parseFloat(newYesPrice.toFixed(4)),
        noPrice: parseFloat(newNoPrice.toFixed(4)),
        volumeUSD: (opt.volumeUSD || 0) + addedVolUSD,
        volumeINR: (opt.volumeINR || 0) + addedVolINR,
      };
    });

    if (!targetOptionFound) {
      return NextResponse.json({ error: "Option not found in market" }, { status: 400 });
    }

    if (sharesToUser <= 0) {
      return NextResponse.json({ error: "Bet too small to acquire shares" }, { status: 400 });
    }

    // 4. Update Wallet (deduct)
    const { error: updateWalletErr } = await supabase
      .from("wallets")
      .update({ [balanceField]: wallet[balanceField] - amount })
      .eq("user_id", userId);

    if (updateWalletErr) throw updateWalletErr;

    // 5. Insert Bet
    const { error: insertBetErr } = await supabase
      .from("bets")
      .insert([
        {
          user_id: userId,
          game: "markets",
          wager: amount,
          status: "pending",
        }
      ]);

    if (insertBetErr) throw insertBetErr;

    // 6. Update Market
    const { data: updatedMarket, error: updateMarketErr } = await supabase
      .from("markets")
      .update({
        options: updatedOptions,
        total_volume_usd: market.total_volume_usd + addedVolUSD,
        total_volume_inr: market.total_volume_inr + addedVolINR,
      })
      .eq("id", marketId)
      .select()
      .single();

    if (updateMarketErr) throw updateMarketErr;

    // 7. Upsert Position
    const { data: existingPos } = await supabase
      .from("positions")
      .select("*")
      .eq("user_id", userId)
      .eq("market_id", marketId)
      .eq("option_id", optionId)
      .eq("outcome", outcome)
      .single();

    if (existingPos) {
      await supabase
        .from("positions")
        .update({
          shares: parseFloat(existingPos.shares) + sharesToUser,
          amount_spent: parseFloat(existingPos.amount_spent) + addedVolUSD
        })
        .eq("id", existingPos.id);
    } else {
      await supabase
        .from("positions")
        .insert({
          user_id: userId,
          market_id: marketId,
          option_id: optionId,
          outcome,
          shares: sharesToUser,
          amount_spent: addedVolUSD
        });
    }

    return NextResponse.json({ success: true, market: updatedMarket, sharesReceived: sharesToUser });

  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Unknown error" }, { status: 500 });
  }
}
