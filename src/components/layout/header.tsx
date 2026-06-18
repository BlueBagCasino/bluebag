"use client";

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, LogOut, Plus, UserRound, Wallet, Bell, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/utils";
import { type Currency, useWalletStore } from "@/stores/wallet-store";
import { useAuthStore } from "@/stores/auth-store";
import { DepositModal } from "@/components/payment/deposit-modal";
import { WithdrawModal } from "@/components/payment/withdraw-modal";
import { AuthModal } from "@/components/auth/auth-modal";
import { AccountModal, type AccountTab } from "@/components/auth/account-modal";
import { History, Settings } from "lucide-react";

type HeaderProps = {
  sidebarWidth: number;
  onGameChange?: (game: import("@/types/game").GameId) => void;
};

export function Header({ sidebarWidth, onGameChange }: HeaderProps) {
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [winFlash, setWinFlash] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<AccountTab>("profile");
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<{ id: string; type: string; amount: number; currency: string; status: string; dateStr: string }[]>([]);
  const [loadingNotifs, setLoadingNotifs] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const balance = useWalletStore((s) => s.balance);
  const currency = useWalletStore((s) => s.currency);
  const setCurrency = useWalletStore((s) => s.setCurrency);

  const user = useAuthStore((s) => s.user);
  const isGuest = useAuthStore((s) => s.isGuest);
  const signOut = useAuthStore((s) => s.signOut);

  // Close dropdowns on outside click
  useEffect(() => {
    function onOutside(e: MouseEvent) {
      if (!dropdownRef.current?.contains(e.target as Node)) setCurrencyOpen(false);
      if (!userMenuRef.current?.contains(e.target as Node)) setUserMenuOpen(false);
      if (!notifRef.current?.contains(e.target as Node)) setNotificationsOpen(false);
    }
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  // Win flash animation
  useEffect(() => {
    let timer: number;
    function flashBalance() {
      setWinFlash(true);
      timer = window.setTimeout(() => setWinFlash(false), 650);
    }
    window.addEventListener("wallet:win", flashBalance);
    return () => { window.removeEventListener("wallet:win", flashBalance); window.clearTimeout(timer); };
  }, []);

  function chooseCurrency(next: Currency) {
    setCurrency(next);
    setCurrencyOpen(false);
  }

  function handleDepositClick() {
    if (isGuest) {
      setAuthOpen(true);
    } else {
      setDepositOpen(true);
    }
  }

  function openAccount(tab: AccountTab) {
    setAccountTab(tab);
    setAccountModalOpen(true);
    setUserMenuOpen(false);
  }

  async function fetchNotifications() {
    setLoadingNotifs(true);
    try {
      const res = await fetch("/api/user/account");
      const data = await res.json();
      if (data.transactions) {
        setNotifications(data.transactions);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingNotifs(false);
    }
  }

  useEffect(() => {
    if (notificationsOpen) fetchNotifications();
  }, [notificationsOpen]);

  const userInitial = user?.email?.[0]?.toUpperCase() ?? "?";

  return (
    <>
      <motion.header
        animate={{ left: sidebarWidth }}
        transition={{ type: "spring", stiffness: 360, damping: 34 }}
        className="fixed left-0 right-0 top-0 z-30 border-b border-white/5 bg-[#0f212e]/90 backdrop-blur-xl max-lg:!left-0"
      >
        <div className="mx-auto flex h-[var(--header-height)] w-full max-w-[1200px] items-center justify-between px-3 sm:px-5 lg:px-7">
          <div className="flex items-center gap-3">
            <button 
              type="button" 
              onClick={() => onGameChange?.("lobby")}
              className="flex items-center gap-2 hover:opacity-90 transition-opacity"
            >
              <div className="flex items-center justify-center size-[76px] sm:size-10 overflow-hidden shrink-0">
                <Image 
                  src="/bluebaglogo-processed.png" 
                  alt="BlueBag Logo" 
                  width={76} 
                  height={76} 
                  className="object-contain w-full h-full" 
                />
              </div>
              <span className="text-2xl font-extrabold tracking-tight hidden sm:block">
                BLUE<span className="text-brand">BAG</span>
              </span>
            </button>
          </div>

          {/* Right: Balance + Actions */}
          <div className="flex items-center gap-2 sm:gap-3">
            {/* Balance widget */}
            <div ref={dropdownRef} className="relative z-20 mr-2 sm:mr-8 lg:mr-16">
              <motion.button
              type="button"
              onClick={() => setCurrencyOpen((o) => !o)}
              animate={winFlash ? { boxShadow: ["0 0 0 rgba(0,231,1,0)", "0 0 28px rgba(0,231,1,.65)", "0 0 0 rgba(0,231,1,0)"] } : undefined}
              className="flex h-11 items-center overflow-hidden rounded-lg bg-[#071824] shadow-lg"
            >
              <span className="hidden h-full items-center gap-2 border-r border-white/5 px-3 text-xs font-bold text-muted sm:flex">
                <Wallet className="size-4 text-brand" />
                {currency}
              </span>
              <span className="min-w-[112px] px-3 text-right font-mono text-sm font-bold tabular-nums text-white sm:min-w-[142px]">
                {formatMoney(balance, currency)}
              </span>
              <span className="grid h-full w-9 place-items-center bg-brand text-canvas">
                <ChevronDown className="size-4" strokeWidth={3} />
              </span>
            </motion.button>

            <AnimatePresence>
              {currencyOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  className="absolute left-1/2 top-[calc(100%+8px)] w-48 -translate-x-1/2 rounded-lg border border-white/5 bg-elevated p-1.5 shadow-panel"
                >
                  {(["USD", "INR"] as Currency[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => chooseCurrency(item)}
                      className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
                    >
                      <span>{item === "USD" ? "US Dollar" : "Indian Rupee"}</span>
                      <span className="font-mono text-white">{item === "USD" ? "$" : "₹"}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Actions: Deposit + Withdraw + User */}

            {/* Guest badge */}
            {isGuest && (
              <span className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-muted sm:flex">
                <span className="size-1.5 rounded-full bg-amber-400" />
                Guest
              </span>
            )}

            {/* Deposit & Withdraw buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDepositClick}
                className="flex h-11 items-center gap-2 rounded-lg bg-brand px-4 text-xs font-extrabold text-[#071824] shadow-brand transition hover:brightness-110 active:scale-[0.98]"
              >
                <Plus className="size-4" strokeWidth={3} />
                <span className="hidden sm:inline">Deposit</span>
              </button>
              {!isGuest && (
                <button
                  type="button"
                  onClick={() => setWithdrawOpen(true)}
                  className="hidden sm:flex h-11 items-center gap-2 rounded-lg bg-white/10 px-4 text-xs font-extrabold text-white transition hover:bg-white/20 active:scale-[0.98]"
                >
                  Withdraw
                </button>
              )}
            </div>

            {/* User avatar / login button */}
            {isGuest ? (
              <button
                type="button"
                onClick={() => setAuthOpen(true)}
                className="flex h-11 items-center gap-2 rounded-lg bg-elevated px-3 text-xs font-semibold text-muted transition hover:text-white"
                aria-label="Log in"
              >
                <UserRound className="size-4" />
                <span className="hidden sm:inline">Log in</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <div ref={notifRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen((o) => !o)}
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-elevated text-muted transition hover:bg-white/5 hover:text-white"
                    aria-label="Notifications"
                  >
                    <Bell className="size-5" />
                    {/* Fake unread dot indicator for aesthetics */}
                    <span className="absolute right-3 top-3 size-1.5 rounded-full bg-brand" />
                  </button>

                  <AnimatePresence>
                    {notificationsOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        className="absolute right-0 top-[calc(100%+8px)] w-72 rounded-lg border border-white/5 bg-elevated p-2 shadow-panel max-h-[300px] overflow-y-auto"
                      >
                        <h3 className="mb-2 px-2 text-[10px] font-bold uppercase tracking-wider text-muted">Recent Transactions</h3>
                        {loadingNotifs ? (
                          <div className="flex justify-center p-4"><Loader2 className="size-5 animate-spin text-muted" /></div>
                        ) : notifications.length === 0 ? (
                          <p className="p-4 text-center text-xs text-muted">No transactions found.</p>
                        ) : (
                          notifications.slice(0, 5).map(tx => (
                            <div key={tx.id} className="mb-1 rounded-md bg-white/[0.02] p-2 text-xs">
                              <div className="flex justify-between items-center mb-1">
                                <span className={tx.type === "Deposit" ? "text-brand font-semibold" : "text-white font-semibold"}>{tx.type}</span>
                                <span className="font-mono text-white">{formatMoney(tx.amount, tx.currency as "INR" | "USD")}</span>
                              </div>
                              <div className="flex justify-between items-center text-[10px] text-muted">
                                <span className="capitalize">{tx.status}</span>
                                <span>{tx.dateStr}</span>
                              </div>
                            </div>
                          ))
                        )}
                        <button 
                          onClick={() => { setNotificationsOpen(false); openAccount("transactions"); }}
                          className="mt-2 w-full rounded-md bg-white/5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white hover:bg-white/10 transition"
                        >
                          View All
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <div ref={userMenuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((o) => !o)}
                    className="flex h-11 w-11 items-center justify-center rounded-lg bg-elevated text-muted transition hover:bg-white/5 hover:text-white"
                    aria-label="User menu"
                  >
                    <UserRound className="size-5" />
                  </button>

                  <AnimatePresence>
                    {userMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: -8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: -8, scale: 0.98 }}
                        className="absolute right-0 top-[calc(100%+8px)] w-56 rounded-lg border border-white/5 bg-elevated p-1.5 shadow-panel"
                      >
                        <div className="px-3 py-2 mb-1 border-b border-white/5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Signed in as</p>
                          <p className="mt-0.5 truncate text-xs font-semibold text-white">{user?.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => openAccount("profile")}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
                        >
                          <UserRound className="size-4" /> Account Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openAccount("transactions")}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
                        >
                          <History className="size-4" /> Transactions
                        </button>
                        <button
                          type="button"
                          onClick={() => openAccount("settings")}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-white"
                        >
                          <Settings className="size-4" /> Settings
                        </button>
                        <div className="my-1 border-b border-white/5" />
                        <button
                          type="button"
                          onClick={() => { signOut(); setUserMenuOpen(false); }}
                          className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-muted transition hover:bg-white/5 hover:text-red-400"
                        >
                          <LogOut className="size-4" />
                          Sign out
                        </button>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            )}
          </div>
        </div>
      </motion.header>

      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
      <WithdrawModal open={withdrawOpen} onClose={() => setWithdrawOpen(false)} />
      <AccountModal open={accountModalOpen} onClose={() => setAccountModalOpen(false)} defaultTab={accountTab} />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => { setAuthOpen(false); setTimeout(() => setDepositOpen(true), 400); }}
        reason="Create an account to deposit"
      />
    </>
  );
}
