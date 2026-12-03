import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { CARDS } from "../src/game/cards";
import { RULES } from "../src/game/rules";
import {
  CORE_PER_ENERGY,
  createCombat,
  drawCards,
  effectiveCost,
  endTurn,
  makeInst,
  playCard,
} from "../src/game/engine";
import type { CardInstance, CharId, CombatState } from "../src/game/types";

function combat(char: CharId, ids: string[], enemies = ["doll"], seed = 12345, relics: string[] = []): CombatState {
  const deck: CardInstance[] = ids.map((id, i) => makeInst(id, false, `${id}-t${i}`));
  return createCombat({ char, deck, enemyKeys: enemies, seed, hp: 70, maxHp: 70, relics });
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
  it("턴 종료 시 남은 에너지 1당 코어 +18 (시작 코어 25 포함)", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 999);
    assert.equal(s.core, 25);
    s = endTurn(s);
    assert.equal(s.core, 25 + 3 * CORE_PER_ENERGY);
  });

  it("코어 100에서 타이탄으로 2턴 각성하고 공격 +4 (암블레이드 8+4)", () => {
    let s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["doll"], 999);
    s.core = 70;
    s = endTurn(s);
    assert.equal(s.titan, 2);
    assert.equal(s.core, 0);
    s.enemies[0].block = 0;
    const before = s.enemies[0].hp;
    s = playCard(s, handIndex(s, "mk_blade"), 0);
    assert.equal(before - s.enemies[0].hp, 12);
  });

  it("타이탄 중 피격 시 피해 반사", () => {
    let s = combat("mk", ["mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_shield"], ["doll"], 999);
    s.core = 100;
    s = endTurn(s);
    assert.equal(s.titan, 2);
    const before = s.enemies[0].hp;
    s = endTurn(s);
    assert.ok(s.enemies[0].hp < before);
  });
});

describe("평범한 인간 · 무기 순환", () => {
  it("다른 무기 태그를 이어 쓰면 순환 +1, 피해 +3", () => {
    let s = combat("ordinary", ["od_lance", "od_katana", "od_lance", "od_katana", "od_lance"], ["doll"], 5);
    s.enemies[0].hp = 46;
    s = playCard(s, handIndex(s, "od_lance"), 0);
    assert.equal(s.enemies[0].hp, 46 - 7);
    assert.equal(s.lastTag, "렌스");
    s = playCard(s, handIndex(s, "od_katana"), 0);
    assert.equal(s.cycle, 1);
    assert.equal(s.enemies[0].hp, 46 - 7 - (4 + 3));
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
    // 3순환: 대검(-1) 후 에너지 +1
    assert.equal(s.player.energy, energyBefore - 1 + 1);
  });
});

describe("에딧비 · 중독", () => {
  it("적 턴 시작에 중독 피해(방어 무시) 후 1 감소", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 77);
    s.enemies[0].poison = 9;
    s.enemies[0].block = 50;
    const before = s.enemies[0].hp;
    s = endTurn(s);
    assert.equal(before - s.enemies[0].hp, 9);
    assert.equal(s.enemies[0].poison, 8);
    assert.ok(s.enemies[0].block > 0);
  });

  it("10스택 이상이면 달콤한 독으로 20% 추가 피해", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 77);
    s.enemies[0].hp = 100;
    s.enemies[0].poison = 10;
    s = endTurn(s);
    assert.equal(100 - s.enemies[0].hp, 12);
    assert.equal(s.enemies[0].poison, 9);
  });

  it("스팅어 클로: 3번째 공격 카드마다 중독 +2", () => {
    let s = combat("editb", ["eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch", "eb_scratch"], ["doll"], 42);
    s.player.energy = 9;
    const p0 = s.enemies[0].poison;
    s = playCard(s, handIndex(s, "eb_scratch"), 0);
    s = playCard(s, handIndex(s, "eb_scratch"), 0);
    s = playCard(s, handIndex(s, "eb_scratch"), 0);
    assert.ok(s.enemies[0].poison >= p0 + 3 + 2);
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

  it("성공하면 효과 2배와 골드, 실패하면 도파민 +2", () => {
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
        assert.equal(s.dopamine, 2);
      }
    }
    assert.ok(success > 0);
    assert.ok(fail > 0);
  });

  it("체력 50% 이하에서 피해 1.5배 폭주", () => {
    let s = combat("pudding", ["pd_coin", "pd_coin", "pd_coin", "pd_coin", "pd_coin"], ["doll"], 3);
    s.player.hp = 30;
    s.enemies[0].hp = 200;
    const before = s.enemies[0].hp;
    s = playCard(s, handIndex(s, "pd_coin"), 0);
    assert.equal(before - s.enemies[0].hp, 8);
  });
});

describe("Mystery · 규칙 변형", () => {
  it("보스전 턴 시작마다 규칙이 1개 활성화된다", () => {
    const s = combat("mk", ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_blade"], ["boss"], 8);
    assert.equal(s.rules.length, 1);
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
