"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CardView from "./CardView";
import { CARDS, cardBaseCost } from "@/game/cards";
import { CHARACTERS } from "@/game/characters";
import { effectiveCost, POISON_SWEET_SPOT } from "@/game/engine";
import { POTIONS } from "@/game/potions";
import { RELICS, RELIC_ICON } from "@/game/relics";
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
    <div className="intent-bubble px-1.5 py-1 text-center" title={`${enemy.intent.label} — ${enemy.intent.desc}`}>
      <div className="text-[13px] leading-none" style={{ color: danger ? "#ff6b81" : "#9ad1ff" }}>
        {icon}{" "}
        <span className="font-arcade text-[10px]">
          {enemy.intent.kind === "attack_multi" ? `${enemy.intent.value}×${enemy.intent.hits}` : enemy.intent.value}
        </span>
      </div>
      <div className="mt-[2px] max-w-[84px] truncate text-[9px] text-white/45 sm:max-w-[92px]">{enemy.intent.label}</div>
    </div>
  );
}

export default function BattleScreen({
  combat,
  charId,
  floorLabel,
  actLabel,
  onPlay,
  onEndTurn,
  onOpenDeck,
  onUsePotion,
  onDiscardPotion,
  onMute,
  muted,
}: {
  combat: CombatState;
  charId: string;
  floorLabel: string;
  actLabel: string;
  onPlay: (handIndex: number, target?: number) => void;
  onEndTurn: () => void;
  onOpenDeck: (cards: CardInstance[], title: string) => void;
  onUsePotion: (index: number, target?: number) => void;
  onDiscardPotion: (index: number) => void;
  onMute: () => void;
  muted: boolean;
}) {
  const char = CHARACTERS.find((c) => c.id === charId)!;
  const [selected, setSelected] = useState<number | null>(null);
  const [potionPending, setPotionPending] = useState<number | null>(null);
  const [relicInfo, setRelicInfo] = useState(false);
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
      } else if (f.kind === "potion" && f.text) {
        next.push({ id: f.id, text: f.text, color: "#e9d5ff", where: "player" });
      } else if (f.kind === "transform") {
        fl = Date.now();
      }
    }
    if (next.length) setFloats((prev) => [...prev.slice(-8), ...next]);
    if (Object.keys(hits).length) setHitEnemies((prev) => ({ ...prev, ...hits }));
    if (Object.keys(lunges).length) setEnemyLunge((prev) => ({ ...prev, ...lunges }));
    if (ph) setPlayerHit(ph);
    if (fl) setFlash(fl);
    const t = setTimeout(() => setFloats((prev) => prev.filter((f) => !next.some((n) => n.id === f.id))), 950);
    return () => clearTimeout(t);
  }, [combat.fx]);

  // 턴이 넘어가면 손패가 바뀌므로 선택을 해제한다
  useEffect(() => {
    setSelected(null);
    setPotionPending(null);
  }, [combat.turn, combat.phase]);

  const now = Date.now();
  const selectedDef = selected !== null ? CARDS[combat.hand[selected]?.id] : undefined;
  const targeting = selectedDef ? needsTarget(selectedDef) : false;

  const play = (index: number, target?: number) => {
    const inst = combat.hand[index];
    if (!inst) return;
    const def = CARDS[inst.id];
    if (!def) return;
    if (combat.player.energy < effectiveCost(combat, def, inst.upgraded)) return;
    if (def.type === "attack") setPlayerLunge(Date.now());
    onPlay(index, target);
    setSelected(null);
  };

  const clickCard = (index: number) => {
    const inst = combat.hand[index];
    const def = inst ? CARDS[inst.id] : undefined;
    if (!def) return;
    if (combat.phase !== "player") return;
    if (combat.player.energy < effectiveCost(combat, def, inst.upgraded)) {
      setSelected(null);
      return;
    }
    if (selected === index) {
      play(index, combat.target);
      return;
    }
    setSelected(index);
  };

  const clickEnemy = (idx: number) => {
    if (potionPending !== null) {
      onUsePotion(potionPending, idx);
      setPotionPending(null);
      return;
    }
    if (selected !== null && targeting) {
      play(selected, idx);
    }
  };

  const clickPotion = (idx: number) => {
    const id = combat.potions[idx];
    const def = id ? POTIONS[id] : undefined;
    if (!def || combat.phase !== "player") return;
    const target = def.ops.some((o) => o.target);
    if (target) {
      if (potionPending === idx) setPotionPending(null);
      else {
        setPotionPending(idx);
        setSelected(null);
      }
      return;
    }
    onUsePotion(idx);
  };

  const poisonStacks = combat.enemies[combat.target]?.poison ?? 0;

  const resource = useMemo(() => {
    switch (combat.char) {
      case "mk":
        return (
          <div className="min-w-0 flex-1">
            <Meter value={combat.core} max={100} color="#a855f7" label="코어" height={9} />
            <div className="mt-[2px] flex items-center justify-between text-[9.5px]">
              <span className="text-white/40">100에서 각성</span>
              {combat.titan > 0 ? <span className="anim-blink text-[#e9d5ff]">타이탄 {combat.titan}턴</span> : <span className="text-white/25">—</span>}
            </div>
          </div>
        );
      case "ordinary":
        return (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className="text-white/45">직전 무기</span>
              <span className="text-white/80">{combat.lastTag ?? "없음"}</span>
            </div>
            <div className="mt-1 flex items-center gap-1">
              <span className="tag-chip">순환 {combat.cycle}</span>
              <span className="text-[9.5px] text-white/40">다음 보너스 {3 - (combat.cycle % 3)}회</span>
            </div>
          </div>
        );
      case "editb":
        return (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className="text-white/45">대상 중독</span>
              <span style={{ color: "#c8ff3d" }}>{poisonStacks} 스택</span>
            </div>
            <div className="mt-1 text-[9.5px] text-white/40">
              {poisonStacks >= POISON_SWEET_SPOT ? <span className="anim-blink text-toxic">달콤한 독 +20%</span> : `누적 부여 ${combat.poisonTotal}`}
            </div>
          </div>
        );
      case "pudding":
        return (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[9.5px]">
              <span className="text-white/45">도파민</span>
              <span className="text-[#ff7ab8]">{combat.dopamine} 스택</span>
            </div>
            <div className="mt-1 text-[9.5px] text-white/40">
              투자 {Math.min(95, 45 + combat.investBonus)}%
              {combat.player.hp <= combat.player.maxHp / 2 ? <span className="ml-1 anim-blink text-[#ff7ab8]">폭주 1.5×</span> : null}
            </div>
          </div>
        );
      default:
        return null;
    }
  }, [combat, poisonStacks]);

  const rule = combat.rules[0];
  const latestLog = combat.log.length > 0 ? combat.log[combat.log.length - 1] : null;
  const selectedName = selectedDef ? selectedDef.name + (combat.hand[selected!]?.upgraded ? "+" : "") : "";
  const pendingPotion = potionPending !== null ? POTIONS[combat.potions[potionPending]] : undefined;

  return (
    <div className="relative h-[100svh] w-full select-none overflow-hidden">
      <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: "url(/sprites/battle_bg.jpg)", filter: "brightness(0.6)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(11,12,20,0.7) 0%, rgba(11,12,20,0.2) 35%, rgba(11,12,20,0.92) 100%)" }} />

      {flash ? <div className="anim-flash pointer-events-none absolute inset-0 z-40 bg-white" /> : null}

      {/* 하단 64px은 Netlify 배지(모바일 188×64)가 덮는 영역 — 컨트롤을 올려 둔다. */}
      <div className="relative z-10 mx-auto flex h-full max-w-5xl flex-col px-2 pb-[64px] sm:px-4">
        {/* 상단 바 + 유물 바 */}
        <div data-ui="topbar" className="flex shrink-0 items-center justify-between gap-2 py-1.5">
          <div className="min-w-0">
            <div className="truncate text-[9px] uppercase tracking-[0.16em]" style={{ color: "#c084fc" }}>
              {actLabel}
            </div>
            <div className="truncate text-[11px] text-white/60">{floorLabel}</div>
          </div>
          <div className="flex items-center gap-1">
            <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={() => setShowLog((v) => !v)}>
              로그
            </button>
            <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={onMute} aria-label="소리 전환">
              {muted ? "🔇" : "🔊"}
            </button>
          </div>
        </div>

        {/* 유물 아이콘 바 — 탭하면 설명 모달 */}
        <div data-ui="relicbar" className="mb-1 flex shrink-0 items-center gap-1 overflow-x-auto pb-[2px]">
          <button
            className="shrink-0 px-1.5 py-[2px] text-[9px] font-bold"
            style={{ background: "rgba(240,180,41,0.12)", boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.4)", color: "#f0b429" }}
            onClick={() => setRelicInfo(true)}
            aria-label="유물 설명"
          >
            ★ {combat.relics.length}
          </button>
          {combat.relics.map((id, i) => (
            <button
              key={`${id}-${i}`}
              className="shrink-0 px-1 text-[13px] leading-none"
              style={{ height: 22, boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.35)", background: "rgba(18,19,31,0.75)" }}
              title={`${RELICS[id]?.name ?? id}: ${RELICS[id]?.desc ?? ""}`}
              onClick={() => setRelicInfo(true)}
            >
              {RELIC_ICON[id] ?? "★"}
            </button>
          ))}
        </div>

        {/* 규칙 배너 */}
        {rule ? (
          <div
            data-ui="banner"
            className="mb-1 shrink-0 px-2.5 py-1.5"
            style={{
              background: "linear-gradient(180deg, #2b0f1c 0%, #150912 100%)",
              boxShadow: "inset 0 0 0 2px rgba(224,53,79,0.55)",
              borderLeft: "3px solid #e0354f",
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="anim-blink text-[11px] leading-none text-blood">✥</span>
              <span className="text-[8.5px] uppercase tracking-[0.18em] text-blood/80 sm:text-[10px]">Rule Maker</span>
              <span className="text-[11.5px] font-bold leading-tight text-white sm:text-[12px]">{rule.label}</span>
            </div>
            <div className="mt-[3px] pl-[17px] text-[10px] leading-snug text-white/55 sm:text-[10.5px]">{rule.desc}</div>
          </div>
        ) : null}

        {/* 전장 */}
        <div data-ui="field" className="relative min-h-0 flex-1">
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1.5 pb-1">
            {/* 플레이어 */}
            <div className="relative flex min-w-0 flex-col items-center">
              <div className="mb-1 text-center">
                <div className="truncate text-[11px] font-bold" style={{ color: char.accent }}>
                  {char.name}
                  {combat.titan > 0 ? " · 타이탄" : ""}
                </div>
                <div className="mx-auto w-[104px] sm:w-[118px]">
                  <Meter value={combat.player.hp} max={combat.player.maxHp} color="#e0354f" label="HP" height={8} />
                  <div className="mt-[2px] flex min-h-[13px] justify-center gap-1 text-[10px]">
                    {combat.player.block > 0 ? <span className="text-[#7dd3fc]">🛡 {combat.player.block}</span> : null}
                    {combat.player.strength > 0 ? <span className="text-[#f0b429]">💪{combat.player.strength}</span> : null}
                  </div>
                </div>
              </div>
              <div
                className={`relative ${playerHit && now - playerHit < 320 ? "anim-hit" : ""} ${combat.titan > 0 ? "anim-pulse" : ""}`}
                style={{ transform: playerLunge && now - playerLunge < 320 ? "translateX(18px)" : undefined, transition: "transform 300ms" }}
              >
                <img
                  src={sprite}
                  alt={char.name}
                  className="pixel h-[150px] w-auto object-contain sm:h-[190px]"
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
            <div className="flex min-w-0 items-end justify-end gap-1.5 sm:gap-5">
              {combat.enemies.map((enemy, idx) => {
                const isTarget = combat.target === idx && !enemy.dead;
                const highlight = (targeting || potionPending !== null) && !enemy.dead;
                return (
                  <div key={enemy.key} className="flex min-w-0 flex-col items-center">
                    {!enemy.dead ? <IntentBadge enemy={enemy} /> : <div className="h-[34px]" />}
                    <button
                      className={`relative mt-1 bg-transparent ${highlight ? "cursor-pointer" : ""}`}
                      onClick={() => clickEnemy(idx)}
                      aria-label={`${enemy.name} 선택`}
                    >
                      <img
                        src={enemy.sprite}
                        alt={enemy.name}
                        className={`pixel w-auto object-contain transition-opacity ${enemy.boss ? "h-[172px] sm:h-[215px]" : "h-[128px] sm:h-[160px]"} ${enemy.dead ? "opacity-25 grayscale" : ""} ${
                          hitEnemies[enemy.key] && now - hitEnemies[enemy.key] < 320 ? "anim-hit" : ""
                        } ${highlight ? "anim-pulse" : ""}`}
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
                      {highlight ? <div className="absolute inset-0" style={{ boxShadow: "inset 0 0 0 2px rgba(240,180,41,0.75)" }} /> : null}
                      {isTarget && combat.enemies.length > 1 ? <div className="absolute -top-1 left-1/2 -translate-x-1/2 text-[10px] text-amber-300">▼</div> : null}
                    </button>
                    <div className="mt-1 w-[78px] text-center sm:w-[110px]">
                      <div className="truncate text-[10px] text-white/70">{enemy.name}</div>
                      <Meter value={enemy.hp} max={enemy.maxHp} color={enemy.boss ? "#e0354f" : "#f0b429"} height={7} />
                      <div className="font-arcade text-[8px] text-white/50">
                        {enemy.hp}/{enemy.maxHp}
                      </div>
                      <div className="flex min-h-[12px] justify-center gap-1 text-[9px] text-white/50">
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

          {latestLog ? (
            <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-center">
              <div
                className="max-w-[94%] truncate px-2 py-[2px] text-[10px] leading-tight"
                style={{
                  background: "rgba(11,12,20,0.6)",
                  color: latestLog.tone === "good" ? "#86efac" : latestLog.tone === "bad" ? "#ff8fa3" : "#9aa0b8",
                }}
              >
                {latestLog.text}
              </div>
            </div>
          ) : null}

          {showLog ? (
            <div className="absolute right-0 top-9 z-30 max-h-[220px] w-full max-w-[320px] overflow-y-auto p-2" style={{ background: "rgba(8,9,16,0.95)", boxShadow: "inset 0 0 0 2px #2c2d45" }}>
              {[...combat.log].reverse().map((l) => (
                <div key={l.id} className="log-line" style={{ color: l.tone === "good" ? "#86efac" : l.tone === "bad" ? "#ff8fa3" : "#b9bccd" }}>
                  {l.text}
                </div>
              ))}
            </div>
          ) : null}
        </div>

        {/* 상태/자원 */}
        <div data-ui="status" className="pixel-frame mb-1 flex shrink-0 items-center gap-2 px-2 py-1.5">
          <div
            className="font-arcade flex h-9 w-9 shrink-0 items-center justify-center text-[14px] sm:h-10 sm:w-10"
            style={{ background: "radial-gradient(circle at 40% 30%, #c084fc, #4c1d95)", boxShadow: "inset 0 0 0 2px #e9d5ff, 0 0 12px rgba(168,85,247,0.55)" }}
          >
            {combat.player.energy}
          </div>
          <div className="shrink-0 text-[9px] leading-tight text-white/40">
            에너지
            <br />
            <span className="font-arcade text-[8px]">T{combat.turn}</span>
          </div>
          <div className="h-7 w-px shrink-0 bg-white/10" />
          {resource}
          <div className="flex shrink-0 items-center gap-1">
            <button className="btn-pixel btn-ghost px-1.5 py-[3px] text-[9px] sm:text-[10px]" onClick={() => onOpenDeck(combat.drawPile, "드로우 더미")} aria-label="드로우 더미">
              드로우 {combat.drawPile.length}
            </button>
            <button className="btn-pixel btn-ghost px-1.5 py-[3px] text-[9px] sm:text-[10px]" onClick={() => onOpenDeck(combat.discardPile, "버린 더미")} aria-label="버린 더미">
              버림 {combat.discardPile.length}
            </button>
          </div>
        </div>

        {/* 포션 슬롯 */}
        <div data-ui="potionbar" className="mb-1 flex shrink-0 items-center gap-1.5 px-0.5">
          <div className="flex min-w-0 flex-1 gap-1">
          {Array.from({ length: combat.potionSlots }, (_, i) => {
            const id = combat.potions[i];
            const def = id ? POTIONS[id] : undefined;
            const pending = potionPending === i;
            return (
              <div key={i} className="relative min-w-0 flex-1">
                <button
                  className="flex h-8 w-full items-center gap-1 px-1 text-left text-[9px] leading-tight sm:text-[9.5px]"
                  style={{
                    background: def ? `${def.color}18` : "rgba(18,19,31,0.6)",
                    boxShadow: `inset 0 0 0 1px ${pending ? "#f0b429" : def ? `${def.color}88` : "#2c2d45"}`,
                    color: def ? def.color : "#4b4d68",
                  }}
                  onClick={() => (def ? clickPotion(i) : undefined)}
                  disabled={!def || combat.phase !== "player"}
                  title={def ? `${def.name} — ${def.desc}` : "빈 포션 슬롯"}
                >
                  <span className="text-[14px] leading-none">{def ? def.icon : "＋"}</span>
                  <span className="min-w-0 flex-1 truncate">{def ? def.short : "비어 있음"}</span>
                </button>
                {def ? (
                  <button
                    className="absolute -right-1 -top-1 flex h-[15px] w-[15px] items-center justify-center text-[9px] leading-none"
                    style={{ background: "#2a0e18", boxShadow: "inset 0 0 0 1px #e0354f88", color: "#ff8fa3" }}
                    onClick={() => onDiscardPotion(i)}
                    aria-label={`${def.name} 버리기`}
                  >
                    ✕
                  </button>
                ) : null}
              </div>
            );
          })}
          </div>
          <span className="shrink-0 text-[9px] text-white/30">
            {combat.potions.length}/{combat.potionSlots}
          </span>
        </div>

        {/* 선택 안내 */}
        {pendingPotion ? (
          <div data-ui="hint" className="mb-1 flex shrink-0 items-center gap-1.5 px-2 py-1 text-[11px] leading-none" style={{ background: `${pendingPotion.color}24`, boxShadow: `inset 0 0 0 1px ${pendingPotion.color}99` }}>
            <span className="font-arcade text-[8px]" style={{ color: pendingPotion.color }}>
              TARGET
            </span>
            <span className="min-w-0 flex-1 truncate text-white/85">{pendingPotion.name}</span>
            <span className="anim-blink" style={{ color: pendingPotion.color }}>
              적을 탭해 포션 사용
            </span>
          </div>
        ) : selected !== null && selectedDef ? (
          <div
            data-ui="hint"
            className="mb-1 flex shrink-0 items-center gap-1.5 px-2 py-1 text-[11px] leading-none"
            style={{
              background: targeting ? "rgba(240,180,41,0.16)" : "rgba(168,85,247,0.16)",
              boxShadow: `inset 0 0 0 1px ${targeting ? "rgba(240,180,41,0.65)" : "rgba(168,85,247,0.65)"}`,
            }}
          >
            <span className="font-arcade text-[8px]" style={{ color: targeting ? "#f0b429" : "#c084fc" }}>
              {targeting ? "TARGET" : "SELECT"}
            </span>
            <span className="min-w-0 flex-1 truncate text-white/85">{selectedName}</span>
            <span className={targeting ? "anim-blink text-amber-200" : "anim-blink text-[#e9d5ff]"}>
              {targeting ? "적을 탭해서 사용" : "한 번 더 탭하면 사용"}
            </span>
          </div>
        ) : null}

        {/* 손패 + 턴 종료 */}
        <div className="flex shrink-0 items-end gap-1.5">
          <div data-ui="hand" className="hand-scroll flex min-w-0 flex-1 items-end gap-1.5 pb-1">
            {combat.hand.map((inst, idx) => {
              const def = CARDS[inst.id];
              const cost = def ? effectiveCost(combat, def, inst.upgraded) : 0;
              const playable = !!def && combat.player.energy >= cost && combat.phase === "player";
              return (
                <CardView
                  key={inst.uid}
                  card={inst}
                  playable={playable}
                  selected={selected === idx}
                  costOverride={def && cost !== cardBaseCost(def, inst.upgraded) ? cost : undefined}
                  onClick={() => clickCard(idx)}
                />
              );
            })}
            {combat.hand.length === 0 ? <div className="py-8 text-[11px] text-white/25">손패가 비었다 — 턴 종료</div> : null}
          </div>

          <div className="flex shrink-0 flex-col items-center gap-1 pb-1">
            <button data-ui="endbtn" className="btn-pixel btn-primary px-3 py-3 text-[12px] sm:px-4" onClick={onEndTurn} disabled={combat.phase !== "player"}>
              턴 종료
            </button>
            <div className="text-center text-[9px] leading-tight text-white/35">
              {pendingPotion ? "적 탭" : targeting ? "적 탭" : selected !== null ? "한 번 더 탭" : "카드 2번 탭"}
            </div>
          </div>
        </div>
      </div>

      {/* 유물 설명 모달 */}
      {relicInfo ? (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 p-3" onClick={() => setRelicInfo(false)}>
          <div className="pixel-frame max-h-[80svh] w-full max-w-md overflow-y-auto p-3" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-white">보유 유물 ({combat.relics.length})</h3>
              <button className="btn-pixel btn-ghost px-2 py-1 text-[11px]" onClick={() => setRelicInfo(false)}>
                닫기 ✕
              </button>
            </div>
            <div className="space-y-1.5">
              {combat.relics.map((id, i) => (
                <div key={`${id}-m${i}`} className="flex gap-2 px-2 py-1.5" style={{ background: "rgba(240,180,41,0.06)", boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.28)" }}>
                  <span className="text-[16px] leading-none">{RELIC_ICON[id] ?? "★"}</span>
                  <div className="min-w-0">
                    <div className="text-[12px] font-bold" style={{ color: "#f0b429" }}>
                      {RELICS[id]?.name ?? id}
                    </div>
                    <div className="text-[10.5px] leading-snug text-white/65">{RELICS[id]?.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
