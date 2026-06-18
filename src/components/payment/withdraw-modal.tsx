import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, ArrowRight, Loader2, IndianRupee, Bitcoin, CheckCircle2, AlertCircle } from "lucide-react";
import { useWalletStore } from "@/stores/wallet-store";
import { useAuthStore } from "@/stores/auth-store";
import { formatMoney } from "@/lib/utils";

type WithdrawModalProps = {
  open: boolean;
  onClose: () => void;
};

export function WithdrawModal({ open, onClose }: WithdrawModalProps) {
  const currency = useWalletStore((s) => s.currency);
  const balance = useWalletStore((s) => s.balance);
  const user = useAuthStore((s) => s.user);

  const [amount, setAmount] = useState<string>("");
  const [paymentInfo, setPaymentInfo] = useState<string>("");
  const [method, setMethod] = useState<"upi" | "crypto">(currency === "INR" ? "upi" : "crypto");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");

  if (!open) return null;

  async function handleWithdraw() {
    setErrorMsg("");
    const val = parseFloat(amount);
    if (isNaN(val) || val <= 0) {
      setErrorMsg("Please enter a valid amount.");
      return;
    }
    if (val > balance) {
      setErrorMsg("Insufficient balance.");
      return;
    }
    if (!paymentInfo.trim()) {
      setErrorMsg("Please enter your payment destination.");
      return;
    }
    if (!user) {
      setErrorMsg("You must be logged in.");
      return;
    }

    setStatus("loading");

    try {
      const res = await fetch("/api/wallet/withdraw", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user.id,
          amount: val,
          currency,
          method,
          paymentInfo
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to process withdrawal");

      // Update local balance (optimistic)
      useWalletStore.setState((state) => ({ balance: state.balance - val }));
      
      setStatus("success");
    } catch (err: unknown) {
      setStatus("error");
      setErrorMsg(err instanceof Error ? err.message : 'Unknown error');
    }
  }

  function handleClose() {
    setStatus("idle");
    setAmount("");
    setPaymentInfo("");
    setErrorMsg("");
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div className="absolute inset-0 bg-[#0f212e]/80 backdrop-blur-sm" onClick={status !== "loading" ? handleClose : undefined} />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/10 bg-panel shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/5 bg-white/[0.02] px-6 py-4">
          <h2 className="text-base font-bold text-white">Withdraw Funds</h2>
          <button
            onClick={status !== "loading" ? handleClose : undefined}
            disabled={status === "loading"}
            className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-white transition disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {status === "success" ? (
             <div className="flex flex-col items-center justify-center py-8 text-center">
               <div className="mb-4 grid size-16 place-items-center rounded-full bg-emerald-500/10 text-emerald-500">
                 <CheckCircle2 className="size-8" />
               </div>
               <h3 className="mb-2 text-xl font-bold text-white">Withdrawal Requested!</h3>
               <p className="text-sm text-muted mb-6">
                 Your request for {formatMoney(parseFloat(amount), currency)} is being reviewed.
                 <br />It will be processed shortly.
               </p>
               <button
                 onClick={handleClose}
                 className="w-full rounded-lg bg-white/10 py-3 font-bold text-white transition hover:bg-white/20"
               >
                 Close
               </button>
             </div>
          ) : (
            <div className="flex flex-col gap-6">
              
              {/* Balances */}
              <div className="rounded-xl border border-white/5 bg-white/[0.02] p-4 text-center">
                <p className="text-xs font-bold uppercase tracking-wider text-muted">Available Balance</p>
                <p className="mt-1 text-2xl font-black text-white">{formatMoney(balance, currency)}</p>
              </div>

              {/* Method Selection */}
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setMethod("upi")}
                  className={`flex-1 rounded-xl border p-4 text-center transition-all ${
                    method === "upi"
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-white/10 bg-white/[0.02] text-muted hover:bg-white/5"
                  }`}
                >
                  <IndianRupee className="mx-auto mb-2 size-6" />
                  <span className="text-sm font-bold">UPI</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("crypto")}
                  className={`flex-1 rounded-xl border p-4 text-center transition-all ${
                    method === "crypto"
                      ? "border-brand bg-brand/10 text-brand"
                      : "border-white/10 bg-white/[0.02] text-muted hover:bg-white/5"
                  }`}
                >
                  <Bitcoin className="mx-auto mb-2 size-6" />
                  <span className="text-sm font-bold">Crypto</span>
                </button>
              </div>

              {/* Amount Input */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">Amount ({currency})</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-white/50">
                    {currency === "USD" ? "$" : "₹"}
                  </span>
                  <input
                    type="number"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-white/10 bg-[#071824] py-3.5 pl-10 pr-4 font-bold text-white focus:border-brand focus:outline-none"
                  />
                  <button
                    onClick={() => setAmount(balance.toString())}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-white/10 px-2 py-1 text-xs font-bold text-white transition hover:bg-white/20"
                  >
                    MAX
                  </button>
                </div>
              </div>

              {/* Destination Input */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
                  {method === "upi" ? "UPI ID" : "Crypto Wallet Address (USDT/BTC)"}
                </label>
                <input
                  type="text"
                  value={paymentInfo}
                  onChange={(e) => setPaymentInfo(e.target.value)}
                  placeholder={method === "upi" ? "username@bank" : "0x..."}
                  className="w-full rounded-lg border border-white/10 bg-[#071824] p-3.5 font-bold text-white focus:border-brand focus:outline-none"
                />
              </div>

              {/* Errors */}
              {errorMsg && (
                <div className="flex items-center gap-2 rounded-lg bg-rose-500/10 p-3 text-sm font-semibold text-rose-500">
                  <AlertCircle className="size-4 shrink-0" />
                  {errorMsg}
                </div>
              )}

              {/* Action */}
              <button
                onClick={handleWithdraw}
                disabled={status === "loading" || !amount || !paymentInfo}
                className="flex items-center justify-center gap-2 rounded-lg bg-brand py-4 text-sm font-extrabold text-[#071824] transition hover:brightness-110 disabled:opacity-50"
              >
                {status === "loading" ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <>
                    Request Withdrawal <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
