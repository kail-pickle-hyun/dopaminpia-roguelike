"use client";

import type { RunState } from "@/game/types";

export type EventKind = "osha" | "dansimi";
export type EventAction = "maxhp" | "upgrade" | "remove" | "gold" | "heal";

const EVENTS: Record<
  EventKind,
  { name: string; title: string; sprite: string; color: string; quote: string; options: { action: EventAction; label: string; desc: string }[] }
> = {
  osha: {
    name: "오사",
    title: "오사 · 중계 부스",
    sprite: "/sprites/osha.png",
    color: "#7dd3fc",
    quote: "\"자, 오늘의 도파민 지수를 중계하겠습니다. 시청자 여러분, 버프 한 번 받아가세요!\"",
    options: [
      { action: "maxhp", label: "중계 버프를 받는다", desc: "최대 체력 +8, 체력 8 회복" },
      { action: "upgrade", label: "카드 1장을 강화한다", desc: "카드 1장을 강화(+)한다" },
      { action: "gold", label: "후원금을 받는다", desc: "골드 +25" },
    ],
  },
  dansimi: {
    name: "단심이",
    title: "단심이 · 편집실",
    sprite: "/sprites/dansimi.png",
    color: "#f0b429",
    quote: "\"컷. 이 카드, 분량이 안 맞아. 지울까? 아니면 다시 찍을까?\"",
    options: [
      { action: "remove", label: "카드 1장을 삭제한다", desc: "덱에서 카드 1장을 영구 삭제" },
      { action: "upgrade", label: "카드 1장을 강화한다", desc: "카드 1장을 강화(+)한다" },
      { action: "heal", label: "체력 12 회복", desc: "체력을 12 회복한다" },
    ],
  },
};

export default function EventScreen({
  kind,
  run,
  onOption,
  onMute,
  muted,
}: {
  kind: EventKind;
  run: RunState;
  onOption: (action: EventAction) => void;
  onMute: () => void;
  muted: boolean;
}) {
  const ev = EVENTS[kind];
  return (
    <div className="relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.94), rgba(11,12,20,0.82))" }} />
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-3xl flex-col justify-center px-4 py-8">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-[10px] tracking-[0.3em]" style={{ color: ev.color }}>
            EVENT · 2F
          </div>
          <button className="btn-pixel btn-ghost px-2 py-1 text-[11px]" onClick={onMute}>
            {muted ? "🔇" : "🔊"}
          </button>
        </div>

        <div className="pixel-frame mb-4 flex flex-col items-center gap-3 p-4 sm:flex-row sm:items-end">
          <img src={ev.sprite} alt={ev.name} className="pixel h-[150px] w-auto object-contain" style={{ filter: `drop-shadow(0 0 14px ${ev.color}66)` }} />
          <div className="flex-1">
            <h2 className="mb-1 text-[20px] font-bold text-white">{ev.title}</h2>
            <p className="text-[12px] italic leading-relaxed text-white/60">{ev.quote}</p>
            <div className="mt-2 flex gap-2 text-[10px]">
              <span className="text-white/45">HP {run.hp}/{run.maxHp}</span>
              <span style={{ color: "#f0b429" }}>◈ {run.gold} G</span>
              <span className="text-white/45">덱 {run.deck.length}장</span>
            </div>
          </div>
        </div>

        <div className="grid gap-2">
          {ev.options.map((opt) => (
            <button
              key={opt.action}
              className="btn-pixel flex-col items-start gap-[2px] px-3 py-2.5 text-left sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3"
              style={{ boxShadow: `inset 0 0 0 2px ${ev.color}55` }}
              onClick={() => onOption(opt.action)}
            >
              <span className="text-[12.5px] font-bold text-white sm:text-[13px]">{opt.label}</span>
              <span className="text-[10.5px] text-white/50 sm:text-[11px]">{opt.desc}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
