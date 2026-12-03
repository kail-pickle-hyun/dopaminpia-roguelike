import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CARDS, cardBaseCost, cardText, cardEffects } from "../src/game/cards";
import { RULES } from "../src/game/rules";
import {
  CORE_PER_ENERGY,
  createCombat,
  discardPotion,
  drawCards,
  effectiveCost,
  endTurn,
  makeInst,
  playCard,
  usePotion,
} from "../src/game/engine";
import { createMap, floorOptions } from "../src/game/map";
import { addRelic, advanceFloor, createRun, nextAct, restHealAmount, shopPrice } from "../src/game/run";
import { bossRelicPool } from "../src/game/relics";
import type { CardInstance, CharId, CombatState } from "../src/game/types";

function combat(char: CharId, ids: string[], enemies = ["doll"], seed = 12345, relics: string[] = [], potions: string[] = []): CombatState {
  const deck: CardInstance[] = ids.map((id, i) => makeInst(id, false, `${id}-t${i}`));
  return createCombat({ char, deck, enemyKeys: enemies, seed, hp: 70, maxHp: 70, relics, potions });
}

function handIndex(s: CombatState, id: string): number {
  return s.hand.findIndex((c) => c.id === id);
}

describe("전투 기본", () => {
  it("전투 시작 시 손패 5장, 에너지 3, 턴 1", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_shield", "mk_teleport", "mk_redscreen", "mk_blade", "mk_shield"]);
    assert.equal(s.hand.length, 5);
    assert.equal(s.player.energy, 3);
    assert.equal(s.turn, 1);
    assert.equal(s.phase, "player");
  });

  it("덱 총량은 턴이 지나도 보존된다 (드로우/버림/재순환)", () => {
    const ids = ["mk_blade", "mk_blade", "mk_blade", "mk_shield", "mk_shield", "mk_shield", "mk_teleport", "mk_purge", "mk_overclock", "mk_titanfist"];
    let s = combat("mk", ids);
    const total = () => s.hand.length + s.drawPile.length + s.discardPile.length + s.exhaustPile.length;
    assert.equal(total(), 10);
    for (let i = 0; i < 3; i += 1) {
      s = endTurn(s);
      assert.equal(total(), 10);
    }
  });

  it("적 처치 시 승리 페이즈", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"]);
    s.enemies[0].hp = 5;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(s.phase, "won");
    assert.equal(s.enemies[0].dead, true);
  });
});

describe("MK · 코어 각성", () => {
  it("턴 종료 시 남은 에너지 1당 코어 +14 (시작 코어 25 포함)", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 999);
    assert.equal(s.core, 25);
    s = endTurn(s);
    assert.equal(s.core, 25 + 3 * CORE_PER_ENERGY);
  });

  it("코어 100에서 타이탄으로 3턴 각성하고 공격 +4 (암블레이드 9+4)", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 999);
    s.core = 70;
    s = endTurn(s);
    assert.equal(s.titan, 3);
    assert.equal(s.core, 0);
    s.enemies[0].block = 0;
    const before = s.enemies[0].hp;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(before - s.enemies[0].hp, 13);
  });

  it("타이탄 중 피격 시 피해 반사", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 999);
    s.core = 100;
    s = endTurn(s);
    assert.equal(s.titan, 3);
    const before = s.enemies[0].hp;
    s = endTurn(s);
    assert.ok(s.enemies[0].hp < before);
  });
});

describe("평범한 인간 · 무기 순환", () => {
  it("다른 무기 태그를 이어 쓰면 순환 +1, 피해 +5", () => {
    let s = combat("ordinary", ["od_lance", "od_katana", "od_lance", "od_katana", "od_lance"], ["doll"], 5);
    s.enemies[0].hp = 46;
    s = playCard(s, handIndex(s, "od_lance"), 0);
    assert.equal(s.enemies[0].hp, 46 - 7);
    assert.equal(s.lastTag, "렌스");
    s = playCard(s, handIndex(s, "od_katana"), 0);
    assert.equal(s.cycle, 1);
    assert.equal(s.enemies[0].hp, 46 - 7 - (4 + 5));
  });

  it("같은 태그를 이어 쓰면 순환하지 않는다", () => {
    let s = combat("ordinary", ["od_lance", "od_lance", "od_katana", "od_katana", "od_lance"], ["doll"], 5);
    s = playCard(s, handIndex(s, "od_lance"), 0);
    s = playCard(s, handIndex(s, "od_lance"), 0);
    assert.equal(s.cycle, 0);
  });

  it("3순환마다 에너지 또는 드로우 보너스", () => {
    let s = combat("ordinary", ["od_lance", "od_shotgun", "od_katana", "od_greatsword", "od_lance"], ["doll"], 5);
    s.player.energy = 6;
    s = playCard(s, handIndex(s, "od_lance"), 0);
    s = playCard(s, handIndex(s, "od_shotgun"), 0);
    s = playCard(s, handIndex(s, "od_katana"), 0);
    assert.equal(s.cycle, 2);
    const energyBefore = s.player.energy;
    s = playCard(s, handIndex(s, "od_greatsword"), 0);
    assert.equal(s.cycle, 3);
    assert.equal(s.player.energy, energyBefore - 1 + 1);
  });
});

describe("에딧비 · 중독", () => {
  it("적 턴 시작에 중독 피해(방어 무시) 후 3 감소", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 77);
    s.enemies[0].poison = 5;
    s.enemies[0].block = 50;
    const before = s.enemies[0].hp;
    s = endTurn(s);
    assert.equal(before - s.enemies[0].hp, 5);
    assert.equal(s.enemies[0].poison, 2);
    assert.ok(s.enemies[0].block > 0);
  });

  it("8스택 이상이면 달콤한 독으로 15% 추가 피해", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 77);
    s.enemies[0].hp = 100;
    s.enemies[0].poison = 10;
    s = endTurn(s);
    assert.equal(100 - s.enemies[0].hp, 12);
    assert.equal(s.enemies[0].poison, 7);
  });

  it("스팅어 클로: 3번째 공격 카드마다 중독 +1", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 42);
    s.player.energy = 9;
    const p0 = s.enemies[0].poison;
    s = playCard(s, handIndex(s, "eb_scratch"), 0);
    s = playCard(s, handIndex(s, "eb_scratch"), 0);
    s = playCard(s, handIndex(s, "eb_scratch"), 0);
    assert.ok(s.enemies[0].poison >= p0 + 3 + 1);
  });

  it("페럴 피날레는 대상 중독 × 3 피해", () => {
    let s = combat("editb", ["eb_finale", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 11);
    s.enemies[0].poison = 8;
    s.player.energy = 5;
    const before = s.enemies[0].hp;
    s = playCard(s, handIndex(s, "eb_finale"), 0);
    assert.equal(before - s.enemies[0].hp, 24);
  });
});

describe("푸딩 · 투자", () => {
  function investOnce(seed: number) {
    let s = combat("pudding", ["pd_invest", "pd_invest", "pd_invest", "pd_invest", "pd_invest"], ["doll"], seed);
    s.enemies[0].hp = 200;
    s.enemies[0].maxHp = 200;
    return playCard(s, handIndex(s, "pd_invest"), 0);
  }

  it("성공하면 효과 2배와 골드, 실패하면 도파민 +3", () => {
    let success = 0;
    let fail = 0;
    for (let seed = 1; seed <= 60; seed += 1) {
      const s = investOnce(seed);
      const dmg = 200 - s.enemies[0].hp;
      if (dmg > 0) {
        success += 1;
        assert.equal(dmg, 24);
        assert.ok(s.goldEarned >= 5);
      } else {
        fail += 1;
        assert.equal(s.dopamine, 3);
      }
    }
    assert.ok(success > 0);
    assert.ok(fail > 0);
  });

  it("체력 50% 이하에서 피해 1.4배 폭주", () => {
    let s = combat("pudding", ["pd_coin", "pd_coin", "pd_coin", "pd_coin", "pd_coin"], ["doll"], 3);
    s.player.hp = 30;
    s.enemies[0].hp = 200;
    const before = s.enemies[0].hp;
    s = playCard(s, handIndex(s, "pd_coin"), 0);
    assert.equal(before - s.enemies[0].hp, 7);
  });
});

describe("Mystery · 규칙 변형", () => {
  it("규칙파괴자 보스전은 턴 시작마다 규칙이 1개 활성화된다", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["boss_mystery"], 8);
    assert.equal(s.rules.length, 1);
  });

  it("일반 보스(솔로몬·야망 Mk.II)는 규칙을 바꾸지 않는다", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["boss_solomon"], 8);
    assert.equal(s.rules.length, 0);
  });

  it("홀수/짝수 코스트 +1 규칙이 카드 비용에 적용된다", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 8);
    assert.equal(effectiveCost(s, CARDS.mk_blade), 1);
    s.rules = [RULES.odd_cost_up];
    assert.equal(effectiveCost(s, CARDS.mk_blade), 2);
    s.rules = [RULES.even_cost_up];
    assert.equal(effectiveCost(s, CARDS.mk_blade), 1);
    assert.equal(effectiveCost(s, CARDS.mk_redscreen), 3);
  });

  it("3장 제한 규칙에서 3장 사용 시 강제 턴 종료 플래그", () => {
    let s = combat("mk", ["mk_overclock", "mk_overclock", "mk_overclock", "mk_overclock", "mk_overclock"], ["doll"], 9);
    s.rules = [RULES.three_cards_stop];
    s.player.energy = 9;
    s = playCard(s, handIndex(s, "mk_overclock"), 0);
    s = playCard(s, handIndex(s, "mk_overclock"), 0);
    assert.equal(s.forcedEnd, false);
    s = playCard(s, handIndex(s, "mk_overclock"), 0);
    assert.equal(s.forcedEnd, true);
  });

  it("방어도 50% 규칙", () => {
    const s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 8);
    s.rules = [RULES.block_halved];
    const played = playCard(s, handIndex(s, "mk_shield"), 0);
    assert.equal(played.player.block, 3);
  });
});

describe("카드 강화(+)", () => {
  it("모든 카드에 강화 설명과 효과가 정의되어 있다", () => {
    for (const def of Object.values(CARDS)) {
      assert.ok(def.up, `${def.id} missing up`);
      assert.ok(def.up!.text.length > 0, `${def.id} missing up text`);
      assert.ok(cardEffects(def, true).length > 0, `${def.id} missing up effects`);
    }
  });

  it("암블레이드+는 피해 12, 설명도 바뀐다", () => {
    const deck = [makeInst("mk_blade", true, "u1"), makeInst("mk_blade", true, "u2"), makeInst("mk_blade", true, "u3"), makeInst("mk_blade", true, "u4"), makeInst("mk_blade", true, "u5")];
    let s = createCombat({ char: "mk", deck, enemyKeys: ["doll"], seed: 4, hp: 70, maxHp: 70, relics: [] });
    s.enemies[0].hp = 80;
    s.enemies[0].maxHp = 80;
    const before = s.enemies[0].hp;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(before - s.enemies[0].hp, 12);
    assert.equal(cardText(CARDS.mk_blade, true), "피해 12. 코어 +5.");
  });

  it("차원 무기고+는 코스트가 1로 내려간다", () => {
    const def = CARDS.od_armory;
    assert.equal(cardBaseCost(def, false), 2);
    assert.equal(cardBaseCost(def, true), 1);
    const s = combat("ordinary", ["od_armory", "od_armory", "od_armory", "od_armory", "od_armory"], ["doll"], 3);
    assert.equal(effectiveCost(s, def, true), 1);
  });

  it("강화된 카드는 인스턴스에서 구분된다", () => {
    const inst = makeInst("eb_claw", true, "x");
    assert.equal(inst.upgraded, true);
    assert.equal(cardEffects(CARDS.eb_claw, inst.upgraded)[0].amount, 3);
    assert.equal(cardBaseCost(CARDS.eb_claw, inst.upgraded), 1);
  });
});

describe("포션", () => {
  it("나노 실드는 에너지 없이 방어도 16을 준다", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 1, [], ["nano_shield"]);
    const e = s.player.energy;
    s = usePotion(s, 0);
    assert.equal(s.player.block, 16);
    assert.equal(s.player.energy, e);
    assert.equal(s.potions.length, 0);
  });

  it("화염병은 모든 적에게 피해 20", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll", "imp"], 1, [], ["firebomb"]);
    const before = s.enemies.map((x) => x.hp);
    s = usePotion(s, 0);
    assert.equal(before[0] - s.enemies[0].hp, 20);
    assert.equal(before[1] - s.enemies[1].hp, 20);
  });

  it("과충전 셀은 에너지 +2, 각성 앰플은 힘 +2", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 1, [], ["overcharge_cell", "awakening_amp"]);
    s = usePotion(s, 0);
    assert.equal(s.player.energy, 5);
    s = usePotion(s, 0);
    assert.equal(s.player.strength, 2);
  });

  it("포션은 버릴 수 있고 슬롯에서 사라진다", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 1, [], ["focus_tonic"]);
    s = discardPotion(s, 0);
    assert.equal(s.potions.length, 0);
  });

  it("포션 최대 슬롯은 기본 3칸(유물로 늘지 않는다)", () => {
    const s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 1);
    assert.equal(s.potionSlots, 3);
    const withPouch = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 1, ["extrabelt"]);
    assert.equal(withPouch.potionSlots, 3);
  });
});

describe("유물 시너지", () => {
  it("연타 칩: 다단히트 공격은 타격마다 피해 +1", () => {
    let base = combat("ordinary", ["od_shotgun", "od_shotgun", "od_shotgun", "od_shotgun", "od_shotgun"], ["doll"], 21);
    let chipped = combat("ordinary", ["od_shotgun", "od_shotgun", "od_shotgun", "od_shotgun", "od_shotgun"], ["doll"], 21, ["combochip"]);
    base.enemies[0].hp = 100;
    chipped.enemies[0].hp = 100;
    base = playCard(base, handIndex(base, "od_shotgun"), 0);
    chipped = playCard(chipped, handIndex(chipped, "od_shotgun"), 0);
    assert.equal(100 - base.enemies[0].hp, 9);
    assert.equal(100 - chipped.enemies[0].hp, 12);
  });

  it("독니: 중독이 턴마다 1만 감소", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 5, ["venomfang"]);
    s.enemies[0].poison = 5;
    s = endTurn(s);
    assert.equal(s.enemies[0].poison, 4);
  });

  it("촉매제: 중독 피해 20% 증가", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 5, ["catalyst"]);
    s.enemies[0].hp = 100;
    s.enemies[0].poison = 5;
    s = endTurn(s);
    assert.equal(100 - s.enemies[0].hp, 6);
  });

  it("아드레날린 주사: 첫 턴만 에너지 +1, 드로우 +2", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 5, ["adrenaline"]);
    assert.equal(s.player.energy, 4);
    assert.equal(s.hand.length, 7);
    s = endTurn(s);
    assert.equal(s.player.energy, 3);
  });

  it("예비 배터리: 턴 종료 시 남은 에너지 1당 방어도 +3 (적 공격 흡수)", () => {
    const plain = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 5);
    plain.hand = [];
    plain.player.energy = 2;
    const plainNext = endTurn(plain);
    assert.equal(plainNext.player.hp, 70 - 8);

    const withBattery = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 5, ["battery"]);
    withBattery.hand = [];
    withBattery.player.energy = 2;
    const batteryNext = endTurn(withBattery);
    assert.equal(batteryNext.player.hp, 68); // 방어도 6이 피해 8 중 6을 흡수
  });

  it("제로코어: 0코스트 카드 사용 시 방어도 +3", () => {
    let s = combat("ordinary", ["od_katana", "od_katana", "od_katana", "od_katana", "od_katana"], ["doll"], 5, ["zerocore"]);
    s.enemies[0].hp = 200;
    s = playCard(s, handIndex(s, "od_katana"), 0);
    assert.ok(s.player.block >= 3);
  });

  it("메트로놈: 매 턴 3번째 카드에 에너지 +1", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 5, ["metronome"]);
    s.player.energy = 9;
    s = playCard(s, 0);
    s = playCard(s, 0);
    const before = s.player.energy;
    s = playCard(s, 0);
    assert.equal(s.player.energy, before - 1 + 1);
  });

  it("솔로몬의 인형 실: 전투 시작 시 모든 적 약화 1", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll", "imp"], 5, ["solomon_thread"]);
    assert.ok(s.enemies.every((e) => e.weak === 1));
  });

  it("심판관의 의뢰: 에너지 +1", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 5, ["judge_gavel"]);
    assert.equal(s.player.energy, 4);
    assert.equal(s.player.maxEnergy, 4);
  });
});

describe("3막 맵 구조", () => {
  it("3개 막, 각 막은 5개 분기 층 + 보스", () => {
    const map = createMap(1234);
    assert.equal(map.length, 3);
    for (const act of map) {
      assert.equal(act.floors.length, 5);
      assert.equal(act.boss.kind, "boss");
      assert.ok(act.boss.enemies && act.boss.enemies.length === 1);
      for (const options of act.floors) {
        assert.ok(options.length >= 2 && options.length <= 3, `act ${act.act} branch ${options.length}`);
      }
    }
  });

  it("1막 보스는 솔로몬, 2막 보스는 야망 Mk.II, 3막 보스는 Mystery", () => {
    const map = createMap(999);
    assert.deepEqual(map[0].boss.enemies, ["boss_solomon"]);
    assert.deepEqual(map[1].boss.enemies, ["boss_ambition"]);
    assert.deepEqual(map[2].boss.enemies, ["boss_mystery"]);
  });

  it("각 층은 전투·이벤트·상점·휴식·엘리트 중 2~3갈래 선택지", () => {
    const map = createMap(77);
    const kinds = new Set(map.flatMap((a) => a.floors.flat().map((n) => n.kind)));
    for (const k of ["battle", "event", "shop", "rest", "elite"]) assert.ok(kinds.has(k as never), k);
    assert.equal(floorOptions(map, 1, 6)[0].kind, "boss");
    assert.equal(floorOptions(map, 2, 1).length, 2);
  });

  it("막 보스 유물은 1막·2막 각각 3종", () => {
    assert.equal(bossRelicPool(1).length, 3);
    assert.equal(bossRelicPool(2).length, 3);
  });
});

describe("런 진행", () => {
  it("createRun: 1막 1층, 포션 3칸, 맵 포함", () => {
    const run = createRun("mk", 42);
    assert.equal(run.act, 1);
    assert.equal(run.floorInAct, 1);
    assert.equal(run.floor, 1);
    assert.equal(run.potionSlots, 3);
    assert.equal(run.map.length, 3);
    assert.equal(run.deck.length, 10);
    assert.deepEqual(run.relics, ["core"]);
  });

  it("advanceFloor는 막 안에서 6층까지, nextAct는 다음 막 1층으로", () => {
    let run = createRun("editb", 7);
    for (let i = 0; i < 5; i += 1) run = advanceFloor(run);
    assert.equal(run.floorInAct, 6);
    assert.equal(run.floor, 6);
    run = nextAct(run);
    assert.equal(run.act, 2);
    assert.equal(run.floorInAct, 1);
    assert.equal(run.floor, 7);
  });

  it("유물 추가 시 최대 체력·포션 슬롯이 반영된다", () => {
    const run = createRun("pudding", 3);
    const withHeart = addRelic(run, "heartcontainer");
    assert.equal(withHeart.maxHp, run.maxHp + 14);
    assert.equal(withHeart.hp, run.hp + 14);
    const withBelt = addRelic(run, "extrabelt");
    assert.equal(withBelt.potionSlots, 3); // 포션 슬롯은 최대 3칸
  });

  it("휴식 회복량은 최대 HP의 30%, 침낭이면 +50%", () => {
    const run = createRun("mk", 3);
    assert.equal(restHealAmount(run), Math.round(run.maxHp * 0.3));
    const withBag = addRelic(run, "sleepingbag");
    assert.equal(restHealAmount(withBag), Math.round(run.maxHp * 0.45));
  });

  it("단골 카드는 상점 가격을 25% 할인한다", () => {
    const run = createRun("mk", 3);
    assert.equal(shopPrice(run, 100), 100);
    assert.equal(shopPrice(addRelic(run, "loyaltycard"), 100), 75);
  });
});

describe("손패/드로우", () => {
  it("드로우 더미가 비면 버린 더미를 재순환한다", () => {
    const s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 8);
    s.discardPile = [...s.hand, ...s.discardPile];
    s.drawPile = [];
    s.hand = [];
    drawCards(s, 3);
    assert.ok(s.hand.length > 0);
    assert.equal(s.hand.length + s.drawPile.length + s.discardPile.length, 5);
  });
});
