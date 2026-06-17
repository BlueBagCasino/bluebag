import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: wallet, error } = await supabase
    .from("wallets")
    .select("balance_inr, balance_usd, currency")
    .eq("user_id", user.id)
    .single();

  if (error || !wallet) {
    // Auto-create wallet on first access
    const { data: newWallet } = await supabase
      .from("wallets")
      .insert({ user_id: user.id, balance_inr: 0, balance_usd: 0, currency: "INR" })
      .select("balance_inr, balance_usd, currency")
      .single();

    return NextResponse.json(newWallet ?? { balance_inr: 0, balance_usd: 0, currency: "INR" });
  }

  return NextResponse.json(wallet);
}
