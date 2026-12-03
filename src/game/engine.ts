import { CARDS, WEAPON_POOL } from "./cards";
import { ENEMIES, EnemyTemplate } from "./enemies";
import { RELICS } from "./relics";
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
export const CORE_PER_ENERGY = 18;
export const POISON_SWEET_SPOT = 8;
export const POISON_DECAY = 2;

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

/* ───────────────────────── 생성 ───────────────────────── */

export interface NewCombatOptions {
  char: CharId;
  deck: CardInstance[];
  enemyKeys: string[];
  seed: number;
  hp: number;
  maxHp: number;
  relics: string[];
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
  };
}

export function createCombat(o: NewCombatOptions): CombatState {
  const relicEnergy = o.relics.reduce((acc, r) => acc + (RELICS[r]?.energyBonus ?? 0), 0);
  const relicDraw = o.relics.reduce((acc, r) => acc + (RELICS[r]?.drawBonus ?? 0), 0);
  const startDopamine = o.relics.reduce((acc, r) => acc + (RELICS[r]?.startDopamine ?? 0), 0);
  const startReflect = o.relics.reduce((acc, r) => acc + (RELICS[r]?.startReflect ?? 0), 0);

  const state: CombatState = {
    seed: o.seed >>> 0,
    rng: o.seed >>> 0,
    char: o.char,
    phase: "player",
    turn: 0,
    player: {
      hp: o.hp,
      maxHp: o.maxHp,
      block: 0,
      energy: 3 + relicEnergy,
      maxEnergy: 3 + relicEnergy,
      reflect: startReflect,
      thorns: 0,
      weak: 0,
      strength: 0,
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
    forcedEnd: false,
    fx: [],
    log: [],
    seq: 1,
    goldEarned: 0,
    target: 0,
    poisonTotal: 0,
    frenzy: false,
    relics: [...o.relics],
  };

  // 보유 카드 중복 방지용 uid 재발급
  const deck = o.deck.map((c, i) => ({ ...c, uid: c.uid || `${c.id}-${i}` }));
  state.drawPile = shuffle(deck, state);
  log(state, "전투 시작", "info");
  startPlayerTurn(state, true);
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

  // 보스 규칙 재설정
  if (s.enemies.some((e) => e.boss && !e.dead)) {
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
  s.player.energy = Math.max(0, energy);

  const relicDraw = s.relics.reduce((acc, r) => acc + (RELICS[r]?.drawBonus ?? 0), 0);
  let draw = DRAW_PER_TURN + relicDraw;
  if (hasRule(s, "draw_minus")) draw -= 1;
  s.player.weak = Math.max(0, s.player.weak);

  drawCards(s, Math.max(1, draw));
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
    }
    const card = s.drawPile.pop();
    if (card) s.hand.push(card);
  }
}

/* ───────────────────────── 코스트 ───────────────────────── */

export function effectiveCost(s: CombatState, def: CardDef): number {
  let cost = def.cost;
  if (def.cost > 0 && def.cost % 2 === 1 && hasRule(s, "odd_cost_up")) cost += 1;
  if (def.cost > 0 && def.cost % 2 === 0 && hasRule(s, "even_cost_up")) cost += 1;
  return cost;
}

export function canPlay(s: CombatState, card: CardInstance): boolean {
  const def = CARDS[card.id];
  if (!def) return false;
  return s.phase === "player" && s.player.energy >= effectiveCost(s, def);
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
  }
  // 반사 & 가시
  if (source && !source.dead) {
    const reflect = (s.titan > 0 ? TITAN_REFLECT : 0) + s.player.reflect;
    if (reflect > 0) {
      dealDamageToEnemy(s, source, reflect);
      log(s, `피해 반사 ${reflect}`, "good");
    }
    if (s.player.thorns > 0) {
      source.poison += s.player.thorns;
      fx(s, "poison", "enemy", s.player.thorns, source.key);
      log(s, `${source.name}에게 중독 +${s.player.thorns}`, "good");
    }
  }
}

function damageMultiplier(s: CombatState): number {
  let m = 1;
  if (s.player.weak > 0) m *= 0.75;
  if (hasRule(s, "damage_down")) m *= 0.75;
  if (s.char === "pudding" && s.player.hp <= s.player.maxHp / 2) m *= 1.5;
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

  const cost = effectiveCost(s, def);
  if (s.player.energy < cost) {
    log(s, "에너지가 부족하다", "bad");
    return s;
  }
  if (targetIndex !== undefined && s.enemies[targetIndex] && !s.enemies[targetIndex].dead) {
    s.target = targetIndex;
  }

  s.player.energy -= cost;
  s.hand.splice(handIndex, 1);
  resolveCard(s, def, inst);

  if (def.exhaust) {
    s.exhaustPile.push(inst);
  } else {
    s.discardPile.push(inst);
  }

  s.cardsPlayedThisTurn += 1;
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
  const dmgFlat =
    (up ? 3 : 0) +
    (s.titan > 0 ? TITAN_FLAT : 0) +
    (s.char === "pudding" ? Math.floor(s.dopamine / 2) : 0);
  const blockFlat = (up ? 3 : 0) + (s.titan > 0 ? TITAN_FLAT : 0);
  let tagBonus = 0;

  if (def.tag) {
    if (def.tag && s.lastTag && def.tag !== s.lastTag && s.char === "ordinary") {
      s.cycle += 1;
      tagBonus = 3;
      log(s, `무기 순환 ${s.cycle} (${s.lastTag}→${def.tag}) 피해 +3`, "good");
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

  for (const e of def.effects) {
    switch (e.kind) {
      case "damage": {
        const hits = e.hits ?? 1;
        let base = (e.amount ?? 0) + dmgFlat + tagBonus;
        if (inst.id === "eb_finale") {
          const t = vulnerableEnemy(s);
          base = (t?.poison ?? 0) * 3 + dmgFlat;
        }
        if (inst.id === "pd_burst") {
          base = s.dopamine * 5;
        }
        const per = Math.max(0, Math.round(base * damageMultiplier(s)));
        if (e.all) {
          for (const enemy of s.enemies) {
            if (enemy.dead) continue;
            for (let h = 0; h < hits; h += 1) dealDamageToEnemy(s, enemy, per);
          }
        } else {
          const target = vulnerableEnemy(s);
          if (target) {
            for (let h = 0; h < hits; h += 1) {
              if (target.dead) break;
              dealDamageToEnemy(s, target, per);
            }
          }
        }
        if (inst.id === "pd_burst") {
          log(s, `도파민 폭발! ${s.dopamine} × 5 = ${per}`, "good");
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
        if (s.char === "pudding" && s.player.hp <= s.player.maxHp / 2) amount = Math.round(amount * 1.5);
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
        let amount = (e.amount ?? 0) + (up ? 1 : 0);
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
        const target = vulnerableEnemy(s);
        if (target) {
          target.weak += e.amount ?? 1;
          log(s, `${target.name} 약화 ${target.weak}`, "good");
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
        const amount = (e.amount ?? 0) + (up ? 2 : 0);
        s.player.hp = Math.min(s.player.maxHp, s.player.hp + amount);
        fx(s, "heal", "player", amount);
        log(s, `체력 +${amount}`, "good");
        break;
      }
      case "hp_loss":
        s.player.hp = Math.max(0, s.player.hp - (e.amount ?? 0));
        break;
      case "contract": {
        const amount = e.amount ?? 0;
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
        resolveInvest(s, inst.id, e.amount);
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
}

function resolveInvest(s: CombatState, cardId: string, amount: number) {
  const base = 0.45;
  const chance = Math.min(0.95, base + s.investBonus / 100);
  const roll = rnd(s);
  const success = roll < chance;
  s.investBonus = 0;
  if (success) {
    const dmg = Math.round(amount * 2 * damageMultiplier(s));
    const target = vulnerableEnemy(s);
    if (target) {
      for (let h = 0; h < (cardId === "pd_allin" ? 1 : 1); h += 1) {
        dealDamageToEnemy(s, target, dmg);
      }
    }
    s.goldEarned += cardId === "pd_allin" ? 10 : 5;
    s.dopamine += 1;
    fx(s, "invest_ok", "player", dmg);
    log(s, `투자 성공! (${Math.round(chance * 100)}%) 피해 ${dmg}`, "good");
  } else {
    s.dopamine += cardId === "pd_allin" ? 4 : 3;
    if (cardId === "pd_allin") {
      s.player.hp = Math.max(0, s.player.hp - 6);
      fx(s, "enemy_hit", "player", 6);
    }
    fx(s, "invest_fail", "player");
    log(s, `투자 실패... 도파민 +${cardId === "pd_allin" ? 4 : 3}`, "bad");
  }
}

/* ───────────────────────── 턴 종료 ───────────────────────── */

export function endTurn(state: CombatState): CombatState {
  const s = clone(state);
  if (s.phase !== "player") return s;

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
      if (e.poison >= POISON_SWEET_SPOT) dmg = Math.ceil(dmg * 1.2);
      e.hp = Math.max(0, e.hp - dmg);
      e.poison = Math.max(0, e.poison - POISON_DECAY);
      fx(s, "poison", "enemy", dmg, e.key);
      log(s, `${e.name} 중독 피해 ${dmg} (달콤한 독${e.poison + POISON_DECAY >= POISON_SWEET_SPOT ? " 발동" : ""})`, "good");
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
