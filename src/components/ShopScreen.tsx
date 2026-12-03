"use client";

import type { RunState } from "@/game/types";
import type { ShopItem } from "@/game/run";
import { RELICS } from "@/game/relics";
import { POTIONS } from "@/game/potions";

const KIND_LABEL: Record<ShopItem["kind"], string> = {
  card: "카드",
  relic: "유물",
  potion: "포션",
  remove: "서비스",
  heal: "회복",
};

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
  const potionFull = run.potions.length >= run.potionSlots;
  const discount = run.relics.some((r) => r === "loyaltycard");

  return (
    <div className="anim-screen-in relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-25" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.92), rgba(11,12,20,0.82))" }} />
      <div className="relative z-10 mx-auto max-w-4xl px-3 pb-[176px] pt-5 sm:px-4">
        <div className="mb-3 flex items-end gap-2.5">
          <img src="/sprites/march_rabbit.png" alt="3월토끼" className="pixel h-[84px] w-auto shrink-0 object-contain sm:h-[112px]" style={{ filter: "drop-shadow(0 0 14px rgba(240,180,41,0.45))" }} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-[9px] tracking-[0.22em] text-amber-300/80 sm:text-[10px] sm:tracking-[0.3em]">MARCH RABBIT&apos;S SHOP</div>
            <h2 className="text-[18px] font-bold leading-tight text-white sm:text-[22px]">3월토끼의 상점</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span className="px-2 py-[2px] text-[11px] sm:text-[12px]" style={{ background: "rgba(240,180,41,0.12)", boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.5)", color: "#f0b429" }}>
                ◈ {run.gold} G
              </span>
              <span className="text-[10px] text-white/45">
                포션 {run.potions.length}/{run.potionSlots}
              </span>
              {discount ? <span className="text-[10px] text-emerald-300">단골 카드 -25%</span> : null}
              <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={onMute} aria-label="소리 전환">
                {muted ? "🔇" : "🔊"}
              </button>
            </div>
          </div>
        </div>

        <div className="mb-2 px-1 text-[10.5px] leading-relaxed text-white/40">
          · 카드 제거는 덱에서 1장을 영구 삭제한다. (가격은 제거할 때마다 오른다)
          <br />· 유물 {Object.keys(RELICS).length}종 · 포션 {Object.keys(POTIONS).length}종이 상점·보상·이벤트에서 나온다.
        </div>

        <div className="grid gap-1.5 sm:grid-cols-2">
          {stock.map((item, i) => {
            const sold = item.sold;
            const afford = run.gold >= item.price;
            const blocked = !sold && item.kind === "potion" && potionFull;
            const color = item.kind === "relic" ? "#f0b429" : item.kind === "potion" ? "#c8ff3d" : item.kind === "remove" ? "#ff8fa3" : item.kind === "heal" ? "#86efac" : "#c084fc";
            const icon = item.kind === "relic" ? "★" : item.kind === "potion" ? POTIONS[item.id]?.icon ?? "🧪" : item.kind === "remove" ? "✂" : item.kind === "heal" ? "✚" : "▣";
            return (
              <div
                key={`${item.kind}-${item.id}-${i}`}
                className={`pixel-frame flex items-center gap-2 p-2 ${sold ? "opacity-40" : ""}`}
                style={{ boxShadow: `inset 0 0 0 2px ${color}44` }}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center text-[15px]" style={{ background: `${color}18`, boxShadow: `inset 0 0 0 1px ${color}77`, color }}>
                  {icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[12.5px] font-bold text-white">{item.name}</div>
                  <div className="line-clamp-2 text-[10.5px] leading-relaxed text-white/60">{item.desc}</div>
                  {item.flavor ? <div className="line-clamp-1 text-[9.5px] italic leading-snug text-white/30">{item.flavor}</div> : null}
                  <div className="text-[9.5px] text-white/35">{KIND_LABEL[item.kind]}</div>
                </div>
                <button
                  className={`btn-pixel shrink-0 px-2.5 py-2 text-[11px] ${afford && !sold && !blocked ? "btn-primary" : "btn-ghost"}`}
                  disabled={sold || !afford || blocked}
                  onClick={() => onBuy(i)}
                  title={blocked ? "포션 슬롯이 가득 찼다" : undefined}
                >
                  {sold ? "판매됨" : blocked ? "슬롯 가득" : `${item.price} G`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Netlify 배지(우하단 188×64) 위에 고정해 스크롤 위치와 무관하게 가리지 않는다 */}
        <div className="fixed inset-x-0 bottom-[76px] z-30 flex justify-center px-4 pb-1 pt-3" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0) 0%, rgba(11,12,20,0.94) 42%)" }}>
          <button className="btn-pixel btn-primary px-6 py-3 text-[13px] shadow-[0_0_18px_rgba(168,85,247,0.45)]" onClick={onLeave}>
            상점 나가기 →
          </button>
        </div>
      </div>
    </div>
  );
}
