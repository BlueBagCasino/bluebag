import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { currency } = body as { currency: string };

  if (currency !== "USD" && currency !== "INR") {
    return NextResponse.json({ error: "Invalid currency" }, { status: 400 });
  }

  const admin = createAdminClient();

  // Fetch current wallet to synchronize mathematically
  const { data: wallet } = await admin
    .from("wallets")
    .select("balance_inr, balance_usd, currency")
    .eq("user_id", user.id)
    .single();

  if (!wallet) {
    return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
  }

  if (wallet.currency === currency) {
    return NextResponse.json({ success: true });
  }

  // Calculate new balance for the new currency to keep the DB perfectly in sync
  let newBalanceInr = parseFloat(wallet.balance_inr.toString());
  let newBalanceUsd = parseFloat(wallet.balance_usd.toString());
  
  if (wallet.currency === "INR" && currency === "USD") {
    newBalanceUsd = newBalanceInr / 83.5;
  } else if (wallet.currency === "USD" && currency === "INR") {
    newBalanceInr = newBalanceUsd * 83.5;
  }

  const { error } = await admin
    .from("wallets")
    .update({ 
      currency,
      balance_inr: newBalanceInr,
      balance_usd: newBalanceUsd
    })
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json({ error: "Failed to update currency" }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
