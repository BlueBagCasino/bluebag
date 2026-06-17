"use client";

import { AnimatePresence, motion } from "framer-motion";

interface WinPopupProps {
  show: boolean;
  multiplier?: number;
  label?: string;
  color?: string; // e.g. "#00e701"
}

export function WinPopup({ 
  show, 
  multiplier, 
  label = "Winner", 
  color = "#00e701" 
}: WinPopupProps) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.8 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, scale: 1.1 }}
          className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none"
        >
          <div 
            className="text-[#071824] px-8 py-4 rounded-2xl flex flex-col items-center"
            style={{ 
              backgroundColor: color,
              boxShadow: `0 0 40px ${color}80` // 80 is roughly 50% opacity in hex
            }}
          >
            <span className="text-[10px] uppercase tracking-[0.2em] font-black opacity-80 mb-1">
              {label}
            </span>
            {multiplier !== undefined && (
              <span className="font-mono text-3xl font-black tabular-nums">
                {multiplier.toFixed(2)}×
              </span>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
