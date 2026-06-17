import { NextRequest, NextResponse } from "next/server";
import { createClient, createAdminClient } from "@/lib/supabase/server";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Please log in before submitting a deposit." },
      { status: 401 },
    );
  }

  const body = (await request.json()) as { amount: number; utrNumber: string };

  if (!body.amount || !body.utrNumber) {
    return NextResponse.json({ error: "Amount and UTR number are required." }, { status: 400 });
  }

  const utr = String(body.utrNumber).trim();
  if (!/^\d{12}$/.test(utr)) {
    return NextResponse.json({ error: "UTR number must be exactly 12 digits." }, { status: 400 });
  }

  if (body.amount < 100) {
    return NextResponse.json({ error: "Minimum deposit is ₹100." }, { status: 400 });
  }

  const admin = createAdminClient();
  const referenceId = crypto.randomUUID();

  const { error } = await admin.from("deposits").insert({
    user_id: user.id,
    method: "upi",
    amount_inr: body.amount,
    utr_number: utr,
    status: "pending",
    reference_id: referenceId,
  });

  if (error) {
    console.error("[upi/submit]", error);
    return NextResponse.json({ error: "Failed to record deposit." }, { status: 500 });
  }

  console.log(`[UPI Deposit] ₹${body.amount} | UTR: ${utr} | User: ${user.id} | Ref: ${referenceId}`);

  return NextResponse.json({
    success: true,
    referenceId,
    message: "Your deposit request has been received. Balance will be credited within 5–15 minutes after verification.",
  });
}
