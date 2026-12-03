"use client";

import type { ReactNode } from "react";

export function Panel({
  children,
  className = "",
  neon = false,
}: {
  children: ReactNode;
  className?: string;
  neon?: boolean;
}) {
  return <div className={`${neon ? "pixel-frame-neon" : "pixel-frame"} ${className}`}>{children}</div>;
}

export function Meter({
  value,
  max,
  color = "#a855f7",
  height = 10,
  label,
  showText = true,
}: {
  value: number;
  max: number;
  color?: string;
  height?: number;
  label?: string;
  showText?: boolean;
}) {
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
  return (
    <div className="w-full">
      {label ? (
        <div className="mb-1 flex items-center justify-between text-[11px] text-white/60">
          <span>{label}</span>
          {showText ? (
            <span className="font-arcade text-[9px] text-white/80">
              {Math.max(0, Math.round(value))}/{max}
            </span>
          ) : null}
        </div>
      ) : null}
      <div className="meter" style={{ height }}>
        <i style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${color}cc)` }} />
      </div>
    </div>
  );
}

export function Chip({ children, color = "#a855f7" }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-[2px] text-[11px] font-bold"
      style={{
        color,
        background: `${color}18`,
        boxShadow: `inset 0 0 0 1px ${color}66`,
      }}
    >
      {children}
    </span>
  );
}

export function KeyCap({ children }: { children: ReactNode }) {
  return (
    <span className="inline-block min-w-[18px] px-1 text-center text-[10px] text-white/70" style={{ boxShadow: "inset 0 0 0 1px #3a3c5a" }}>
      {children}
    </span>
  );
}
