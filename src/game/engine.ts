import { CARDS, WEAPON_POOL, cardBaseCost, cardEffects } from "./cards";
import { ENEMIES, type EnemyTemplate } from "./enemies";
import { RELICS } from "./relics";
import { POTIONS } from "./potions";
import { RULES, RULE_POOL } from "./rules";
import type {
  ActiveRule,
  CardDef,
  CardInstance,
  CharId,
  CombatState,
  Enemy,
  FxKind,
  LogLine,
  WeaponTag,
} from "./types";

export const HAND_LIMIT = 10;
export const DRAW_PER_TURN = 5;
export const TITAN_FLAT = 4;
export const TITAN_REFLECT = 6;
export const CORE_ON_ATTACK = 6;
export const CORE_PER_ENERGY = 14;
export const POISON_SWEET_SPOT = 8;
export const POISON_DECAY = 3;

/* ───────────────────────── 유틸 ───────────────────────── */

function clone<T>(v: T): T {
  if (typeof structuredClone === "function") return structuredClone(v);
  return JSON.parse(JSON.stringify(v)) as T;
}

export function rnd(s: CombatState): number {
  s.rng = (s.rng * 1664525 + 1013904223) >>> 0;
  return s.rng / 4294967296;
}

function shuffle<T>(arr: T[], s: CombatState): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd(s) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function log(s: CombatState, text: string, tone: LogLine["tone"] = "info") {
  s.log.push({ id: s.seq++, text, tone });
  if (s.log.length > 40) s.log.splice(0, s.log.length - 40);
}

function fx(
  s: CombatState,
  kind: FxKind,
  target: "player" | "enemy" | "all",
  amount?: number,
  enemyKey?: string,
  text?: string,
) {
  s.fx.push({ id: s.seq++, kind, target, amount, enemyKey, text });
  if (s.fx.length > 24) s.fx.splice(0, s.fx.length - 24);
}

function hasRule(s: CombatState, id: string): boolean {
  return s.rules.some((r) => r.id === id);
}

export function hasRelic(s: { relics: string[] }, id: string): boolean {
  return s.relics.includes(id);
}

function relicValue(
  s: { relics: string[] },
  field:
    | "energyBonus"
    | "drawBonus"
    | "startDopamine"
    | "startReflect"
    | "startBlock"
    | "startStrength"
    | "startPoisonAll"
    | "goldBonus"
    | "startHeal",
): number {
  return s.relics.reduce((acc, id) => acc + (RELICS[id]?.[field] ?? 0), 0);
}

/* ───────────────────────── 생성 ───────────────────────── */

export interface NewCombatOptions {
  char: CharId;
  deck: CardInstance[];
  enemyKeys: string[];
  seed: number;
  hp: number;
  maxHp: number;
  relics: string[];
  potions?: string[];
  potionSlots?: number;
  gold?: number;
}

export function makeInst(id: string, upgraded = false, uid?: string): CardInstance {
  return { uid: uid ?? `${id}-${Math.random().toString(36).slice(2, 9)}`, id, upgraded };
}

export function enemyFromTemplate(t: EnemyTemplate, index: number): Enemy {
  return {
    key: `${t.key}-${index}`,
    name: index > 0 ? `${t.name} ${index + 1}` : t.name,
    sprite: t.sprite,
    hp: t.hp,
    maxHp: t.hp,
    block: 0,
    poison: 0,
    weak: 0,
    intent: t.pattern[0],
    turn: 0,
    elite: t.elite,
    boss: t.boss,
    dead: false,
    ruleMaker: t.ruleMaker,
  };
}

export function createCombat(o: NewCombatOptions): CombatState {
  const energyBonus = relicValue({ relics: o.relics }, "energyBonus");
  const startDopamine = relicValue({ relics: o.relics }, "startDopamine");
  const startReflect = relicValue({ relics: o.relics }, "startReflect");
  const startHeal = relicValue({ relics: o.relics }, "startHeal");
  const startStrength = relicValue({ relics: o.relics }, "startStrength");
  const startPoisonAll = relicValue({ relics: o.relics }, "startPoisonAll");
  const greedyBlock = o.relics.includes("greedy_hand") ? Math.floor((o.gold ?? 0) / 25) : 0;
  const startBlock = relicValue({ relics: o.relics }, "startBlock") + greedyBlock;

  const state: CombatState = {
    seed: o.seed >>> 0,
    rng: o.seed >>> 0,
    char: o.char,
    phase: "player",
    turn: 0,
    player: {
      hp: Math.min(o.maxHp, o.hp + startHeal),
      maxHp: o.maxHp,
      block: 0,
      energy: 3 + energyBonus,
      maxEnergy: 3 + energyBonus,
      reflect: startReflect,
      thorns: 0,
      weak: 0,
      strength: startStrength,
    },
    enemies: o.enemyKeys.map((k, i) => enemyFromTemplate(ENEMIES[k], i)),
    hand: [],
    drawPile: [],
    discardPile: [],
    exhaustPile: [],
    core: o.char === "mk" ? 25 : 0,
    titan: 0,
    lastTag: null,
    cycle: 0,
    dopamine: startDopamine,
    investBonus: 0,
    attackerHits: 0,
    rules: [],
    cardsPlayedThisTurn: 0,
    cardsPlayedTotal: 0,
    skillsPlayed: 0,
    attacksPlayed: 0,
    zeroCostPlayed: 0,
    forcedEnd: false,
    fx: [],
    log: [],
    seq: 1,
    gold: o.gold ?? 0,
    goldEarned: 0,
    target: 0,
    poisonTotal: 0,
    frenzy: false,
    relics: [...o.relics],
    potions: [...(o.potions ?? [])],
    potionSlots: o.potionSlots ?? 3,
    counters: {},
    firstTurnDone: false,
    stage: 0,
  };

  if (hasRelic(state, "solomon_thread")) {
    for (const e of state.enemies) e.weak += 1;
  }
  if (startPoisonAll > 0) {
    for (const e of state.enemies) {
      e.poison += startPoisonAll;
      fx(state, "poison", "enemy", startPoisonAll, e.key);
    }
    log(state, `역병의 씨앗: 모든 적 중독 +${startPoisonAll}`, "good");
  }


  const deck = o.deck.map((c, i) => ({ ...c, uid: c.uid || `${c.id}-${i}` }));
  state.drawPile = shuffle(deck, state);
  log(state, "전투 시작", "info");
  startPlayerTurn(state, true);
  if (startBlock > 0) {
    state.player.block += startBlock;
    fx(state, "block", "player", startBlock);
    log(state, greedyBlock > 0 ? `탐욕의 손: 방어도 +${greedyBlock}` : `방어도 ${startBlock}로 시작`, "good");
  }
  return state;
}

/* ───────────────────────── 턴 ───────────────────────── */

export function startPlayerTurn(s: CombatState, first = false) {
  s.turn += 1;
  s.cardsPlayedThisTurn = 0;
  s.forcedEnd = false;
  s.player.block = 0;
  s.player.thorns = 0;
  if (!first) s.player.reflect = 0;
  s.counters.firstAttackUsed = 0;
  s.counters.firstAttackWeakened = 0;
  s.counters.firstSkillDrawn = 0;

  // 철벽: 지난 턴 방어도 15 이상이었다면 방어도 5를 이어받는다
  const carry = s.counters.ironwallCarry ?? 0;
  if (hasRelic(s, "iron_wall")) {
    s.counters.ironwallCarry = 0;
    if (carry > 0) {
      s.player.block += carry;
      fx(s, "block", "player", carry);
      log(s, `철벽: 방어도 ${carry} 유지`, "good");
    }
  }
  // 고통 엔진: 체력 30% 이하에서 턴 시작 방어도
  if (hasRelic(s, "pain_engine") && s.player.hp <= s.player.maxHp * 0.3) {
    s.player.block += 6;
    fx(s, "block", "player", 6);
    log(s, "고통 엔진: 방어도 +6", "good");
  }

  // 규칙파괴자 보스만 매 턴 규칙을 바꾼다
  if (s.enemies.some((e) => e.boss && e.ruleMaker && !e.dead)) {
    const id = RULE_POOL[Math.floor(rnd(s) * RULE_POOL.length)];
    const rule: ActiveRule = RULES[id];
    s.rules = [rule];
    fx(s, "rule", "all", undefined, undefined, rule.label);
    log(s, `Mystery의 규칙 개정: ${rule.label}`, "bad");
  } else {
    s.rules = [];
  }

  let energy = s.player.maxEnergy;
  if (hasRule(s, "energy_minus")) energy -= 1;
  if (first) {
    energy += s.relics.reduce((a, id) => a + (RELICS[id]?.firstTurnEnergy ?? 0), 0);
  }
  s.player.energy = Math.max(0, energy);

  let draw = DRAW_PER_TURN + relicValue(s, "drawBonus");
  if (first) draw += s.relics.reduce((a, id) => a + (RELICS[id]?.firstTurnDraw ?? 0), 0);
  if (hasRule(s, "draw_minus")) draw -= 1;
  s.player.weak = Math.max(0, s.player.weak);

  drawCards(s, Math.max(1, draw));
  s.firstTurnDone = true;
  log(s, `${s.turn}턴 시작`, "info");
}

export function drawCards(s: CombatState, n: number) {
  for (let i = 0; i < n; i += 1) {
    if (s.hand.length >= HAND_LIMIT) {
      log(s, "손패가 가득 찼다", "bad");
      return;
    }
    if (s.drawPile.length === 0) {
      if (s.discardPile.length === 0) return;
      s.drawPile = shuffle(s.discardPile, s);
      s.discardPile = [];
      log(s, "버린 더미를 재순환", "info");
      if (hasRelic(s, "cyclone_gear")) {
        log(s, "순환의 톱니: 드로우 +2", "good");
        drawCards(s, 2);
      }
    }
    const card = s.drawPile.pop();
    if (card) s.hand.push(card);
  }
}

/* ───────────────────────── 코스트 ───────────────────────── */

export function effectiveCost(s: CombatState, def: CardDef, upgraded = false): number {
  let cost = cardBaseCost(def, upgraded);
  if (cost > 0 && cost % 2 === 1 && hasRule(s, "odd_cost_up")) cost += 1;
  if (cost > 0 && cost % 2 === 0 && hasRule(s, "even_cost_up")) cost += 1;
  return cost;
}

export function canPlay(s: CombatState, card: CardInstance): boolean {
  const def = CARDS[card.id];
  if (!def) return false;
  return s.phase === "player" && s.player.energy >= effectiveCost(s, def, card.upgraded);
}

/* ───────────────────────── 피해 ───────────────────────── */

function vulnerableEnemy(s: CombatState): Enemy | undefined {
  const target = s.enemies[s.target];
  if (target && !target.dead) return target;
  return s.enemies.find((e) => !e.dead);
}

function dealDamageToEnemy(s: CombatState, enemy: Enemy, amount: number): number {
  if (enemy.dead || amount <= 0) return 0;
  let rest = amount;
  if (enemy.block > 0) {
    const absorbed = Math.min(enemy.block, rest);
    enemy.block -= absorbed;
    rest -= absorbed;
  }
  enemy.hp = Math.max(0, enemy.hp - rest);
  fx(s, "hit", "enemy", rest, enemy.key);
  if (enemy.hp <= 0) {
    enemy.dead = true;
    log(s, `${enemy.name} 처치`, "good");
    if (hasRelic(s, "vamp_fang")) {
      const before = s.player.hp;
      s.player.hp = Math.min(s.player.maxHp, s.player.hp + 4);
      if (s.player.hp > before) {
        fx(s, "heal", "player", s.player.hp - before);
        log(s, "흡혈 이빨: 체력 +4", "good");
      }
    }
    if (hasRelic(s, "marionette_hand")) {
      s.player.energy += 1;
      drawCards(s, 1);
      log(s, "꼭두각시 손: 에너지 +1, 드로우 +1", "good");
    }
  }
  return rest;
}

function hurtPlayer(s: CombatState, amount: number, source?: Enemy) {
  if (amount <= 0) return;
  let rest = amount;
  if (s.player.block > 0) {
    const absorbed = Math.min(s.player.block, rest);
    s.player.block -= absorbed;
    rest -= absorbed;
    if (absorbed > 0) fx(s, "block", "player", absorbed);
  }
  if (rest > 0) {
    s.player.hp = Math.max(0, s.player.hp - rest);
    fx(s, "enemy_hit", "player", rest, source?.key);
    log(s, `${source ? source.name : "적"}의 공격! 피해 ${rest}`, "bad");
    if (hasRelic(s, "blood_pact")) {
      s.player.block += 4;
      fx(s, "block", "player", 4);
      log(s, "혈서 계약: 방어도 +4", "good");
    }
  }
  // 반사 & 가시
  if (source && !source.dead) {
    const reflect = (s.titan > 0 ? TITAN_REFLECT : 0) + s.player.reflect;
    if (reflect > 0) {
      dealDamageToEnemy(s, source, reflect);
      log(s, `피해 반사 ${reflect}`, "good");
      if (hasRelic(s, "thornmail")) {
        s.player.block += 2;
        log(s, "가시 갑옷: 방어도 +2", "good");
      }
      if (hasRelic(s, "dopaminepump")) s.dopamine += 1;
    }
    if (s.player.thorns > 0) {
      source.poison += s.player.thorns;
      fx(s, "poison", "enemy", s.player.thorns, source.key);
      log(s, `${source.name}에게 중독 +${s.player.thorns}`, "good");
      if (hasRelic(s, "dopaminepump")) s.dopamine += 1;
    }
  }
}

function damageMultiplier(s: CombatState): number {
  let m = 1;
  if (s.player.weak > 0) m *= 0.75;
  if (hasRule(s, "damage_down")) m *= 0.75;
  if (s.char === "pudding" && s.player.hp <= s.player.maxHp / 2) m *= 1.4;
  return m;
}

/* ───────────────────────── 카드 ───────────────────────── */

export function playCard(state: CombatState, handIndex: number, targetIndex?: number): CombatState {
  const s = clone(state);
  if (s.phase !== "player") return s;
  const inst = s.hand[handIndex];
  if (!inst) return s;
  const def = CARDS[inst.id];
  if (!def) return s;

  const cost = effectiveCost(s, def, inst.upgraded);
  if (s.player.energy < cost) {
    log(s, "에너지가 부족하다", "bad");
    return s;
  }
  if (targetIndex !== undefined && s.enemies[targetIndex] && !s.enemies[targetIndex].dead) {
    s.target = targetIndex;
  }

  s.player.energy -= cost;
  s.hand.splice(handIndex, 1);
  if (def.type === "attack") s.attacksPlayed += 1;
  if (def.type === "skill") s.skillsPlayed += 1;
  if (cost === 0) s.zeroCostPlayed += 1;
  resolveCard(s, def, inst);

  if (def.exhaust) {
    s.exhaustPile.push(inst);
  } else {
    s.discardPile.push(inst);
  }

  s.cardsPlayedThisTurn += 1;
  s.cardsPlayedTotal += 1;

  // 풍차: 손패가 비면 1장 드로우
  if (s.hand.length === 0 && hasRelic(s, "windmill")) {
    drawCards(s, 1);
    log(s, "풍차: 드로우 +1", "good");
  }

  // 유물 시너지: 3번째 카드 / 4장마다 / 스킬·공격 누적
  if (s.cardsPlayedThisTurn === 3 && hasRelic(s, "metronome")) {
    s.player.energy += 1;
    log(s, "메트로놈: 에너지 +1", "good");
  }
  if (s.cardsPlayedThisTurn === 4 && hasRelic(s, "court_record")) {
    s.player.energy += 1;
    log(s, "법정 기록: 에너지 +1", "good");
  }
  if (s.cardsPlayedTotal % 4 === 0 && hasRelic(s, "verdict_seal")) {
    s.player.block += 5;
    fx(s, "block", "player", 5);
    log(s, "판결 인장: 방어도 +5", "good");
  }
  if (def.type === "skill" && s.skillsPlayed % 3 === 0 && hasRelic(s, "skillbook")) {
    s.player.energy += 1;
    log(s, "스킬북: 에너지 +1", "good");
  }
  if (def.type === "attack" && s.attacksPlayed % 3 === 0 && hasRelic(s, "ambition_core")) {
    s.player.energy += 1;
    log(s, "야망의 동력로: 에너지 +1", "good");
  }
  if (hasRule(s, "three_cards_stop") && s.cardsPlayedThisTurn >= 3) {
    s.forcedEnd = true;
    log(s, "규칙: 3장 사용 — 강제 턴 종료", "bad");
  }

  if (s.enemies.every((e) => e.dead)) {
    finishWin(s);
  }
  if (s.player.hp <= 0) {
    s.phase = "lost";
  }
  return s;
}

function resolveCard(s: CombatState, def: CardDef, inst: CardInstance) {
  const up = inst.upgraded;
  const effects = cardEffects(def, up);
  const dmgFlat =
    (s.titan > 0 ? TITAN_FLAT : 0) +
    (s.char === "pudding" ? Math.floor(s.dopamine / 2) : 0) +
    s.player.strength;
  const blockFlat = (up && !def.up ? 3 : 0) + (s.titan > 0 ? TITAN_FLAT : 0);
  let tagBonus = 0;

  if (def.tag) {
    if (def.tag && s.lastTag && def.tag !== s.lastTag && s.char === "ordinary") {
      s.cycle += 1;
      tagBonus = 5;
      log(s, `무기 순환 ${s.cycle} (${s.lastTag}→${def.tag}) 피해 +5`, "good");
      if (s.cycle % 3 === 0) {
        if (s.cycle % 6 === 0) {
          drawCards(s, 1);
          log(s, "3순환 보너스: 드로우 +1", "good");
        } else {
          s.player.energy += 1;
          log(s, "3순환 보너스: 에너지 +1", "good");
        }
      }
    }
    s.lastTag = def.tag;
  }

  if (def.type === "attack") {
    s.attackerHits += 1;
    // 실끊기 가위: 매 턴 첫 공격이 대상을 약화
    if (hasRelic(s, "string_cutter") && !s.counters.firstAttackWeakened) {
      const first = vulnerableEnemy(s);
      if (first) {
        first.weak += 1;
        s.counters.firstAttackWeakened = 1;
        log(s, `실끊기 가위: ${first.name} 약화 1`, "good");
      }
    }
    if (s.char === "mk") {
      const before = s.core;
      s.core = Math.min(100, s.core + CORE_ON_ATTACK);
      if (s.core !== before) log(s, `코어 충전 +${s.core - before} (${s.core}/100)`, "info");
    }
    if (s.char === "editb") {
      const third = s.attackerHits % 3 === 0;
      const lucky = rnd(s) < 0.2;
      if (third || lucky) {
        const target = vulnerableEnemy(s);
        if (target) {
          const gain = 1;
          target.poison += gain;
          s.poisonTotal += gain;
          fx(s, "poison", "enemy", gain, target.key);
          log(s, `스팅어 클로: 중독 +${gain}`, "good");
        }
      }
    }
  }

  const cost = effectiveCost(s, def, up);

  for (const e of effects) {
    switch (e.kind) {
      case "damage": {
        const hits = e.hits ?? 1;
        let base = (e.amount ?? 0) + dmgFlat + tagBonus;
        if (cost === 0 && hasRelic(s, "zero_wire")) base += 2;
        if (inst.id === "eb_finale") {
          const t = vulnerableEnemy(s);
          base = (t?.poison ?? 0) * (up ? 4 : 3) + dmgFlat;
        }
        if (inst.id === "pd_burst") {
          base = s.dopamine * (up ? 7 : 5);
        }
        if (sniperBonus(s, hits)) base += 2;
        if (cost >= 3 && hasRelic(s, "amplifier")) base = Math.round(base * 1.3);
        base += goldBonusDamage(s);

        if (e.all) {
          for (const enemy of s.enemies) {
            if (enemy.dead) continue;
            for (let h = 0; h < hits; h += 1) {
              hitEnemy(s, enemy, base, h);
            }
          }
        } else {
          const target = vulnerableEnemy(s);
          if (target) {
            for (let h = 0; h < hits; h += 1) {
              if (target.dead) break;
              hitEnemy(s, target, base, h);
            }
          }
        }
        if (inst.id === "pd_burst") {
          log(s, `도파민 폭발! ${s.dopamine} × ${up ? 7 : 5} = ${Math.round(base * damageMultiplier(s))}`, "good");
          s.dopamine = 0;
        }
        if (inst.id === "mk_redscreen" && s.core >= 30) {
          s.core -= 30;
          const target = vulnerableEnemy(s);
          if (target) {
            dealDamageToEnemy(s, target, Math.round(20 * damageMultiplier(s)));
            log(s, "코어 30을 태워 피해 +20", "good");
          }
        }
        break;
      }
      case "block": {
        let amount = (e.amount ?? 0) + blockFlat;
        if (s.char === "pudding" && s.player.hp <= s.player.maxHp / 2) amount = Math.round(amount * 1.4);
        if (hasRelic(s, "bulwark_amp")) amount = Math.round(amount * 1.2);
        if (hasRule(s, "block_halved")) amount = Math.floor(amount / 2);
        s.player.block += amount;
        fx(s, "block", "player", amount);
        log(s, `방어도 +${amount}`, "info");
        break;
      }
      case "draw":
        drawCards(s, e.amount ?? 1);
        break;
      case "energy":
        s.player.energy += e.amount ?? 1;
        break;
      case "poison": {
        let amount = (e.amount ?? 0) + (up && !def.up ? 1 : 0);
        if (hasRelic(s, "toxic_sac")) amount += 1;
        if (hasRule(s, "poison_halved")) amount = Math.floor(amount / 2);
        if (amount <= 0) break;
        if (e.all) {
          for (const enemy of s.enemies) {
            if (enemy.dead) continue;
            enemy.poison += amount;
            s.poisonTotal += amount;
            fx(s, "poison", "enemy", amount, enemy.key);
          }
        } else {
          const target = vulnerableEnemy(s);
          if (target) {
            target.poison += amount;
            s.poisonTotal += amount;
            fx(s, "poison", "enemy", amount, target.key);
            log(s, `${target.name} 중독 +${amount}`, "good");
          }
        }
        break;
      }
      case "core": {
        const before = s.core;
        s.core = Math.min(100, s.core + (e.amount ?? 0));
        log(s, `코어 +${s.core - before} (${s.core}/100)`, "info");
        break;
      }
      case "dopamine":
        s.dopamine += e.amount ?? 1;
        log(s, `도파민 +${e.amount ?? 1} (${s.dopamine})`, "good");
        break;
      case "weaken": {
        const amount = e.amount ?? 1;
        if (e.all) {
          for (const enemy of s.enemies) {
            if (!enemy.dead) enemy.weak += amount;
          }
          log(s, `모든 적 약화 ${amount}`, "good");
        } else {
          const target = vulnerableEnemy(s);
          if (target) {
            target.weak += amount;
            log(s, `${target.name} 약화 ${target.weak}`, "good");
          }
        }
        break;
      }
      case "reflect":
        s.player.reflect += e.amount ?? 1;
        log(s, `피해 반사 +${e.amount ?? 1}`, "info");
        break;
      case "thorns":
        s.player.thorns += e.amount ?? 1;
        log(s, `가시 +${e.amount ?? 1} (피격 시 중독)`, "info");
        break;
      case "heal": {
        const amount = (e.amount ?? 0) + (up && !def.up ? 2 : 0);
        s.player.hp = Math.min(s.player.maxHp, s.player.hp + amount);
        fx(s, "heal", "player", amount);
        log(s, `체력 +${amount}`, "good");
        break;
      }
      case "hp_loss":
        s.player.hp = Math.max(0, s.player.hp - (e.amount ?? 0));
        break;
      case "contract": {
        const amount = Math.round((e.amount ?? 0) * (hasRelic(s, "midas_connection") ? 1.25 : 1));
        s.goldEarned += amount;
        log(s, `계약 성사! 골드 +${amount}`, "good");
        break;
      }
      case "invest": {
        if (e.amount === undefined) {
          s.investBonus += 25;
          log(s, "다음 투자 성공률 +25%", "good");
          break;
        }
        resolveInvest(s, inst.id, e.amount, up);
        break;
      }
      case "addCard": {
        const count = e.amount ?? 1;
        for (let i = 0; i < count; i += 1) {
          const cardId = WEAPON_POOL[Math.floor(rnd(s) * WEAPON_POOL.length)];
          const created = makeInst(cardId, false, `${cardId}-gen${s.seq++}`);
          if (e.to === "draw") s.drawPile.push(created);
          else if (e.to === "discard") s.discardPile.push(created);
          else if (s.hand.length < HAND_LIMIT) s.hand.push(created);
          else s.drawPile.push(created);
        }
        log(s, "차원 무기고: 무기 카드 생성", "good");
        break;
      }
      default:
        break;
    }
  }

  if (cost === 0 && hasRelic(s, "zerocore")) {
    s.player.block += 3;
    fx(s, "block", "player", 3);
    log(s, "제로코어: 방어도 +3", "good");
  }
  if (cost === 0) {
    if (hasRelic(s, "cheap_thrill")) {
      s.dopamine += 1;
      log(s, `값싼 쾌락: 도파민 +1 (${s.dopamine})`, "good");
    }
    if (hasRelic(s, "echo_chip") && s.zeroCostPlayed % 2 === 0) {
      drawCards(s, 1);
      log(s, "잔향 칩: 드로우 +1", "good");
    }
  }
  if (def.type === "skill" && hasRelic(s, "archive_records") && !s.counters.firstSkillDrawn) {
    s.counters.firstSkillDrawn = 1;
    drawCards(s, 1);
    log(s, "기록 보관소: 드로우 +1", "good");
  }
}

function sniperBonus(s: CombatState, hits: number): boolean {
  return hits === 1 && hasRelic(s, "sniper");
}

function goldBonusDamage(s: CombatState): number {
  if (!hasRelic(s, "goldstandard")) return 0;
  return Math.floor((s.gold + s.goldEarned) / 15);
}

function hitEnemy(s: CombatState, enemy: Enemy, base: number, hitIndex: number) {
  let raw = base;
  if (hitIndex === 0 && hasRelic(s, "puppet_string") && s.counters.firstAttackUsed === 0) {
    raw += 8;
    s.counters.firstAttackUsed = 1;
  }
  let m = damageMultiplier(s);
  if (enemy.weak > 0 && hasRelic(s, "shatteredmirror")) m *= 1.25;
  if (hasRelic(s, "iron_verdict")) m *= 1.1;
  if (hasRelic(s, "berserk_heart") && s.player.hp <= s.player.maxHp / 2) m *= 1.15;
  if (hasRelic(s, "venom_core") && enemy.poison >= 15) m *= 1.2;
  if (hasRelic(s, "executioner") && enemy.hp <= enemy.maxHp * 0.3) m *= 1.5;
  let per = Math.max(0, Math.round(raw * m));
  if (hasRelic(s, "combochip")) per += 1;
  dealDamageToEnemy(s, enemy, per);
}

function resolveInvest(s: CombatState, cardId: string, amount: number, upgraded = false) {
  const base = 0.4;
  const chance = Math.min(0.95, base + s.investBonus / 100);
  const roll = rnd(s);
  const success = roll < chance;
  s.investBonus = 0;
  if (success) {
    const dmg = Math.round(amount * 2 * damageMultiplier(s));
    const target = vulnerableEnemy(s);
    if (target) {
      dealDamageToEnemy(s, target, dmg);
    }
    s.goldEarned += Math.round((cardId === "pd_allin" ? 10 : 5) * (hasRelic(s, "midas_connection") ? 1.25 : 1));
    s.dopamine += 1;
    fx(s, "invest_ok", "player", dmg);
    log(s, `투자 성공! (${Math.round(chance * 100)}%) 피해 ${dmg}`, "good");
  } else {
    s.dopamine += cardId === "pd_allin" ? 4 : 3;
    if (cardId === "pd_allin") {
      const self = upgraded ? 4 : 6;
      s.player.hp = Math.max(0, s.player.hp - self);
      fx(s, "enemy_hit", "player", self);
    }
    fx(s, "invest_fail", "player");
    log(s, `투자 실패... 도파민 +${cardId === "pd_allin" ? 4 : 3}`, "bad");
  }
}

/* ───────────────────────── 포션 ───────────────────────── */

export function usePotion(state: CombatState, index: number, targetIndex?: number): CombatState {
  const s = clone(state);
  if (s.phase !== "player") return s;
  const id = s.potions[index];
  if (!id) return s;
  const def = POTIONS[id];
  if (!def) return s;

  if (targetIndex !== undefined && s.enemies[targetIndex] && !s.enemies[targetIndex].dead) {
    s.target = targetIndex;
  }

  for (const op of def.ops) {
    switch (op.op) {
      case "heal": {
        const amount = op.amount ?? 0;
        s.player.hp = Math.min(s.player.maxHp, s.player.hp + amount);
        fx(s, "heal", "player", amount);
        log(s, `${def.name}: 체력 +${amount}`, "good");
        break;
      }
      case "block": {
        const amount = op.amount ?? 0;
        s.player.block += hasRule(s, "block_halved") ? Math.floor(amount / 2) : amount;
        fx(s, "block", "player", amount);
        log(s, `${def.name}: 방어도 +${amount}`, "info");
        break;
      }
      case "poison": {
        let amount = op.amount ?? 0;
        if (hasRelic(s, "toxic_sac")) amount += 1;
        if (hasRule(s, "poison_halved")) amount = Math.floor(amount / 2);
        const target = vulnerableEnemy(s);
        if (target && amount > 0) {
          target.poison += amount;
          s.poisonTotal += amount;
          fx(s, "poison", "enemy", amount, target.key);
          log(s, `${def.name}: ${target.name} 중독 +${amount}`, "good");
        }
        break;
      }
      case "poison_all": {
        let amount = op.amount ?? 0;
        if (hasRelic(s, "toxic_sac")) amount += 1;
        if (hasRule(s, "poison_halved")) amount = Math.floor(amount / 2);
        if (amount <= 0) break;
        for (const enemy of s.enemies) {
          if (enemy.dead) continue;
          enemy.poison += amount;
          s.poisonTotal += amount;
          fx(s, "poison", "enemy", amount, enemy.key);
        }
        log(s, `${def.name}: 모든 적 중독 +${amount}`, "good");
        break;
      }
      case "damage_all": {
        const amount = op.amount ?? 0;
        for (const enemy of s.enemies) {
          if (!enemy.dead) dealDamageToEnemy(s, enemy, Math.round(amount * damageMultiplier(s)));
        }
        log(s, `${def.name}: 모든 적에게 피해 ${amount}`, "good");
        break;
      }
      case "energy":
        s.player.energy += op.amount ?? 1;
        log(s, `${def.name}: 에너지 +${op.amount ?? 1}`, "good");
        break;
      case "draw":
        drawCards(s, op.amount ?? 1);
        break;
      case "strength":
        s.player.strength += op.amount ?? 1;
        log(s, `${def.name}: 힘 +${op.amount ?? 1}`, "good");
        break;
      case "weak_all":
        for (const enemy of s.enemies) if (!enemy.dead) enemy.weak += op.amount ?? 1;
        break;
      case "cleanse":
        s.player.weak = 0;
        log(s, `${def.name}: 약화 해제`, "good");
        break;
      case "reflect":
        s.player.reflect += op.amount ?? 1;
        log(s, `${def.name}: 피해 반사 +${op.amount ?? 1}`, "info");
        break;
      case "dopamine":
        s.dopamine += op.amount ?? 1;
        log(s, `${def.name}: 도파민 +${op.amount ?? 1} (${s.dopamine})`, "good");
        break;
      case "hp_loss": {
        const amount = op.amount ?? 0;
        s.player.hp = Math.max(0, s.player.hp - amount);
        fx(s, "enemy_hit", "player", amount);
        log(s, `${def.name}: 체력 -${amount}`, "bad");
        break;
      }
      case "heal_per_relic": {
        const amount = Math.round(s.relics.length * (op.amount ?? 1));
        s.player.hp = Math.min(s.player.maxHp, s.player.hp + amount);
        fx(s, "heal", "player", amount);
        log(s, `${def.name}: 유물 ${s.relics.length}개 → 체력 +${amount}`, "good");
        break;
      }
      case "damage_per_relic": {
        const amount = Math.round(s.relics.length * (op.amount ?? 1));
        for (const enemy of s.enemies) {
          if (!enemy.dead) dealDamageToEnemy(s, enemy, Math.round(amount * damageMultiplier(s)));
        }
        log(s, `${def.name}: 유물 ${s.relics.length}개 → 전체 피해 ${amount}`, "good");
        break;
      }
      case "random_buff": {
        const roll = rnd(s);
        if (roll < 0.4) {
          s.player.hp = Math.min(s.player.maxHp, s.player.hp + 8);
          fx(s, "heal", "player", 8);
          log(s, `${def.name}: 행운! 체력 +8`, "good");
        } else if (roll < 0.7) {
          s.player.block += 12;
          fx(s, "block", "player", 12);
          log(s, `${def.name}: 행운! 방어도 +12`, "good");
        } else {
          s.player.energy += 1;
          drawCards(s, 2);
          fx(s, "potion", "player", undefined, undefined, "드로우 2");
          log(s, `${def.name}: 행운! 에너지 +1, 드로우 +2`, "good");
        }
        break;
      }
      default:
        break;
    }
  }

  s.potions.splice(index, 1);
  if (hasRelic(s, "extrabelt")) {
    s.player.block += 5;
    fx(s, "block", "player", 5);
    log(s, "포션 파우치: 방어도 +5", "good");
  }
  if (hasRelic(s, "alembic")) {
    for (const enemy of s.enemies) {
      if (enemy.dead) continue;
      enemy.poison += 2;
      s.poisonTotal += 2;
      fx(s, "poison", "enemy", 2, enemy.key);
    }
    log(s, "연금 증류기: 모든 적 중독 +2", "good");
  }
  if (hasRelic(s, "flask")) {
    s.player.energy += 1;
    log(s, "휴대용 플라스크: 에너지 +1", "good");
  }
  fx(s, "potion", "player", undefined, undefined, def.short);
  if (s.enemies.every((e) => e.dead)) finishWin(s);
  return s;
}

export function discardPotion(state: CombatState, index: number): CombatState {
  const s = clone(state);
  if (!s.potions[index]) return s;
  s.potions.splice(index, 1);
  return s;
}

/* ───────────────────────── 턴 종료 ───────────────────────── */

export function endTurn(state: CombatState): CombatState {
  const s = clone(state);
  if (s.phase !== "player") return s;

  // 예비 배터리: 남은 에너지 → 방어도
  if (hasRelic(s, "battery") && s.player.energy > 0) {
    const gain = s.player.energy * 3;
    s.player.block += gain;
    fx(s, "block", "player", gain);
    log(s, `예비 배터리: 남은 에너지 → 방어도 +${gain}`, "good");
  }

  // MK 유물: 남은 에너지 → 코어
  if (s.char === "mk") {
    const gain = s.player.energy * CORE_PER_ENERGY;
    if (gain > 0) {
      s.core = Math.min(100, s.core + gain);
      log(s, `창작자의 코어: 코어 +${gain} (${s.core}/100)`, "info");
    }
  }

  if (s.titan > 0) {
    s.titan -= 1;
    if (s.titan === 0) log(s, "타이탄 모드 종료", "info");
  }

  // 철벽: 방어도 15 이상을 남기고 턴을 끝내면 다음 턴 +5
  if (hasRelic(s, "iron_wall")) {
    s.counters.ironwallCarry = s.player.block >= 15 ? 5 : 0;
  }

  if (s.char === "mk" && s.core >= 100 && s.titan === 0) {
    s.core = 0;
    s.titan = 3;
    fx(s, "transform", "player");
    log(s, "코어 100 — 타이탄 TV맨 각성! (3턴)", "good");
  }

  s.discardPile.push(...s.hand);
  s.hand = [];
  s.phase = "enemy";

  for (const e of s.enemies) {
    if (e.dead) continue;
    // 중독 틱
    if (e.poison > 0) {
      let dmg = e.poison;
      if (e.poison >= POISON_SWEET_SPOT) dmg = Math.ceil(dmg * 1.15);
      if (hasRelic(s, "catalyst")) dmg = Math.ceil(dmg * 1.2);
      e.hp = Math.max(0, e.hp - dmg);
      const decay = hasRelic(s, "venomfang") ? 1 : POISON_DECAY;
      e.poison = Math.max(0, e.poison - decay);
      fx(s, "poison", "enemy", dmg, e.key);
      log(s, `${e.name} 중독 피해 ${dmg} (달콤한 독${e.poison + decay >= POISON_SWEET_SPOT ? " 발동" : ""})`, "good");
      if (e.hp <= 0) {
        e.dead = true;
        log(s, `${e.name} 중독사`, "good");
        continue;
      }
    }
    actIntent(s, e);
    if (s.player.hp <= 0) {
      s.phase = "lost";
      log(s, "패배...", "bad");
      return s;
    }
  }

  if (s.enemies.every((e) => e.dead)) {
    finishWin(s);
    return s;
  }

  s.phase = "player";
  if (s.player.weak > 0) s.player.weak -= 1;
  startPlayerTurn(s);
  return s;
}

function actIntent(s: CombatState, e: Enemy) {
  const weaken = e.weak > 0 ? 0.75 : 1;
  switch (e.intent.kind) {
    case "attack": {
      const dmg = Math.max(1, Math.round(e.intent.value * weaken));
      hurtPlayer(s, dmg, e);
      break;
    }
    case "attack_multi": {
      const hits = e.intent.hits ?? 2;
      for (let i = 0; i < hits; i += 1) {
        if (s.player.hp <= 0 || e.dead) break;
        hurtPlayer(s, Math.max(1, Math.round(e.intent.value * weaken)), e);
      }
      break;
    }
    case "block":
      e.block += e.intent.value;
      log(s, `${e.name} 방어도 +${e.intent.value}`, "info");
      break;
    case "buff":
      e.block += e.intent.value;
      e.weak = 0;
      log(s, `${e.name} 규칙 개정 — 방어도 +${e.intent.value}, 약화 해제`, "bad");
      break;
    case "debuff":
      s.player.weak += e.intent.value;
      log(s, `${e.name}의 방해 — 약화 ${e.intent.value}`, "bad");
      break;
    default:
      break;
  }
  e.turn += 1;
  const template = Object.values(ENEMIES).find((t) => e.key.startsWith(`${t.key}-`));
  if (template) {
    e.intent = template.pattern[e.turn % template.pattern.length];
  }
}

function finishWin(s: CombatState) {
  s.phase = "won";
  for (const e of s.enemies) {
    if (e.dead) continue;
    e.dead = true;
    e.hp = 0;
  }
  log(s, "승리!", "good");
}

/* ───────────────────────── 조회 헬퍼 ───────────────────────── */

export function deckSummary(s: CombatState) {
  return {
    hand: s.hand.length,
    draw: s.drawPile.length,
    discard: s.discardPile.length,
    exhaust: s.exhaustPile.length,
  };
}

export function tagLabel(tag: WeaponTag | null): string {
  return tag ?? "없음";
}
