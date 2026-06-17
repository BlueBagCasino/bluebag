"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Copy,
  Loader2,
  RefreshCw,
  X,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useWalletStore } from "@/stores/wallet-store";
import type { CryptoCoin, DepositStatus } from "@/types/payment";

/* ─── helpers ─────────────────────────────────────────────── */

const COINS: { id: CryptoCoin; label: string; network: string; color: string }[] = [
  { id: "USDT", label: "USDT (TRC-20)", network: "TRON", color: "#26a17b" },
  { id: "BTC", label: "Bitcoin", network: "BTC", color: "#f7931a" },
  { id: "ETH", label: "Ethereum", network: "ERC-20", color: "#627eea" },
  { id: "BNB", label: "BNB", network: "BEP-20", color: "#f3ba2f" },
];

const UPI_ID = "bluebaglimited@upi";
const UPI_NAME = "Blue Bag Limited";
const MIN_UPI = 100;
const POLL_INTERVAL_MS = 15_000;

/* ─── QR code via qrserver.com (free, reliable) ────────── */
function QrImage({ data, size = 180 }: { data: string; size?: number }) {
  const url = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(data)}&margin=4&format=png`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={url}
      alt="QR Code"
      width={size}
      height={size}
      className="block rounded-lg"
    />
  );
}

/* ─── copy-to-clipboard hook ─────────────────────────────── */
function useCopy() {
  const [copied, setCopied] = useState(false);
  const copy = useCallback((text: string) => {
    navigator.clipboard.writeText(text).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);
  return { copied, copy };
}

/* ─── main component ────────────────────────────────────── */
type Tab = "upi" | "crypto";

type DepositModalProps = {
  open: boolean;
  onClose: () => void;
};

export function DepositModal({ open, onClose }: DepositModalProps) {
  const countryCode = useWalletStore((s) => s.countryCode);
  const isIndia = countryCode === "IN";
  const [tab, setTab] = useState<Tab>(isIndia ? "upi" : "crypto");

  // reset tab when modal re-opens
  useEffect(() => {
    if (open) setTab(isIndia ? "upi" : "crypto");
  }, [open, isIndia]);

  // close on Escape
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
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/5 bg-[#0f212e]/95 px-6 py-4 backdrop-blur-xl">
              <div>
                <h2 className="text-base font-bold text-white">Deposit Funds</h2>
                <p className="text-xs text-muted">Add money to your casino wallet</p>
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
              {(isIndia ? (["upi", "crypto"] as Tab[]) : (["crypto", "upi"] as Tab[])).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`relative flex-1 rounded-lg py-2.5 text-xs font-bold uppercase tracking-wider transition ${
                      tab === t ? "bg-brand text-[#071824]" : "bg-white/5 text-muted hover:text-white"
                    }`}
                  >
                    {t === "upi" ? "UPI (India)" : "Crypto"}
                  </button>
                ),
              )}
            </div>

            {/* content — scrollable */}
            <div className="flex-1 overflow-y-auto px-6 pb-6 pt-4">
              <AnimatePresence mode="wait">
                {tab === "upi" ? (
                  <motion.div
                    key="upi"
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.18 }}
                  >
                    <UpiPanel onClose={onClose} />
                  </motion.div>
                ) : (
                  <motion.div
                    key="crypto"
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.18 }}
                  >
                    <CryptoPanel />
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

/* ─── UPI Panel ─────────────────────────────────────────── */
function UpiPanel({ onClose }: { onClose: () => void }) {
  const { copy, copied } = useCopy();
  const [amount, setAmount] = useState("");
  const [confirmedAmount, setConfirmedAmount] = useState<number | null>(null);
  const [utr, setUtr] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [referenceId, setReferenceId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  const upiString = confirmedAmount
    ? `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(UPI_NAME)}&am=${confirmedAmount}&cu=INR`
    : "";

  function handleConfirmAmount() {
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt < MIN_UPI) {
      setErrorMsg(`Minimum deposit is ₹${MIN_UPI}`);
      return;
    }
    setErrorMsg("");
    setConfirmedAmount(amt);
  }

  async function handleSubmit() {
    const amt = confirmedAmount ?? parseFloat(amount);
    if (isNaN(amt) || amt < MIN_UPI) {
      setErrorMsg(`Minimum deposit is ₹${MIN_UPI}`);
      return;
    }
    if (!/^\d{12}$/.test(utr.trim())) {
      setErrorMsg("UTR number must be exactly 12 digits");
      return;
    }
    setErrorMsg("");
    setStatus("loading");
    try {
      const res = await fetch("/api/payment/upi/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: amt, utrNumber: utr.trim() }),
      });
      const data = (await res.json()) as { success?: boolean; referenceId?: string; message?: string; error?: string };
      if (!res.ok || !data.success) throw new Error(data.error ?? "Submission failed");
      setReferenceId(data.referenceId ?? "");
      setStatus("done");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
      setStatus("error");
    }
  }

  if (status === "done") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-4 py-6 text-center"
      >
        <div className="grid size-16 place-items-center rounded-full bg-emerald-500/10">
          <CheckCircle2 className="size-8 text-emerald-400" />
        </div>
        <div>
          <p className="text-base font-bold text-white">Request Submitted!</p>
          <p className="mt-1 text-sm text-muted">
            Your deposit will be credited within <strong className="text-white">5–15 minutes</strong> after admin verification.
          </p>
        </div>
        <div className="w-full rounded-lg border border-white/5 bg-white/[0.03] p-3 text-left">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Reference ID</p>
          <p className="mt-1 font-mono text-xs text-brand">{referenceId}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 w-full rounded-lg bg-brand py-3 text-sm font-bold text-[#071824] transition hover:brightness-110"
        >
          Done
        </button>
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* info banner */}
      <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
        <p className="text-xs text-amber-300/80">
          <strong className="text-amber-300">How it works:</strong> Enter amount → confirm → scan QR or use UPI ID → submit your UTR reference.
        </p>
      </div>

      {/* UPI ID box */}
      <div className="rounded-xl border border-white/5 bg-white/[0.03] p-4">
        <p className="mb-3 text-[10px] font-bold uppercase tracking-wider text-muted">Pay To</p>
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="font-mono text-sm font-bold text-brand">{UPI_ID}</p>
            <p className="text-xs text-muted">{UPI_NAME}</p>
          </div>
          <button
            type="button"
            onClick={() => copy(UPI_ID)}
            className="flex items-center gap-1.5 rounded-md bg-white/5 px-3 py-1.5 text-xs font-semibold text-muted transition hover:text-white"
          >
            <Copy className="size-3" />
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
      </div>

      {/* Step 1: Amount + Confirm button */}
      {!confirmedAmount ? (
        <div className="flex flex-col gap-3">
          <div>
            <label className="label" htmlFor="upi-amount">Amount (₹)</label>
            <input
              id="upi-amount"
              type="number"
              min={MIN_UPI}
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder={`Min ₹${MIN_UPI}`}
              className="field"
            />
          </div>
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-400">
              <AlertCircle className="size-4 shrink-0" />
              {errorMsg}
            </div>
          )}
          <button
            type="button"
            onClick={handleConfirmAmount}
            className="h-11 w-full rounded-lg bg-brand text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110"
          >
            Confirm Amount &amp; Generate QR
          </button>
        </div>
      ) : (
        /* Step 2: QR + UTR after amount is confirmed */
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col gap-5"
        >
          {/* Confirmed amount badge */}
          <div className="flex items-center justify-between rounded-lg border border-brand/20 bg-brand/5 px-4 py-2.5">
            <span className="text-sm font-bold text-white">₹{confirmedAmount.toLocaleString("en-IN")}</span>
            <button
              type="button"
              onClick={() => { setConfirmedAmount(null); setAmount(""); setErrorMsg(""); }}
              className="text-xs font-semibold text-muted underline hover:text-white"
            >
              Change
            </button>
          </div>

          {/* QR code */}
          <div className="flex flex-col items-center gap-3">
            <p className="text-xs text-muted">Scan with any UPI app</p>
            <div className="rounded-2xl bg-white p-3 shadow-lg">
              <QrImage data={upiString} size={180} />
            </div>
            <p className="text-[10px] text-muted">or use UPI ID above · ₹{confirmedAmount.toLocaleString("en-IN")} pre-filled</p>
          </div>

          {/* UTR */}
          <div>
            <label className="label" htmlFor="utr-number">
              UTR / Transaction Reference (12 digits)
            </label>
            <input
              id="utr-number"
              type="text"
              inputMode="numeric"
              maxLength={12}
              value={utr}
              onChange={(e) => setUtr(e.target.value.replace(/\D/g, "").slice(0, 12))}
              placeholder="e.g. 123456789012"
              className="field font-mono tracking-widest"
            />
            <p className="mt-1 text-[10px] text-muted">Find this in your bank/UPI app under transaction details.</p>
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/20 bg-red-500/5 p-3 text-xs text-red-400">
              <AlertCircle className="size-4 shrink-0" />
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={status === "loading"}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand text-sm font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 disabled:opacity-60"
          >
            {status === "loading" ? (
              <><Loader2 className="size-4 animate-spin" /> Submitting...</>
            ) : (
              "Submit Deposit Request"
            )}
          </button>
        </motion.div>
      )}
    </div>
  );
}

/* ─── Crypto Panel ──────────────────────────────────────── */
function CryptoPanel() {
  const addBalance = useWalletStore((s) => s.addBalance);
  const currency = useWalletStore((s) => s.currency);

  const [selectedCoin, setSelectedCoin] = useState<CryptoCoin>("USDT");
  const [coinOpen, setCoinOpen] = useState(false);
  const [depositAddress, setDepositAddress] = useState<string | null>(null);
  const [memo, setMemo] = useState<string | null>(null);
  const [network, setNetwork] = useState("");
  const [status, setStatus] = useState<DepositStatus>("idle");
  const [txId, setTxId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [initiatedAt] = useState(() => Date.now());
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { copy, copied } = useCopy();
  const dropRef = useRef<HTMLDivElement>(null);

  const coinMeta = COINS.find((c) => c.id === selectedCoin)!;

  // close coin dropdown on outside click
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (!dropRef.current?.contains(e.target as Node)) setCoinOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // fetch address when coin changes
  const fetchAddress = useCallback(async (coin: CryptoCoin) => {
    setStatus("loading");
    setDepositAddress(null);
    setMemo(null);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/payment/binance/deposit-address?coin=${coin}`);
      const data = (await res.json()) as { address?: string; memo?: string; network?: string; error?: string };
      if (!res.ok || !data.address) throw new Error(data.error ?? "Could not load address");
      setDepositAddress(data.address);
      setMemo(data.memo ?? null);
      setNetwork(data.network ?? "");
      setStatus("awaiting_payment");
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load address");
      setStatus("failed");
    }
  }, []);

  useEffect(() => {
    fetchAddress(selectedCoin);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [selectedCoin, fetchAddress]);

  // auto-poll for confirmation
  useEffect(() => {
    if (status !== "awaiting_payment" || !depositAddress) return;

    pollRef.current = setInterval(async () => {
      try {
        const res = await fetch("/api/payment/binance/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ coin: selectedCoin, expectedAmount: 0, since: initiatedAt }),
        });
        const data = (await res.json()) as { confirmed?: boolean; txId?: string; amount?: string };
        if (data.confirmed) {
          clearInterval(pollRef.current!);
          setTxId(data.txId ?? "");
          setStatus("confirmed");
          // credit in wallet
          if (data.amount) {
            const usdAmount = parseFloat(data.amount);
            const credit = currency === "INR" ? usdAmount * 83.5 : usdAmount;
            addBalance(credit);
          }
        }
      } catch {
        // silently ignore poll errors
      }
    }, POLL_INTERVAL_MS);

    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [status, depositAddress, selectedCoin, initiatedAt, currency, addBalance]);

  if (status === "confirmed") {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex flex-col items-center gap-4 py-6 text-center"
      >
        <div className="grid size-16 place-items-center rounded-full bg-emerald-500/10">
          <CheckCircle2 className="size-8 text-emerald-400" />
        </div>
        <div>
          <p className="text-base font-bold text-white">Payment Confirmed!</p>
          <p className="mt-1 text-sm text-muted">Your balance has been credited.</p>
        </div>
        {txId && (
          <div className="w-full rounded-lg border border-white/5 bg-white/[0.03] p-3 text-left">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">Transaction ID</p>
            <p className="mt-1 break-all font-mono text-[10px] text-brand">{txId}</p>
          </div>
        )}
      </motion.div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* info banner */}
      <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-3">
        <p className="text-xs text-blue-300/80">
          <strong className="text-blue-300">How it works:</strong> Select a coin, send any amount to the address below, and your balance is auto-credited once confirmed on-chain.
        </p>
      </div>

      {/* coin selector */}
      <div ref={dropRef} className="relative">
        <button
          type="button"
          onClick={() => setCoinOpen((v) => !v)}
          className="flex w-full items-center justify-between rounded-lg border border-white/5 bg-white/[0.03] px-4 py-3 text-sm font-semibold transition hover:bg-white/5"
        >
          <span className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: coinMeta.color }}
            />
            {coinMeta.label}
            <span className="text-xs text-muted">({coinMeta.network})</span>
          </span>
          <ChevronDown
            className={`size-4 text-muted transition-transform ${coinOpen ? "rotate-180" : ""}`}
          />
        </button>

        <AnimatePresence>
          {coinOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              className="absolute left-0 right-0 top-[calc(100%+6px)] z-20 rounded-lg border border-white/5 bg-elevated p-1 shadow-panel"
            >
              {COINS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => { setSelectedCoin(c.id); setCoinOpen(false); }}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
                >
                  <span className="size-2 rounded-full" style={{ backgroundColor: c.color }} />
                  {c.label}
                  <span className="ml-auto text-xs">{c.network}</span>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* deposit address area */}
      {status === "loading" && (
        <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted">
          <Loader2 className="size-5 animate-spin text-brand" />
          Loading deposit address…
        </div>
      )}

      {status === "failed" && (
        <div className="flex flex-col gap-4 rounded-xl border border-red-500/20 bg-red-500/[0.04] p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 size-5 shrink-0 text-red-400" />
            <div>
              <p className="text-sm font-semibold text-red-300">Could not load deposit address</p>
              <p className="mt-1 text-xs text-red-400/80">{errorMsg}</p>
            </div>
          </div>

          <div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
            <p className="text-xs font-semibold text-amber-300">Quick Fix (2 options):</p>
            <ol className="mt-2 list-inside list-decimal space-y-2 text-xs text-amber-300/80">
              <li>
                <strong className="text-amber-300">Enable API permissions:</strong> Go to Binance → API Management → Edit key → turn on{" "}
                <strong className="text-amber-300">&quot;Enable Reading&quot;</strong> → Save.
              </li>
              <li>
                <strong className="text-amber-300">Or use static addresses:</strong> Open{" "}
                <code className="rounded bg-white/10 px-1">.env.local</code>, uncomment{" "}
                <code className="rounded bg-white/10 px-1">STATIC_USDT_ADDRESS</code> etc. and paste your Binance deposit addresses, then restart the server.
              </li>
            </ol>
          </div>

          <button
            type="button"
            onClick={() => fetchAddress(selectedCoin)}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-white/10 py-2.5 text-xs font-semibold text-muted transition hover:bg-white/5 hover:text-white"
          >
            <RefreshCw className="size-3" /> Retry
          </button>
        </div>
      )}

      {(status === "awaiting_payment") && depositAddress && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col gap-4"
        >
          {/* QR */}
          <div className="flex flex-col items-center gap-3">
            <div className="rounded-xl bg-white p-3">
              <QrImage data={depositAddress} size={160} />
            </div>
          </div>

          {/* address */}
          <div className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                  {selectedCoin} Address ({network})
                </p>
                <p className="mt-1 break-all font-mono text-xs text-white">
                  {depositAddress}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copy(depositAddress)}
                className="mt-0.5 shrink-0 rounded-md bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-muted transition hover:text-white"
              >
                {copied ? "✓" : <Copy className="size-3" />}
              </button>
            </div>

            {memo && (
              <div className="mt-3 border-t border-white/5 pt-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                  ⚠ Memo / Tag Required
                </p>
                <p className="mt-1 font-mono text-xs text-white">{memo}</p>
                <p className="mt-1 text-[10px] text-muted">
                  Always include this memo or your deposit may be lost.
                </p>
              </div>
            )}
          </div>

          {/* polling status */}
          <div className="flex items-center justify-center gap-2 rounded-lg border border-white/5 bg-white/[0.02] py-3 text-xs text-muted">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-brand" />
            </span>
            Watching for incoming {selectedCoin} transaction…
          </div>

          <p className="text-center text-[10px] text-muted">
            Send <strong className="text-white">any amount</strong> of {selectedCoin} · Your balance will be credited automatically
          </p>
        </motion.div>
      )}
    </div>
  );
}
