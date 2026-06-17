import { useState } from "react";
import { cn } from "@/lib/utils";

export type AutoAction = { type: "reset" } | { type: "increase"; percent: number };

export type AutoConfig = {
  numBets: number; // 0 = infinite
  onWin: AutoAction;
  onLoss: AutoAction;
  stopProfit: number;
  stopLoss: number;
};

export const defaultAutoConfig: AutoConfig = {
  numBets: 0,
  onWin: { type: "reset" },
  onLoss: { type: "reset" },
  stopProfit: 0,
  stopLoss: 0,
};

type AutoControlsProps = {
  config: AutoConfig;
  onChange: (config: AutoConfig) => void;
  disabled?: boolean;
};

export function AutoControls({ config, onChange, disabled }: AutoControlsProps) {
  return (
    <div className="mt-5 space-y-4 rounded-lg border border-white/5 bg-canvas/40 p-4">
      {/* Number of Bets */}
      <div>
        <label className="label">
          <span>Number of Bets</span>
          <span className="text-[10px] text-muted">0 = Infinite</span>
        </label>
        <input
          type="number"
          min="0"
          step="1"
          disabled={disabled}
          value={config.numBets}
          onChange={(e) => onChange({ ...config, numBets: Math.max(0, parseInt(e.target.value) || 0) })}
          className="field"
          placeholder="0"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* On Win */}
        <div>
          <label className="label">On Win</label>
          <div className="flex h-10 overflow-hidden rounded bg-canvas p-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...config, onWin: { type: "reset" } })}
              className={cn(
                "flex-1 rounded text-[10px] font-bold transition",
                config.onWin.type === "reset" ? "bg-elevated text-white shadow" : "text-muted hover:text-white"
              )}
            >
              Reset
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...config, onWin: { type: "increase", percent: 10 } })}
              className={cn(
                "flex-1 rounded text-[10px] font-bold transition",
                config.onWin.type === "increase" ? "bg-elevated text-white shadow" : "text-muted hover:text-white"
              )}
            >
              Increase
            </button>
          </div>
          {config.onWin.type === "increase" && (
            <div className="relative mt-2">
              <input
                type="number"
                min="0"
                step="0.01"
                disabled={disabled}
                value={config.onWin.percent}
                onChange={(e) => onChange({ ...config, onWin: { type: "increase", percent: Number(e.target.value) } })}
                className="field pr-8 text-xs"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted">%</span>
            </div>
          )}
        </div>

        {/* On Loss */}
        <div>
          <label className="label">On Loss</label>
          <div className="flex h-10 overflow-hidden rounded bg-canvas p-1">
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...config, onLoss: { type: "reset" } })}
              className={cn(
                "flex-1 rounded text-[10px] font-bold transition",
                config.onLoss.type === "reset" ? "bg-elevated text-white shadow" : "text-muted hover:text-white"
              )}
            >
              Reset
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChange({ ...config, onLoss: { type: "increase", percent: 10 } })}
              className={cn(
                "flex-1 rounded text-[10px] font-bold transition",
                config.onLoss.type === "increase" ? "bg-elevated text-white shadow" : "text-muted hover:text-white"
              )}
            >
              Increase
            </button>
          </div>
          {config.onLoss.type === "increase" && (
            <div className="relative mt-2">
              <input
                type="number"
                min="0"
                step="0.01"
                disabled={disabled}
                value={config.onLoss.percent}
                onChange={(e) => onChange({ ...config, onLoss: { type: "increase", percent: Number(e.target.value) } })}
                className="field pr-8 text-xs"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted">%</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {/* Stop on Profit */}
        <div>
          <label className="label">
            <span>Stop on Profit</span>
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            disabled={disabled}
            value={config.stopProfit}
            onChange={(e) => onChange({ ...config, stopProfit: Number(e.target.value) })}
            className="field text-xs"
          />
        </div>

        {/* Stop on Loss */}
        <div>
          <label className="label">
            <span>Stop on Loss</span>
          </label>
          <input
            type="number"
            min="0"
            step="0.01"
            disabled={disabled}
            value={config.stopLoss}
            onChange={(e) => onChange({ ...config, stopLoss: Number(e.target.value) })}
            className="field text-xs"
          />
        </div>
      </div>
    </div>
  );
}
