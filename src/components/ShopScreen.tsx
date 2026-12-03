"use client";

import type { RunState } from "@/game/types";
import type { ShopItem } from "@/game/run";
import { CHIP_LABEL } from "./labels";


export default function ShopScreen({
  run,
  stock,
  onBuy,
  onLeave,
  onMute,
  muted,
}: {
  run: RunState;
  stock: ShopItem[];
  onBuy: (index: number) => void;
  onLeave: () => void;
  onMute: () => void;
  muted: boolean;
}) {
  return (
    <div className="relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-25" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.92), rgba(11,12,20,0.8))" }} />
      <div className="relative z-10 mx-auto max-w-4xl px-4 py-6">
        <div className="mb-4 flex items-end gap-2.5">
          <img src="/sprites/march_rabbit.png" alt="3월토끼" className="pixel h-[92px] w-auto shrink-0 object-contain sm:h-[120px]" style={{ filter: "drop-shadow(0 0 14px rgba(240,180,41,0.45))" }} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[9px] tracking-[0.22em] text-amber-300/80 sm:text-[10px] sm:tracking-[0.3em]">MARCH RABBIT&apos;S SHOP</div>
            <h2 className="text-[19px] font-bold leading-tight text-white sm:text-[22px]">3월토끼의 상점</h2>
            <p className="hidden text-[11px] text-white/55 sm:block">&quot;골드만 있으면 뭐든 팔지. 계약서는 안 되고.&quot;</p>
            <div className="mt-1 flex items-center gap-2">
              <span className="px-2 py-[2px] text-[11px] sm:text-[12px]" style={{ background: "rgba(240,180,41,0.12)", boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.5)", color: "#f0b429" }}>
                ◈ {run.gold} G
              </span>
              <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={onMute} aria-label="소리 전환">
                {muted ? "🔇" : "🔊"}
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          {stock.map((item, i) => {
            const sold = item.sold;
            const afford = run.gold >= item.price;
            return (
              <div
                key={`${item.kind}-${item.id}-${i}`}
                className={`pixel-frame flex items-center gap-3 p-3 ${sold ? "opacity-40" : ""}`}
                style={{ boxShadow: `inset 0 0 0 2px ${item.kind === "relic" ? "rgba(240,180,41,0.5)" : "rgba(255,255,255,0.1)"}` }}
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center text-[16px]"
                  style={{
                    background: item.kind === "relic" ? "rgba(240,180,41,0.15)" : item.kind === "heal" ? "rgba(134,239,172,0.12)" : "rgba(168,85,247,0.15)",
                    boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.15)",
                  }}
                >
                  {item.kind === "relic" ? "★" : item.kind === "heal" ? "✚" : "▣"}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-bold text-white">{item.name}</div>
                  <div className="text-[11px] leading-snug text-white/55">{item.desc}</div>
                  <div className="text-[10px] text-white/35">{CHIP_LABEL[item.kind]}</div>
                </div>
                <button
                  className={`btn-pixel shrink-0 px-3 py-2 text-[11px] ${afford && !sold ? "btn-primary" : "btn-ghost"}`}
                  disabled={sold || !afford}
                  onClick={() => onBuy(i)}
                >
                  {sold ? "판매됨" : `${item.price} G`}
                </button>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex justify-center">
          <button className="btn-pixel btn-primary px-6 py-3 text-[13px]" onClick={onLeave}>
            상점 나가기 → 4층
          </button>
        </div>
      </div>
    </div>
  );
}
