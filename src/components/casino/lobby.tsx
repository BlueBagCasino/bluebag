"use client";

import Image from "next/image";
import { Play } from "lucide-react";
import type { GameId } from "@/types/game";

const ORIGINALS = [
  {
    id: "dice",
    name: "Dice",
    image: "/images/thumbnail_dice.png",
    provider: "Blue Bag Originals",
  },
  {
    id: "mines",
    name: "Mines",
    image: "/images/thumbnail_mines.png",
    provider: "Blue Bag Originals",
  },
  {
    id: "plinko",
    name: "Plinko",
    image: "/images/thumbnail_plinko.png",
    provider: "Blue Bag Originals",
  },
  {
    id: "limbo",
    name: "Limbo",
    image: "/images/thumbnail_limbo.png",
    provider: "Blue Bag Originals",
  },
  {
    id: "crash",
    name: "Crash",
    image: "/images/thumbnail_crash.png",
    provider: "Blue Bag Originals",
  },
];

interface LobbyProps {
  onGameSelect: (game: GameId) => void;
}

export function Lobby({ onGameSelect }: LobbyProps) {
  return (
    <div className="flex flex-col gap-8 pb-10">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-xl bg-[#0f212e] shadow-lg group cursor-pointer transition-transform hover:-translate-y-1">
        <div className="aspect-[21/9] sm:aspect-[3/1] w-full relative">
          <Image
            src="/images/hero_banner.png"
            alt="Welcome to Blue Bag"
            fill
            className="object-cover transition-transform duration-700 group-hover:scale-105"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0f212e]/90 via-[#0f212e]/40 to-transparent flex flex-col justify-center p-6 sm:p-10">
            <h1 className="text-3xl sm:text-5xl font-black text-white tracking-tight drop-shadow-md">
              Welcome to Blue Bag
            </h1>
            <p className="mt-2 text-sm sm:text-base font-semibold text-white/80 max-w-md drop-shadow">
              Experience the premium decentralized casino platform. 
              Provably fair games, instant payouts, and zero compromises.
            </p>
            <button 
              onClick={() => document.getElementById("games-grid")?.scrollIntoView({ behavior: "smooth" })}
              className="mt-6 w-fit bg-brand text-[#071824] px-6 py-3 rounded-md font-extrabold shadow-[0_0_15px_rgba(0,231,1,0.3)] hover:brightness-110 transition active:scale-95"
            >
              Start Playing
            </button>
          </div>
        </div>
      </div>

      {/* Blue Bag Originals Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="w-1.5 h-6 bg-brand rounded-sm block"></span>
            Blue Bag Originals
          </h2>
        </div>

        <div id="games-grid" className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
          {ORIGINALS.map((game) => (
            <div
              key={game.id}
              onClick={() => onGameSelect(game.id as GameId)}
              className="group relative aspect-[3/4] cursor-pointer rounded-lg overflow-hidden bg-panel shadow-panel transition-all hover:-translate-y-1"
            >
              <div className="absolute inset-0 z-0">
                <Image
                  src={game.image}
                  alt={game.name}
                  fill
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
              </div>
              
              {/* Overlay on hover */}
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center z-10 backdrop-blur-[2px]">
                <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center text-[#071824] shadow-[0_0_20px_rgba(0,231,1,0.5)] transform scale-50 group-hover:scale-100 transition-transform duration-300 delay-75">
                  <Play className="w-5 h-5 ml-1 fill-current" />
                </div>
              </div>

              {/* Game Info Plate */}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent p-3 pt-8 z-20">
                <p className="font-bold text-white text-sm">{game.name}</p>
                <p className="text-[10px] text-muted font-semibold uppercase tracking-wider">{game.provider}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
      
      {/* Prediction Markets Teaser */}
      <section>
        <div className="flex items-center justify-between mb-4 mt-4">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="w-1.5 h-6 bg-[#4b88eb] rounded-sm block"></span>
            Prediction Markets
          </h2>
        </div>
        <div 
          onClick={() => onGameSelect("markets" as GameId)}
          className="relative overflow-hidden rounded-xl bg-panel border border-white/5 p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 cursor-pointer group hover:bg-elevated transition-colors"
        >
          <div className="absolute right-0 top-0 w-64 h-64 bg-[#4b88eb]/10 rounded-full blur-3xl group-hover:bg-[#4b88eb]/20 transition-colors"></div>
          <div className="z-10 text-center sm:text-left">
            <h3 className="text-2xl font-bold text-white mb-2">Bet on Global Events</h3>
            <p className="text-muted text-sm max-w-lg">
              Trade on the outcome of real-world events. Crypto, sports, politics, and more.
            </p>
          </div>
          <button className="z-10 whitespace-nowrap bg-white/10 hover:bg-white/20 text-white px-6 py-3 rounded-md font-bold transition backdrop-blur-sm border border-white/10">
            View Markets
          </button>
        </div>
      </section>
    </div>
  );
}
