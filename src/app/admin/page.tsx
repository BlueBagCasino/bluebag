export const dynamic = "force-dynamic";

import { createAdminClient } from "@/lib/supabase/server";
import { AdminDashboardClient } from "./admin-client";

export default async function AdminPage() {
  const admin = createAdminClient();

  // Fetch all pending deposits
  const { data: pendingDeposits, error } = await admin
    .from("deposits")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch pending deposits", error);
  }

  // Fetch recently approved deposits (limit 20)
  const { data: approvedDeposits } = await admin
    .from("deposits")
    .select("*")
    .eq("status", "approved")
    .order("updated_at", { ascending: false })
    .limit(20);

  // Fetch pending withdrawals
  const { data: pendingWithdrawals, error: wError } = await admin
    .from("withdrawals")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });

  if (wError) {
    console.error("Failed to fetch pending withdrawals", wError);
  }

  // Fetch recently processed withdrawals
  const { data: processedWithdrawals } = await admin
    .from("withdrawals")
    .select("*")
    .neq("status", "pending")
    .order("updated_at", { ascending: false })
    .limit(20);

  // Manually fetch emails for these since cross-schema joins to auth.users fail
  const allTx = [
    ...(pendingDeposits || []), 
    ...(approvedDeposits || []),
    ...(pendingWithdrawals || []),
    ...(processedWithdrawals || [])
  ];
  
  for (const tx of allTx) {
    if (!tx.auth_user) {
      try {
        const { data: { user } } = await admin.auth.admin.getUserById(tx.user_id);
        tx.auth_user = { email: user?.email || "Unknown" };
      } catch {
        tx.auth_user = { email: "Unknown" };
      }
    }
  }

  return (
    <div className="min-h-screen bg-[#071824] p-8 pb-32 text-white">
      <div className="mx-auto max-w-4xl">
        <h1 className="text-3xl font-black mb-2 text-brand">Admin Dashboard</h1>
        <p className="text-muted mb-10">Manage deposits and user accounts</p>

        <AdminDashboardClient
          pending={pendingDeposits ?? []}
          approved={approvedDeposits ?? []}
          pendingWithdrawals={pendingWithdrawals ?? []}
          processedWithdrawals={processedWithdrawals ?? []}
        />
      </div>
    </div>
  );
}
