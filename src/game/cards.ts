import type { CardDef } from "./types";

/**
 * 카드 데이터. base 수치는 3막 확장 밸런스 기준.
 * 각 카드의 up 은 강화(+) 시 교체되는 효과/코스트/설명이다.
 */
export const CARDS: Record<string, CardDef> = {
  /* ─────────── MK · 코어 각성 & 반사 ─────────── */
  mk_blade: {
    id: "mk_blade",
    name: "코어 암블레이드",
    char: "mk",
    cost: 1,
    type: "attack",
    rarity: "basic",
    tag: "대검",
    text: "피해 9. 코어 +5.",
    effects: [
      { kind: "damage", amount: 9 },
      { kind: "core", amount: 5 },
    ],
    up: {
      text: "피해 12. 코어 +5.",
      effects: [
        { kind: "damage", amount: 12 },
        { kind: "core", amount: 5 },
      ],
    },
  },
  mk_shield: {
    id: "mk_shield",
    name: "에너지 실드",
    char: "mk",
    cost: 1,
    type: "skill",
    rarity: "basic",
    text: "방어도 7. 이번 턴 피해 반사 +2.",
    effects: [
      { kind: "block", amount: 7 },
      { kind: "reflect", amount: 2 },
    ],
    up: {
      text: "방어도 10. 이번 턴 피해 반사 +3.",
      effects: [
        { kind: "block", amount: 10 },
        { kind: "reflect", amount: 3 },
      ],
    },
  },
  mk_teleport: {
    id: "mk_teleport",
    name: "블랙 스모크 텔레포트",
    char: "mk",
    cost: 1,
    type: "skill",
    rarity: "common",
    text: "카드 2장 드로우. 방어도 3.",
    effects: [
      { kind: "draw", amount: 2 },
      { kind: "block", amount: 3 },
    ],
    up: {
      text: "카드 2장 드로우. 방어도 6.",
      effects: [
        { kind: "draw", amount: 2 },
        { kind: "block", amount: 6 },
      ],
    },
  },
  mk_redscreen: {
    id: "mk_redscreen",
    name: "레드 스크린 하이프노시스",
    char: "mk",
    cost: 2,
    type: "attack",
    rarity: "uncommon",
    text: "피해 10, 약화 2. 코어 30 이상이면 코어 30을 태워 피해 +20.",
    effects: [
      { kind: "damage", amount: 10 },
      { kind: "weaken", amount: 2 },
    ],
    up: {
      text: "피해 14, 약화 3. 코어 30 이상이면 코어 30을 태워 피해 +20.",
      effects: [
        { kind: "damage", amount: 14 },
        { kind: "weaken", amount: 3 },
      ],
    },
  },
  mk_overclock: {
    id: "mk_overclock",
    name: "코어 오버클럭",
    char: "mk",
    cost: 0,
    type: "skill",
    rarity: "uncommon",
    text: "코어 +20. 카드 1장 드로우. 소모.",
    effects: [
      { kind: "core", amount: 20 },
      { kind: "draw", amount: 1 },
    ],
    exhaust: true,
    up: {
      text: "코어 +30. 카드 2장 드로우. 소모.",
      effects: [
        { kind: "core", amount: 30 },
        { kind: "draw", amount: 2 },
      ],
    },
  },
  mk_titanfist: {
    id: "mk_titanfist",
    name: "타이탄 너클",
    char: "mk",
    cost: 2,
    type: "attack",
    rarity: "uncommon",
    tag: "대검",
    text: "피해 16. 코어 +8.",
    effects: [
      { kind: "damage", amount: 16 },
      { kind: "core", amount: 8 },
    ],
    up: {
      text: "피해 21. 코어 +10.",
      effects: [
        { kind: "damage", amount: 21 },
        { kind: "core", amount: 10 },
      ],
    },
  },
  mk_broadcast: {
    id: "mk_broadcast",
    name: "전파 폭주",
    char: "mk",
    cost: 2,
    type: "attack",
    rarity: "rare",
    text: "모든 적에게 피해 12. 코어 +10.",
    effects: [
      { kind: "damage", amount: 12, all: true },
      { kind: "core", amount: 10 },
    ],
    up: {
      text: "모든 적에게 피해 16. 코어 +12.",
      effects: [
        { kind: "damage", amount: 16, all: true },
        { kind: "core", amount: 12 },
      ],
    },
  },
  mk_purge: {
    id: "mk_purge",
    name: "코어 리부트",
    char: "mk",
    cost: 1,
    type: "skill",
    rarity: "rare",
    text: "체력 6 회복. 방어도 4. 소모.",
    effects: [
      { kind: "heal", amount: 6 },
      { kind: "block", amount: 4 },
    ],
    exhaust: true,
    up: {
      text: "체력 10 회복. 방어도 7. 소모.",
      effects: [
        { kind: "heal", amount: 10 },
        { kind: "block", amount: 7 },
      ],
    },
  },
  mk_loop: {
    id: "mk_loop",
    name: "루프 백업",
    char: "mk",
    cost: 1,
    type: "skill",
    rarity: "common",
    text: "방어도 8. 카드 1장 드로우. 코어 +8.",
    effects: [
      { kind: "block", amount: 8 },
      { kind: "draw", amount: 1 },
      { kind: "core", amount: 8 },
    ],
    up: {
      text: "방어도 11. 카드 2장 드로우. 코어 +10.",
      effects: [
        { kind: "block", amount: 11 },
        { kind: "draw", amount: 2 },
        { kind: "core", amount: 10 },
      ],
    },
  },

  /* ─────────── 평범한 인간 · 무기 순환 ─────────── */
  od_lance: {
    id: "od_lance",
    name: "렌스 폴",
    char: "ordinary",
    cost: 1,
    type: "attack",
    rarity: "basic",
    tag: "렌스",
    text: "피해 7.",
    effects: [{ kind: "damage", amount: 7 }],
    up: { text: "피해 10.", effects: [{ kind: "damage", amount: 10 }] },
  },
  od_shotgun: {
    id: "od_shotgun",
    name: "샷건 브레이크",
    char: "ordinary",
    cost: 1,
    type: "attack",
    rarity: "basic",
    tag: "샷건",
    text: "피해 3 × 3회.",
    effects: [{ kind: "damage", amount: 3, hits: 3 }],
    up: { text: "피해 4 × 3회.", effects: [{ kind: "damage", amount: 4, hits: 3 }] },
  },
  od_katana: {
    id: "od_katana",
    name: "카타나 플로우",
    char: "ordinary",
    cost: 0,
    type: "attack",
    rarity: "basic",
    tag: "카타나",
    text: "피해 4. 카드 1장 드로우.",
    effects: [
      { kind: "damage", amount: 4 },
      { kind: "draw", amount: 1 },
    ],
    up: {
      text: "피해 6. 카드 1장 드로우.",
      effects: [
        { kind: "damage", amount: 6 },
        { kind: "draw", amount: 1 },
      ],
    },
  },
  od_greatsword: {
    id: "od_greatsword",
    name: "대검 카운터",
    char: "ordinary",
    cost: 1,
    type: "attack",
    rarity: "basic",
    tag: "대검",
    text: "방어도 5. 피해 6.",
    effects: [
      { kind: "block", amount: 5 },
      { kind: "damage", amount: 6 },
    ],
    up: {
      text: "방어도 8. 피해 9.",
      effects: [
        { kind: "block", amount: 8 },
        { kind: "damage", amount: 9 },
      ],
    },
  },
  od_armory: {
    id: "od_armory",
    name: "차원 무기고",
    char: "ordinary",
    cost: 2,
    type: "skill",
    rarity: "uncommon",
    text: "무기 카드 2장을 손패로 생성.",
    effects: [{ kind: "addCard", amount: 2, cardId: "weapon", to: "hand" }],
    up: {
      cost: 1,
      text: "무기 카드 2장을 손패로 생성. (코스트 1)",
      effects: [{ kind: "addCard", amount: 2, cardId: "weapon", to: "hand" }],
    },
  },
  od_recover: {
    id: "od_recover",
    name: "무기 회수",
    char: "ordinary",
    cost: 1,
    type: "skill",
    rarity: "common",
    text: "카드 1장 드로우. 방어도 4.",
    effects: [
      { kind: "draw", amount: 1 },
      { kind: "block", amount: 4 },
    ],
    up: {
      text: "카드 2장 드로우. 방어도 5.",
      effects: [
        { kind: "draw", amount: 2 },
        { kind: "block", amount: 5 },
      ],
    },
  },
  od_railgun: {
    id: "od_railgun",
    name: "렌스 차지",
    char: "ordinary",
    cost: 2,
    type: "attack",
    rarity: "uncommon",
    tag: "렌스",
    text: "피해 16.",
    effects: [{ kind: "damage", amount: 16 }],
    up: { text: "피해 21.", effects: [{ kind: "damage", amount: 21 }] },
  },
  od_slug: {
    id: "od_slug",
    name: "샷건 슬러그",
    char: "ordinary",
    cost: 2,
    type: "attack",
    rarity: "uncommon",
    tag: "샷건",
    text: "피해 5 × 3회.",
    effects: [{ kind: "damage", amount: 5, hits: 3 }],
    up: { text: "피해 7 × 3회.", effects: [{ kind: "damage", amount: 7, hits: 3 }] },
  },
  od_iaido: {
    id: "od_iaido",
    name: "카타나 이아이도",
    char: "ordinary",
    cost: 2,
    type: "attack",
    rarity: "rare",
    tag: "카타나",
    text: "피해 10. 카드 2장 드로우.",
    effects: [
      { kind: "damage", amount: 10 },
      { kind: "draw", amount: 2 },
    ],
    up: {
      text: "피해 14. 카드 2장 드로우.",
      effects: [
        { kind: "damage", amount: 14 },
        { kind: "draw", amount: 2 },
      ],
    },
  },
  od_cleave: {
    id: "od_cleave",
    name: "대검 클리브",
    char: "ordinary",
    cost: 2,
    type: "attack",
    rarity: "rare",
    tag: "대검",
    text: "모든 적에게 피해 9.",
    effects: [{ kind: "damage", amount: 9, all: true }],
    up: { text: "모든 적에게 피해 13.", effects: [{ kind: "damage", amount: 13, all: true }] },
  },
  od_switch: {
    id: "od_switch",
    name: "무기 교체",
    char: "ordinary",
    cost: 0,
    type: "skill",
    rarity: "common",
    text: "카드 1장 드로우. 방어도 4.",
    effects: [
      { kind: "draw", amount: 1 },
      { kind: "block", amount: 4 },
    ],
    up: {
      text: "카드 2장 드로우. 방어도 6.",
      effects: [
        { kind: "draw", amount: 2 },
        { kind: "block", amount: 6 },
      ],
    },
  },

  /* ─────────── 에딧비 · 중독 ─────────── */
  eb_scratch: {
    id: "eb_scratch",
    name: "할퀴기",
    char: "editb",
    cost: 0,
    type: "attack",
    rarity: "basic",
    text: "피해 3. 중독 1.",
    effects: [
      { kind: "damage", amount: 3 },
      { kind: "poison", amount: 1 },
    ],
    up: {
      text: "피해 5. 중독 2.",
      effects: [
        { kind: "damage", amount: 5 },
        { kind: "poison", amount: 2 },
      ],
    },
  },
  eb_claw: {
    id: "eb_claw",
    name: "베놈 클로",
    char: "editb",
    cost: 1,
    type: "attack",
    rarity: "basic",
    text: "피해 2 × 3회. 중독 2.",
    effects: [
      { kind: "damage", amount: 2, hits: 3 },
      { kind: "poison", amount: 2 },
    ],
    up: {
      text: "피해 3 × 3회. 중독 3.",
      effects: [
        { kind: "damage", amount: 3, hits: 3 },
        { kind: "poison", amount: 3 },
      ],
    },
  },
  eb_dash: {
    id: "eb_dash",
    name: "톡식 대시",
    char: "editb",
    cost: 1,
    type: "attack",
    rarity: "basic",
    text: "피해 4. 중독 2. 카드 1장 드로우.",
    effects: [
      { kind: "damage", amount: 4 },
      { kind: "poison", amount: 2 },
      { kind: "draw", amount: 1 },
    ],
    up: {
      text: "피해 7. 중독 3. 카드 1장 드로우.",
      effects: [
        { kind: "damage", amount: 7 },
        { kind: "poison", amount: 3 },
        { kind: "draw", amount: 1 },
      ],
    },
  },
  eb_guard: {
    id: "eb_guard",
    name: "맬리셔스 가드",
    char: "editb",
    cost: 1,
    type: "skill",
    rarity: "basic",
    text: "방어도 6. 이번 턴 피격 시 공격자에게 중독 2.",
    effects: [
      { kind: "block", amount: 5 },
      { kind: "thorns", amount: 2 },
    ],
    up: {
      text: "방어도 8. 이번 턴 피격 시 공격자에게 중독 3.",
      effects: [
        { kind: "block", amount: 8 },
        { kind: "thorns", amount: 3 },
      ],
    },
  },
  eb_finale: {
    id: "eb_finale",
    name: "페럴 피날레",
    char: "editb",
    cost: 2,
    type: "attack",
    rarity: "rare",
    text: "대상의 중독 × 3 만큼 피해.",
    effects: [{ kind: "damage", amount: 0 }],
    up: {
      text: "대상의 중독 × 4 만큼 피해.",
      effects: [{ kind: "damage", amount: 0 }],
    },
  },
  eb_cloud: {
    id: "eb_cloud",
    name: "독무 덤프",
    char: "editb",
    cost: 2,
    type: "skill",
    rarity: "uncommon",
    text: "모든 적에게 중독 4.",
    effects: [{ kind: "poison", amount: 4, all: true }],
    up: {
      text: "모든 적에게 중독 6.",
      effects: [{ kind: "poison", amount: 6, all: true }],
    },
  },
  eb_inject: {
    id: "eb_inject",
    name: "과다 주입",
    char: "editb",
    cost: 1,
    type: "skill",
    rarity: "uncommon",
    text: "중독 6. 소모.",
    effects: [{ kind: "poison", amount: 6 }],
    exhaust: true,
    up: {
      text: "중독 9. 소모.",
      effects: [{ kind: "poison", amount: 9 }],
    },
  },
  eb_lick: {
    id: "eb_lick",
    name: "상처 핥기",
    char: "editb",
    cost: 1,
    type: "skill",
    rarity: "common",
    text: "체력 5 회복. 중독 1.",
    effects: [
      { kind: "heal", amount: 5 },
      { kind: "poison", amount: 1 },
    ],
    up: {
      text: "체력 8 회복. 중독 2.",
      effects: [
        { kind: "heal", amount: 8 },
        { kind: "poison", amount: 2 },
      ],
    },
  },
  eb_pounce: {
    id: "eb_pounce",
    name: "사냥 본능",
    char: "editb",
    cost: 2,
    type: "attack",
    rarity: "uncommon",
    text: "피해 12. 중독 3.",
    effects: [
      { kind: "damage", amount: 12 },
      { kind: "poison", amount: 3 },
    ],
    up: {
      text: "피해 16. 중독 4.",
      effects: [
        { kind: "damage", amount: 16 },
        { kind: "poison", amount: 4 },
      ],
    },
  },
  eb_miasma: {
    id: "eb_miasma",
    name: "독 안개",
    char: "editb",
    cost: 1,
    type: "skill",
    rarity: "rare",
    text: "모든 적에게 중독 3, 약화 1.",
    effects: [
      { kind: "poison", amount: 3, all: true },
      { kind: "weaken", amount: 1, all: true },
    ],
    up: {
      text: "모든 적에게 중독 5, 약화 2.",
      effects: [
        { kind: "poison", amount: 5, all: true },
        { kind: "weaken", amount: 2, all: true },
      ],
    },
  },

  /* ─────────── 푸딩 · 투자 & 폭주 ─────────── */
  pd_coin: {
    id: "pd_coin",
    name: "코인 던지기",
    char: "pudding",
    cost: 0,
    type: "attack",
    rarity: "basic",
    text: "피해 5. 도파민 +1.",
    effects: [
      { kind: "damage", amount: 5 },
      { kind: "dopamine", amount: 1 },
    ],
    up: {
      text: "피해 8. 도파민 +1.",
      effects: [
        { kind: "damage", amount: 8 },
        { kind: "dopamine", amount: 1 },
      ],
    },
  },
  pd_invest: {
    id: "pd_invest",
    name: "무지성 투자",
    char: "pudding",
    cost: 1,
    type: "attack",
    rarity: "basic",
    text: "투자 판정(기본 45%). 성공: 피해 12·골드 5. 실패: 도파민 +3.",
    effects: [{ kind: "invest", amount: 12 }],
    up: {
      text: "투자 판정(기본 45%). 성공: 피해 18·골드 5. 실패: 도파민 +3.",
      effects: [{ kind: "invest", amount: 18 }],
    },
  },
  pd_scan: {
    id: "pd_scan",
    name: "도파민 스캔",
    char: "pudding",
    cost: 1,
    type: "skill",
    rarity: "basic",
    text: "카드 2장 드로우. 다음 투자 성공률 +25%.",
    effects: [
      { kind: "draw", amount: 2 },
      { kind: "invest" },
    ],
    up: {
      text: "카드 3장 드로우. 다음 투자 성공률 +25%.",
      effects: [
        { kind: "draw", amount: 3 },
        { kind: "invest" },
      ],
    },
  },
  pd_sign: {
    id: "pd_sign",
    name: "서명하면 끝!",
    char: "pudding",
    cost: 1,
    type: "skill",
    rarity: "basic",
    text: "골드 15 획득. 도파민 +3. 체력 3 잃음.",
    effects: [
      { kind: "contract", amount: 15 },
      { kind: "dopamine", amount: 3 },
      { kind: "hp_loss", amount: 3 },
    ],
    up: {
      text: "골드 25 획득. 도파민 +4. 체력 3 잃음.",
      effects: [
        { kind: "contract", amount: 25 },
        { kind: "dopamine", amount: 4 },
        { kind: "hp_loss", amount: 3 },
      ],
    },
  },
  pd_burst: {
    id: "pd_burst",
    name: "대형 도파민 폭발",
    char: "pudding",
    cost: 2,
    type: "attack",
    rarity: "basic",
    text: "도파민을 전부 소모해 모든 적에게 도파민 × 5 피해.",
    effects: [{ kind: "damage", amount: 0, all: true }],
    up: {
      text: "도파민을 전부 소모해 모든 적에게 도파민 × 7 피해.",
      effects: [{ kind: "damage", amount: 0, all: true }],
    },
  },
  pd_detox: {
    id: "pd_detox",
    name: "도파민 디톡스",
    char: "pudding",
    cost: 1,
    type: "skill",
    rarity: "common",
    text: "방어도 10.",
    effects: [{ kind: "block", amount: 10 }],
    up: { text: "방어도 14.", effects: [{ kind: "block", amount: 14 }] },
  },
  pd_champagne: {
    id: "pd_champagne",
    name: "샴페인 샤워",
    char: "pudding",
    cost: 1,
    type: "skill",
    rarity: "uncommon",
    text: "체력 8 회복. 도파민 +1.",
    effects: [
      { kind: "heal", amount: 8 },
      { kind: "dopamine", amount: 1 },
    ],
    up: {
      text: "체력 12 회복. 도파민 +2.",
      effects: [
        { kind: "heal", amount: 12 },
        { kind: "dopamine", amount: 2 },
      ],
    },
  },
  pd_allin: {
    id: "pd_allin",
    name: "올인",
    char: "pudding",
    cost: 2,
    type: "attack",
    rarity: "rare",
    text: "투자 판정. 성공: 피해 28·골드 10. 실패: 자신 피해 6, 도파민 +3.",
    effects: [{ kind: "invest", amount: 28 }],
    up: {
      text: "투자 판정. 성공: 피해 38·골드 10. 실패: 자신 피해 4, 도파민 +3.",
      effects: [{ kind: "invest", amount: 38 }],
    },
  },
  pd_grant: {
    id: "pd_grant",
    name: "보조금 신청서",
    char: "pudding",
    cost: 1,
    type: "skill",
    rarity: "uncommon",
    text: "방어도 7. 골드 8.",
    effects: [
      { kind: "block", amount: 7 },
      { kind: "contract", amount: 8 },
    ],
    up: {
      text: "방어도 10. 골드 12.",
      effects: [
        { kind: "block", amount: 10 },
        { kind: "contract", amount: 12 },
      ],
    },
  },
  pd_leverage: {
    id: "pd_leverage",
    name: "레버리지",
    char: "pudding",
    cost: 1,
    type: "skill",
    rarity: "rare",
    text: "방어도 6. 골드 10. 도파민 +2. 체력 4 잃음.",
    effects: [
      { kind: "block", amount: 6 },
      { kind: "contract", amount: 10 },
      { kind: "dopamine", amount: 2 },
      { kind: "hp_loss", amount: 4 },
    ],
    up: {
      text: "방어도 10. 골드 15. 도파민 +2. 체력 3 잃음.",
      effects: [
        { kind: "block", amount: 10 },
        { kind: "contract", amount: 15 },
        { kind: "dopamine", amount: 2 },
        { kind: "hp_loss", amount: 3 },
      ],
    },
  },
};

/** 무기고가 생성하는 무기 카드 후보 */
export const WEAPON_POOL = ["od_lance", "od_shotgun", "od_katana", "od_greatsword"];

export const STARTER_DECKS: Record<string, string[]> = {
  mk: ["mk_blade", "mk_blade", "mk_blade", "mk_blade", "mk_shield", "mk_shield", "mk_shield", "mk_shield", "mk_teleport", "mk_redscreen"],
  ordinary: ["od_lance", "od_lance", "od_shotgun", "od_shotgun", "od_katana", "od_katana", "od_greatsword", "od_greatsword", "od_armory", "od_recover"],
  editb: ["eb_claw", "eb_claw", "eb_claw", "eb_dash", "eb_dash", "eb_guard", "eb_guard", "eb_scratch", "eb_scratch", "eb_scratch"],
  pudding: ["pd_invest", "pd_invest", "pd_invest", "pd_scan", "pd_scan", "pd_coin", "pd_coin", "pd_coin", "pd_sign", "pd_burst"],
};

export function cardsFor(char: string): CardDef[] {
  return Object.values(CARDS).filter((c) => c.char === char);
}

/** 보상/상점용 카드 풀 (기본 카드 제외) */
export function rewardPool(char: string): CardDef[] {
  return cardsFor(char).filter((c) => c.rarity !== "basic");
}

/** 카드 표시용 설명 (강화 반영) */
export function cardText(def: CardDef, upgraded: boolean): string {
  return upgraded && def.up ? def.up.text : def.text;
}

/** 카드 표시용 코스트 (강화 반영) */
export function cardBaseCost(def: CardDef, upgraded: boolean): number {
  return upgraded && def.up?.cost !== undefined ? def.up.cost : def.cost;
}

/** 카드 실효 효과 (강화 반영) */
export function cardEffects(def: CardDef, upgraded: boolean) {
  return upgraded && def.up?.effects ? def.up.effects : def.effects;
}
