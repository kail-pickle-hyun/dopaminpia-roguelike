"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CardView from "./CardView";
import { CARDS } from "@/game/cards";
import { CHARACTERS } from "@/game/characters";
import { effectiveCost } from "@/game/engine";
import type { CardDef, CardInstance, CombatState, Enemy } from "@/game/types";
import { Meter } from "./ui";

interface FloatText {
  id: number;
  text: string;
  color: string;
  where: "player" | "enemy";
  enemyKey?: string;
}

function needsTarget(def: CardDef): boolean {
  return def.effects.some((e) => (e.kind === "damage" || e.kind === "poison") && !e.all && (e.amount ?? 0) > 0);
}

const INTENT_ICON: Record<string, string> = {
  attack: "\u2694\uFE0F",
  attack_multi: "\u26A1\uFE0F",
  block: "\uD83D\uDEE1\uFE0F",
  buff: "\u2725",
  debuff: "\u2620\uFE0F",
  special: "\u2737",
};

function IntentBadge({ enemy }: { enemy: Enemy }) {
  const icon = INTENT_ICON[enemy.intent.kind] ?? "?";
  const danger = enemy.intent.kind === "attack" || enemy.intent.kind === "attack_multi";
  return (
    <div className="intent-bubble px-2 py-1 text-center" title={enemy.intent.label}>
      <div className="text-[13px] leading-none" style={{ color: danger ? "#ff6b81" : "#9ad1ff" }}>
        {icon} <span className="font-arcade text-[10px]">{enemy.intent.kind === "attack_multi" ? `${enemy.intent.value}×${enemy.intent.hits}` : enemy.intent.value}</span>
      </div>
      <div className="mt-[2px] max-w-[92px] truncate text-[9px] text-white/45">{enemy.intent.label}</div>
    </div>
  );
}

export default function BattleScreen({
  combat,
  charId,
  floorLabel,
  onPlay,
  onEndTurn,
  onOpenDeck,
  onMute,
  muted,
}: {
  combat: CombatState;
  charId: string;
  floorLabel: string;
  onPlay: (handIndex: number, target?: number) => void;
  onEndTurn: () => void;
  onOpenDeck: (cards: CardInstance[], title: string) => void;
  onMute: () => void;
  muted: boolean;
}) {
  const char = CHARACTERS.find((c) => c.id === charId)!;
  const [selected, setSelected] = useState<number | null>(null);
  const [floats, setFloats] = useState<FloatText[]>([]);
  const [hitEnemies, setHitEnemies] = useState<Record<string, number>>({});
  const [playerHit, setPlayerHit] = useState(0);
  const [playerLunge, setPlayerLunge] = useState(0);
  const [enemyLunge, setEnemyLunge] = useState<Record<string, number>>({});
  const [flash, setFlash] = useState(0);
  const [showLog, setShowLog] = useState(false);
  const seen = useRef<number>(0);

  const sprite = combat.titan > 0 && char.titanSprite ? char.titanSprite : char.sprite;

  // 새 fx → 부동 데미지 숫자 / 흔들림
  useEffect(() => {
    const fresh = combat.fx.filter((f) => f.id > seen.current);
    if (fresh.length === 0) return;
    seen.current = Math.max(...combat.fx.map((f) => f.id));
    const next: FloatText[] = [];
    const hits: Record<string, number> = {};
    const lunges: Record<string, number> = {};
    let ph = 0;
    let lungeMe = 0;
    let fl = 0;
    for (const f of fresh) {
      if (f.kind === "hit" && f.enemyKey && f.amount) {
        next.push({ id: f.id, text: `-${f.amount}`, color: "#ffd166", where: "enemy", enemyKey: f.enemyKey });
        hits[f.enemyKey] = Date.now();
      } else if (f.kind === "poison" && f.enemyKey && f.amount) {
        next.push({ id: f.id, text: `☠${f.amount}`, color: "#c8ff3d", where: "enemy", enemyKey: f.enemyKey });
        hits[f.enemyKey] = Date.now();
      } else if (f.kind === "block" && f.amount) {
        next.push({ id: f.id, text: `+${f.amount}`, color: "#7dd3fc", where: "player" });
      } else if (f.kind === "heal" && f.amount) {
        next.push({ id: f.id, text: `+${f.amount}`, color: "#86efac", where: "player" });
      } else if (f.kind === "enemy_hit" && f.amount) {
        next.push({ id: f.id, text: `-${f.amount}`, color: "#ff6b81", where: "player" });
        ph = Date.now();
        if (f.enemyKey) lunges[f.enemyKey] = Date.now();
      } else if (f.kind === "invest_ok" && f.amount) {
        next.push({ id: f.id, text: "성공!", color: "#f0b429", where: "player" });
      } else if (f.kind === "invest_fail") {
        next.push({ id: f.id, text: "실패…", color: "#8b8fa3", where: "player" });
      } else if (f.kind === "transform") {
        fl = Date.now();
      }
    }
    if (next.length) setFloats((prev) => [...prev.slice(-8), ...next]);
    if (Object.keys(hits).length) setHitEnemies((prev) => ({ ...prev, ...hits }));
    if (Object.keys(lunges).length) setEnemyLunge((prev) => ({ ...prev, ...lunges }));
    if (ph) setPlayerHit(ph);
    if (lungeMe) setPlayerLunge(lungeMe);
    if (fl) setFlash(fl);
    const t = setTimeout(() => setFloats((prev) => prev.filter((f) => !next.some((n) => n.id === f.id))), 950);
    return () => clearTimeout(t);
  }, [combat.fx]);

  const now = Date.now();
  const selectedDef = selected !== null ? CARDS[combat.hand[selected]?.id] : undefined;
  const targeting = selectedDef ? needsTarget(selectedDef) : false;

  const play = (index: number, target?: number) => {
    const inst = combat.hand[index];
    if (!inst) return;
    const def = CARDS[inst.id];
    if (!def) return;
    if (combat.player.energy < effectiveCost(combat, def)) return;
    if (def.type === "attack") setPlayerLunge(Date.now());
    onPlay(index, target);
    setSelected(null);
  };

  const clickCard = (index: number) => {
    const inst = combat.hand[index];
    const def = inst ? CARDS[inst.id] : undefined;
    if (!def) return;
    if (combat.player.energy < effectiveCost(combat, def)) {
      setSelected(null);
      return;
    }
    if (selected === index && !needsTarget(def)) {
      play(index, combat.target);
      return;
    }
    if (!needsTarget(def)) {
      setSelected(index);
      return;
    }
    const alive = combat.enemies.filter((e) => !e.dead);
    if (alive.length === 1) {
      play(index, combat.enemies.indexOf(alive[0]));
      return;
    }
    setSelected(index);
  };

  const clickEnemy = (idx: number) => {
    if (selected !== null && targeting) {
      play(selected, idx);
    }
  };

  const resource = useMemo(() => {
    switch (combat.char) {
      case "mk":
        return (
          <div className="min-w-[150px]">
            <Meter value={combat.core} max={100} color="#a855f7" label="코어 게이지" height={10} />
            <div className="mt-[3px] flex items-center justify-between text-[10px]">
              <span className="text-white/45">100에서 각성</span>
              {combat.titan > 0 ? <span className="anim-blink text-[#e9d5ff]">타이탄 {combat.titan}턴</span> : <span className="text-white/30">—</span>}
            </div>
          </div>
        );
      case "ordinary":
        return (
          <div className="min-w-[150px]">
            <div className="flex items-center justify-between text-[10px] text-white/50">
              <span>직전 무기</span>
              <span className="text-white/80">{combat.lastTag ?? "없음"}</span>
            </div>
            <div className="mt-1 flex items-center gap-1">
              <span className="tag-chip">순환 {combat.cycle}</span>
              <span className="text-[10px] text-white/40">다음 보너스 {3 - (combat.cycle % 3)}회</span>
            </div>
          </div>
        );
      case "editb":
        return (
          <div className="min-w-[150px]">
            <div className="flex items-center justify-between text-[10px] text-white/50">
              <span>대상 중독</span>
              <span style={{ color: "#c8ff3d" }}>{combat.enemies[combat.target]?.poison ?? 0} 스택</span>
            </div>
            <div className="mt-1 text-[10px] text-white/40">
              {((combat.enemies[combat.target]?.poison ?? 0) >= 10) ? <span className="anim-blink text-toxic">달콤한 독 +20%</span> : `누적 부여 ${combat.poisonTotal}`}
            </div>
          </div>
        );
      case "pudding":
        return (
          <div className="min-w-[150px]">
            <div className="flex items-center justify-between text-[10px] text-white/50">
              <span>도파민</span>
              <span className="text-[#ff7ab8]">{combat.dopamine} 스택</span>
            </div>
            <div className="mt-1 text-[10px] text-white/40">
              투자 성공률 {Math.min(95, 25 + combat.investBonus)}%
              {combat.player.hp <= combat.player.maxHp / 2 ? <span className="ml-1 anim-blink text-[#ff7ab8]">폭주 1.5×</span> : null}
            </div>
          </div>
        );
      default:
        return null;
    }
  }, [combat]);

  const rule = combat.rules[0];

  return (
    <div className="relative h-[100svh] w-full overflow-hidden">
      {/* 배경 */}
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)", filter: "brightness(0.6)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.7) 0%, rgba(11,12,20,0.2) 35%, rgba(11,12,20,0.92) 100%)" }} />

      {flash ? <div className="anim-flash pointer-events-none absolute inset-0 z-40 bg-white" /> : null}

      <div className="relative z-10 mx-auto flex h-full max-w-5xl flex-col px-2 pb-2 sm:px-4">
        {/* 상단 바 */}
        <div className="flex items-center justify-between gap-2 py-2">
          <div className="text-[11px] text-white/55">{floorLabel}</div>
          <div className="flex items-center gap-1">
            <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={() => setShowLog((v) => !v)}>
              로그
            </button>
            <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={onMute}>
              {muted ? "🔇" : "🔊"}
            </button>
          </div>
        </div>

        {/* 규칙 배너 */}
        {rule ? (
          <div className="pixel-frame-neon mb-1 flex items-center gap-2 px-3 py-1" style={{ boxShadow: "inset 0 0 0 2px rgba(224,53,79,0.7)" }}>
            <span className="anim-blink text-[12px] text-blood">✥</span>
            <span className="text-[10px] uppercase tracking-widest text-blood/80">Rule Maker</span>
            <span className="text-[12px] font-bold text-white">{rule.label}</span>
            <span className="hidden text-[10px] text-white/50 sm:inline">— {rule.desc}</span>
          </div>
        ) : null}

        {/* 전장 */}
        <div className="relative flex-1" style={{ minHeight: 220, maxHeight: 430 }}>
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 pb-2">
            {/* 플레이어 */}
            <div className="relative flex flex-col items-center">
              <div className="mb-1 text-center">
                <div className="text-[11px] font-bold" style={{ color: char.accent }}>
                  {char.name}
                  {combat.titan > 0 ? " · 타이탄" : ""}
                </div>
                <div className="mx-auto w-[110px]">
                  <Meter value={combat.player.hp} max={combat.player.maxHp} color="#e0354f" label="HP" height={8} />
                  {combat.player.block > 0 ? <div className="mt-[2px] text-[10px] text-[#7dd3fc]">🛡 {combat.player.block}</div> : null}
                </div>
              </div>
              <div
                className={`relative ${playerHit && now - playerHit < 320 ? "anim-hit" : ""} ${combat.titan > 0 ? "anim-pulse" : ""}`}
                style={{ transform: playerLunge && now - playerLunge < 320 ? "translateX(18px)" : undefined, transition: "transform 300ms" }}
              >
                {char.titanSprite ? <img src={char.titanSprite} alt="" aria-hidden className="pointer-events-none absolute h-0 w-0 opacity-0" /> : null}
                <img
                  src={sprite}
                  alt={char.name}
                  className="pixel h-[126px] w-auto object-contain sm:h-[178px]"
                  style={{ filter: `drop-shadow(0 0 14px ${combat.titan > 0 ? "#a855f7" : char.accent}66)` }}
                />
                {floats
                  .filter((f) => f.where === "player")
                  .map((f) => (
                    <div key={f.id} className="anim-float pointer-events-none absolute left-1/2 top-4 font-arcade text-[13px]" style={{ color: f.color }}>
                      {f.text}
                    </div>
                  ))}
              </div>
            </div>

            {/* 적 */}
            <div className="flex items-end justify-end gap-2 sm:gap-5">
              {combat.enemies.map((enemy, idx) => {
                const isTarget = combat.target === idx && !enemy.dead;
                return (
                  <div key={enemy.key} className="flex flex-col items-center">
                    {!enemy.dead ? <IntentBadge enemy={enemy} /> : <div className="h-[34px]" />}
                    <button
                      className={`relative mt-1 bg-transparent ${combat.enemies.length > 1 ? "cursor-pointer" : "cursor-default"}`}
                      onClick={() => clickEnemy(idx)}
                      aria-label={`${enemy.name} 선택`}
                    >
                      <img
                        src={enemy.sprite}
                        alt={enemy.name}
                        className={`pixel w-auto object-contain transition-opacity ${enemy.boss ? "h-[130px] sm:h-[215px]" : "h-[104px] sm:h-[160px]"} ${enemy.dead ? "opacity-25 grayscale" : ""} ${
                          hitEnemies[enemy.key] && now - hitEnemies[enemy.key] < 320 ? "anim-hit" : ""
                        } ${targeting && !enemy.dead ? "anim-pulse" : ""}`}
                        style={{
                          filter: enemy.boss
                            ? "drop-shadow(0 0 16px rgba(224,53,79,0.6))"
                            : isTarget
                              ? "drop-shadow(0 0 10px rgba(255,209,102,0.7))"
                              : undefined,
                          transform: enemyLunge[enemy.key] && now - enemyLunge[enemy.key] < 320 ? "translateX(-16px)" : undefined,
                        }}
                      />
                      {floats
                        .filter((f) => f.where === "enemy" && f.enemyKey === enemy.key)
                        .map((f) => (
                          <div key={f.id} className="anim-float pointer-events-none absolute left-1/2 top-2 font-arcade text-[13px]" style={{ color: f.color }}>
                            {f.text}
                          </div>
                        ))}
                      {isTarget && combat.enemies.length > 1 ? <div className="absolute -top-1 left-1/2 -translate-x-1/2 text-[10px] text-amber-300">▼</div> : null}
                    </button>
                    <div className="mt-1 w-[86px] text-center sm:w-[110px]">
                      <div className="truncate text-[10px] text-white/70">{enemy.name}</div>
                      <Meter value={enemy.hp} max={enemy.maxHp} color={enemy.boss ? "#e0354f" : "#f0b429"} height={7} />
                      <div className="flex justify-center gap-1 text-[9px] text-white/50">
                        {enemy.block > 0 ? <span className="text-[#7dd3fc]">🛡{enemy.block}</span> : null}
                        {enemy.poison > 0 ? <span className="text-toxic">☠{enemy.poison}</span> : null}
                        {enemy.weak > 0 ? <span className="text-white/40">약{enemy.weak}</span> : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {targeting ? (
            <div className="absolute left-1/2 top-2 -translate-x-1/2 px-3 py-1 text-[11px] text-amber-200" style={{ background: "rgba(11,12,20,0.85)", boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.6)" }}>
              대상 선택 — 적을 클릭
            </div>
          ) : null}

          {showLog ? (
            <div className="absolute right-0 top-10 z-30 max-h-[220px] w-full max-w-[320px] overflow-y-auto p-2" style={{ background: "rgba(8,9,16,0.95)", boxShadow: "inset 0 0 0 2px #2c2d45" }}>
              {[...combat.log].reverse().map((l) => (
                <div key={l.id} className="log-line" style={{ color: l.tone === "good" ? "#86efac" : l.tone === "bad" ? "#ff8fa3" : "#b9bccd" }}>
                  {l.text}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* 상태/자원 */}
        <div className="pixel-frame mb-2 flex flex-wrap items-center gap-3 px-3 py-2">
          <div className="flex items-center gap-2">
            <div
              className="font-arcade flex h-11 w-11 items-center justify-center text-[15px]"
              style={{ background: "radial-gradient(circle at 40% 30%, #c084fc, #4c1d95)", boxShadow: "inset 0 0 0 2px #e9d5ff, 0 0 14px rgba(168,85,247,0.6)" }}
            >
              {combat.player.energy}
            </div>
            <div className="text-[10px] leading-tight text-white/45">
              에너지
              <br />
              <span className="font-arcade text-[8px]">T{combat.turn}</span>
            </div>
          </div>
          <div className="h-8 w-[1px] bg-white/10" />
          {resource}
          <div className="ml-auto flex items-center gap-1">
            <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={() => onOpenDeck(combat.drawPile, "드로우 더미")}>
              드로우 {combat.drawPile.length}
            </button>
            <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={() => onOpenDeck(combat.discardPile, "버린 더미")}>
              버림 {combat.discardPile.length}
            </button>
            {combat.exhaustPile.length > 0 ? (
              <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={() => onOpenDeck(combat.exhaustPile, "소모된 카드")}>
                소모 {combat.exhaustPile.length}
              </button>
            ) : null}
          </div>
        </div>

        {/* 손패 + 턴 종료 */}
        <div className="flex items-end gap-2">
          <div className="hand-scroll flex flex-1 items-end gap-1.5 pb-1" style={{ maxHeight: 210 }}>
            {combat.hand.map((inst, idx) => {
              const def = CARDS[inst.id];
              const cost = def ? effectiveCost(combat, def) : 0;
              const playable = !!def && combat.player.energy >= cost && combat.phase === "player";
              return (
                <CardView
                  key={inst.uid}
                  card={inst}
                  playable={playable}
                  selected={selected === idx}
                  costOverride={def && cost !== def.cost ? cost : undefined}
                  onClick={() => clickCard(idx)}
                />
              );
            })}
            {combat.hand.length === 0 ? <div className="py-8 text-[11px] text-white/25">손패가 비었다 — 턴 종료</div> : null}
          </div>

          <div className="flex flex-col items-center gap-1 pb-2">
            <button className="btn-pixel btn-primary px-4 py-3 text-[12px]" onClick={onEndTurn} disabled={combat.phase !== "player"}>
              턴 종료
            </button>
            <div className="text-center text-[9px] text-white/35">{targeting ? "적 클릭" : "카드 2번 클릭 = 사용"}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
