import { CARDS, rewardPool } from "./cards";
import { characterById, starterDeck } from "./characters";
import { RELICS } from "./relics";
import type { CardDef, CardInstance, CharId, RunState } from "./types";
import { makeInst } from "./engine";

export interface FloorInfo {
  floor: number;
  kind: "battle" | "event" | "shop" | "elite" | "boss";
  title: string;
  subtitle: string;
  sprite?: string;
  enemies?: string[];
}

export const FLOORS: FloorInfo[] = [
  { floor: 1, kind: "battle", title: "1층 · 폐허 입구", subtitle: "글리치 인형이 길을 막는다", sprite: "/sprites/enemy_mob.png", enemies: ["doll"] },
  { floor: 2, kind: "battle", title: "2층 · 중계 부스", subtitle: "전투를 뚫거나, 오사·단심이의 이벤트를 택한다", sprite: "/sprites/enemy_mob.png", enemies: ["doll", "imp"] },
  { floor: 3, kind: "shop", title: "3층 · 3월토끼의 상점", subtitle: "골드로 카드와 유물을 산다", sprite: "/sprites/march_rabbit.png" },
  { floor: 4, kind: "elite", title: "4층 · 결투장", subtitle: "엘리트 야망", sprite: "/sprites/enemy_elite.png", enemies: ["elite"] },
  { floor: 5, kind: "boss", title: "5층 · 룰브레이커의 왕좌", subtitle: "Mystery, 규칙파괴자", sprite: "/sprites/mystery_boss.png", enemies: ["boss"] },
];

export function floorInfo(floor: number): FloorInfo {
  return FLOORS.find((f) => f.floor === floor) ?? FLOORS[FLOORS.length - 1];
}

function lcg(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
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

export function createRun(char: CharId, seed = Date.now()): RunState {
  const c = characterById(char);
  const deck: CardInstance[] = starterDeck(char).map((id, i) => makeInst(id, false, `${id}-d${i}`));
  return {
    char,
    hp: c.hp,
    maxHp: c.hp,
    gold: 40,
    deck,
    relics: [STARTER_RELIC[char]],
    floor: 1,
    maxFloor: 5,
    seed: seed >>> 0,
    cleared: false,
    dead: false,
    battlesWon: 0,
    score: 0,
  };
}

export interface CardChoice {
  def: CardDef;
  upgraded: boolean;
}

export function rollRewards(char: CharId, seed: number, count = 3): CardChoice[] {
  const pool = rewardPool(char);
  const r = lcg(seed);
  const picks: CardChoice[] = [];
  const used = new Set<string>();
  let guard = 0;
  while (picks.length < count && guard < 200) {
    guard += 1;
    const def = pool[Math.floor(r() * pool.length)];
    if (used.has(def.id)) continue;
    used.add(def.id);
    const upgraded = def.rarity === "rare" ? false : r() < 0.18;
    picks.push({ def, upgraded });
  }
  return picks;
}

export interface ShopItem {
  kind: "card" | "relic" | "heal";
  id: string;
  name: string;
  desc: string;
  price: number;
  upgraded?: boolean;
  sold?: boolean;
}

export function rollShop(char: CharId, seed: number, ownedRelics: string[]): ShopItem[] {
  const r = lcg(seed);
  const cards = rollRewards(char, seed + 17, 3);
  const items: ShopItem[] = cards.map((c, i) => ({
    kind: "card",
    id: c.def.id,
    name: c.def.name + (c.upgraded ? "+" : ""),
    desc: c.def.text,
    price: 45 + Math.round(r() * 20) + (c.def.rarity === "rare" ? 25 : 0),
    upgraded: c.upgraded,
  }));

  const available = Object.values(RELICS).filter(
    (rel) => !rel.owner && !ownedRelics.includes(rel.id),
  );
  const picks: string[] = [];
  let guard = 0;
  while (picks.length < 2 && guard < 50 && available.length > 0) {
    guard += 1;
    const rel = available[Math.floor(r() * available.length)];
    if (picks.includes(rel.id)) continue;
    picks.push(rel.id);
  }
  for (const id of picks) {
    const rel = RELICS[id];
    items.push({
      kind: "relic",
      id,
      name: rel.name,
      desc: rel.desc,
      price: 85 + Math.round(r() * 30),
    });
  }
  items.push({ kind: "heal", id: "potion", name: "도파민 에너지 드링크", desc: "체력 15 회복", price: 35 });
  return items;
}

export function battleGold(floor: number): number {
  return [0, 18, 24, 0, 40, 70][floor] ?? 20;
}

export function cardById(id: string): CardDef {
  return CARDS[id];
}
