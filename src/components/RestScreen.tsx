"use client";

import { POTIONS } from "@/game/potions";
import type { RunState } from "@/game/types";

export default function RestScreen({
  run,
  healAmount,
  onHeal,
  onSmith,
  onSkip,
}: {
  run: RunState;
  healAmount: number;
  onHeal: () => void;
  onSmith: () => void;
  onSkip: () => void;
}) {
  return (
    <div className="anim-screen-in relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-25" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.94), rgba(30,16,8,0.88))" }} />
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-2xl flex-col justify-center px-4 pb-[92px] pt-8">
        <div className="mb-2 text-[10px] uppercase tracking-[0.3em]" style={{ color: "#7dd3fc" }}>
          REST SITE · {run.act}막 {run.floorInAct}층
        </div>

        <div className="pixel-frame mb-4 flex flex-col items-center gap-3 p-4 sm:flex-row">
          <div className="flex h-[120px] w-[120px] shrink-0 items-center justify-center">
            <img src="/sprites/rest_campfire.png" alt="모닥불" className="pixel anim-pulse h-[118px] w-auto object-contain" style={{ filter: "drop-shadow(0 0 16px rgba(255,140,40,0.45))" }} />
          </div>
          <div className="min-w-0 flex-1 text-center sm:text-left">
            <h2 className="mb-1 text-[19px] font-bold text-white">모닥불</h2>
            <p className="text-[12px] leading-relaxed text-white/65">
              불꽃이 규칙의 흔적을 태운다. 휴식으로 몸을 회복하거나, 단조로 카드 한 장을 강화하자.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2 text-[10px] sm:justify-start">
              <span className="text-white/45">
                HP {run.hp}/{run.maxHp}
              </span>
              <span style={{ color: "#f0b429" }}>◈ {run.gold} G</span>
              <span className="text-white/45">덱 {run.deck.length}장</span>
              {run.potions.length > 0 ? (
                <span className="text-white/45">
                  포션 {run.potions.map((p) => POTIONS[p]?.icon ?? "?").join(" ")}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <button
            className="btn-pixel flex-col items-start gap-[2px] px-3 py-3 text-left"
            style={{ boxShadow: "inset 0 0 0 2px rgba(134,239,172,0.55)" }}
            onClick={onHeal}
            disabled={run.hp >= run.maxHp}
          >
            <span className="text-[13px] font-bold text-white">휴식 · 최대 HP 30% 회복</span>
            <span className="text-[11px] text-white/55">체력 +{healAmount} (현재 {run.hp}/{run.maxHp})</span>
          </button>
          <button
            className="btn-pixel flex-col items-start gap-[2px] px-3 py-3 text-left"
            style={{ boxShadow: "inset 0 0 0 2px rgba(240,180,41,0.55)" }}
            onClick={onSmith}
          >
            <span className="text-[13px] font-bold text-white">단조 · 카드 1장 강화(+)</span>
            <span className="text-[11px] text-white/55">덱의 카드 1장을 영구 강화</span>
          </button>
        </div>

        <div className="mt-3 text-center">
          <button className="btn-pixel btn-ghost px-4 py-2 text-[11px]" onClick={onSkip}>
            그냥 지나간다 →
          </button>
        </div>
      </div>
    </div>
  );
}
