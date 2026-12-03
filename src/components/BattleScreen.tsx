"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import CardView from "./CardView";
import { CARDS, cardBaseCost } from "@/game/cards";
import { CHARACTERS } from "@/game/characters";
import { effectiveCost, POISON_SWEET_SPOT } from "@/game/engine";
import { POTIONS } from "@/game/potions";
import { RELICS, RELIC_ICON } from "@/game/relics";
import { INTENT_INFO, STATUS } from "@/game/status";
import type { CardDef, CardInstance, CombatState, Enemy } from "@/game/types";
import { Meter } from "./ui";

interface FloatText {
  id: number;
  text: string;
  color: string;
  where: "player" | "enemy";
  enemyKey?: string;
  big?: boolean;
}

interface FlyCard {
  key: string;
  rect: { left: number; top: number; width: number; height: number };
  name: string;
  color: string;
}

interface Spark {
  key: string;
  dx: number;
  dy: number;
  color: string;
  delay: number;
}

function needsTarget(def: CardDef): boolean {
  return def.effects.some((e) => (e.kind === "damage" || e.kind === "poison") && !e.all && (e.amount ?? 0) > 0);
}

const INTENT_ICON: Record<string, string> = {
  attack: "⚔",
  attack_multi: "⚡",
  block: "🛡",
  buff: "✥",
  debuff: "☠",
  special: "✧",
};

function IntentBadge({ enemy, onTap }: { enemy: Enemy; onTap: () => void }) {
  const danger = enemy.intent.kind === "attack" || enemy.intent.kind === "attack_multi";
  const value = enemy.intent.kind === "attack_multi" ? `${enemy.intent.value}×${enemy.intent.hits}` : enemy.intent.value;
  return (
    <button
      className="intent-bubble flex items-center gap-1 px-1.5 py-[3px] text-left"
      style={{ boxShadow: `inset 0 0 0 1.5px ${danger ? "rgba(255,107,129,0.65)" : "rgba(154,209,255,0.55)"}` }}
      onClick={onTap}
      aria-label={`${enemy.name} 의도: ${enemy.intent.label}`}
    >
      <span className="text-[13px] leading-none" style={{ color: danger ? "#ff8fa3" : "#9ad1ff" }}>
        {INTENT_ICON[enemy.intent.kind] ?? "?"}
      </span>
      <span className="font-arcade text-[10px] leading-none" style={{ color: danger ? "#ffd0d8" : "#d6ecff" }}>
        {value}
      </span>
      <span className="max-w-[70px] truncate text-[9.5px] leading-none text-white/55">{enemy.intent.label}</span>
    </button>
  );
}

function StatusChip({
  icon,
  value,
  color,
  label,
  onClick,
}: {
  icon: string;
  value: number | string;
  color: string;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      className="inline-flex items-center gap-[2px] px-1 py-[1px] text-[10px] leading-none"
      style={{ background: `${color}18`, boxShadow: `inset 0 0 0 1px ${color}55`, color }}
      onClick={onClick}
      aria-label={label}
    >
      <span>{icon}</span>
      <span className="font-arcade text-[9px]">{value}</span>
    </button>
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
  onCodex,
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
  onCodex: () => void;
  muted: boolean;
}) {
  const char = CHARACTERS.find((c) => c.id === charId)!;
  const [selected, setSelected] = useState<number | null>(null);
  const [potionPending, setPotionPending] = useState<number | null>(null);
  const [relicInfo, setRelicInfo] = useState(false);
  const [showLog, setShowLog] = useState(false);
  const [info, setInfo] = useState<{ title: string; icon: string; color: string; desc: string } | null>(null);
  const [floats, setFloats] = useState<FloatText[]>([]);
  const [hitFx, setHitFx] = useState<Record<string, "hit" | "poison">>({});
  const [playerFx, setPlayerFx] = useState<"hit" | null>(null);
  const [playerLunge, setPlayerLunge] = useState(false);
  const [enemyLunge, setEnemyLunge] = useState<Record<string, boolean>>({});
  const [shield, setShield] = useState(false);
  const [transformFlash, setTransformFlash] = useState(false);
  const [flyCards, setFlyCards] = useState<FlyCard[]>([]);
  const [sparks, setSparks] = useState<Spark[]>([]);
  const [handOverflow, setHandOverflow] = useState(false);
  const seen = useRef<number>(0);
  const handRef = useRef<HTMLDivElement | null>(null);

  const sprite = combat.titan > 0 && char.titanSprite ? char.titanSprite : char.sprite;

  const later = useCallback((fn: () => void, ms: number) => {
    if (typeof window === "undefined") return;
    window.setTimeout(fn, ms);
  }, []);

  /* ── 새 fx → 부동 숫자 / 흔들림 / 실드 / 반짝임 ── */
  useEffect(() => {
    const fresh = combat.fx.filter((f) => f.id > seen.current);
    if (fresh.length === 0) return;
    seen.current = Math.max(...combat.fx.map((f) => f.id));
    const next: FloatText[] = [];
    const hitKeys: Record<string, "hit" | "poison"> = {};
    const lungeKeys: Record<string, boolean> = {};
    let pFx: "hit" | null = null;
    let shieldNow = false;
    let flash = false;
    let sparkle = false;

    for (const f of fresh) {
      if (f.kind === "hit" && f.enemyKey && f.amount) {
        next.push({ id: f.id, text: `-${f.amount}`, color: "#ffd166", where: "enemy", enemyKey: f.enemyKey, big: f.amount >= 20 });
        hitKeys[f.enemyKey] = "hit";
      } else if (f.kind === "poison" && f.enemyKey && f.amount) {
        next.push({ id: f.id, text: `☠${f.amount}`, color: "#c8ff3d", where: "enemy", enemyKey: f.enemyKey });
        hitKeys[f.enemyKey] = "poison";
      } else if (f.kind === "block" && f.amount) {
        next.push({ id: f.id, text: `🛡+${f.amount}`, color: "#7dd3fc", where: "player" });
        shieldNow = true;
      } else if (f.kind === "heal" && f.amount) {
        next.push({ id: f.id, text: `+${f.amount}`, color: "#86efac", where: "player" });
      } else if (f.kind === "enemy_hit" && f.amount) {
        next.push({ id: f.id, text: `-${f.amount}`, color: "#ff6b81", where: "player" });
        pFx = "hit";
        if (f.enemyKey) lungeKeys[f.enemyKey] = true;
      } else if (f.kind === "invest_ok" && f.amount) {
        next.push({ id: f.id, text: `성공! -${f.amount}`, color: "#f0b429", where: "enemy", enemyKey: combat.enemies[combat.target]?.key });
      } else if (f.kind === "invest_fail") {
        next.push({ id: f.id, text: "실패…", color: "#8b8fa3", where: "player" });
      } else if (f.kind === "potion" && f.text) {
        next.push({ id: f.id, text: f.text, color: "#e9d5ff", where: "player" });
        sparkle = true;
      } else if (f.kind === "transform") {
        flash = true;
        sparkle = true;
      }
    }

    if (next.length) {
      setFloats((prev) => [...prev.slice(-10), ...next]);
      later(() => setFloats((prev) => prev.filter((f) => !next.some((n) => n.id === f.id))), 1000);
    }
    if (Object.keys(hitKeys).length) {
      setHitFx((prev) => ({ ...prev, ...hitKeys }));
      later(() => {
        setHitFx((prev) => {
          const copy = { ...prev };
          for (const k of Object.keys(hitKeys)) delete copy[k];
          return copy;
        });
      }, 330);
    }
    if (Object.keys(lungeKeys).length) {
      setEnemyLunge((prev) => ({ ...prev, ...lungeKeys }));
      later(() => setEnemyLunge((prev) => {
        const copy = { ...prev };
        for (const k of Object.keys(lungeKeys)) delete copy[k];
        return copy;
      }), 340);
    }
    if (pFx) {
      setPlayerFx(pFx);
      later(() => setPlayerFx(null), 340);
    }
    if (shieldNow) {
      setShield(true);
      later(() => setShield(false), 620);
    }
    if (flash) {
      setTransformFlash(true);
      later(() => setTransformFlash(false), 620);
    }
    if (sparkle) {
      const made: Spark[] = Array.from({ length: 8 }, (_, i) => ({
        key: `${seen.current}-${i}`,
        dx: Math.round((Math.random() - 0.5) * 90),
        dy: Math.round(-30 - Math.random() * 80),
        color: i % 2 === 0 ? "#e9d5ff" : "#f0b429",
        delay: i * 40,
      }));
      setSparks((prev) => [...prev, ...made]);
      later(() => setSparks((prev) => prev.filter((s) => !made.some((m) => m.key === s.key))), 900);
    }
  }, [combat.fx, combat.enemies, combat.target, later]);

  // 턴이 넘어가면 손패가 바뀌므로 선택을 해제한다
  useEffect(() => {
    setSelected(null);
    setPotionPending(null);
  }, [combat.turn, combat.phase]);

  // 손패가 화면보다 넓으면 넘김 안내를 표시한다
  useEffect(() => {
    const el = handRef.current;
    if (!el) return;
    const check = () => setHandOverflow(el.scrollWidth > el.clientWidth + 6);
    check();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(check) : null;
    ro?.observe(el);
    window.addEventListener("resize", check);
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", check);
    };
  }, [combat.hand.length, combat.phase]);

  const now = Date.now();
  const selectedDef = selected !== null ? CARDS[combat.hand[selected]?.id] : undefined;
  const targeting = selectedDef ? needsTarget(selectedDef) : false;

  const spawnFly = (inst: CardInstance, def: CardDef) => {
    const el = handRef.current?.querySelector(`[data-card-uid="${inst.uid}"]`) as HTMLElement | null;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const fly: FlyCard = {
      key: `${inst.uid}-${Date.now()}`,
      rect: { left: r.left, top: r.top, width: r.width, height: r.height },
      name: def.name,
      color: CHARACTERS.find((c) => c.id === def.char)?.accent ?? "#a855f7",
    };
    setFlyCards((prev) => [...prev, fly]);
    later(() => setFlyCards((prev) => prev.filter((f) => f.key !== fly.key)), 620);
  };

  const play = (index: number, target?: number) => {
    const inst = combat.hand[index];
    if (!inst) return;
    const def = CARDS[inst.id];
    if (!def) return;
    if (combat.player.energy < effectiveCost(combat, def, inst.upgraded)) return;
    spawnFly(inst, def);
    if (def.type === "attack") {
      setPlayerLunge(true);
      later(() => setPlayerLunge(false), 320);
    }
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
    const el = handRef.current?.querySelector(`[data-card-uid="${inst.uid}"]`) as HTMLElement | null;
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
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

  const openStatus = (id: string) => {
    const st = STATUS[id];
    if (!st) return;
    setInfo({ title: st.name, icon: st.icon, color: st.color, desc: st.desc });
  };

  const openIntent = (enemy: Enemy) => {
    const it = INTENT_INFO[enemy.intent.kind];
    setInfo({
      title: `${enemy.name} · ${it?.name ?? "의도"}`,
      icon: INTENT_ICON[enemy.intent.kind] ?? "?",
      color: it?.color ?? "#ff8fa3",
      desc: `${enemy.intent.label} — ${enemy.intent.desc}. ${it?.desc ?? ""}${enemy.weak > 0 ? ` (약화 ${enemy.weak} 적용 중: 실제 피해 약 25% 감소)` : ""}`,
    });
  };

  const poisonStacks = combat.enemies[combat.target]?.poison ?? 0;

  const resource = useMemo(() => {
    switch (combat.char) {
      case "mk":
        return (
          <div className="min-w-0 flex-1">
            <Meter value={combat.core} max={100} color="#a855f7" label="코어" height={9} />
            <div className="mt-[2px] flex items-center justify-between text-[10px]">
              <button className="text-white/45 underline decoration-dotted" onClick={() => openStatus("core")}>
                100에서 각성
              </button>
              {combat.titan > 0 ? (
                <button className="anim-blink text-[#e9d5ff]" onClick={() => openStatus("titan")}>
                  타이탄 {combat.titan}턴
                </button>
              ) : (
                <span className="text-white/25">—</span>
              )}
            </div>
          </div>
        );
      case "ordinary":
        return (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-white/45">직전 무기</span>
              <span className="text-white/80">{combat.lastTag ?? "없음"}</span>
            </div>
            <div className="mt-1 flex items-center gap-1.5">
              <button className="tag-chip" onClick={() => openStatus("cycle")}>
                순환 {combat.cycle}
              </button>
              <span className="text-[10px] text-white/40">다음 보너스 {3 - (combat.cycle % 3)}회</span>
            </div>
          </div>
        );
      case "editb":
        return (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[10px]">
              <button className="text-white/45 underline decoration-dotted" onClick={() => openStatus("poison")}>
                대상 중독
              </button>
              <span style={{ color: "#c8ff3d" }}>{poisonStacks} 스택</span>
            </div>
            <div className="mt-1 text-[10px] text-white/40">
              {poisonStacks >= POISON_SWEET_SPOT ? (
                <span className="anim-blink text-toxic">달콤한 독 +15%</span>
              ) : (
                `누적 부여 ${combat.poisonTotal}`
              )}
            </div>
          </div>
        );
      case "pudding":
        return (
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between text-[10px]">
              <button className="text-white/45 underline decoration-dotted" onClick={() => openStatus("dopamine")}>
                도파민
              </button>
              <span className="text-[#ff7ab8]">{combat.dopamine} 스택</span>
            </div>
            <div className="mt-1 text-[10px] text-white/40">
              투자 {Math.min(95, 45 + combat.investBonus)}%
              {combat.player.hp <= combat.player.maxHp / 2 ? (
                <button className="ml-1 anim-blink text-[#ff7ab8]" onClick={() => openStatus("frenzy")}>
                  폭주 1.4×
                </button>
              ) : null}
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

      {transformFlash ? <div className="anim-flash pointer-events-none absolute inset-0 z-40 bg-white" /> : null}

      {/* 하단 64px은 Netlify 배지(모바일 188×64)가 덮는 영역 — 컨트롤을 올려 둔다. */}
      <div className="relative z-10 mx-auto flex h-full max-w-5xl flex-col px-2 pb-[64px] sm:px-4">
        {/* 상단 바 */}
        <div data-ui="topbar" className="flex shrink-0 items-center justify-between gap-2 py-1.5">
          <div className="min-w-0">
            <div className="truncate text-[9.5px] uppercase tracking-[0.16em]" style={{ color: "#c084fc" }}>
              {actLabel}
            </div>
            <div className="truncate text-[11px] text-white/60">{floorLabel}</div>
          </div>
          <div className="flex items-center gap-1">
            <button className="btn-pixel btn-ghost px-2 py-[3px] text-[10px]" onClick={onCodex} aria-label="도감">
              도감
            </button>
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
            className="shrink-0 px-1.5 py-[2px] text-[9.5px] font-bold"
            style={{ background: "rgba(240,180,41,0.12)", boxShadow: "inset 0 0 0 1px rgba(240,180,41,0.4)", color: "#f0b429" }}
            onClick={() => setRelicInfo(true)}
            aria-label="유물 설명"
          >
            ★ {combat.relics.length}
          </button>
          {combat.relics.map((id, i) => (
            <button
              key={`${id}-${i}`}
              className="shrink-0 px-1 text-[13px] leading-none transition-transform active:scale-90"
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
            className="anim-banner-in mb-1 shrink-0 px-2.5 py-1.5"
            style={{
              background: "linear-gradient(180deg, #2b0f1c 0%, #150912 100%)",
              boxShadow: "inset 0 0 0 2px rgba(224,53,79,0.55)",
              borderLeft: "3px solid #e0354f",
            }}
          >
            <div className="flex items-center gap-1.5">
              <span className="anim-blink text-[11px] leading-none text-blood">✥</span>
              <span className="text-[9px] uppercase tracking-[0.18em] text-blood/80 sm:text-[10px]">Rule Maker</span>
              <span className="text-[12px] font-bold leading-tight text-white sm:text-[12.5px]">{rule.label}</span>
            </div>
            <div className="mt-[3px] pl-[17px] text-[10.5px] leading-snug text-white/60 sm:text-[11px]">{rule.desc}</div>
          </div>
        ) : null}

        {/* 전장 */}
        <div data-ui="field" className="relative min-h-0 flex-1">
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1 pb-1">
            {/* 플레이어 */}
            <div className="relative flex min-w-0 flex-col items-center">
              <div className="mb-1 text-center">
                <div className="truncate text-[11.5px] font-bold" style={{ color: char.accent }}>
                  {char.name}
                  {combat.titan > 0 ? " · 타이탄" : ""}
                </div>
                <div className="mx-auto w-[104px] sm:w-[124px]">
                  <Meter value={combat.player.hp} max={combat.player.maxHp} color="#e0354f" label="HP" height={9} />
                  <div className="mt-[2px] flex min-h-[16px] flex-wrap justify-center gap-1">
                    {combat.player.block > 0 ? (
                      <StatusChip icon="🛡" value={combat.player.block} color="#7dd3fc" label="방어도 설명" onClick={() => openStatus("block")} />
                    ) : null}
                    {combat.player.strength > 0 ? (
                      <StatusChip icon="💪" value={combat.player.strength} color="#f0b429" label="힘 설명" onClick={() => openStatus("strength")} />
                    ) : null}
                    {combat.player.reflect > 0 ? (
                      <StatusChip icon="🪞" value={combat.player.reflect} color="#e9d5ff" label="반사 설명" onClick={() => openStatus("reflect")} />
                    ) : null}
                    {combat.player.thorns > 0 ? (
                      <StatusChip icon="🦔" value={combat.player.thorns} color="#c8ff3d" label="가시 설명" onClick={() => openStatus("thorns")} />
                    ) : null}
                    {combat.player.weak > 0 ? (
                      <StatusChip icon="▼" value={combat.player.weak} color="#9aa0b8" label="약화 설명" onClick={() => openStatus("weak")} />
                    ) : null}
                  </div>
                </div>
              </div>
              <div className="anim-idle relative">
                <div className={playerLunge ? "anim-lunge" : ""}>
                  <div className="relative">
                    <img
                      src={sprite}
                      alt={char.name}
                      className={`pixel hero-sprite w-auto object-contain ${playerFx ? "anim-hit" : ""}`}
                      style={{ filter: `drop-shadow(0 0 14px ${combat.titan > 0 ? "#a855f7" : char.accent}66)` }}
                    />
                    {playerFx ? (
                      <img
                        src={sprite}
                        alt=""
                        aria-hidden
                        className="anim-hitflash pointer-events-none absolute inset-0 pixel hero-sprite w-auto object-contain"
                        style={{ filter: "brightness(0) invert(1) sepia(1) saturate(6) hue-rotate(-40deg)" }}
                      />
                    ) : null}
                    {shield ? <div className="anim-shield pointer-events-none absolute inset-[-8px]" /> : null}
                    {floats
                      .filter((f) => f.where === "player")
                      .map((f) => (
                        <div
                          key={f.id}
                          className="anim-float pointer-events-none absolute left-1/2 top-4 whitespace-nowrap font-arcade text-[13px]"
                          style={{ color: f.color, textShadow: "0 1px 2px #000" }}
                        >
                          {f.text}
                        </div>
                      ))}
                    {sparks.map((s) => (
                      <span
                        key={s.key}
                        className="anim-spark pointer-events-none absolute left-1/2 top-1/2 text-[12px]"
                        style={
                          {
                            color: s.color,
                            animationDelay: `${s.delay}ms`,
                            "--dx": `${s.dx}px`,
                            "--dy": `${s.dy}px`,
                          } as CSSProperties
                        }
                      >
                        ✦
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 적 */}
            <div className="flex min-w-0 items-end justify-end gap-1.5 sm:gap-5">
              {combat.enemies.map((enemy, idx) => {
                const isTarget = combat.target === idx && !enemy.dead;
                const highlight = (targeting || potionPending !== null) && !enemy.dead;
                const fxKind = hitFx[enemy.key];
                return (
                  <div key={enemy.key} className="flex min-w-0 flex-col items-center">
                    {!enemy.dead ? <IntentBadge enemy={enemy} onTap={() => openIntent(enemy)} /> : <div className="h-[32px]" />}
                    <button
                      className={`relative mt-1 bg-transparent ${highlight ? "cursor-pointer" : ""}`}
                      onClick={() => clickEnemy(idx)}
                      aria-label={`${enemy.name} 선택`}
                    >
                      <div className={`anim-idle ${enemyLunge[enemy.key] ? "anim-lunge-left" : ""}`} style={{ animationDelay: `${idx * 0.4}s` }}>
                        <div className="relative">
                          <img
                            src={enemy.sprite}
                            alt={enemy.name}
                            className={`pixel w-auto object-contain transition-opacity ${enemy.boss ? "boss-sprite" : "mob-sprite"} ${
                              enemy.dead ? "opacity-25 grayscale" : ""
                            } ${fxKind === "hit" ? "anim-hit" : ""} ${highlight ? "anim-pulse" : ""}`}
                            style={{
                              filter: enemy.boss
                                ? "drop-shadow(0 0 16px rgba(224,53,79,0.6))"
                                : isTarget
                                  ? "drop-shadow(0 0 10px rgba(255,209,102,0.7))"
                                  : undefined,
                            }}
                          />
                          {fxKind ? (
                            <img
                              src={enemy.sprite}
                              alt=""
                              aria-hidden
                              className={`anim-hitflash pointer-events-none absolute inset-0 pixel w-auto object-contain ${enemy.boss ? "boss-sprite" : "mob-sprite"}`}
                              style={{
                                filter:
                                  fxKind === "poison"
                                    ? "brightness(0) invert(1) sepia(1) saturate(8) hue-rotate(30deg)"
                                    : "brightness(0) invert(1)",
                              }}
                            />
                          ) : null}
                        </div>
                      </div>
                      {floats
                        .filter((f) => f.where === "enemy" && f.enemyKey === enemy.key)
                        .map((f) => (
                          <div
                            key={f.id}
                            className={`anim-float pointer-events-none absolute left-1/2 top-2 whitespace-nowrap font-arcade ${f.big ? "text-[16px]" : "text-[13px]"}`}
                            style={{ color: f.color, textShadow: "0 1px 2px #000" }}
                          >
                            {f.text}
                          </div>
                        ))}
                      {highlight ? <div className="pointer-events-none absolute inset-0" style={{ boxShadow: "inset 0 0 0 2px rgba(240,180,41,0.75)" }} /> : null}
                      {isTarget && combat.enemies.length > 1 ? (
                        <div className="pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 text-[10px] text-amber-300">▼</div>
                      ) : null}
                    </button>
                    <div className="mt-1 w-[82px] text-center sm:w-[112px]">
                      <div className="truncate text-[10.5px] text-white/75">{enemy.name}</div>
                      <Meter value={enemy.hp} max={enemy.maxHp} color={enemy.boss ? "#e0354f" : "#f0b429"} height={7} />
                      <div className="font-arcade text-[8px] text-white/50">
                        {enemy.hp}/{enemy.maxHp}
                      </div>
                      <div className="mt-[1px] flex min-h-[16px] flex-wrap justify-center gap-1">
                        {enemy.block > 0 ? (
                          <StatusChip icon="🛡" value={enemy.block} color="#7dd3fc" label="방어도 설명" onClick={() => openStatus("block")} />
                        ) : null}
                        {enemy.poison > 0 ? (
                          <StatusChip icon="☠" value={enemy.poison} color="#c8ff3d" label="중독 설명" onClick={() => openStatus("poison")} />
                        ) : null}
                        {enemy.weak > 0 ? (
                          <StatusChip icon="▼" value={enemy.weak} color="#9aa0b8" label="약화 설명" onClick={() => openStatus("weak")} />
                        ) : null}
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
                className="max-w-[94%] truncate px-2 py-[2px] text-[10.5px] leading-tight"
                style={{
                  background: "rgba(11,12,20,0.62)",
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
          <button
            className="font-arcade flex h-9 w-9 shrink-0 items-center justify-center text-[14px] sm:h-10 sm:w-10"
            style={{ background: "radial-gradient(circle at 40% 30%, #c084fc, #4c1d95)", boxShadow: "inset 0 0 0 2px #e9d5ff, 0 0 12px rgba(168,85,247,0.55)" }}
            onClick={() =>
              setInfo({ title: "에너지", icon: "◈", color: "#c084fc", desc: "카드 사용에 쓰는 자원. 턴 시작에 최대치까지 회복되며, 남은 에너지는 대부분 사라진다(MK는 코어로 전환)." })
            }
            aria-label="에너지 설명"
          >
            {combat.player.energy}
          </button>
          <div className="shrink-0 text-[9.5px] leading-tight text-white/40">
            에너지
            <br />
            <span className="font-arcade text-[8px]">T{combat.turn}</span>
          </div>
          <div className="h-7 w-px shrink-0 bg-white/10" />
          {resource}
          <div className="flex shrink-0 items-center gap-1">
            <button className="btn-pixel btn-ghost px-1.5 py-[3px] text-[9.5px] sm:text-[10px]" onClick={() => onOpenDeck(combat.drawPile, "드로우 더미")} aria-label="드로우 더미">
              드로우 {combat.drawPile.length}
            </button>
            <button className="btn-pixel btn-ghost px-1.5 py-[3px] text-[9.5px] sm:text-[10px]" onClick={() => onOpenDeck(combat.discardPile, "버린 더미")} aria-label="버린 더미">
              버림 {combat.discardPile.length}
            </button>
          </div>
        </div>

        {/* 포션 슬롯 + 턴 종료 */}
        <div data-ui="potionbar" className="mb-1 flex shrink-0 items-center gap-1.5 px-0.5">
          <div className="flex min-w-0 flex-1 gap-1 sm:max-w-[420px]">
            {Array.from({ length: combat.potionSlots }, (_, i) => {
              const id = combat.potions[i];
              const def = id ? POTIONS[id] : undefined;
              const pending = potionPending === i;
              return (
                <div key={i} className="relative min-w-0 flex-1">
                  <button
                    className="flex h-9 w-full items-center gap-1 px-1 text-left text-[9.5px] leading-tight sm:text-[10px]"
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
          <button
            data-ui="endbtn"
            className="btn-pixel btn-primary ml-auto shrink-0 px-2.5 py-2.5 text-[11.5px] sm:px-4 sm:text-[12.5px]"
            onClick={onEndTurn}
            disabled={combat.phase !== "player"}
          >
            턴 종료
          </button>
        </div>

        {/* 선택 안내 / 손패 넘김 안내 */}
        <div data-ui="hint" className="mb-1 flex min-h-[22px] shrink-0 items-center gap-1.5 px-2 py-1 text-[11px] leading-none">
          {pendingPotion ? (
            <div className="flex w-full items-center gap-1.5" style={{ background: `${pendingPotion.color}24`, boxShadow: `inset 0 0 0 1px ${pendingPotion.color}99`, padding: "4px 6px" }}>
              <span className="font-arcade text-[8px]" style={{ color: pendingPotion.color }}>
                TARGET
              </span>
              <span className="min-w-0 flex-1 truncate text-white/85">{pendingPotion.name}</span>
              <span className="anim-blink" style={{ color: pendingPotion.color }}>
                적을 탭해 사용
              </span>
            </div>
          ) : selected !== null && selectedDef ? (
            <div
              className="flex w-full items-center gap-1.5"
              style={{
                background: targeting ? "rgba(240,180,41,0.16)" : "rgba(168,85,247,0.16)",
                boxShadow: `inset 0 0 0 1px ${targeting ? "rgba(240,180,41,0.65)" : "rgba(168,85,247,0.65)"}`,
                padding: "4px 6px",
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
          ) : (
            <div className="flex w-full items-center justify-between text-[10px] text-white/35">
              <span>카드 2번 탭 또는 카드 선택 후 적 탭</span>
              {handOverflow ? <span className="anim-blink text-white/55">◀ 카드 {combat.hand.length}장 · 좌우로 밀기 ▶</span> : null}
            </div>
          )}
        </div>

        {/* 손패 */}
        <div className="relative shrink-0">
          <div data-ui="hand" ref={handRef} className={`hand-scroll flex w-full items-end gap-1.5 pb-1 ${handOverflow ? "" : "justify-center"}`}>
            {combat.hand.map((inst, idx) => {
              const def = CARDS[inst.id];
              const cost = def ? effectiveCost(combat, def, inst.upgraded) : 0;
              const playable = !!def && combat.player.energy >= cost && combat.phase === "player";
              return (
                <div key={inst.uid} data-card-uid={inst.uid} className="shrink-0">
                  <CardView
                    card={inst}
                    playable={playable}
                    selected={selected === idx}
                    costOverride={def && cost !== cardBaseCost(def, inst.upgraded) ? cost : undefined}
                    onClick={() => clickCard(idx)}
                  />
                </div>
              );
            })}
            {combat.hand.length === 0 ? <div className="py-8 text-[11.5px] text-white/25">손패가 비었다 — 턴 종료</div> : null}
          </div>
        </div>
      </div>

      {/* 날아가는 카드 */}
      {flyCards.map((f) => (
        <div
          key={f.key}
          className="anim-cardfly pointer-events-none fixed z-50 flex items-center justify-center px-1 text-center"
          style={{
            left: f.rect.left,
            top: f.rect.top,
            width: f.rect.width,
            height: f.rect.height,
            background: "linear-gradient(170deg, #241634 0%, #131421 100%)",
            boxShadow: `inset 0 0 0 2px ${f.color}, 0 0 24px ${f.color}aa`,
          }}
        >
          <span className="text-[11px] font-bold leading-tight text-white">{f.name}</span>
        </div>
      ))}

      {/* 상태/의도 설명 팝업 */}
      {info ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4" onClick={() => setInfo(null)}>
          <div className="pixel-frame w-full max-w-sm p-3.5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span className="text-[20px] leading-none" style={{ color: info.color }}>
                  {info.icon}
                </span>
                <h3 className="truncate text-[14px] font-bold" style={{ color: info.color }}>
                  {info.title}
                </h3>
              </div>
              <button className="btn-pixel btn-ghost shrink-0 px-2 py-1 text-[11px]" onClick={() => setInfo(null)}>
                닫기 ✕
              </button>
            </div>
            <p className="text-[12px] leading-relaxed text-white/80">{info.desc}</p>
            <div className="mt-2 text-[10px] text-white/30">도감 → 상태이상 탭에서 전부 볼 수 있다.</div>
          </div>
        </div>
      ) : null}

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
                    <div className="text-[12.5px] font-bold" style={{ color: "#f0b429" }}>
                      {RELICS[id]?.name ?? id}
                    </div>
                    <div className="text-[11px] leading-relaxed text-white/70">{RELICS[id]?.desc}</div>
                    {RELICS[id]?.flavor ? <div className="mt-[2px] text-[10px] italic leading-snug text-white/35">{RELICS[id]?.flavor}</div> : null}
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
