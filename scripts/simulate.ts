/**
 * 3막 풀 런 밸런스 시뮬레이터.
 *   RUNS=200 npx tsx scripts/simulate.ts
 * 무작위 시드로 1막→2막→3막(최종 보스)까지 자동 플레이하고 캐릭터별 승률을 본다.
 */
import { CARDS, cardEffects } from "../src/game/cards";
import {
  addRelic,
  advanceFloor,
  battleBonusGold,
  battleGold,
  createRun,
  healRun,
  nextAct,
  potionSlotsFor,
  removeCardAt,
  restHealAmount,
  rollBossRelics,
  rollPotionReward,
  rollRewards,
  rollShop,
  upgradeCardAt,
} from "../src/game/run";
import { createCombat, effectiveCost, endTurn, makeInst, playCard, rnd, usePotion } from "../src/game/engine";
import { floorOptions } from "../src/game/map";
import { POTIONS } from "../src/game/potions";
import { RELICS } from "../src/game/relics";
import type { CardInstance, CharId, CombatState, MapNode, RunState } from "../src/game/types";

const RUNS = Number(process.env.RUNS ?? 40);
const CHARS: CharId[] = ["mk", "ordinary", "editb", "pudding"];

function makeRng(seed: number) {
  let x = seed >>> 0 || 1;
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0;
    return x / 4294967296;
  };
}

function incoming(s: CombatState): number {
  return s.enemies
    .filter((e) => !e.dead)
    .reduce((acc, e) => {
      const v = e.intent.kind === "attack" ? e.intent.value : e.intent.kind === "attack_multi" ? e.intent.value * (e.intent.hits ?? 1) : 0;
      return acc + Math.round(v * (e.weak > 0 ? 0.75 : 1));
    }, 0);
}

function cardScore(s: CombatState, inst: CardInstance): number {
  const def = CARDS[inst.id];
  if (!def) return -1;
  const need = Math.max(0, incoming(s) - s.player.block);
  let score = 0;
  for (const e of cardEffects(def, inst.upgraded)) {
    const amt = e.amount ?? 0;
    const hits = e.hits ?? 1;
    if (e.kind === "damage") score += amt * hits * (e.all ? Math.max(1, s.enemies.filter((x) => !x.dead).length) : 1) * 1.15;
    else if (e.kind === "block") score += amt * (need > 0 ? 1.35 : 0.45);
    else if (e.kind === "draw") score += amt * 4;
    else if (e.kind === "energy") score += amt * 6;
    else if (e.kind === "poison") score += amt * 3.2 * (e.all ? 1.6 : 1);
    else if (e.kind === "heal") score += amt * (s.player.hp < s.player.maxHp * 0.7 ? 2.2 : 0.4);
    else if (e.kind === "weaken") score += amt * 5;
    else if (e.kind === "reflect") score += amt * 1.8;
    else if (e.kind === "thorns") score += amt * 1.5;
    else if (e.kind === "core") score += amt * 0.14;
    else if (e.kind === "dopamine") score += amt * 1.6;
    else if (e.kind === "invest") score += amt > 0 ? amt * 0.9 : 2;
    else if (e.kind === "contract") score += amt * 0.25;
    else if (e.kind === "addCard") score += 7;
    else if (e.kind === "hp_loss") score -= amt * 0.4;
  }
  if (def.exhaust) score -= 1.5;
  if (inst.id === "eb_finale") {
    const t = s.enemies[s.target] ?? s.enemies.find((x) => !x.dead);
    score += (t?.poison ?? 0) * 2.6;
  }
  if (inst.id === "pd_burst") score += s.dopamine * 4.2;
  return score;
}

function usePotionsIfNeeded(s: CombatState): CombatState {
  let cur = s;
  const inc = incoming(cur);
  for (let i = 0; i < cur.potions.length; i += 1) {
    if (cur.phase !== "player") break;
    const id = cur.potions[i];
    const def = POTIONS[id];
    if (!def) continue;
    const ops = def.ops;
    const hasHeal = ops.some((o) => o.op === "heal");
    const hasBlock = ops.some((o) => o.op === "block");
    const hasPoison = ops.some((o) => o.op === "poison");
    const wantHeal = hasHeal && cur.player.hp < cur.player.maxHp * 0.5;
    const wantBlock = hasBlock && inc > cur.player.block + 12;
    const wantPoison = hasPoison && (cur.enemies.find((e) => !e.dead)?.hp ?? 0) > 45;
    if (wantHeal || wantBlock || wantPoison) {
      cur = usePotion(cur, i, cur.target);
      i = -1;
    }
  }
  return cur;
}

function autoBattle(state: CombatState): CombatState {
  let s = state;
  let guard = 0;
  while (s.phase === "player" && guard < 400) {
    guard += 1;
    s = usePotionsIfNeeded(s);
    if (s.phase !== "player") break;

    let bestIdx = -1;
    let bestScore = 0.5;
    for (let i = 0; i < s.hand.length; i += 1) {
      const inst = s.hand[i];
      const def = CARDS[inst.id];
      if (!def) continue;
      const cost = effectiveCost(s, def, inst.upgraded);
      if (s.player.energy < cost) continue;
      const score = cardScore(s, inst) / Math.max(0.5, cost);
      if (score > bestScore) {
        bestScore = score;
        bestIdx = i;
      }
    }

    const bankEnergy = s.char === "mk" && s.core < 85 && s.player.energy === 1 && incoming(s) <= s.player.block;
    if (bestIdx >= 0 && !bankEnergy) {
      s = playCard(s, bestIdx, s.target);
    } else {
      s = endTurn(s);
    }
  }
  return s;
}

function pickRewardCard(run: RunState, seed: number): CardInstance | null {
  const choices = rollRewards(run.char, seed, 3, run.act);
  if (choices.length === 0) return null;
  const rank = { rare: 3, uncommon: 2, common: 1, basic: 0 } as const;
  const sorted = [...choices].sort((a, b) => rank[b.def.rarity] - rank[a.def.rarity] || (b.upgraded ? 1 : 0) - (a.upgraded ? 1 : 0));
  const pick = sorted[0];
  const dupes = run.deck.filter((c) => c.id === pick.def.id).length;
  if (dupes >= 3 && sorted[1]) {
    return makeInst(sorted[1].def.id, sorted[1].upgraded, `sim-r-${seed}`);
  }
  return makeInst(pick.def.id, pick.upgraded, `sim-r-${seed}`);
}

function pickBossRelic(run: RunState, seed: number): RunState {
  const choices = rollBossRelics(run.act as 1 | 2, seed);
  const weight = (id: string) => {
    switch (id) {
      case "judge_gavel":
        return 10;
      case "dopamine_crown":
        return 8;
      case "solomon_thread":
        return 7;
      case "verdict_seal":
        return 6;
      case "ambition_core":
        return 5;
      case "puppet_string":
        return 5;
      default:
        return 3;
    }
  };
  const best = [...choices].sort((a, b) => weight(b) - weight(a))[0];
  return best ? addRelic(run, best) : run;
}

function chooseNode(run: RunState, options: MapNode[]): MapNode {
  if (run.floorInAct >= 6) return options[0];
  const hpRatio = run.hp / run.maxHp;
  const score = (n: MapNode) => {
    switch (n.kind) {
      case "rest":
        return hpRatio < 0.62 ? 100 : 42;
      case "shop":
        return run.gold >= 90 ? 78 : 40;
      case "elite":
        return hpRatio > 0.72 ? 70 : 12;
      case "event":
        return 58;
      case "battle":
        return hpRatio > 0.8 ? 60 : 50;
      default:
        return 0;
    }
  };
  return [...options].sort((a, b) => score(b) - score(a))[0];
}

function doShop(run: RunState, seed: number): RunState {
  let R = run;
  const stock = rollShop(R, seed, R.act);
  // 유물 우선
  for (const item of stock) {
    if (item.kind === "relic" && R.gold >= item.price) {
      R = { ...addRelic(R, item.id), gold: R.gold - item.price };
    }
  }
  // 회복
  const heal = stock.find((s) => s.kind === "heal");
  if (heal && R.hp < R.maxHp * 0.6 && R.gold >= heal.price) {
    R = healRun({ ...R, gold: R.gold - heal.price }, 15);
  }
  // 카드 (덱이 작을 때)
  if (R.deck.length < 18) {
    const card = stock.find((s) => s.kind === "card" && R.gold >= s.price);
    if (card) {
      R = { ...R, gold: R.gold - card.price, deck: [...R.deck, makeInst(card.id, !!card.upgraded, `sim-shop-${seed}`)] };
    }
  }
  // 포션
  for (const item of stock) {
    if (item.kind === "potion" && R.gold >= item.price && R.potions.length < potionSlotsFor(R.relics)) {
      R = { ...R, gold: R.gold - item.price, potions: [...R.potions, item.id] };
    }
  }
  // 카드 제거 (덱이 두꺼우면 기본 카드 제거)
  if (R.deck.length >= 16) {
    const remove = stock.find((s) => s.kind === "remove");
    const basicIdx = R.deck.findIndex((c) => CARDS[c.id]?.rarity === "basic");
    if (remove && basicIdx >= 0 && R.gold >= remove.price) {
      R = { ...removeCardAt(R, basicIdx), gold: R.gold - remove.price };
    }
  }
  return R;
}

function doRest(run: RunState, seed: number): RunState {
  if (run.hp < run.maxHp * 0.62) return healRun(run, restHealAmount(run));
  const idx = run.deck.findIndex((c) => !c.upgraded && CARDS[c.id]?.type === "attack");
  const fallback = run.deck.findIndex((c) => !c.upgraded);
  const target = idx >= 0 ? idx : fallback;
  if (target >= 0) return upgradeCardAt(run, target);
  return healRun(run, restHealAmount(run));
}

function doEvent(run: RunState, kind: string | undefined, rng: () => number): RunState {
  const hpRatio = run.hp / run.maxHp;
  if (hpRatio < 0.6) return healRun(run, 14);
  if (run.deck.some((c) => !c.upgraded)) {
    const idx = run.deck.findIndex((c) => !c.upgraded && CARDS[c.id]?.type === "attack");
    const target = idx >= 0 ? idx : run.deck.findIndex((c) => !c.upgraded);
    return upgradeCardAt(run, target);
  }
  if (kind === "auction" || kind === "tribunal") {
    const pool = Object.values(RELICS).filter((r) => r.rarity !== "starter" && r.rarity !== "boss" && !run.relics.includes(r.id));
    if (pool.length > 0 && run.gold > 60) {
      const pick = pool[Math.floor(rng() * pool.length)].id;
      return addRelic({ ...run, gold: run.gold - 30 }, pick);
    }
  }
  return { ...run, maxHp: run.maxHp + 8, hp: run.hp + 8 };
}

interface SimResult {
  char: CharId;
  cleared: boolean;
  actReached: number;
  floorReached: number;
  hp: number;
  deckSize: number;
  relics: number;
}

function simulate(char: CharId, seed: number): SimResult {
  let run: RunState = createRun(char, seed);
  let guard = 0;

  while (!run.cleared && guard < 200) {
    guard += 1;
    const options = floorOptions(run.map, run.act, run.floorInAct);
    const node = chooseNode(run, options);
    if (!node) break;

    if (node.kind === "shop") {
      run = doShop(run, seed + run.floor * 13);
      run = advanceFloor(run);
      continue;
    }
    if (node.kind === "rest") {
      run = doRest(run, seed + run.floor);
      run = advanceFloor(run);
      continue;
    }
    if (node.kind === "event") {
      run = doEvent(run, node.event, makeRng(seed + run.floor * 97));
      run = advanceFloor(run);
      continue;
    }

    // 전투
    const combat = createCombat({
      char: run.char,
      deck: run.deck,
      enemyKeys: node.enemies ?? [],
      seed: (seed + run.floor * 7919) >>> 0,
      hp: run.hp,
      maxHp: run.maxHp,
      relics: run.relics,
      potions: run.potions,
      potionSlots: potionSlotsFor(run.relics),
      gold: run.gold,
    });
    const result = autoBattle(combat);
    if (result.phase !== "won") {
      return { char, cleared: false, actReached: run.act, floorReached: run.floor, hp: result.player.hp, deckSize: run.deck.length, relics: run.relics.length };
    }
    const kind = node.kind === "boss" ? "boss" : node.kind === "elite" ? "elite" : "battle";
    const gold = battleGold(run.act, kind) + battleBonusGold(run, kind) + result.goldEarned;
    run = {
      ...run,
      hp: result.player.hp,
      gold: run.gold + gold,
      potions: result.potions,
      battlesWon: run.battlesWon + 1,
    };

    if (node.kind === "boss") {
      if (run.act >= 3) {
        run = { ...run, cleared: true };
        break;
      }
      run = pickBossRelic(run, seed + run.floor * 31);
      run = nextAct(healRun(run, Math.round(run.maxHp * 0.25)));
      continue;
    }

    const reward = pickRewardCard(run, seed + run.floor * 37);
    if (reward) run = { ...run, deck: [...run.deck, reward] };
    const dropChance = 0.25 + (run.relics.includes("luckycoin") ? 0.35 : 0);
    const dropR = makeRng(seed + run.floor * 131);
    if (dropR() < dropChance && run.potions.length < potionSlotsFor(run.relics)) {
      run = { ...run, potions: [...run.potions, rollPotionReward(seed + run.floor * 53)] };
    }
    run = advanceFloor(run);
  }

  return {
    char,
    cleared: run.cleared,
    actReached: run.act,
    floorReached: run.floor,
    hp: run.hp,
    deckSize: run.deck.length,
    relics: run.relics.length,
  };
}

const results = CHARS.map((char) => {
  const runs = Array.from({ length: RUNS }, (_, i) => simulate(char, 1000 + i * 13));
  const clears = runs.filter((r) => r.cleared).length;
  const avgFloor = runs.reduce((a, r) => a + r.floorReached, 0) / runs.length;
  const actDist = [1, 2, 3].map((a) => runs.filter((r) => r.actReached === a).length);
  const avgDeck = runs.reduce((a, r) => a + r.deckSize, 0) / runs.length;
  return { char, clears, runs: runs.length, avgFloor, actDist, avgDeck };
});

for (const r of results) {
  const pct = Math.round((r.clears / r.runs) * 100);
  console.log(
    `${r.char.padEnd(9)} clear ${String(pct).padStart(3)}%  (${r.clears}/${r.runs})  avgFloor ${r.avgFloor.toFixed(1)}/18  died@act1/2/3 ${r.actDist.join("/")}  avgDeck ${r.avgDeck.toFixed(1)}`,
  );
}
console.log("cards:", Object.keys(CARDS).length, "relics:", Object.keys(RELICS).length);
