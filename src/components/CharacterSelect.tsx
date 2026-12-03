"use client";

import { CHARACTERS } from "@/game/characters";
import { CARDS } from "@/game/cards";
import type { CharId } from "@/game/types";

function hasBatchim(word: string): boolean {
  const code = word.charCodeAt(word.length - 1);
  if (code < 0xac00 || code > 0xd7a3) return false;
  return (code - 0xac00) % 28 !== 0;
}

export default function CharacterSelect({ onPick, onBack }: { onPick: (id: CharId) => void; onBack: () => void }) {
  return (
    <div className="anim-screen-in relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-25" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="relative z-10 mx-auto max-w-6xl px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="text-[10px] tracking-[0.35em] text-neon/70">SELECT YOUR RULEBREAKER</div>
            <h2 className="text-[22px] font-bold text-white">캐릭터 선택</h2>
          </div>
          <button className="btn-pixel btn-ghost text-[12px]" onClick={onBack}>
            ← 타이틀
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {CHARACTERS.map((c) => {
            const preview = c.cards.map((id, i) => ({ id, uid: `${id}-p${i}` }));
            return (
              <div
                key={c.id}
                className="pixel-frame flex flex-col p-3"
                style={{ boxShadow: `inset 0 0 0 2px ${c.accent}44, inset 0 -4px 0 rgba(0,0,0,0.4)` }}
              >
                <div className="relative mb-2 flex h-[132px] items-end justify-center overflow-hidden bg-[#0d0e18]">
                  <div className="absolute inset-0" style={{ background: `radial-gradient(circle at 50% 80%, ${c.accent}33 0%, transparent 65%)` }} />
                  <img src={c.sprite} alt={c.name} className="pixel relative h-[124px] w-auto object-contain" />
                </div>

                <div className="mb-1 flex items-baseline justify-between">
                  <h3 className="text-[17px] font-bold text-white">{c.name}</h3>
                  <span className="text-[10px] text-white/45">HP {c.hp}</span>
                </div>
                <div className="mb-2 text-[11px] leading-snug" style={{ color: c.accent }}>
                  {c.title}
                </div>

                <div className="mb-2 flex flex-wrap gap-1">
                  <span className="inline-block px-2 py-[2px] text-[10px]" style={{ background: `${c.accent}18`, boxShadow: `inset 0 0 0 1px ${c.accent}66` }}>
                    {c.resource}
                  </span>
                </div>

                <p className="mb-2 min-h-[54px] text-[12px] leading-relaxed text-white/75">{c.gimmick}</p>

                <div className="mb-2 p-2 text-[11px]" style={{ background: "rgba(255,255,255,0.03)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}>
                  <div className="mb-1 text-[10px] tracking-wide text-amber-300/90">시작 유물 · {c.relic}</div>
                  <div className="text-white/55">{c.relicDesc}</div>
                </div>

                <div className="mb-3 grid grid-cols-3 gap-1">
                  {preview.map((card) => {
                    const d = CARDS[card.id];
                    return (
                      <div key={card.uid} className="min-w-0 p-1" style={{ background: "rgba(255,255,255,0.04)", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.08)" }}>
                        <div className="flex items-center gap-1">
                          <span className="font-arcade text-[9px]" style={{ color: c.accent }}>
                            {d.cost}
                          </span>
                          <span className="truncate text-[9.5px] text-white/85">{d.name}</span>
                        </div>
                        <div className="truncate text-[8.5px] text-white/40">{d.text}</div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-auto">
                  <div className="mb-2 truncate text-[10px] italic text-white/35">{CARDS[c.cards[0]] ? c.quote : ""}</div>
                  <button
                    className="btn-pixel w-full text-[13px]"
                    style={{ background: `linear-gradient(180deg, ${c.accent}, ${c.accent}66)`, color: "#0b0c14", boxShadow: `inset 0 0 0 2px ${c.accent}, inset 0 -3px 0 rgba(0,0,0,0.35)` }}
                    onClick={() => onPick(c.id)}
                  >
                    {c.name}
                    {hasBatchim(c.name) ? "으로" : "로"} 시작
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
