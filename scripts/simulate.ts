/**
 * 밸런스/흐름 검증용 시뮬레이터.
 * 무작위(가능한 카드 우선) 플레이로 5층 런을 여러 번 돌려 승률과 층별 도달률을 본다.
 *   npx tsx scripts/simulate.ts
 */
import { CARDS } from "../src/game/cards";
import { createRun, floorInfo, rollRewards, rollShop } from "../src/game/run";
import { createCombat, effectiveCost, endTurn, makeInst, playCard, rnd } from "../src/game/engine";
import type { CardInstance, CharId, CombatState, RunState } from "../src/game/types";

const RUNS = Number(process.env.RUNS ?? 40);

const CHARS: CharId[] = ["mk", "ordinary", "editb", "pudding"];

function incoming(s: CombatState): number {
  return s.enemies
    .filter((e) => !e.dead)
    .reduce((acc, e) => {
      const v = e.intent.kind === "attack" ? e.intent.value : e.intent.kind === "attack_multi" ? e.intent.value * (e.intent.hits ?? 1) : 0;
      return acc + Math.round(v * (e.weak > 0 ? 0.75 : 1));
    }, 0);
}

/** 아주 단순한 휴리스틱: 방어가 급하면 방어, 아니면 공격. MK는 코어를 위해 에너지를 남긴다. */
function pickCard(s: CombatState): number {
  const playable = s.hand
    .map((c, i) => ({ c, i }))
    .filter(({ c }) => CARDS[c.id] && s.player.energy >= effectiveCost(s, CARDS[c.id]));
  if (playable.length === 0) return -1;

  const need = incoming(s) > s.player.block + 2;
  const blocks = playable.filter(({ c }) => CARDS[c.id].effects.some((e) => e.kind === "block"));
  if (need && blocks.length > 0) return blocks[0].i;

  const heals = playable.filter(({ c }) => CARDS[c.id].effects.some((e) => e.kind === "heal"));
  if (s.player.hp < s.player.maxHp * 0.35 && heals.length > 0) return heals[0].i;

  const attacks = playable.filter(({ c }) => CARDS[c.id].type === "attack");
  const pool = attacks.length > 0 ? attacks : playable;
  return pool[Math.floor(rnd(s) * pool.length)].i;
}

function autoBattle(state: CombatState): CombatState {
  let s = state;
  let guard = 0;
  while (s.phase === "player" && guard < 200) {
    guard += 1;
    const idx = pickCard(s);
    const bankEnergy = s.char === "mk" && s.core < 85 && s.player.energy === 1 && incoming(s) <= s.player.block;
    if (idx >= 0 && !bankEnergy) {
      s = playCard(s, idx, s.target);
    } else {
      s = endTurn(s);
    }
  }
  return s;
}

function simulate(char: CharId, seed: number) {
  let run: RunState = createRun(char, seed);
  const reached: number[] = [];
  for (let floor = 1; floor <= 5; floor += 1) {
    reached.push(floor);
    const info = floorInfo(floor);
    if (info.kind === "shop") {
      const stock = rollShop(char, seed + floor, run.relics);
      const item = stock.find((s) => s.kind === "heal" && run.gold >= s.price);
      if (item) run = { ...run, gold: run.gold - item.price, hp: Math.min(run.maxHp, run.hp + 15) };
      const card = stock.find((s) => s.kind === "card" && !s.sold && run.gold >= s.price);
      if (card) run = { ...run, gold: run.gold - card.price, deck: [...run.deck, makeInst(card.id, !!card.upgraded, `sim-${floor}`)] };
      continue;
    }
    if (!info.enemies) continue;
    const combat = createCombat({
      char,
      deck: run.deck,
      enemyKeys: info.enemies,
      seed: (seed + floor * 7919) >>> 0,
      hp: run.hp,
      maxHp: run.maxHp,
      relics: run.relics,
    });
    const result = autoBattle(combat);
    run = { ...run, hp: result.player.hp, gold: run.gold + 20, battlesWon: run.battlesWon + (result.phase === "won" ? 1 : 0) };
    if (result.phase !== "won") {
      return { char, floor, cleared: false, hp: result.player.hp };
    }
    const rewards = rollRewards(char, seed + floor * 31, 3);
    if (rewards[0]) run = { ...run, deck: [...run.deck, makeInst(rewards[0].def.id, rewards[0].upgraded, `sim-r${floor}`)] };
  }
  return { char, floor: 6, cleared: true, hp: run.hp };
}

const results = CHARS.map((char) => {
  const runs = Array.from({ length: RUNS }, (_, i) => simulate(char, 1000 + i * 13));
  const clears = runs.filter((r) => r.cleared).length;
  const byFloor = new Map<number, number>();
  for (const r of runs) byFloor.set(r.floor, (byFloor.get(r.floor) ?? 0) + 1);
  return { char, clears, runs: runs.length, byFloor: [...byFloor.entries()].sort((a, b) => b[0] - a[0]) };
});

for (const r of results) {
  const pct = Math.round((r.clears / r.runs) * 100);
  const floorText = r.byFloor.map(([f, n]) => `${f === 6 ? "clear" : f + "F"}:${n}`).join(" ");
  console.log(`${r.char.padEnd(9)} clear ${pct}%  (${r.clears}/${r.runs})  reaches ${floorText}`);
}
console.log("cards:", Object.keys(CARDS).length);
