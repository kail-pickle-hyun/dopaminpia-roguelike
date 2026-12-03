"use client";

import type { ActId, EventKindId, RunState } from "@/game/types";

export type EventAction = "maxhp" | "upgrade" | "remove" | "gold" | "heal" | "potion" | "buyRelic" | "none";
export type EventKind = EventKindId;

interface EventOption {
  action: EventAction;
  label: string;
  desc: string;
  cost?: number;
}

const EVENTS: Record<EventKind, { name: string; title: string; sprite: string; color: string; quote: string; options: EventOption[] }> = {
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
  auction: {
    name: "경매인",
    title: "알고리즘 경매장",
    sprite: "/sprites/march_rabbit.png",
    color: "#c8ff3d",
    quote: "\"유물 하나, 경쟁 없이 낙찰. 대신 골드는 확실히 받습니다.\"",
    options: [
      { action: "buyRelic", label: "유물을 낙찰받는다", desc: "무작위 유물 1개 획득", cost: 45 },
      { action: "potion", label: "포션을 챙긴다", desc: "무작위 포션 1개 획득" },
      { action: "gold", label: "입찰을 포기하고 수수료를 받는다", desc: "골드 +20" },
    ],
  },
  tribunal: {
    name: "심판관",
    title: "규칙 재판정",
    sprite: "/sprites/mystery_boss.png",
    color: "#ff6b81",
    quote: "\"규칙을 어겼는가? 아니라면, 증명해 보아라.\"",
    options: [
      { action: "maxhp", label: "증언한다", desc: "최대 체력 +10, 체력 10 회복" },
      { action: "upgrade", label: "조항을 다시 쓴다", desc: "카드 1장을 강화(+)한다" },
      { action: "buyRelic", label: "벌금을 낸다", desc: "무작위 유물 1개 획득", cost: 25 },
    ],
  },
};

export default function EventScreen({
  kind,
  run,
  act,
  onOption,
  onMute,
  muted,
}: {
  kind: EventKind;
  run: RunState;
  act: ActId;
  onOption: (action: EventAction) => void;
  onMute: () => void;
  muted: boolean;
}) {
  const ev = EVENTS[kind];
  return (
    <div className="anim-screen-in relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.94), rgba(11,12,20,0.84))" }} />
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-3xl flex-col justify-center px-4 pb-[92px] pt-8">
        <div className="mb-2 flex items-center justify-between">
          <div className="text-[10px] tracking-[0.3em]" style={{ color: ev.color }}>
            EVENT · {act}막
          </div>
          <button className="btn-pixel btn-ghost px-2 py-1 text-[11px]" onClick={onMute}>
            {muted ? "🔇" : "🔊"}
          </button>
        </div>

        <div className="pixel-frame mb-4 flex flex-col items-center gap-3 p-4 sm:flex-row sm:items-end">
          <img src={ev.sprite} alt={ev.name} className="pixel h-[132px] w-auto object-contain" style={{ filter: `drop-shadow(0 0 14px ${ev.color}66)` }} />
          <div className="flex-1">
            <h2 className="mb-1 text-[19px] font-bold text-white">{ev.title}</h2>
            <p className="text-[12.5px] italic leading-relaxed text-white/70">{ev.quote}</p>
            <div className="mt-2 flex gap-2 text-[10px]">
              <span className="text-white/45">
                HP {run.hp}/{run.maxHp}
              </span>
              <span style={{ color: "#f0b429" }}>◈ {run.gold} G</span>
              <span className="text-white/45">덱 {run.deck.length}장</span>
              <span className="text-white/45">
                포션 {run.potions.length}/{run.potionSlots}
              </span>
            </div>
          </div>
        </div>

        <div className="grid gap-2">
          {ev.options.map((opt) => {
            const poor = opt.cost !== undefined && run.gold < opt.cost;
            return (
              <button
                key={opt.action}
                className="btn-pixel flex-col items-start gap-[2px] px-3 py-2.5 text-left sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3"
                style={{ boxShadow: `inset 0 0 0 2px ${ev.color}55` }}
                disabled={poor}
                onClick={() => onOption(opt.action)}
              >
                <span className="text-[12.5px] font-bold text-white sm:text-[13px]">
                  {opt.label}
                  {opt.cost ? <span style={{ color: "#f0b429" }}> · {opt.cost}G</span> : null}
                </span>
                <span className="text-[11px] leading-relaxed text-white/55 sm:text-[11.5px]">{poor ? "골드가 부족하다" : opt.desc}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
