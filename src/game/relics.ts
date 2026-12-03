import type { EffectKind } from "./types";

export type RelicRarity = "starter" | "common" | "uncommon" | "rare" | "boss";

export interface RelicDef {
  id: string;
  name: string;
  owner?: string;
  rarity: RelicRarity;
  desc: string;
  /** 보스 유물 선택지 풀 (1막/2막 보스) */
  bossPool?: 1 | 2;
  /* ── 정적 효과 ── */
  drawBonus?: number;
  energyBonus?: number;
  startDopamine?: number;
  startReflect?: number;
  goldBonus?: number;
  maxHpBonus?: number;
  potionSlots?: number;
  /** 상점 할인 (0.25 = 25%) */
  shopDiscount?: number;
  /** 휴식 회복량 보너스 (0.5 = +50%) */
  restBonus?: number;
  firstTurnEnergy?: number;
  firstTurnDraw?: number;
  startHeal?: number;
  /** 엘리트 승리 골드 보너스 */
  eliteGold?: number;
}

/**
 * 유물 30종. 엔진 훅은 id로 판별한다(engine.ts의 hasRelic 참고).
 * 일반 유물은 서로 조합될수록 시너지가 커지도록 설계했다.
 */
export const RELICS: Record<string, RelicDef> = {
  /* ───── 캐릭터 시작 유물 ───── */
  core: {
    id: "core",
    name: "창작자의 코어",
    owner: "mk",
    rarity: "starter",
    desc: "공격 카드마다 코어 +6, 턴 종료 시 남은 에너지 1당 코어 +14. 코어 100에서 타이탄 TV맨으로 3턴 각성(공격·방어 +4, 피해 반사).",
  },
  glove: {
    id: "glove",
    name: "차원 장갑",
    owner: "ordinary",
    rarity: "starter",
    desc: "직전 카드와 다른 무기 태그 카드를 낼 때마다 순환 +1, 피해 +5. 3순환마다 에너지 +1 또는 드로우 +1.",
  },
  stinger: {
    id: "stinger",
    name: "스팅어 클로",
    owner: "editb",
    rarity: "starter",
    desc: "공격 카드 3번째 타격마다 중독 +1 (20% 확률 추가 부여).",
  },
  medici: {
    id: "medici",
    name: "Medici 후원 계약서",
    owner: "pudding",
    rarity: "starter",
    desc: "투자 성공 시 효과 2배·골드 획득. 실패해도 도파민 +3. 체력 50% 이하에서 모든 카드 피해·방어 1.4배.",
  },

  /* ───── 일반 유물 ───── */
  injector: {
    id: "injector",
    name: "도파민 인젝터",
    rarity: "common",
    desc: "매 턴 에너지 +1.",
    energyBonus: 1,
  },
  badge: {
    id: "badge",
    name: "구독자 배지",
    rarity: "common",
    desc: "전투 승리 시 골드 +10.",
    goldBonus: 10,
  },
  cable: {
    id: "cable",
    name: "무한 루프 케이블",
    rarity: "common",
    desc: "매 턴 카드 1장 추가 드로우.",
    drawBonus: 1,
  },
  crownshard: {
    id: "crownshard",
    name: "가시 왕관 조각",
    rarity: "common",
    desc: "전투 시작 시 피해 반사 +3.",
    startReflect: 3,
  },
  contract: {
    id: "contract",
    name: "수상한 계약서",
    rarity: "common",
    desc: "전투 시작 시 도파민 +2.",
    startDopamine: 2,
  },
  adrenaline: {
    id: "adrenaline",
    name: "아드레날린 주사",
    rarity: "uncommon",
    desc: "첫 턴에만 에너지 +1, 카드 2장 추가 드로우.",
    firstTurnEnergy: 1,
    firstTurnDraw: 2,
  },
  metronome: {
    id: "metronome",
    name: "메트로놈",
    rarity: "common",
    desc: "매 턴 3번째 카드 사용 시 에너지 +1.",
  },
  zerocore: {
    id: "zerocore",
    name: "제로코어 커패시터",
    rarity: "uncommon",
    desc: "0코스트 카드를 낼 때마다 방어도 +3.",
  },
  combochip: {
    id: "combochip",
    name: "연타 칩",
    rarity: "uncommon",
    desc: "공격 카드의 타격 1회마다 피해 +1 (다단히트와 시너지).",
  },
  skillbook: {
    id: "skillbook",
    name: "스킬북",
    rarity: "uncommon",
    desc: "스킬 카드 3장마다 에너지 +1.",
  },
  venomfang: {
    id: "venomfang",
    name: "독니",
    rarity: "rare",
    desc: "적의 중독이 턴마다 1만 감소한다(기본 2).",
  },
  catalyst: {
    id: "catalyst",
    name: "촉매제",
    rarity: "rare",
    desc: "중독 피해가 20% 증가한다.",
  },
  shatteredmirror: {
    id: "shatteredmirror",
    name: "깨진 거울",
    rarity: "uncommon",
    desc: "약화 상태인 적에게 주는 피해 +25%.",
  },
  thornmail: {
    id: "thornmail",
    name: "가시 갑옷",
    rarity: "uncommon",
    desc: "피해를 반사할 때마다 방어도 +2.",
  },
  dopaminepump: {
    id: "dopaminepump",
    name: "도파민 펌프",
    rarity: "uncommon",
    desc: "반사·가시가 발동할 때마다 도파민 +1.",
  },
  battery: {
    id: "battery",
    name: "예비 배터리",
    rarity: "uncommon",
    desc: "턴 종료 시 남은 에너지 1당 방어도 +3.",
  },
  goldstandard: {
    id: "goldstandard",
    name: "금본위제",
    rarity: "rare",
    desc: "보유 골드 15당 공격 피해 +1.",
  },
  loyaltycard: {
    id: "loyaltycard",
    name: "단골 카드",
    rarity: "common",
    desc: "상점의 모든 가격 25% 할인.",
    shopDiscount: 0.25,
  },
  sleepingbag: {
    id: "sleepingbag",
    name: "침낭",
    rarity: "common",
    desc: "휴식소 회복량 +50%.",
    restBonus: 0.5,
  },
  luckycoin: {
    id: "luckycoin",
    name: "행운의 동전",
    rarity: "common",
    desc: "전투 승리 시 35% 확률로 포션 획득.",
  },
  extrabelt: {
    id: "extrabelt",
    name: "여분 벨트",
    rarity: "uncommon",
    desc: "포션 슬롯 +1.",
    potionSlots: 1,
  },
  heartcontainer: {
    id: "heartcontainer",
    name: "심장 용기",
    rarity: "rare",
    desc: "최대 체력 +14.",
    maxHpBonus: 14,
  },
  firstaid: {
    id: "firstaid",
    name: "구급 상자",
    rarity: "common",
    desc: "전투 시작 시 체력 5 회복.",
    startHeal: 5,
  },
  amplifier: {
    id: "amplifier",
    name: "증폭기",
    rarity: "rare",
    desc: "3코스트 이상 카드의 피해 +30%.",
  },
  sniper: {
    id: "sniper",
    name: "정밀 조준경",
    rarity: "common",
    desc: "단일 대상 공격 피해 +2.",
  },

  /* ───── 1막 보스 유물 (솔로몬) ───── */
  solomon_thread: {
    id: "solomon_thread",
    name: "솔로몬의 인형 실",
    rarity: "boss",
    bossPool: 1,
    desc: "전투 시작 시 모든 적을 약화 1로 만든다.",
  },
  puppet_string: {
    id: "puppet_string",
    name: "인형술사의 실",
    rarity: "boss",
    bossPool: 1,
    desc: "매 턴 첫 공격 카드의 피해 +8.",
  },
  dopamine_crown: {
    id: "dopamine_crown",
    name: "도파민 왕관",
    rarity: "boss",
    bossPool: 1,
    desc: "최대 체력 +20, 전투 시작 시 도파민 +3.",
    maxHpBonus: 20,
    startDopamine: 3,
  },

  /* ───── 2막 보스 유물 (야망 Mk.II) ───── */
  judge_gavel: {
    id: "judge_gavel",
    name: "심판관의 의뢰",
    rarity: "boss",
    bossPool: 2,
    desc: "매 턴 에너지 +1.",
    energyBonus: 1,
  },
  verdict_seal: {
    id: "verdict_seal",
    name: "판결 인장",
    rarity: "boss",
    bossPool: 2,
    desc: "카드 4장을 낼 때마다 방어도 +5.",
  },
  ambition_core: {
    id: "ambition_core",
    name: "야망의 동력로",
    rarity: "boss",
    bossPool: 2,
    desc: "공격 카드 3장마다 에너지 +1.",
  },
};

export const NORMAL_RELICS = Object.values(RELICS).filter((r) => r.rarity !== "starter" && r.rarity !== "boss");

export function bossRelicPool(act: 1 | 2): string[] {
  return Object.values(RELICS)
    .filter((r) => r.bossPool === act)
    .map((r) => r.id);
}

export function relicById(id: string): RelicDef | undefined {
  return RELICS[id];
}

export type { EffectKind };

/** 전투 상단 유물 바 아이콘 */
export const RELIC_ICON: Record<string, string> = {
  core: "◈",
  glove: "✋",
  stinger: "🦂",
  medici: "📜",
  injector: "💉",
  badge: "🎖",
  cable: "🔁",
  crownshard: "♛",
  contract: "✍",
  adrenaline: "⚡",
  metronome: "🎵",
  zerocore: "⓪",
  combochip: "🧩",
  skillbook: "📘",
  venomfang: "🐍",
  catalyst: "⚗",
  shatteredmirror: "🪞",
  thornmail: "🦔",
  dopaminepump: "🫀",
  battery: "🔋",
  goldstandard: "🪙",
  loyaltycard: "💳",
  sleepingbag: "🛏",
  luckycoin: "🍀",
  extrabelt: "🎒",
  heartcontainer: "❤",
  firstaid: "🧰",
  amplifier: "📶",
  sniper: "🎯",
  solomon_thread: "🧵",
  puppet_string: "🎭",
  dopamine_crown: "👑",
  judge_gavel: "⚖",
  verdict_seal: "🔖",
  ambition_core: "⚙",
};
