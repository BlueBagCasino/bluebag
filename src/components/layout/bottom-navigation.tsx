"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Gamepad2, Menu, X, CheckCircle2, TrendingUp, UserRound, LogOut, History, Settings, LifeBuoy } from "lucide-react";
import { useState } from "react";
import type { GameId } from "@/types/game";
import { cn, formatMoney } from "@/lib/utils";
import { Bomb, CircleDot, Dice5, Rocket, Sigma } from "lucide-react";
import { useAuthStore } from "@/stores/auth-store";
import { useWalletStore } from "@/stores/wallet-store";
import { AccountModal, type AccountTab } from "@/components/auth/account-modal";
import { AuthModal } from "@/components/auth/auth-modal";
import { DepositModal } from "@/components/payment/deposit-modal";
import { WithdrawModal } from "@/components/payment/withdraw-modal";

const games = [
  { id: "dice", label: "Dice", icon: Dice5 },
  { id: "mines", label: "Mines", icon: Bomb },
  { id: "plinko", label: "Plinko", icon: CircleDot },
  { id: "crash", label: "Crash", icon: Rocket },
  { id: "limbo", label: "Limbo", icon: Sigma },
  { id: "markets", label: "Markets", icon: TrendingUp },
] satisfies { id: GameId; label: string; icon: typeof Dice5 }[];

type BottomNavigationProps = {
  activeGame: GameId;
  onGameChange: (game: GameId) => void;
};

export function BottomNavigation({ activeGame, onGameChange }: BottomNavigationProps) {
  const [activeDrawer, setActiveDrawer] = useState<"games" | "bets" | "menu" | null>(null);
  
  const user = useAuthStore((s) => s.user);
  const isGuest = useAuthStore((s) => s.isGuest);
  const signOut = useAuthStore((s) => s.signOut);
  const balance = useWalletStore((s) => s.balance);
  const currency = useWalletStore((s) => s.currency);
  
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [accountTab, setAccountTab] = useState<AccountTab>("profile");
  const [depositOpen, setDepositOpen] = useState(false);
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);

  function openAccount(tab: AccountTab) {
    setAccountTab(tab);
    setAccountModalOpen(true);
    setActiveDrawer(null);
  }

  return (
    <>
      <div className="fixed bottom-0 left-0 right-0 z-40 flex h-[var(--bottom-nav-height)] items-center justify-around border-t border-white/5 bg-[#0f212e]/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden">
        <button
          type="button"
          onClick={() => setActiveDrawer("games")}
          className={cn("flex flex-col items-center justify-center gap-1 w-16", activeDrawer === "games" ? "text-brand" : "text-muted")}
        >
          <Gamepad2 className="size-5" />
          <span className="text-[10px] font-bold">Casino</span>
        </button>

        <button
          type="button"
          onClick={() => {
            window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
          }}
          className="flex flex-col items-center justify-center gap-1 w-16 text-muted active:text-brand"
        >
          <CheckCircle2 className="size-5" />
          <span className="text-[10px] font-bold">Bets</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onGameChange("markets");
            setActiveDrawer(null);
          }}
          className={cn("flex flex-col items-center justify-center gap-1 w-16", activeGame === "markets" ? "text-brand" : "text-muted")}
        >
          <TrendingUp className="size-5" />
          <span className="text-[10px] font-bold">Markets</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveDrawer("menu")}
          className={cn("flex flex-col items-center justify-center gap-1 w-16", activeDrawer === "menu" ? "text-brand" : "text-muted")}
        >
          <Menu className="size-5" />
          <span className="text-[10px] font-bold">Menu</span>
        </button>
      </div>

      <AnimatePresence>
        {activeDrawer === "games" && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveDrawer(null)}
              className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="fixed bottom-0 left-0 right-0 z-50 rounded-t-2xl bg-[#142632] p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-panel lg:hidden"
            >
              <div className="mb-4 flex items-center justify-between">
                <p className="text-sm font-extrabold text-white">Casino Games</p>
                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  className="grid size-8 place-items-center rounded-lg bg-elevated text-muted"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {games.map((game) => {
                  const Icon = game.icon;
                  return (
                    <button
                      key={game.id}
                      type="button"
                      onClick={() => {
                        onGameChange(game.id);
                        setActiveDrawer(null);
                      }}
                      className={cn(
                        "flex flex-col items-center justify-center gap-2 rounded-xl p-3 text-sm font-semibold transition active:scale-95",
                        activeGame === game.id
                          ? "bg-brand/10 text-brand ring-1 ring-brand/50"
                          : "bg-elevated text-muted"
                      )}
                    >
                      <Icon className="size-6" />
                      {game.label}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          </>
        )}
        
        {activeDrawer === "menu" && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveDrawer(null)}
              className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden"
            />
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 360, damping: 34 }}
              className="fixed bottom-0 left-0 right-0 z-50 flex max-h-[85vh] flex-col rounded-t-2xl bg-[#142632] pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-panel lg:hidden"
            >
              <div className="flex items-center justify-between border-b border-white/5 p-4">
                <p className="text-sm font-extrabold text-white">Menu</p>
                <button
                  type="button"
                  onClick={() => setActiveDrawer(null)}
                  className="grid size-8 place-items-center rounded-lg bg-elevated text-muted transition active:scale-95"
                >
                  <X className="size-4" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-4">
                {isGuest ? (
                  <div className="mb-6 rounded-xl border border-white/5 bg-elevated/50 p-5 text-center">
                    <div className="mx-auto mb-3 grid size-12 place-items-center rounded-full bg-brand/10 text-brand">
                      <UserRound className="size-6" />
                    </div>
                    <p className="mb-4 text-sm text-muted">Sign in to manage your account</p>
                    <button 
                      onClick={() => { setAuthOpen(true); setActiveDrawer(null); }}
                      className="w-full rounded-lg bg-brand py-3 text-sm font-bold text-[#071824] active:scale-[0.98]"
                    >
                      Sign In / Register
                    </button>
                  </div>
                ) : (
                  <div className="mb-6 rounded-xl border border-white/5 bg-elevated/50 p-4">
                    <div className="flex items-center gap-3">
                      <div className="grid size-12 place-items-center rounded-full bg-brand/10 text-lg font-black text-brand border border-brand/20">
                        {user?.email?.[0]?.toUpperCase() ?? "?"}
                      </div>
                      <div className="overflow-hidden">
                        <p className="truncate text-sm font-bold text-white">{user?.email}</p>
                        <p className="text-xs font-mono text-muted">{formatMoney(balance, currency)}</p>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <button 
                        onClick={() => { setDepositOpen(true); setActiveDrawer(null); }}
                        className="rounded-lg bg-brand py-2.5 text-xs font-bold text-[#071824] active:scale-[0.98]"
                      >
                        Deposit
                      </button>
                      <button 
                        onClick={() => { setWithdrawOpen(true); setActiveDrawer(null); }}
                        className="rounded-lg bg-white/10 py-2.5 text-xs font-bold text-white active:scale-[0.98]"
                      >
                        Withdraw
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-1">
                  <button 
                    onClick={() => openAccount("profile")}
                    className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-muted transition active:bg-white/5"
                  >
                    <UserRound className="size-5" /> Account Details
                  </button>
                  <button 
                    onClick={() => openAccount("transactions")}
                    className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-muted transition active:bg-white/5"
                  >
                    <History className="size-5" /> Transactions
                  </button>
                  <button 
                    onClick={() => openAccount("settings")}
                    className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-muted transition active:bg-white/5"
                  >
                    <Settings className="size-5" /> Settings
                  </button>
                  <button className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-muted transition active:bg-white/5">
                    <LifeBuoy className="size-5" /> Live Support
                  </button>
                  {!isGuest && (
                    <button 
                      onClick={() => { signOut(); setActiveDrawer(null); }}
                      className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-semibold text-red-400 transition active:bg-white/5 mt-4 border-t border-white/5 pt-4"
                    >
                      <LogOut className="size-5" /> Sign Out
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <AccountModal open={accountModalOpen} onClose={() => setAccountModalOpen(false)} defaultTab={accountTab} />
      <DepositModal open={depositOpen} onClose={() => setDepositOpen(false)} />
      <WithdrawModal open={withdrawOpen} onClose={() => setWithdrawOpen(false)} />
      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onSuccess={() => { setAuthOpen(false); }}
        reason="Create an account to manage details"
      />
    </>
  );
}
