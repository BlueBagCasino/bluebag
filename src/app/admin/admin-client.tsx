"use client";

import { useState } from "react";
import { Check, Loader2, TrendingUp, Wallet } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMarketStore } from "@/stores/market-store";
import { cn } from "@/lib/utils";

type Deposit = {
  id: string;
  user_id: string;
  method: string;
  amount_inr: number | null;
  amount_usd: number | null;
  utr_number: string | null;
  tx_hash: string | null;
  status: string;
  reference_id: string;
  created_at: string;
  auth_user?: { email: string };
};

export type Withdrawal = {
  id: string;
  user_id: string;
  method: string;
  amount_inr: number | null;
  amount_usd: number | null;
  payment_info: string;
  status: string;
  created_at: string;
  auth_user?: { email: string };
};

export function AdminDashboardClient({
  pending,
  approved,
  pendingWithdrawals,
  processedWithdrawals,
}: {
  pending: Deposit[];
  approved: Deposit[];
  pendingWithdrawals: Withdrawal[];
  processedWithdrawals: Withdrawal[];
}) {
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"deposits" | "withdrawals" | "markets">("deposits");
  const router = useRouter();

  const addMarket = useMarketStore((s) => s.addMarket);
  const removeMarket = useMarketStore((s) => s.removeMarket);
  const markets = useMarketStore((s) => s.markets);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Politics");
  const [imageUrl, setImageUrl] = useState("");
  const [rules, setRules] = useState("");
  const [initialLiquidity, setInitialLiquidity] = useState("50");
  const [options, setOptions] = useState([{ name: "Yes", yesPrice: "0.50" }]);
  const [endDateStr, setEndDateStr] = useState("");

  async function handleApprove(depositId: string) {
    setLoadingId(depositId);
    try {
      const res = await fetch("/api/admin/approve-deposit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ depositId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      alert(`Success! Credited ₹${data.amountCredited} to user.`);
      router.refresh(); // reload the server component data
    } catch (err) {
      alert("Error: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setLoadingId(null);
    }
  }

  function DepositCard({ d, isPending }: { d: Deposit; isPending: boolean }) {
    const amount = d.amount_inr ? `₹${d.amount_inr}` : `$${d.amount_usd}`;
    
    const email = Array.isArray(d.auth_user) ? d.auth_user[0]?.email : (d.auth_user as { email: string })?.email;

    return (
      <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-panel p-5 shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="rounded bg-white/5 px-2 py-1 text-xs font-bold uppercase text-brand">
              {d.method}
            </span>
            <span className="text-xl font-black text-white">{amount}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                isPending
                  ? "bg-amber-500/10 text-amber-500"
                  : "bg-emerald-500/10 text-emerald-500"
              }`}
            >
              {d.status}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-xs text-muted sm:flex sm:gap-6">
            <div>
              <p className="font-semibold uppercase text-white/40">User Email</p>
              <p className="mt-0.5">{email || d.user_id.slice(0, 8) + "..."}</p>
            </div>
            {d.utr_number && (
              <div>
                <p className="font-semibold uppercase text-white/40">UTR Number</p>
                <p className="mt-0.5 font-mono text-brand">{d.utr_number}</p>
              </div>
            )}
            {d.tx_hash && (
              <div>
                <p className="font-semibold uppercase text-white/40">Tx Hash</p>
                <p className="mt-0.5 font-mono text-brand">
                  {d.tx_hash.slice(0, 8)}...{d.tx_hash.slice(-6)}
                </p>
              </div>
            )}
            <div>
              <p className="font-semibold uppercase text-white/40">Date</p>
              <p className="mt-0.5">{new Date(d.created_at).toLocaleString()}</p>
            </div>
          </div>
        </div>

        {isPending && (
          <button
            type="button"
            onClick={() => handleApprove(d.id)}
            disabled={loadingId === d.id}
            className="flex h-12 min-w-[140px] items-center justify-center gap-2 rounded-lg bg-brand px-6 text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 disabled:opacity-50"
          >
            {loadingId === d.id ? (
              <Loader2 className="size-5 animate-spin" />
            ) : (
              <>
                <Check className="size-5" />
                Approve & Credit
              </>
            )}
          </button>
        )}
      </div>
    );
  }

  async function handleWithdrawalAction(wId: string, action: "approve" | "reject") {
    setLoadingId(wId);
    try {
      const res = await fetch(`/api/admin/withdrawals/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ withdrawalId: wId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      alert(`Withdrawal ${action}d successfully!`);
      router.refresh();
    } catch (err) {
      alert("Error: " + (err instanceof Error ? err.message : "Unknown error"));
    } finally {
      setLoadingId(null);
    }
  }

  function WithdrawalCard({ w, isPending }: { w: Withdrawal; isPending: boolean }) {
    const amount = w.amount_inr ? `₹${w.amount_inr}` : `$${w.amount_usd}`;
    const email = Array.isArray(w.auth_user) ? w.auth_user[0]?.email : (w.auth_user as { email: string })?.email;

    return (
      <div className="flex flex-col gap-4 rounded-xl border border-white/10 bg-panel p-5 shadow-lg sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="rounded bg-white/5 px-2 py-1 text-xs font-bold uppercase text-rose-400">
              {w.method}
            </span>
            <span className="text-xl font-black text-white">{amount}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                w.status === "pending"
                  ? "bg-amber-500/10 text-amber-500"
                  : w.status === "approved"
                  ? "bg-emerald-500/10 text-emerald-500"
                  : "bg-rose-500/10 text-rose-500"
              }`}
            >
              {w.status}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2 text-xs text-muted sm:flex sm:gap-6">
            <div>
              <p className="font-semibold uppercase text-white/40">User Email</p>
              <p className="mt-0.5">{email || w.user_id.slice(0, 8) + "..."}</p>
            </div>
            <div>
              <p className="font-semibold uppercase text-white/40">Destination</p>
              <p className="mt-0.5 font-mono text-brand">{w.payment_info}</p>
            </div>
            <div>
              <p className="font-semibold uppercase text-white/40">Date</p>
              <p className="mt-0.5">{new Date(w.created_at).toLocaleString()}</p>
            </div>
          </div>
        </div>

        {isPending && (
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => handleWithdrawalAction(w.id, "reject")}
              disabled={loadingId === w.id}
              className="flex h-10 items-center justify-center rounded-lg bg-rose-500/10 px-4 text-sm font-bold text-rose-500 transition hover:bg-rose-500/20 disabled:opacity-50"
            >
              Reject & Refund
            </button>
            <button
              type="button"
              onClick={() => handleWithdrawalAction(w.id, "approve")}
              disabled={loadingId === w.id}
              className="flex h-10 items-center justify-center gap-2 rounded-lg bg-brand px-6 text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 disabled:opacity-50"
            >
              {loadingId === w.id ? <Loader2 className="size-4 animate-spin" /> : "Approve"}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Tabs */}
      <div className="flex items-center gap-2 rounded-xl bg-white/5 p-1.5 w-fit">
        <button
          onClick={() => setActiveTab("deposits")}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition",
            activeTab === "deposits" ? "bg-[#071824] text-white shadow-md" : "text-muted hover:text-white"
          )}
        >
          <Wallet className="size-4" /> Deposits
        </button>
        <button
          onClick={() => setActiveTab("withdrawals")}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition",
            activeTab === "withdrawals" ? "bg-[#071824] text-white shadow-md" : "text-muted hover:text-white"
          )}
        >
          Withdrawals
        </button>
        <button
          onClick={() => setActiveTab("markets")}
          className={cn(
            "flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-bold transition",
            activeTab === "markets" ? "bg-[#071824] text-white shadow-md" : "text-muted hover:text-white"
          )}
        >
          <TrendingUp className="size-4" /> Markets
        </button>
      </div>

      {activeTab === "deposits" ? (
        <div className="flex flex-col gap-12">
          <section>
            <h2 className="mb-4 text-xl font-bold text-white flex items-center gap-2">
              Pending Verification
              <span className="grid size-6 place-items-center rounded-full bg-brand text-xs text-[#071824]">
                {pending.length}
              </span>
            </h2>

            {pending.length === 0 ? (
              <div className="rounded-xl border border-white/5 border-dashed bg-white/[0.02] p-10 text-center text-sm text-muted">
                No pending deposits.
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {pending.map((d) => (
                  <DepositCard key={d.id} d={d} isPending={true} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold text-white">Recently Approved</h2>
            {approved.length === 0 ? (
              <div className="rounded-xl border border-white/5 border-dashed bg-white/[0.02] p-10 text-center text-sm text-muted">
                No history yet.
              </div>
            ) : (
              <div className="flex flex-col gap-4 opacity-70 transition hover:opacity-100">
                {approved.map((d) => (
                  <DepositCard key={d.id} d={d} isPending={false} />
                ))}
              </div>
            )}
          </section>
        </div>
      ) : activeTab === "withdrawals" ? (
        <div className="flex flex-col gap-12">
          <section>
            <h2 className="mb-4 text-xl font-bold text-white flex items-center gap-2">
              Pending Withdrawals
              <span className="grid size-6 place-items-center rounded-full bg-brand text-xs text-[#071824]">
                {pendingWithdrawals.length}
              </span>
            </h2>

            {pendingWithdrawals.length === 0 ? (
              <div className="rounded-xl border border-white/5 border-dashed bg-white/[0.02] p-10 text-center text-sm text-muted">
                No pending withdrawals.
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {pendingWithdrawals.map((w) => (
                  <WithdrawalCard key={w.id} w={w} isPending={true} />
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-4 text-xl font-bold text-white">Processed Withdrawals</h2>
            {processedWithdrawals.length === 0 ? (
              <div className="rounded-xl border border-white/5 border-dashed bg-white/[0.02] p-10 text-center text-sm text-muted">
                No history yet.
              </div>
            ) : (
              <div className="flex flex-col gap-4 opacity-70 transition hover:opacity-100">
                {processedWithdrawals.map((w) => (
                  <WithdrawalCard key={w.id} w={w} isPending={false} />
                ))}
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="flex flex-col xl:flex-row gap-8 items-start">
          <section className="flex-1 rounded-xl border border-white/10 bg-panel p-6 shadow-lg w-full max-w-2xl">
            <h2 className="mb-6 text-xl font-bold text-white">Create New Market</h2>
            
            <form 
              className="flex flex-col gap-5"
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const payload = {
                    title,
                    category,
                    imageUrl: imageUrl || "/bluebaglogo-processed.png",
                    rules,
                    initialLiquidity: parseFloat(initialLiquidity),
                    options: options.map((opt, i) => {
                      const pYes = parseFloat(opt.yesPrice);
                      const pNo = 1 - pYes;
                      const liq = parseFloat(initialLiquidity);
                      
                      let Y, N;
                      if (pYes >= 0.5) {
                        N = liq;
                        Y = liq * (pNo / pYes);
                      } else {
                        Y = liq;
                        N = liq * (pYes / pNo);
                      }

                      return {
                        id: `opt-${Date.now()}-${i}`,
                        name: opt.name,
                        yesPrice: pYes,
                        noPrice: pNo,
                        poolYes: Y,
                        poolNo: N,
                        volumeUSD: 0,
                        volumeINR: 0,
                      };
                    }),
                    endDate: new Date(endDateStr).getTime()
                  };

                  const res = await fetch("/api/admin/markets", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                  });
                  
                  const data = await res.json();
                  if (!res.ok) throw new Error(data.error);

                  const dbMarket = data.market;
                  addMarket({
                    id: dbMarket.id,
                    title: dbMarket.title,
                    category: dbMarket.category,
                    imageUrl: dbMarket.image_url,
                    rules: dbMarket.rules,
                    options: dbMarket.options,
                    totalVolumeUSD: dbMarket.total_volume_usd,
                    totalVolumeINR: dbMarket.total_volume_inr,
                    endDate: new Date(dbMarket.end_date).getTime(),
                    recentBets: []
                  } as import("@/stores/market-store").Market);

                  alert("Market added successfully!");
                  setTitle("");
                  setRules("");
                  setImageUrl("");
                  setInitialLiquidity("50");
                  setOptions([{ name: "Yes", yesPrice: "0.50" }]);
                } catch (err) {
                  alert("Failed to add market: " + (err instanceof Error ? err.message : String(err)));
                }
              }}
            >
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Statement / Question</label>
                <input
                  required
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Will India win the upcoming World Cup?"
                  className="w-full rounded-lg border border-white/10 bg-[#071824] p-3 text-sm font-semibold text-white focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Image URL</label>
                <input
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-white/10 bg-[#071824] p-3 text-sm font-semibold text-white focus:border-brand focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Rules / Context</label>
                <textarea
                  required
                  value={rules}
                  onChange={(e) => setRules(e.target.value)}
                  placeholder="Explain the resolution criteria clearly..."
                  className="w-full min-h-[100px] rounded-lg border border-white/10 bg-[#071824] p-3 text-sm font-semibold text-white focus:border-brand focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Initial Liquidity Budget ($)</label>
                  <input
                    required
                    type="number"
                    step="1"
                    min="10"
                    value={initialLiquidity}
                    onChange={(e) => setInitialLiquidity(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#071824] p-3 text-sm font-semibold text-white focus:border-brand focus:outline-none"
                  />
                  <p className="mt-1 text-[10px] text-muted">The absolute maximum amount you can lose if betting is 100% one-sided.</p>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#071824] p-3 text-sm font-semibold text-white focus:border-brand focus:outline-none"
                  >
                    <option value="Politics">Politics</option>
                    <option value="Cricket">Cricket</option>
                    <option value="Bollywood/Celebrities">Bollywood/Celebrities</option>
                    <option value="Religion">Religion</option>
                    <option value="Job & Exam">Job & Exam</option>
                    <option value="Finance/Money">Finance/Money</option>
                    <option value="Tech">Tech</option>
                    <option value="AI">AI</option>
                    <option value="Geopolitics">Geopolitics</option>
                    <option value="Trending">Trending</option>
                    <option value="Stock Market">Stock Market</option>
                  </select>
                </div>
                
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">End Date</label>
                  <input
                    required
                    type="date"
                    value={endDateStr}
                    onChange={(e) => setEndDateStr(e.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-[#071824] p-3 text-sm font-semibold text-white focus:border-brand focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4">
                <div className="mb-4 flex items-center justify-between">
                  <label className="block text-xs font-bold uppercase tracking-wider text-muted">Market Options</label>
                  <button
                    type="button"
                    onClick={() => setOptions([...options, { name: "", yesPrice: "0.50" }])}
                    className="rounded bg-white/10 px-3 py-1 text-xs font-bold text-white transition hover:bg-white/20"
                  >
                    + Add Option
                  </button>
                </div>
                
                <div className="flex flex-col gap-3">
                  {options.map((opt, index) => (
                    <div key={index} className="grid grid-cols-12 gap-3 items-center">
                      <div className="col-span-5">
                        <input
                          required
                          type="text"
                          placeholder="Option name (e.g. Yes, June 15)"
                          value={opt.name}
                          onChange={(e) => {
                            const newOpts = [...options];
                            newOpts[index].name = e.target.value;
                            setOptions(newOpts);
                          }}
                          className="w-full rounded-lg border border-white/10 bg-[#071824] p-2.5 text-sm font-semibold text-white focus:border-brand focus:outline-none"
                        />
                      </div>
                      <div className="col-span-6">
                        <input
                          required
                          type="number"
                          step="0.01"
                          min="0.01"
                          max="0.99"
                          placeholder="Starting Probability (e.g. 0.50 for 50%)"
                          value={opt.yesPrice}
                          onChange={(e) => {
                            const newOpts = [...options];
                            newOpts[index].yesPrice = e.target.value;
                            setOptions(newOpts);
                          }}
                          className="w-full rounded-lg border border-white/10 bg-[#071824] p-2.5 text-sm font-semibold text-white focus:border-brand focus:outline-none"
                        />
                        <p className="mt-1 text-[10px] text-muted pl-1">
                          No price will automatically be {(1 - parseFloat(opt.yesPrice || "0")).toFixed(2)}
                        </p>
                      </div>
                      <div className="col-span-1 text-center">
                        {options.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setOptions(options.filter((_, i) => i !== index))}
                            className="text-rose-500 hover:text-rose-400 font-bold"
                          >
                            X
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-brand py-3 text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 active:scale-[0.98]"
              >
                Add Market
              </button>
            </form>
          </section>

          <section className="flex-1 rounded-xl border border-white/10 bg-panel p-6 shadow-lg w-full">
            <h2 className="mb-6 text-xl font-bold text-white flex items-center gap-2">
              Manage Markets
              <span className="grid size-6 place-items-center rounded-full bg-brand text-xs text-[#071824]">
                {markets.length}
              </span>
            </h2>

            <div className="flex flex-col gap-3 max-h-[800px] overflow-y-auto hide-scrollbar pr-2">
              {markets.map((m) => (
                <div key={m.id} className="flex flex-col gap-2 rounded-lg border border-white/5 bg-white/[0.02] p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <img src={m.imageUrl} alt="" className="size-10 rounded-md object-cover bg-white/5" />
                      <div>
                        <p className="text-sm font-bold text-white">{m.title}</p>
                        <p className="text-xs text-muted">{m.category}</p>
                      </div>
                    </div>
                    <button
                      onClick={async () => {
                        if (!confirm("Are you sure you want to delete this market?")) return;
                        
                        // If it's a UUID from Supabase, hit the API
                        if (m.id.length > 10) {
                          try {
                            const res = await fetch(`/api/admin/markets/${m.id}`, { method: "DELETE" });
                            if (!res.ok) throw new Error("Delete failed");
                          } catch (err) {
                            alert("Failed to delete from DB: " + (err instanceof Error ? err.message : String(err)));
                            return;
                          }
                        }
                        
                        // Remove locally in all cases
                        removeMarket(m.id);
                      }}
                      className="rounded bg-rose-500/10 px-3 py-1.5 text-xs font-bold text-rose-500 hover:bg-rose-500/20"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
              {markets.length === 0 && (
                <div className="text-center text-sm text-muted p-4">No markets available.</div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
