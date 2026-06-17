import {
  Bomb,
  CircleDot,
  Dice5,
  Rocket,
  Sigma,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import type { GameId } from "@/types/game";

const gameContent = {
  dice: {
    name: "Dice",
    description: "Set your target and roll against provably fair odds.",
    icon: Dice5,
  },
  mines: {
    name: "Mines",
    description: "Reveal safe tiles and cash out before finding a mine.",
    icon: Bomb,
  },
  plinko: {
    name: "Plinko",
    description: "Physics-driven drops with configurable risk and rows.",
    icon: CircleDot,
  },
  crash: {
    name: "Crash",
    description: "Ride the multiplier and cash out before the curve stops.",
    icon: Rocket,
  },
  limbo: {
    name: "Limbo",
    description: "Choose a multiplier and test it against an instant result.",
    icon: Sigma,
  },
  markets: {
    name: "Prediction Markets",
    description: "Bet on the hottest topics worldwide.",
    icon: TrendingUp,
  },
  lobby: {
    name: "Lobby",
    description: "Welcome to Blue Bag.",
    icon: ShieldCheck,
  },
} satisfies Record<
  GameId,
  { name: string; description: string; icon: typeof Dice5 }
>;

export function GameStage({ game }: { game: GameId }) {
  const content = gameContent[game];
  const Icon = content.icon;

  return (
    <section className="relative flex min-h-[460px] items-center justify-center overflow-hidden bg-[#071824] p-6 xl:min-h-[600px]">
      <div className="absolute inset-0 opacity-30 [background-image:linear-gradient(rgba(255,255,255,.025)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,.025)_1px,transparent_1px)] [background-size:36px_36px]" />
      <div className="absolute left-1/2 top-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/[0.035] blur-3xl" />

      <div className="relative max-w-lg text-center">
        <div className="mx-auto mb-7 grid size-24 place-items-center rounded-3xl border border-brand/20 bg-brand/[0.07] text-brand shadow-brand">
          <Icon className="size-11" strokeWidth={1.8} />
        </div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.24em] text-brand">
          Game engine ready
        </p>
        <h1 className="text-4xl font-black tracking-tight sm:text-5xl">
          {content.name}
        </h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-6 text-muted">
          {content.description}
        </p>

        <div className="mx-auto mt-8 flex w-fit items-center gap-2 rounded-full border border-white/5 bg-white/[0.03] px-4 py-2 text-xs font-semibold text-muted">
          <ShieldCheck className="size-4 text-brand" />
          Provably Fair
        </div>
      </div>

      <div className="absolute bottom-4 right-5 font-mono text-[10px] font-bold uppercase tracking-widest text-muted/35">
        Module / {game}
      </div>
    </section>
  );
}
