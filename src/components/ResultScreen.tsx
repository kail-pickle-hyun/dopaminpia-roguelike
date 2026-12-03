"use client";

import { CHARACTERS } from "@/game/characters";
import type { RunState } from "@/game/types";

export default function ResultScreen({
  run,
  victory,
  onRestart,
  onTitle,
}: {
  run: RunState;
  victory: boolean;
  onRestart: () => void;
  onTitle: () => void;
}) {
  const char = CHARACTERS.find((c) => c.id === run.char)!;
  const score = run.battlesWon * 150 + run.gold + run.floor * 60 + (victory ? 1500 : 0);
  return (
    <div className="anim-screen-in relative min-h-[100svh] w-full">
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)", filter: victory ? "brightness(0.55)" : "brightness(0.3) grayscale(0.6)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.9), rgba(11,12,20,0.75))" }} />
      <div className="relative z-10 mx-auto flex min-h-[100svh] max-w-2xl flex-col items-center justify-center px-4 text-center">
        <div className="mb-2 text-[10px] tracking-[0.4em]" style={{ color: victory ? "#c8ff3d" : "#ff6b81" }}>
          {victory ? "RULE BROKEN" : "RUN ENDED"}
        </div>
        <h1 className="font-arcade title-glow mb-3 text-[26px] text-white sm:text-[38px]">{victory ? "승리" : "패배"}</h1>
        <img src={char.sprite} alt={char.name} className="pixel mb-3 h-[160px] w-auto object-contain" style={{ filter: victory ? undefined : "grayscale(0.7)" }} />
        <p className="mb-5 max-w-md text-[12px] leading-relaxed text-white/65">
          {victory
            ? "Mystery의 규칙을 부수고 도파민피아의 왕좌를 차지했다. 3막 전 구간 클리어 — 다음 런에서는 더 과감한 덱을 노려보자."
            : "도파민에 잠식되었다. 덱 구성과 규칙 대응을 바꿔 다시 도전해 보자."}
        </p>

        <div className="pixel-frame mb-5 grid w-full max-w-sm grid-cols-2 gap-2 p-4 text-left text-[12px]">
          <div className="text-white/50">캐릭터</div>
          <div className="text-right text-white/85">{char.name}</div>
          <div className="text-white/50">도달 지점</div>
          <div className="text-right text-white/85">
            {run.act}막 {Math.min(6, run.floorInAct)}층 ({run.floor}/18)
          </div>
          <div className="text-white/50">승리한 전투</div>
          <div className="text-right text-white/85">{run.battlesWon}</div>
          <div className="text-white/50">보유 골드</div>
          <div className="text-right text-white/85">{run.gold} G</div>
          <div className="text-white/50">덱</div>
          <div className="text-right text-white/85">{run.deck.length}장</div>
          <div className="text-amber-300">SCORE</div>
          <div className="text-right font-arcade text-[11px] text-amber-300">{score}</div>
        </div>

        <div className="flex gap-2">
          <button className="btn-pixel btn-primary px-5 py-3 text-[13px]" onClick={onRestart}>
            다시 도전
          </button>
          <button className="btn-pixel btn-ghost px-5 py-3 text-[13px]" onClick={onTitle}>
            타이틀로
          </button>
        </div>
      </div>
    </div>
  );
}
