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

    // 1. Check current status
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

    // 2. Mark as approved
    const { error: updateErr } = await admin
      .from("withdrawals")
      .update({ status: "approved" })
      .eq("id", withdrawalId);

    if (updateErr) {
      return NextResponse.json({ error: "Failed to update withdrawal" }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (err: unknown) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Unknown error" }, { status: 500 });
  }
}
