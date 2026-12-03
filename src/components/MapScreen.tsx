"use client";

import { actMapOf, NODE_COLOR, NODE_LABEL } from "@/game/map";
import { CHARACTERS } from "@/game/characters";
import { RELICS } from "@/game/relics";
import { POTIONS } from "@/game/potions";
import type { ActId, MapNode, RunState } from "@/game/types";
import { Meter } from "./ui";
import { useState } from "react";

const ACT_TABS: ActId[] = [1, 2, 3];

export default function MapScreen({
  run,
  onEnter,
  onDeck,
  onCodex,
  onMute,
  muted,
}: {
  run: RunState;
  onEnter: (node: MapNode) => void;
  onDeck: () => void;
  onCodex: () => void;
  onMute: () => void;
  muted: boolean;
}) {
  const char = CHARACTERS.find((c) => c.id === run.char)!;
  const act = actMapOf(run.map, run.act);
  const options = run.floorInAct >= 6 ? [act.boss] : act.floors[Math.min(run.floorInAct, 5) - 1];
  const [showRelics, setShowRelics] = useState(true);

  return (
    <div className="anim-screen-in relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.9), rgba(11,12,20,0.6) 40%, rgba(11,12,20,0.95))" }} />

      <div className="relative z-10 mx-auto max-w-4xl px-3 pb-[84px] pt-4 sm:px-4">
        {/* 상태 */}
        <div className="pixel-frame mb-2 p-3">
          <div className="flex flex-wrap items-center gap-3">
            <img src={char.sprite} alt={char.name} className="pixel h-12 w-auto" />
            <div className="min-w-[140px] flex-1">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-bold" style={{ color: char.accent }}>
                  {char.name}
                </span>
                <span className="text-white/50">
                  {run.act}막 · {run.floorInAct}/6층
                </span>
              </div>
              <Meter value={run.hp} max={run.maxHp} color="#e0354f" label="HP" height={12} />
            </div>
            <div className="flex items-center gap-2 text-[12px]">
              <span className="px-2 py-1" style={{ background: "rgba(240,180,41,0.12)", boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.5)", color: "#f0b429" }}>
                ◈ {run.gold} G
              </span>
              <button className="btn-pixel btn-ghost px-2 py-1 text-[11px]" onClick={onDeck}>
                덱 {run.deck.length}
              </button>
              <button className="btn-pixel btn-ghost px-2 py-1 text-[11px]" onClick={onCodex}>
                도감
              </button>
              <button className="btn-pixel btn-ghost px-2 py-1 text-[11px]" onClick={onMute} aria-label="소리 전환">
                {muted ? "🔇" : "🔊"}
              </button>
            </div>
          </div>

          {/* 유물 · 포션 */}
          <div className="mt-2 flex items-center gap-2">
            <button className="shrink-0 text-[10px] text-amber-200/80" onClick={() => setShowRelics((v) => !v)}>
              ★ 유물 {run.relics.length} {showRelics ? "▴" : "▾"}
            </button>
            <div className="flex min-w-0 flex-1 gap-1 overflow-x-auto pb-[2px]">
              {run.potions.map((id, i) => (
                <span key={`${id}-${i}`} className="shrink-0 text-[13px]" title={`${POTIONS[id]?.name}: ${POTIONS[id]?.desc}`}>
                  {POTIONS[id]?.icon}
                </span>
              ))}
              {run.potions.length === 0 ? <span className="text-[10px] text-white/25">포션 없음</span> : null}
            </div>
          </div>
          {showRelics ? (
            <div className="mt-1 flex flex-wrap gap-1">
              {run.relics.map((r, i) => (
                <span
                  key={`${r}-${i}`}
                  className="text-[10px] text-amber-200/80"
                  style={{ boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.35)", padding: "1px 6px" }}
                  title={RELICS[r]?.desc}
                >
                  ★ {RELICS[r]?.name ?? r}
                </span>
              ))}
            </div>
          ) : null}
        </div>

        {/* 막 탭 */}
        <div className="mb-2 grid grid-cols-3 gap-1.5">
          {ACT_TABS.map((n) => {
            const meta = actMapOf(run.map, n);
            const state = n < run.act ? "done" : n === run.act ? "now" : "locked";
            return (
              <div
                key={n}
                className="px-1 py-1.5 text-center"
                style={{
                  background: state === "now" ? "rgba(168,85,247,0.18)" : "rgba(18,19,31,0.8)",
                  boxShadow: `inset 0 0 0 2px ${state === "now" ? meta.accent : state === "done" ? "rgba(134,239,172,0.45)" : "#2c2d45"}`,
                }}
                title={meta.tagline}
              >
                <div className="text-[10px] font-bold" style={{ color: state === "now" ? meta.accent : state === "done" ? "#86efac" : "#6b6f8c" }}>
                  {state === "done" ? "✓ " : ""}
                  {n}막
                </div>
                <div className="truncate text-[9px] text-white/40">{meta.name.split("· ")[1] ?? meta.name}</div>
              </div>
            );
          })}
        </div>

        {/* 현재 막 */}
        <div className="pixel-frame mb-2 p-3" style={{ boxShadow: `inset 0 0 0 2px ${act.accent}66` }}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[9px] uppercase tracking-[0.25em]" style={{ color: act.accent }}>
                ACT {run.act}
              </div>
              <div className="truncate text-[15px] font-bold text-white">{act.name}</div>
              <div className="truncate text-[10px] text-white/45">{act.tagline}</div>
            </div>
            <div className="shrink-0 text-right">
              <div className="text-[9px] text-white/35">막 보스</div>
              <div className="text-[11px] font-bold" style={{ color: "#ff6b81" }}>
                {act.boss.title.split(" · ")[0]}
              </div>
            </div>
          </div>
        </div>

        {/* 이전 층 요약 */}
        <div className="mb-2 space-y-1">
          {Array.from({ length: Math.min(5, run.floorInAct - 1) }, (_, i) => i + 1).map((f) => (
            <div key={f} className="flex items-center gap-2 px-1 text-[10px] text-white/35">
              <span style={{ color: "#86efac" }}>✓</span>
              <span>{f}층 통과</span>
            </div>
          ))}
        </div>

        {/* 선택지 */}
        <div className="mb-1 flex items-center justify-between px-1">
          <div className="text-[10px] uppercase tracking-[0.2em] text-white/45">
            {run.floorInAct >= 6 ? "BOSS FLOOR" : `FLOOR ${run.floorInAct} · 경로 선택`}
          </div>
          <div className="text-[10px] text-white/30">{options.length}개 분기</div>
        </div>

        <div className={`grid gap-2 ${options.length >= 3 ? "grid-cols-1 sm:grid-cols-3" : "grid-cols-1 sm:grid-cols-2"}`}>
          {options.map((node, i) => {
            const color = NODE_COLOR[node.kind];
            const isBoss = node.kind === "boss";
            return (
              <button
                key={`${node.kind}-${node.title}-${i}`}
                className="pixel-frame relative flex items-stretch gap-2 p-2.5 text-left transition-transform active:translate-y-[1px]"
                style={{ boxShadow: `inset 0 0 0 2px ${color}88, ${isBoss ? "0 0 22px rgba(224,53,79,0.35)" : ""}` }}
                onClick={() => onEnter(node)}
              >
                <div className="flex w-[54px] shrink-0 items-center justify-center">
                  <img src={node.sprite} alt="" className="pixel h-[62px] w-auto object-contain" style={{ filter: `drop-shadow(0 0 8px ${color}66)` }} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[9px] font-bold tracking-[0.16em]" style={{ color }}>
                    {NODE_LABEL[node.kind]}
                  </div>
                  <div className="truncate text-[13px] font-bold text-white">{node.title}</div>
                  <div className="line-clamp-2 text-[11px] leading-relaxed text-white/55">{node.subtitle}</div>
                  <div className="mt-1.5 inline-block px-2 py-[2px] text-[10px] font-bold" style={{ background: `${color}1f`, boxShadow: `inset 0 0 0 1px ${color}77`, color }}>
                    {isBoss ? "최종 결전" : node.kind === "shop" ? "입장" : node.kind === "rest" ? "불 피우기" : node.kind === "event" ? "방문" : "돌입"}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 text-center text-[10px] leading-relaxed text-white/30">
          {run.act === 3 ? "규칙이 매 턴 바뀐다. 상단 배너를 확인할 것." : "층마다 2~3갈래. 전투·상점·휴식·이벤트를 골라 3막 최종 보스까지."}
        </div>
      </div>
    </div>
  );
}
