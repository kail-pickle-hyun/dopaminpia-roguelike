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
import { bossRelicPool, RELICS, RELIC_ICON } from "../src/game/relics";
import { POTIONS } from "../src/game/potions";
import { ENEMIES } from "../src/game/enemies";
import { BADGE_STATUS, STATUS } from "../src/game/status";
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

  it("막 보스 유물은 1막·2막 각각 6종(선택지 3종 추첨)", () => {
    assert.equal(bossRelicPool(1).length, 6);
    assert.equal(bossRelicPool(2).length, 6);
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

/* ───────────────── 신규 확장: 유물·포션·도감 데이터 ───────────────── */

describe("확장 데이터", () => {
  it("유물 50종 이상 · 포션 15종 이상이고, 모두 플레이버 텍스트를 가진다", () => {
    const relics = Object.values(RELICS);
    assert.ok(relics.length >= 50, `유물 ${relics.length}종`);
    assert.ok(Object.keys(POTIONS).length >= 15, `포션 ${Object.keys(POTIONS).length}종`);
    for (const r of relics) {
      assert.ok(r.flavor && r.flavor.length > 4, `${r.id} flavor missing`);
      assert.ok(r.desc.length > 4, `${r.id} desc missing`);
      assert.ok(RELIC_ICON[r.id], `${r.id} icon missing`);
    }
    for (const p of Object.values(POTIONS)) {
      assert.ok(p.flavor && p.desc, `${p.id} flavor missing`);
    }
    for (const e of Object.values(ENEMIES)) {
      assert.ok(e.flavor && e.flavor.length > 4, `${e.key} flavor missing`);
    }
  });

  it("보스 유물 풀은 막마다 3개 이상이고 전부 선택 가능한 보스 등급이다", () => {
    for (const act of [1, 2] as const) {
      const pool = bossRelicPool(act);
      assert.ok(pool.length >= 3);
      for (const id of pool) assert.equal(RELICS[id].rarity, "boss");
    }
  });

  it("도감 상태이상 정의가 배지 키와 맞물린다", () => {
    for (const id of Object.values(BADGE_STATUS)) assert.ok(STATUS[id], `${id} missing`);
    assert.ok(STATUS.poison.desc.includes("중독"));
    assert.ok(STATUS.core.desc.includes("코어"));
  });
});

describe("신규 유물 훅", () => {
  it("역병의 씨앗: 전투 시작 시 모든 적 중독 +3", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll", "imp"], 3, ["plague_seed"]);
    assert.ok(s.enemies.every((e) => e.poison === 3));
  });

  it("거울 껍질: 전투 시작 방어도 +8", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["mirror_shell"]);
    assert.equal(s.player.block, 8);
  });

  it("탐욕의 손: 보유 골드 25당 방어도 +1", () => {
    const deck = [makeInst("mk_blade", false, "g1"), makeInst("mk_blade", false, "g2"), makeInst("mk_blade", false, "g3"), makeInst("mk_blade", false, "g4"), makeInst("mk_blade", false, "g5")];
    const s = createCombat({ char: "mk", deck, enemyKeys: ["doll"], seed: 3, hp: 70, maxHp: 70, relics: ["greedy_hand"], gold: 120 });
    assert.equal(s.player.block, 4);
  });

  it("철의 판결: 공격 피해 +10%", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["iron_verdict"]);
    s.enemies[0].hp = 100;
    s.enemies[0].maxHp = 100;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(100 - s.enemies[0].hp, 10);
  });

  it("제로 와이어: 0코스트 카드 피해 +2", () => {
    let plain = combat("ordinary", ["od_katana", "od_katana", "od_katana", "od_katana", "od_katana"], ["doll"], 3);
    let wired = combat("ordinary", ["od_katana", "od_katana", "od_katana", "od_katana", "od_katana"], ["doll"], 3, ["zero_wire"]);
    plain.enemies[0].hp = 100;
    wired.enemies[0].hp = 100;
    plain = playCard(plain, handIndex(plain, "od_katana"), 0);
    wired = playCard(wired, handIndex(wired, "od_katana"), 0);
    assert.equal(100 - plain.enemies[0].hp, 4);
    assert.equal(100 - wired.enemies[0].hp, 6);
  });

  it("독성 낭: 부여하는 중독 +1", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 3, ["toxic_sac"]);
    s.enemies[0].hp = 200;
    s = playCard(s, handIndex(s, "eb_scratch"), 0);
    assert.ok(s.enemies[0].poison >= 2);
  });

  it("방벽 증폭기: 카드 방어도 +20%", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 3, ["bulwark_amp"]);
    s = playCard(s, handIndex(s, "mk_shield"), 0);
    assert.equal(s.player.block, 8);
  });

  it("풍차: 카드를 내서 손패가 비면 1장 드로우", () => {
    const s = combat("mk", ["mk_blade", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 3, ["windmill"]);
    s.hand = [makeInst("mk_blade", false, "w1")];
    s.drawPile = [makeInst("mk_shield", false, "w2")];
    s.discardPile = [];
    const played = playCard(s, 0);
    assert.equal(played.hand.length, 1);
  });

  it("순환의 톱니: 버린 더미 재순환 시 2장 추가 드로우", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["cyclone_gear"]);
    s.hand = [];
    s.drawPile = [];
    s.discardPile = [makeInst("mk_blade", false, "c1"), makeInst("mk_blade", false, "c2"), makeInst("mk_blade", false, "c3")];
    drawCards(s, 1);
    assert.equal(s.hand.length, 3);
  });

  it("혈서 계약: 피해를 받으면 방어도 +4", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll", "imp"], 3, ["blood_pact"]);
    s.hand = [];
    s.player.energy = 0;
    s = endTurn(s);
    // 인형 8 피해 → 방어도 +4 → 마귀 6 피해 중 4를 흡수
    assert.equal(s.player.hp, 70 - 8 - 2);
  });

  it("철벽: 방어도 15 이상으로 턴을 끝내면 다음 턴 +5", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 3, ["iron_wall"]);
    s.hand = [];
    s.player.block = 15;
    s.player.energy = 0;
    s = endTurn(s);
    assert.equal(s.player.block, 5);
  });

  it("흡혈 이빨: 적 처치 시 체력 4 회복", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["vamp_fang"]);
    s.player.hp = 40;
    s.enemies[0].hp = 5;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(s.player.hp, 44);
  });

  it("꼭두각시 손: 적 처치 시 에너지 +1", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["marionette_hand"]);
    s.enemies[0].hp = 5;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(s.player.energy, 3);
  });

  it("실끊기 가위: 매 턴 첫 공격이 대상을 약화 1", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["string_cutter"]);
    s.enemies[0].hp = 100;
    s.enemies[0].maxHp = 100;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(s.enemies[0].weak, 1);
  });

  it("처형인의 표식: 체력 30% 이하 적에게 +50%", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["executioner"]);
    s.enemies[0].hp = 50;
    s.enemies[0].maxHp = 200;
    const before = s.enemies[0].hp;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(before - s.enemies[0].hp, 14);
  });

  it("독심장: 중독 15 이상 적에게 +20%", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["venom_core"]);
    s.enemies[0].hp = 100;
    s.enemies[0].maxHp = 100;
    s.enemies[0].poison = 15;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(100 - s.enemies[0].hp, 11);
  });

  it("광폭의 심장: 체력 50% 이하에서 +15%", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 3, ["berserk_heart"]);
    s.player.hp = 30;
    s.enemies[0].hp = 100;
    s.enemies[0].maxHp = 100;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(100 - s.enemies[0].hp, 10);
  });

  it("미다스 커넥션: 골드 획득 +25%", () => {
    let s = combat("pudding", ["pd_grant", "pd_grant", "pd_grant", "pd_grant", "pd_grant"], ["doll"], 3, ["midas_connection"]);
    s = playCard(s, handIndex(s, "pd_grant"), 0);
    assert.equal(s.goldEarned, 10);
  });
});

describe("신규 포션", () => {
  it("도파민 폭탄: 전체 피해 14 + 도파민 2", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll", "imp"], 3, [], ["dopamine_bomb"]);
    const before = s.enemies.map((e) => e.hp);
    s = usePotion(s, 0);
    assert.equal(before[0] - s.enemies[0].hp, 14);
    assert.equal(before[1] - s.enemies[1].hp, 14);
    assert.equal(s.dopamine, 2);
  });

  it("거울 방패: 방어도 12 + 반사 4", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 3, [], ["mirror_shield"]);
    s = usePotion(s, 0);
    assert.equal(s.player.block, 12);
    assert.equal(s.player.reflect, 4);
  });

  it("시간 왜곡: 에너지 +1, 드로우 2", () => {
    const ids = Array.from({ length: 10 }, (_, i) => (i % 2 ? "mk_blade" : "mk_shield"));
    let s = combat("mk", ids, ["doll"], 3, [], ["time_warp"]);
    const energy = s.player.energy;
    const hand = s.hand.length;
    s = usePotion(s, 0);
    assert.equal(s.player.energy, energy + 1);
    assert.equal(s.hand.length, hand + 2);
  });

  it("독성 안개: 모든 적 중독 +5, 약화 1", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll", "imp"], 3, [], ["toxic_fog"]);
    s = usePotion(s, 0);
    assert.ok(s.enemies.every((e) => e.poison === 5 && e.weak === 1));
  });

  it("연금 촉매: 보유 유물 수 비례 피해·회복", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll", "imp"], 3, ["mirror_shell", "injector", "battery"], ["alchemy_catalyst"]);
    s.player.hp = 40;
    const before = s.enemies.map((e) => e.hp);
    s = usePotion(s, 0);
    assert.equal(before[0] - s.enemies[0].hp, 6);
    assert.equal(before[1] - s.enemies[1].hp, 6);
    assert.equal(s.player.hp, 43);
  });

  it("광폭 혈청: 힘 +3, 체력 -6", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 3, [], ["berserk_serum"]);
    s = usePotion(s, 0);
    assert.equal(s.player.strength, 3);
    assert.equal(s.player.hp, 64);
  });

  it("불사조 재: 체력 30 회복 + 약화 해제", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 3, [], ["phoenix_ash"]);
    s.player.hp = 30;
    s.player.weak = 2;
    s = usePotion(s, 0);
    assert.equal(s.player.hp, 60);
    assert.equal(s.player.weak, 0);
  });

  it("행운 주사위: 세 가지 결과 중 하나가 결정적으로 나온다", () => {
    const seenOutcomes = new Set<string>();
    for (let seed = 1; seed <= 24; seed += 1) {
      let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], seed, [], ["lucky_dice"]);
      s.player.hp = 40;
      s = usePotion(s, 0);
      const outcome = s.player.hp > 40 ? "heal" : s.player.block > 0 ? "block" : s.player.energy > 3 || s.hand.length > 5 ? "draw" : "none";
      assert.notEqual(outcome, "none", `seed ${seed} 결과 없음`);
      seenOutcomes.add(outcome);
    }
    assert.ok(seenOutcomes.size >= 2, `결과 ${[...seenOutcomes].join(",")}`);
  });

  it("연금 증류기·휴대용 플라스크: 포션 사용 시 중독 +2 / 에너지 +1", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 3, ["alembic", "flask"], ["nano_shield"]);
    s = usePotion(s, 0);
    assert.equal(s.enemies[0].poison, 2);
    assert.equal(s.player.energy, 4);
  });
});
