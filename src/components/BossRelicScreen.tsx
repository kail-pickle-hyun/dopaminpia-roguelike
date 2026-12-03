"use client";

import { RELICS, RELIC_ICON } from "@/game/relics";
import type { ActId } from "@/game/types";

export default function BossRelicScreen({
  act,
  relics,
  healAmount,
  onPick,
}: {
  act: ActId;
  relics: string[];
  healAmount: number;
  onPick: (id: string) => void;
}) {
  return (
    <div className="anim-screen-in relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.94), rgba(20,8,24,0.85))" }} />
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-3xl flex-col items-center justify-center px-4 pb-[88px] pt-8">
        <div className="mb-1 text-[10px] tracking-[0.35em]" style={{ color: "#ff6b81" }}>
          ACT {act} CLEAR
        </div>
        <h2 className="mb-1 text-[24px] font-bold text-white">보스 격파!</h2>
        <p className="mb-4 text-center text-[11px] leading-relaxed text-white/55">
          {act === 1 ? "솔로몬의 실타래가 풀렸다." : "야망 Mk.II의 판결이 뒤집혔다."} 보스 유물 1개를 선택하고
          <br />
          체력 {healAmount} 회복 후 다음 막으로 향한다.
        </p>

        <div className="mb-2 text-[11px] tracking-[0.2em] text-amber-300/80">BOSS RELIC · 1개 선택</div>
        <div className="grid w-full gap-2 sm:grid-cols-3">
          {relics.map((id) => {
            const rel = RELICS[id];
            if (!rel) return null;
            return (
              <button
                key={id}
                className="pixel-frame flex flex-col items-center gap-2 p-3 text-center transition-transform hover:-translate-y-1"
                style={{ boxShadow: "inset 0 0 0 2px rgba(240,180,41,0.6), 0 0 18px rgba(240,180,41,0.18)" }}
                onClick={() => onPick(id)}
              >
                <div className="text-[26px] leading-none">{RELIC_ICON[id] ?? "★"}</div>
                <div className="text-[13px] font-bold" style={{ color: "#f0b429" }}>
                  {rel.name}
                </div>
                <div className="text-[11px] leading-relaxed text-white/70">{rel.desc}</div>
                <div className="text-[10px] italic leading-snug text-white/35">{rel.flavor}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
