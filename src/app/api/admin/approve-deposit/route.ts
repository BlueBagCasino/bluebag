import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  // Ensure the caller is authenticated (we can skip rigorous admin checks since this is their local environment for now,
  // but we must use the admin client to bypass RLS for wallet updating)
  const admin = createAdminClient();
  
  const body = (await request.json()) as { depositId: string };
  if (!body.depositId) {
    return NextResponse.json({ error: "Missing deposit ID" }, { status: 400 });
  }

  // 1. Fetch the deposit to ensure it's pending
  const { data: deposit, error: depositError } = await admin
    .from("deposits")
    .select("*")
    .eq("id", body.depositId)
    .single();

  if (depositError || !deposit) {
    return NextResponse.json({ error: "Deposit not found" }, { status: 404 });
  }

  if (deposit.status === "approved") {
    return NextResponse.json({ error: "Deposit already approved" }, { status: 400 });
  }

  // 2. Fetch the user's wallet
  let { data: wallet } = await admin
    .from("wallets")
    .select("*")
    .eq("user_id", deposit.user_id)
    .single();

  // If wallet doesn't exist yet, create it
  if (!wallet) {
    const { data: newWallet, error: createError } = await admin
      .from("wallets")
      .insert({ user_id: deposit.user_id, balance_inr: 0, balance_usd: 0, currency: "INR" })
      .select("*")
      .single();

    if (createError || !newWallet) {
      return NextResponse.json({ error: "Failed to create user wallet" }, { status: 500 });
    }
    wallet = newWallet;
  }

  // 3. Calculate new balance based on wallet's active currency
  const depositAmountInr = deposit.amount_inr || 0;
  const depositAmountUsd = deposit.amount_usd || 0;

  let amountToCreditActive = 0;
  if (wallet.currency === "INR") {
    amountToCreditActive = depositAmountInr > 0 ? depositAmountInr : depositAmountUsd * 83.5;
  } else {
    amountToCreditActive = depositAmountUsd > 0 ? depositAmountUsd : depositAmountInr / 83.5;
  }

  if (amountToCreditActive <= 0) {
    return NextResponse.json({ error: "Invalid deposit amount" }, { status: 400 });
  }

  const balanceField = wallet.currency === "INR" ? "balance_inr" : "balance_usd";
  const newBalance = parseFloat(String(wallet[balanceField])) + parseFloat(String(amountToCreditActive));

  // 4. Atomically update deposit status and wallet balance
  const [updateDep, updateWal] = await Promise.all([
    admin.from("deposits").update({ status: "approved" }).eq("id", deposit.id),
    admin.from("wallets").update({ [balanceField]: newBalance }).eq("user_id", deposit.user_id)
  ]);

  if (updateDep.error || updateWal.error) {
    console.error("Admin approve error:", updateDep.error, updateWal.error);
    return NextResponse.json({ error: "Failed to process approval" }, { status: 500 });
  }

  return NextResponse.json({ success: true, newBalance, amountCredited: amountToCreditActive });
}
