"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import {
  Bomb,
  ChevronLeft,
  CircleDot,
  Dice5,
  Rocket,
  Sigma,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import type { GameId } from "@/types/game";
import { cn } from "@/lib/utils";

const games = [
  { id: "dice", label: "Dice", icon: Dice5 },
  { id: "mines", label: "Mines", icon: Bomb },
  { id: "plinko", label: "Plinko", icon: CircleDot },
  { id: "crash", label: "Crash", icon: Rocket },
  { id: "limbo", label: "Limbo", icon: Sigma },
  { id: "markets", label: "Markets", icon: TrendingUp },
] satisfies { id: GameId; label: string; icon: typeof Dice5 }[];

type GameSidebarProps = {
  activeGame: GameId;
  collapsed: boolean;
  onGameChange: (game: GameId) => void;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
};

export function GameSidebar({
  activeGame,
  collapsed,
  onGameChange,
  onMouseEnter,
  onMouseLeave,
}: GameSidebarProps) {
  return (
    <motion.aside
      animate={{ width: collapsed ? 80 : 224 }}
      transition={{ type: "spring", stiffness: 360, damping: 34 }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className="fixed bottom-0 left-0 top-0 z-40 hidden overflow-hidden border-r border-white/5 bg-[#142632] lg:block"
    >
      <div className={cn("flex h-[var(--header-height)] items-center border-b border-white/5", collapsed ? "justify-center" : "px-5")}>
        <button 
          type="button" 
          onClick={() => onGameChange("lobby")}
          className="flex min-w-max items-center gap-3 hover:opacity-90 transition-opacity"
        >
          <div className="flex items-center justify-center size-[68px] overflow-hidden shrink-0">
            <Image 
              src="/bluebaglogo-processed.png" 
              alt="BlueBag Logo" 
              width={68} 
              height={68} 
              className="object-contain w-full h-full" 
            />
          </div>
          {!collapsed && (
            <motion.span
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-lg font-extrabold tracking-tight"
            >
              BLUE<span className="text-brand">BAG</span>
            </motion.span>
          )}
        </button>
      </div>

      <nav className="space-y-2 p-3 pt-6">
        {!collapsed && (
          <p className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-muted/60">
            Casino originals
          </p>
        )}
        {games.map((game) => {
          const Icon = game.icon;
          const isActive = activeGame === game.id;

          return (
            <button
              key={game.id}
              type="button"
              onClick={() => onGameChange(game.id)}
              className={cn(
                "group relative flex h-12 w-full items-center gap-3 overflow-hidden rounded-lg px-3 text-sm font-semibold transition",
                isActive
                  ? "bg-elevated text-white"
                  : "text-muted hover:bg-white/[0.04] hover:text-white",
              )}
              aria-current={isActive ? "page" : undefined}
              title={collapsed ? game.label : undefined}
            >
              {isActive && (
                <motion.span
                  layoutId="active-game"
                  className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-brand"
                />
              )}
              <Icon
                className={cn(
                  "size-5 shrink-0",
                  isActive ? "text-brand" : "group-hover:text-white",
                )}
              />
              {!collapsed && <span>{game.label}</span>}
            </button>
          );
        })}
      </nav>
    </motion.aside>
  );
}
