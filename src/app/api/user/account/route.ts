import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  try {
    // 1. Fetch bets for stats
    const { data: bets } = await admin
      .from("bets")
      .select("wager")
      .eq("user_id", user.id);

    const totalBets = bets?.length || 0;
    const totalWagered = bets?.reduce((acc, bet) => acc + (Number(bet.wager) || 0), 0) || 0;

    // 2. Fetch deposits
    const { data: deposits } = await admin
      .from("deposits")
      .select("id, amount_inr, amount_usd, method, status, created_at")
      .eq("user_id", user.id);

    // 3. Fetch withdrawals
    const { data: withdrawals } = await admin
      .from("withdrawals")
      .select("id, amount_inr, amount_usd, method, status, created_at")
      .eq("user_id", user.id);

    // Merge transactions
    const rawDeposits = (deposits || []).map((d) => ({
      id: d.id,
      type: "Deposit",
      amount: d.amount_inr ? d.amount_inr : d.amount_usd || 0,
      currency: d.amount_inr ? "INR" : "USD",
      method: d.method,
      status: d.status,
      date: new Date(d.created_at).getTime(),
    }));

    const rawWithdrawals = (withdrawals || []).map((w) => ({
      id: w.id,
      type: "Withdrawal",
      amount: w.amount_inr ? w.amount_inr : w.amount_usd || 0,
      currency: w.amount_inr ? "INR" : "USD",
      method: w.method,
      status: w.status,
      date: new Date(w.created_at).getTime(),
    }));

    const transactions = [...rawDeposits, ...rawWithdrawals].sort((a, b) => b.date - a.date);

    return NextResponse.json({
      stats: {
        totalBets,
        totalWagered,
        joinedAt: user.created_at,
      },
      transactions: transactions.map(t => ({
        ...t,
        // Format date to a readable string (e.g. 2024-05-12 14:30)
        dateStr: new Date(t.date).toLocaleString("en-US", { 
          year: 'numeric', month: 'short', day: 'numeric', 
          hour: '2-digit', minute: '2-digit' 
        })
      }))
    });
  } catch (error) {
    console.error("[api/user/account]", error);
    return NextResponse.json({ error: "Failed to fetch account data" }, { status: 500 });
  }
}
