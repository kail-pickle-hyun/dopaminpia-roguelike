"use client";

import { CHARACTERS } from "@/game/characters";
import { RELICS } from "@/game/relics";
import { POTIONS } from "@/game/potions";
import { CARDS } from "@/game/cards";

export default function TitleScreen({ onStart, onCodex }: { onStart: () => void; onCodex: () => void }) {
  return (
    <div className="relative min-h-[100svh] w-full overflow-hidden scanlines">
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url(/sprites/battle_bg.jpg)", filter: "brightness(0.55) saturate(1.1)" }}
      />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.85) 0%, rgba(11,12,20,0.35) 45%, rgba(11,12,20,0.95) 100%)" }} />
      <div className="anim-screen-in relative z-10 mx-auto flex min-h-[100svh] max-w-5xl flex-col items-center justify-center px-5 pb-[76px] pt-10 text-center">
        <div className="mb-2 text-[11px] tracking-[0.4em] text-neon/80">DOPAMINPIA</div>
        <h1 className="font-arcade title-glow mb-1 text-[34px] leading-[1.25] text-white sm:text-[52px]">도파민피아</h1>
        <div className="font-arcade mb-5 text-[13px] tracking-[0.32em] text-magenta sm:text-[18px]">RULEBREAKER</div>
        <p className="mb-8 max-w-xl text-[13.5px] leading-relaxed text-white/75">
          도트 덱빌딩 로그라이크 · 3막 18층 풀 런
          <br />
          4인의 특수 기믹, 유물 {Object.keys(RELICS).length}종·포션 {Object.keys(POTIONS).length}종·카드 {Object.keys(CARDS).length}종,
          <br className="sm:hidden" />
          그리고 규칙을 비트는 최종 보스 <b className="text-white">Mystery</b>.
        </p>

        <div className="mb-8 flex items-end justify-center gap-2 sm:gap-6">
          {CHARACTERS.map((c, i) => (
            <div key={c.id} className="anim-bob" style={{ animationDelay: `${i * 0.25}s` }}>
              <img
                src={c.sprite}
                alt={c.name}
                className="pixel h-[92px] w-auto object-contain drop-shadow-[0_0_12px_rgba(168,85,247,0.35)] sm:h-[150px]"
                style={{ filter: `drop-shadow(0 0 10px ${c.accent}55)` }}
              />
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center gap-2 sm:flex-row">
          <button className="btn-pixel btn-primary anim-pulse px-8 py-4 text-[15px]" onClick={onStart}>
            ▶ 게임 시작
          </button>
          <button className="btn-pixel btn-ghost px-5 py-3 text-[12.5px]" onClick={onCodex}>
            📖 도파민피아 도감
          </button>
        </div>
        <div className="mt-6 text-[10.5px] leading-relaxed text-white/40">
          1막 폐허 → 2막 네온 도심 → 3막 왕좌 · 키보드 없이 마우스/터치로 플레이
          <br />
          팬메이드 자캐 시트 기반 비공식 프로토타입
        </div>
      </div>
    </div>
  );
}
