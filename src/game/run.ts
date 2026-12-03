import { CARDS, cardText, rewardPool } from "./cards";
import { characterById, starterDeck } from "./characters";
import { RELICS, bossRelicPool, NORMAL_RELICS, goldMultOf } from "./relics";
import { POTION_IDS, POTIONS } from "./potions";
import { createMap, floorOptions, actMapOf } from "./map";
import type { ActId, CardDef, CardInstance, CharId, MapNode, RunState } from "./types";
import { makeInst } from "./engine";

export const FLOORS_PER_ACT = 6;

export function charHp(char: CharId): number {
  return characterById(char).hp;
}

/** 캐릭터별 시작 유물 id (characters.ts의 relic 이름과 1:1) */
const STARTER_RELIC: Record<CharId, string> = {
  mk: "core",
  ordinary: "glove",
  editb: "stinger",
  pudding: "medici",
};

export function starterRelic(char: CharId): string {
  return STARTER_RELIC[char];
}

export function globalFloor(act: ActId, floorInAct: number): number {
  return (act - 1) * FLOORS_PER_ACT + floorInAct;
}

/** 포션 슬롯은 최대 3칸 (유물로 늘지 않는다) */
export function potionSlotsFor(_relics: string[]): number {
  return 3;
}

export function createRun(char: CharId, seed = Date.now()): RunState {
  const c = characterById(char);
  const deck: CardInstance[] = starterDeck(char).map((id, i) => makeInst(id, false, `${id}-d${i}`));
  const relics = [STARTER_RELIC[char]];
  return {
    char,
    hp: c.hp,
    maxHp: c.hp,
    gold: 60,
    deck,
    relics,
    potions: [],
    potionSlots: potionSlotsFor(relics),
    act: 1,
    floorInAct: 1,
    floor: 1,
    map: createMap(seed),
    seed: seed >>> 0,
    cleared: false,
    dead: false,
    battlesWon: 0,
    score: 0,
    removeCost: 75,
  };
}

export function currentOptions(run: RunState): MapNode[] {
  return floorOptions(run.map, run.act, run.floorInAct);
}

export function currentActName(run: RunState): string {
  return actMapOf(run.map, run.act).name;
}

/* ─────────── 유물 ─────────── */

export function addRelic(run: RunState, id: string): RunState {
  if (run.relics.includes(id)) return run;
  const def = RELICS[id];
  const relics = [...run.relics, id];
  const maxHpGain = def?.maxHpBonus ?? 0;
  return {
    ...run,
    relics,
    maxHp: run.maxHp + maxHpGain,
    hp: run.hp + maxHpGain,
    potionSlots: potionSlotsFor(relics),
  };
}

export function shopDiscount(run: RunState): number {
  return Math.min(0.6, run.relics.reduce((acc, id) => acc + (RELICS[id]?.shopDiscount ?? 0), 0));
}

export function shopPrice(run: RunState, base: number): number {
  return Math.max(1, Math.round(base * (1 - shopDiscount(run))));
}

/* ─────────── 보상 ─────────── */

export interface CardChoice {
  def: CardDef;
  upgraded: boolean;
}

export function rollRewards(char: CharId, seed: number, count = 3, act: ActId = 1): CardChoice[] {
  const pool = rewardPool(char);
  const r = lcg(seed);
  const picks: CardChoice[] = [];
  const used = new Set<string>();
  const upChance = act === 1 ? 0.15 : act === 2 ? 0.28 : 0.4;
  let guard = 0;
  while (picks.length < count && guard < 300) {
    guard += 1;
    const def = pool[Math.floor(r() * pool.length)];
    if (used.has(def.id)) continue;
    used.add(def.id);
    picks.push({ def, upgraded: r() < upChance });
  }
  return picks;
}

export function rollPotionReward(seed: number): string {
  const r = lcg(seed);
  return POTION_IDS[Math.floor(r() * POTION_IDS.length)];
}

export function rollBossRelics(act: 1 | 2, seed: number): string[] {
  const pool = [...bossRelicPool(act)];
  const r = lcg(seed);
  const picks: string[] = [];
  while (picks.length < 3 && pool.length > 0) {
    const i = Math.floor(r() * pool.length);
    picks.push(pool.splice(i, 1)[0]);
  }
  return picks;
}

export function battleGold(act: ActId, kind: "battle" | "elite" | "boss"): number {
  const base = kind === "battle" ? 22 + act * 4 : kind === "elite" ? 48 + act * 8 : 85 + act * 10;
  return base;
}

/* ─────────── 상점 ─────────── */

export interface ShopItem {
  kind: "card" | "relic" | "potion" | "remove" | "heal";
  id: string;
  name: string;
  desc: string;
  flavor?: string;
  price: number;
  upgraded?: boolean;
  sold?: boolean;
  color?: string;
}

export function rollShop(run: RunState, seed: number, act: ActId): ShopItem[] {
  const r = lcg(seed);
  const cards = rollRewards(run.char, seed + 17, 3, act);
  const items: ShopItem[] = cards.map((c) => ({
    kind: "card",
    id: c.def.id,
    name: c.def.name + (c.upgraded ? "+" : ""),
    desc: cardText(c.def, c.upgraded),
    price: shopPrice(run, 42 + Math.round(r() * 22) + (c.def.rarity === "rare" ? 28 : c.def.rarity === "uncommon" ? 12 : 0)),
    upgraded: c.upgraded,
  }));

  const available = NORMAL_RELICS.filter((rel) => !run.relics.includes(rel.id));
  const relicPicks: string[] = [];
  let guard = 0;
  while (relicPicks.length < 2 && guard < 60 && available.length > 0) {
    guard += 1;
    const rel = available[Math.floor(r() * available.length)];
    if (relicPicks.includes(rel.id)) continue;
    relicPicks.push(rel.id);
  }
  for (const id of relicPicks) {
    const rel = RELICS[id];
    items.push({
      kind: "relic",
      id,
      name: rel.name,
      desc: rel.desc,
      flavor: rel.flavor,
      price: shopPrice(run, rel.rarity === "rare" ? 125 : rel.rarity === "uncommon" ? 105 : 85),
    });
  }

  const potionIds: string[] = [];
  while (potionIds.length < 2) {
    const id = POTION_IDS[Math.floor(r() * POTION_IDS.length)];
    if (potionIds.includes(id)) continue;
    potionIds.push(id);
  }
  for (const id of potionIds) {
    const p = POTIONS[id];
    items.push({ kind: "potion", id, name: p.name, desc: p.desc, flavor: p.flavor, price: shopPrice(run, 48), color: p.color });
  }

  items.push({
    kind: "remove",
    id: "remove",
    name: "카드 제거",
    desc: "덱에서 카드 1장을 영구 삭제한다.",
    price: shopPrice(run, run.removeCost),
  });

  return items;
}

/* ─────────── 휴식 ─────────── */

export function restHealAmount(run: RunState): number {
  const bonus = run.relics.reduce((acc, id) => acc + (RELICS[id]?.restBonus ?? 0), 0);
  return Math.round(run.maxHp * 0.3 * (1 + bonus));
}

export function healRun(run: RunState, amount: number): RunState {
  return { ...run, hp: Math.min(run.maxHp, run.hp + amount) };
}

export function upgradeCardAt(run: RunState, index: number): RunState {
  return { ...run, deck: run.deck.map((c, i) => (i === index ? { ...c, upgraded: true } : c)) };
}

export function removeCardAt(run: RunState, index: number): RunState {
  return { ...run, deck: run.deck.filter((_, i) => i !== index) };
}

/* ─────────── 진행 ─────────── */

export function advanceFloor(run: RunState): RunState {
  const nextInAct = run.floorInAct + 1;
  return { ...run, floorInAct: nextInAct, floor: globalFloor(run.act, nextInAct) };
}

export function nextAct(run: RunState): RunState {
  if (run.act >= 3) return run;
  const act = (run.act + 1) as ActId;
  return { ...run, act, floorInAct: 1, floor: globalFloor(act, 1) };
}

export function battleBonusGold(run: RunState, kind: "battle" | "elite" | "boss"): number {
  const badge = run.relics.reduce((acc, id) => acc + (RELICS[id]?.goldBonus ?? 0), 0);
  const elite = kind === "elite" ? run.relics.reduce((acc, id) => acc + (RELICS[id]?.eliteGold ?? 0), 0) : 0;
  return badge + elite;
}

/** 미다스 커넥션 등 골드 획득 배율 (전투 보상 골드에 적용) */
export function goldMultiplier(run: RunState): number {
  return goldMultOf(run.relics);
}

export function cardById(id: string): CardDef {
  return CARDS[id];
}

function lcg(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
