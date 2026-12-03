"use client";

import CardView from "./CardView";
import type { CardChoice } from "@/game/run";
import { makeInst } from "@/game/engine";
import { POTIONS } from "@/game/potions";

export default function RewardScreen({
  gold,
  choices,
  potion,
  potionFull,
  onPick,
  onSkip,
  onTakePotion,
}: {
  gold: number;
  choices: CardChoice[];
  potion?: string | null;
  potionFull?: boolean;
  onPick: (choice: CardChoice) => void;
  onSkip: () => void;
  onTakePotion: () => void;
}) {
  const potionDef = potion ? POTIONS[potion] : undefined;

  return (
    <div className="anim-screen-in relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.92), rgba(11,12,20,0.75))" }} />
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-4xl flex-col items-center justify-center px-4 pb-[88px] pt-8">
        <div className="mb-1 text-[10px] tracking-[0.35em] text-amber-300/80">VICTORY</div>
        <h2 className="mb-2 text-[26px] font-bold text-white">승리!</h2>
        <div className="mb-4 px-3 py-1 font-arcade text-[11px]" style={{ background: "rgba(240,180,41,0.12)", boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.5)", color: "#f0b429" }}>
          + {gold} G
        </div>

        {potionDef ? (
          <div className="mb-4 flex w-full max-w-md items-center gap-2 px-3 py-2" style={{ background: `${potionDef.color}14`, boxShadow: `inset 0 0 0 1px ${potionDef.color}66` }}>
            <span className="text-[20px] leading-none">{potionDef.icon}</span>
            <div className="min-w-0 flex-1">
              <div className="text-[12.5px] font-bold" style={{ color: potionDef.color }}>
                {potionDef.name}
              </div>
              <div className="text-[10.5px] leading-relaxed text-white/60">{potionDef.desc}</div>
            </div>
            <button className="btn-pixel btn-ghost shrink-0 px-2 py-1 text-[10px]" disabled={potionFull} onClick={onTakePotion}>
              {potionFull ? "슬롯 가득" : "챙기기"}
            </button>
          </div>
        ) : null}

        <div className="mb-3 text-[12.5px] text-white/65">카드 1장을 선택하라</div>
        <div className="mb-5 flex flex-wrap justify-center gap-3">
          {choices.map((c, i) => (
            <div key={`${c.def.id}-${i}`} className="transition-transform hover:-translate-y-2">
              <CardView card={makeInst(c.def.id, c.upgraded, `reward-${i}`)} onClick={() => onPick(c)} />
            </div>
          ))}
        </div>

        <button className="btn-pixel btn-ghost text-[12px]" onClick={onSkip}>
          건너뛰기 →
        </button>
      </div>
    </div>
  );
}
