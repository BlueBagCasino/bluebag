import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, amount, currency, method, paymentInfo } = body;

    if (!userId || !amount || amount <= 0 || !currency || !method || !paymentInfo) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !supabaseServiceKey) {
      return NextResponse.json({ error: "Missing Supabase env vars" }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    });

    // 1. Fetch User Wallet
    const { data: wallet, error: walletErr } = await supabase
      .from("wallets")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (walletErr || !wallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    const balanceField = currency === "USD" ? "balance_usd" : "balance_inr";
    const currentBalance = parseFloat(wallet[balanceField]);

    if (currentBalance < amount) {
      return NextResponse.json({ error: "Insufficient balance" }, { status: 400 });
    }

    // 2. Deduct Balance immediately
    const { error: updateErr } = await supabase
      .from("wallets")
      .update({ [balanceField]: currentBalance - amount })
      .eq("user_id", userId);

    if (updateErr) {
      return NextResponse.json({ error: "Failed to deduct balance" }, { status: 500 });
    }

    // 3. Create Withdrawal Request
    const { error: insertErr } = await supabase
      .from("withdrawals")
      .insert([
        {
          user_id: userId,
          method,
          amount_inr: currency === "INR" ? amount : null,
          amount_usd: currency === "USD" ? amount : null,
          payment_info: paymentInfo,
          status: "pending",
        }
      ]);

    if (insertErr) {
      // Rollback deduction if insertion fails
      await supabase
        .from("wallets")
        .update({ [balanceField]: currentBalance })
        .eq("user_id", userId);
        
      return NextResponse.json({ error: "Failed to create withdrawal request" }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Unknown error" }, { status: 500 });
  }
}
