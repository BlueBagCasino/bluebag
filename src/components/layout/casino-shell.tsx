"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BetPanel } from "@/components/casino/bet-panel";
import { GameStage } from "@/components/casino/game-stage";
import { LiveBets } from "@/components/casino/live-bets";
import { CrashGame } from "@/components/games/crash/crash-game";
import { DiceGame } from "@/components/games/dice/dice-game";
import { LimboGame } from "@/components/games/limbo/limbo-game";
import { MinesGame } from "@/components/games/mines/mines-game";
import { PlinkoGame } from "@/components/games/plinko/plinko-game";
import MarketsPage from "@/app/(games)/markets/page";
import { AppProvider } from "@/components/providers/app-provider";
import { GameSidebar } from "./game-sidebar";
import { Header } from "./header";
import { BottomNavigation } from "./bottom-navigation";
import { Footer } from "./footer";
import { Lobby } from "@/components/casino/lobby";
import { Toaster } from "sonner";
import type { GameId } from "@/types/game";

export function CasinoShell() {
  const [activeGame, setActiveGame] = useState<GameId>("lobby");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  
  // We use the fixed collapsed width for layout so the expanded sidebar floats over the content
  const layoutSidebarWidth = 80;

  return (
    <AppProvider>
      <Toaster position="top-right" theme="dark" richColors toastOptions={{ style: { background: '#1a2c38', border: '1px solid rgba(255,255,255,0.05)', color: '#fff' } }} />
      <GameSidebar
        activeGame={activeGame}
        collapsed={sidebarCollapsed}
        onGameChange={setActiveGame}
        onMouseEnter={() => setSidebarCollapsed(false)}
        onMouseLeave={() => setSidebarCollapsed(true)}
      />
      <Header
        sidebarWidth={layoutSidebarWidth}
        onGameChange={setActiveGame}
      />
      <BottomNavigation
        activeGame={activeGame}
        onGameChange={setActiveGame}
      />

      <motion.main
        animate={{ marginLeft: layoutSidebarWidth }}
        transition={{ type: "spring", stiffness: 360, damping: 34 }}
        className="min-h-screen pt-[var(--header-height)] pb-[calc(var(--bottom-nav-height)+env(safe-area-inset-bottom))] lg:pb-0 max-lg:!ml-0"
      >
        <div className="mx-auto max-w-[1200px] p-3 sm:p-5 lg:p-7">
          <div className="flex flex-col gap-5">
            <div>
              <div className="panel overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeGame}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.18 }}
                    className="block"
                  >
                    {activeGame === "lobby" ? (
                      <Lobby onGameSelect={setActiveGame} />
                    ) : activeGame === "dice" ? (
                      <DiceGame />
                    ) : activeGame === "mines" ? (
                      <MinesGame />
                    ) : activeGame === "plinko" ? (
                      <PlinkoGame />
                    ) : activeGame === "crash" ? (
                      <CrashGame />
                    ) : activeGame === "limbo" ? (
                      <LimboGame />
                    ) : activeGame === "markets" ? (
                      <MarketsPage />
                    ) : (
                      <>
                        <BetPanel game={activeGame} />
                        <GameStage game={activeGame} />
                      </>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {activeGame !== "lobby" && <LiveBets />}
          </div>
        </div>
        <Footer />
      </motion.main>
    </AppProvider>
  );
}
