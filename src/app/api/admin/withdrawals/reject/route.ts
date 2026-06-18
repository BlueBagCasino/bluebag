import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const { withdrawalId } = await req.json();
    if (!withdrawalId) {
      return NextResponse.json({ error: "Missing withdrawalId" }, { status: 400 });
    }

    const admin = createAdminClient();

    // 1. Fetch withdrawal
    const { data: withdrawal, error: fetchErr } = await admin
      .from("withdrawals")
      .select("*")
      .eq("id", withdrawalId)
      .single();

    if (fetchErr || !withdrawal) {
      return NextResponse.json({ error: "Withdrawal not found" }, { status: 404 });
    }

    if (withdrawal.status !== "pending") {
      return NextResponse.json({ error: "Withdrawal is already " + withdrawal.status }, { status: 400 });
    }

    // 2. Fetch User Wallet to refund
    const { data: wallet, error: walletErr } = await admin
      .from("wallets")
      .select("*")
      .eq("user_id", withdrawal.user_id)
      .single();

    if (walletErr || !wallet) {
      return NextResponse.json({ error: "Wallet not found for refund" }, { status: 404 });
    }

    // 3. Mark as rejected
    const { error: updateErr } = await admin
      .from("withdrawals")
      .update({ status: "rejected" })
      .eq("id", withdrawalId);

    if (updateErr) {
      return NextResponse.json({ error: "Failed to update withdrawal" }, { status: 500 });
    }

    // 4. Refund balance to active currency
    const refundInr = withdrawal.amount_inr || 0;
    const refundUsd = withdrawal.amount_usd || 0;

    let refundAmountActive = 0;
    if (wallet.currency === "INR") {
      refundAmountActive = refundInr > 0 ? refundInr : refundUsd * 83.5;
    } else {
      refundAmountActive = refundUsd > 0 ? refundUsd : refundInr / 83.5;
    }

    const balanceField = wallet.currency === "INR" ? "balance_inr" : "balance_usd";

    await admin
      .from("wallets")
      .update({ [balanceField]: parseFloat(wallet[balanceField]) + refundAmountActive })
      .eq("user_id", withdrawal.user_id);

    return NextResponse.json({ success: true, refunded: refundAmountActive });

  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Unknown error" }, { status: 500 });
  }
}
