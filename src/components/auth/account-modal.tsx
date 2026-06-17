"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ShieldCheck, Mail, Calendar, Volume2, Moon, X, Loader2, CheckCircle2, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { useWalletStore } from "@/stores/wallet-store";
import { formatMoney } from "@/lib/utils";

export type AccountTab = "profile" | "transactions" | "settings";

type AccountModalProps = {
  open: boolean;
  onClose: () => void;
  defaultTab?: AccountTab;
};

type Transaction = {
  id: string;
  type: string;
  amount: number;
  currency: string;
  status: string;
  dateStr: string;
};

export function AccountModal({ open, onClose, defaultTab = "profile" }: AccountModalProps) {
  const [tab, setTab] = useState<AccountTab>(defaultTab);
  const user = useAuthStore((s) => s.user);
  const balance = useWalletStore((s) => s.balance);
  const currency = useWalletStore((s) => s.currency);
  
  const [isLoading, setIsLoading] = useState(false);
  const [stats, setStats] = useState({ totalBets: 0, totalWagered: 0, joinedAt: "" });
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (open) {
      setTab(defaultTab);
      fetchAccountData();
    }
  }, [open, defaultTab]);

  async function fetchAccountData() {
    setIsLoading(true);
    try {
      const res = await fetch("/api/user/account");
      const data = await res.json();
      if (data.stats) {
        setStats(data.stats);
        setTransactions(data.transactions || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }

  function handleCopyId() {
    if (!user?.id) return;
    navigator.clipboard.writeText(`USR-${user.id.slice(0, 8)}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] flex items-center justify-center p-4"
        >
          {/* backdrop */}
          <div
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* panel */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 24 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="relative z-10 flex w-full max-w-lg max-h-[90dvh] flex-col rounded-2xl border border-white/10 bg-[#0f212e] shadow-2xl"
          >
            {/* header */}
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/5 bg-[#0f212e]/95 px-6 py-4 backdrop-blur-xl rounded-t-2xl">
              <div>
                <h2 className="text-base font-bold text-white capitalize">{tab}</h2>
                <p className="text-xs text-muted">Manage your account details</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="grid size-8 place-items-center rounded-lg text-muted transition hover:bg-white/5 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* tab bar */}
            <div className="flex gap-1 px-6 pt-5">
              {(["profile", "transactions", "settings"] as AccountTab[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`relative flex-1 rounded-lg py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                      tab === t ? "bg-brand text-[#071824]" : "bg-white/5 text-muted hover:text-white"
                    }`}
                  >
                    {t}
                  </button>
                ),
              )}
            </div>

            {/* content — scrollable */}
            <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4">
              <AnimatePresence mode="wait">
                {tab === "profile" && (
                  <motion.div
                    key="profile"
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.18 }}
                    className="flex flex-col gap-4"
                  >
                    <div className="flex items-center gap-4 rounded-xl border border-white/5 bg-white/[0.03] p-4">
                      <div className="grid size-16 place-items-center rounded-full bg-brand/10 text-2xl font-black text-brand border border-brand/20">
                        {user?.email?.[0]?.toUpperCase() ?? "?"}
                      </div>
                      <div>
                        <p className="text-lg font-bold text-white">{user?.email}</p>
                        <p className="text-sm font-mono text-muted">{formatMoney(balance, currency)}</p>
                      </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-lg border border-white/5 bg-white/[0.03] p-3 flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2 text-muted mb-1">
                            <ShieldCheck className="size-4" />
                            <span className="text-[10px] font-bold uppercase tracking-wider">User ID</span>
                          </div>
                          <p className="font-mono text-xs text-white">USR-{user?.id?.slice(0, 8) ?? "GUEST"}</p>
                        </div>
                        <button 
                          onClick={handleCopyId}
                          className="text-muted hover:text-white transition"
                        >
                          {copied ? <CheckCircle2 className="size-4 text-brand" /> : <Copy className="size-4" />}
                        </button>
                      </div>
                      
                      <div className="rounded-lg border border-white/5 bg-white/[0.03] p-3">
                        <div className="flex items-center gap-2 text-muted mb-1">
                          <Mail className="size-4" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Email</span>
                        </div>
                        <p className="text-xs font-medium text-white truncate max-w-[130px]" title={user?.email || ""}>{user?.email ?? "Not provided"}</p>
                      </div>

                      <div className="rounded-lg border border-white/5 bg-white/[0.03] p-3">
                        <div className="flex items-center gap-2 text-muted mb-1">
                          <Calendar className="size-4" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Joined</span>
                        </div>
                        <p className="text-xs font-medium text-white">
                          {stats.joinedAt ? new Date(stats.joinedAt).toLocaleDateString("en-US", { month: "short", year: "numeric" }) : "Loading..."}
                        </p>
                      </div>

                      <div className="rounded-lg border border-white/5 bg-white/[0.03] p-3">
                        <div className="flex items-center gap-2 text-muted mb-1">
                          <ShieldCheck className="size-4" />
                          <span className="text-[10px] font-bold uppercase tracking-wider">Status</span>
                        </div>
                        <p className="text-xs font-bold text-brand">Active & Verified</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 mt-2">
                      <div className="rounded-xl border border-white/5 bg-black/20 p-4 text-center">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-1">Total Bets</p>
                        <p className="text-xl font-black text-white">{isLoading ? <Loader2 className="size-5 animate-spin mx-auto text-muted" /> : stats.totalBets}</p>
                      </div>
                      <div className="rounded-xl border border-white/5 bg-black/20 p-4 text-center">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted mb-1">Total Wagered</p>
                        <p className="text-xl font-black text-brand">
                          {isLoading ? <Loader2 className="size-5 animate-spin mx-auto text-muted" /> : formatMoney(stats.totalWagered, currency)}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}

                {tab === "transactions" && (
                  <motion.div
                    key="transactions"
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.18 }}
                  >
                    <div className="rounded-xl border border-white/5 bg-white/[0.03] overflow-hidden min-h-[200px]">
                      <div className="grid grid-cols-[1fr_1fr_1fr] bg-white/5 px-4 py-2 text-[10px] font-bold uppercase tracking-wider text-muted">
                        <span>Type</span>
                        <span>Amount</span>
                        <span className="text-right">Date</span>
                      </div>
                      <div className="flex flex-col">
                        {isLoading ? (
                          <div className="flex flex-col items-center justify-center p-8 text-muted">
                            <Loader2 className="size-6 animate-spin mb-2 text-brand" />
                            <span className="text-xs font-semibold">Loading transactions...</span>
                          </div>
                        ) : transactions.length === 0 ? (
                          <div className="flex flex-col items-center justify-center p-8 text-muted text-xs">
                            No recent transactions found.
                          </div>
                        ) : (
                          transactions.map((tx) => (
                            <div key={tx.id} className="grid grid-cols-[1fr_1fr_1fr] items-center border-t border-white/5 px-4 py-3 text-sm">
                              <div>
                                <span className={tx.type === "Deposit" ? "text-brand font-semibold" : "text-white font-semibold"}>
                                  {tx.type}
                                </span>
                                <p className="text-[10px] text-muted capitalize">{tx.status}</p>
                              </div>
                              <span className="font-mono text-white">
                                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                                {formatMoney(tx.amount, tx.currency as any)}
                              </span>
                              <span className="text-right text-[10px] text-muted">
                                {tx.dateStr}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                    <p className="mt-4 text-center text-xs text-muted">
                      Showing recent transactions. Older transactions are archived.
                    </p>
                  </motion.div>
                )}

                {tab === "settings" && (
                  <motion.div
                    key="settings"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.18 }}
                    className="flex flex-col gap-4"
                  >
                    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] p-4">
                      <div className="flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-lg bg-white/5 text-muted">
                          <Volume2 className="size-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">Sound Effects</p>
                          <p className="text-xs text-muted">Play sounds during gameplay</p>
                        </div>
                      </div>
                      <label className="relative inline-flex cursor-pointer items-center">
                        <input type="checkbox" className="peer sr-only" defaultChecked />
                        <div className="h-6 w-11 rounded-full bg-white/10 peer-checked:bg-brand peer-focus:outline-none after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-full" />
                      </label>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] p-4">
                      <div className="flex items-center gap-3">
                        <div className="grid size-10 place-items-center rounded-lg bg-white/5 text-muted">
                          <Moon className="size-5" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-white">Dark Mode</p>
                          <p className="text-xs text-muted">App appearance</p>
                        </div>
                      </div>
                      <label className="relative inline-flex cursor-not-allowed items-center opacity-50">
                        <input type="checkbox" className="peer sr-only" disabled checked />
                        <div className="h-6 w-11 rounded-full bg-white/10 peer-checked:bg-brand peer-focus:outline-none after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-full" />
                      </label>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
