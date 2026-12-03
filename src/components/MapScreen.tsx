"use client";

import { FLOORS, floorInfo } from "@/game/run";
import { CHARACTERS } from "@/game/characters";
import { RELICS } from "@/game/relics";
import type { RunState } from "@/game/types";
import { Meter } from "./ui";

export type FloorMode = "battle" | "event";

export default function MapScreen({
  run,
  onEnter,
  onDeck,
  onMute,
  muted,
}: {
  run: RunState;
  onEnter: (floor: number, mode: FloorMode) => void;
  onDeck: () => void;
  onMute: () => void;
  muted: boolean;
}) {
  const char = CHARACTERS.find((c) => c.id === run.char)!;

  return (
    <div className="relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center opacity-30" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.9), rgba(11,12,20,0.6) 40%, rgba(11,12,20,0.95))" }} />

      <div className="relative z-10 mx-auto max-w-4xl px-4 py-5">
        {/* 상단 상태 */}
        <div className="pixel-frame mb-4 p-3">
          <div className="flex flex-wrap items-center gap-3">
            <img src={char.sprite} alt={char.name} className="pixel h-12 w-auto" />
            <div className="min-w-[150px] flex-1">
              <div className="mb-1 flex items-center justify-between text-[11px]">
                <span className="font-bold" style={{ color: char.accent }}>
                  {char.name}
                </span>
                <span className="text-white/50">층 {run.floor} / 5</span>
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
              <button className="btn-pixel btn-ghost px-2 py-1 text-[11px]" onClick={onMute}>
                {muted ? "🔇" : "🔊"}
              </button>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {run.relics.map((r) => (
              <span key={r} className="text-[10px] text-amber-200/80" style={{ boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.35)", padding: "1px 6px" }} title={RELICS[r]?.desc}>
                ★ {RELICS[r]?.name ?? r}
              </span>
            ))}
          </div>
        </div>

        {/* 맵 */}
        <div className="relative">
          <div className="absolute left-[26px] top-4 bottom-4 w-[3px]" style={{ background: "linear-gradient(180deg, #a855f7 0%, #ff3ea5 60%, #e0354f 100%)", opacity: 0.5 }} />
          <div className="flex flex-col gap-3">
            {FLOORS.map((f) => {
              const done = run.floor > f.floor;
              const current = run.floor === f.floor;
              const isChoice = f.floor === 2 && current;
              return (
                <div key={f.floor} className="relative flex items-stretch gap-3 pl-0">
                  <div
                    className={`relative z-10 flex h-[54px] w-[54px] shrink-0 items-center justify-center text-[12px] font-bold ${current ? "anim-pulse" : ""}`}
                    style={{
                      background: done ? "#2b1a3d" : current ? "#3b1d63" : "#12131f",
                      boxShadow: `inset 0 0 0 2px ${current ? "#c084fc" : done ? "#6b21a8" : "#2c2d45"}`,
                      color: done ? "#c084fc" : current ? "#fff" : "#6b6f8c",
                    }}
                  >
                    {done ? "✓" : f.floor}
                  </div>

                  <div
                    className={`pixel-frame flex flex-1 flex-wrap items-center gap-3 p-3 ${current ? "" : "opacity-70"}`}
                    style={current ? { boxShadow: "inset 0 0 0 2px rgba(192,132,252,0.6), 0 0 20px rgba(168,85,247,0.2)" } : undefined}
                  >
                    <img src={f.sprite} alt="" className="pixel h-[56px] w-auto object-contain" style={{ filter: done ? "grayscale(1) brightness(0.6)" : undefined }} />
                    <div className="min-w-[160px] flex-1">
                      <div className="text-[13px] font-bold text-white">{f.title}</div>
                      <div className="text-[11px] text-white/55">{f.subtitle}</div>
                      <div className="mt-1 flex gap-1">
                        <span className="text-[9px] uppercase tracking-wider text-white/35">
                          {f.kind === "battle" ? "BATTLE" : f.kind === "elite" ? "ELITE" : f.kind === "boss" ? "BOSS" : f.kind === "shop" ? "SHOP" : "EVENT"}
                        </span>
                      </div>
                    </div>

                    {current ? (
                      isChoice ? (
                        <div className="flex gap-2">
                          <button className="btn-pixel btn-primary text-[12px]" onClick={() => onEnter(f.floor, "battle")}>
                            전투 돌파
                          </button>
                          <button className="btn-pixel text-[12px]" onClick={() => onEnter(f.floor, "event")}>
                            이벤트 (오사·단심이)
                          </button>
                        </div>
                      ) : (
                        <button className="btn-pixel btn-primary text-[12px]" onClick={() => onEnter(f.floor, "battle")}>
                          {f.kind === "shop" ? "상점 입장" : f.kind === "boss" ? "최종 결전" : "입장"}
                        </button>
                      )
                    ) : (
                      <span className="text-[10px] text-white/30">{done ? "완료" : "잠김"}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 text-center text-[10px] text-white/30">
          {floorInfo(run.floor).kind === "boss" ? "규칙이 매 턴 바뀐다. 상단 배너를 확인할 것." : "5층 미니 런 — 카드와 유물을 모아 보스를 쓰러뜨려라."}
        </div>
      </div>
    </div>
  );
}
