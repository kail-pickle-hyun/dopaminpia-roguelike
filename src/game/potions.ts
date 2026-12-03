export type PotionOpKind =
  | "heal"
  | "block"
  | "poison"
  | "poison_all"
  | "damage_all"
  | "energy"
  | "draw"
  | "strength"
  | "weak_all"
  | "cleanse"
  | "reflect"
  | "dopamine"
  | "hp_loss"
  | "heal_per_relic"
  | "damage_per_relic"
  | "random_buff";

export interface PotionOp {
  op: PotionOpKind;
  amount?: number;
  target?: boolean;
}

export interface PotionDef {
  id: string;
  name: string;
  short: string;
  desc: string;
  /** 세계관 한 줄 (이탤릭 서브 텍스트) */
  flavor: string;
  color: string;
  icon: string;
  ops: PotionOp[];
}

/** 포션 17종. 전투 중 에너지 소모 없이 즉시 사용한다. */
export const POTIONS: Record<string, PotionDef> = {
  dopamine_drink: {
    id: "dopamine_drink",
    name: "도파민 드링크",
    short: "드링크",
    desc: "즉시 체력 22 회복",
    flavor: "“한 모금이면 세 시간은 깨어 있다.”",
    color: "#ff7ab8",
    icon: "🥤",
    ops: [{ op: "heal", amount: 22 }],
  },
  nano_shield: {
    id: "nano_shield",
    name: "나노 실드",
    short: "실드",
    desc: "이번 턴 방어도 +16",
    flavor: "“피부 아래에서 기어 나와 판이 된다.”",
    color: "#7dd3fc",
    icon: "🛡",
    ops: [{ op: "block", amount: 16 }],
  },
  toxic_vial: {
    id: "toxic_vial",
    name: "독성 바이알",
    short: "독",
    desc: "대상 1명에게 중독 +9",
    flavor: "“코르크를 열면, 상대가 먼저 웃는다.”",
    color: "#c8ff3d",
    icon: "🧪",
    ops: [{ op: "poison", amount: 9, target: true }],
  },
  emergency_kit: {
    id: "emergency_kit",
    name: "응급 수복제",
    short: "수복",
    desc: "체력 12 회복 + 약화 해제",
    flavor: "“봉합은 빠를수록 덜 아프다.”",
    color: "#86efac",
    icon: "✚",
    ops: [
      { op: "heal", amount: 12 },
      { op: "cleanse" },
    ],
  },
  overcharge_cell: {
    id: "overcharge_cell",
    name: "과충전 셀",
    short: "충전",
    desc: "에너지 +2 (즉시)",
    flavor: "“규격을 무시하면 성능이 오른다. 수명은 준다.”",
    color: "#c084fc",
    icon: "⚡",
    ops: [{ op: "energy", amount: 2 }],
  },
  awakening_amp: {
    id: "awakening_amp",
    name: "각성 앰플",
    short: "각성",
    desc: "이번 전투 동안 힘 +2 (공격 피해 +2)",
    flavor: "“거품이 오르면 손이 먼저 움직인다.”",
    color: "#f0b429",
    icon: "💉",
    ops: [{ op: "strength", amount: 2 }],
  },
  firebomb: {
    id: "firebomb",
    name: "화염병",
    short: "화염",
    desc: "모든 적에게 피해 20",
    flavor: "“도시의 밤은 원래 잘 탄다.”",
    color: "#ff6b81",
    icon: "🔥",
    ops: [{ op: "damage_all", amount: 20 }],
  },
  focus_tonic: {
    id: "focus_tonic",
    name: "집중 토닉",
    short: "토닉",
    desc: "카드 3장 드로우",
    flavor: "“생각이 빨라지는 게 아니라, 멈추지 않을 뿐.”",
    color: "#9ad1ff",
    icon: "📘",
    ops: [{ op: "draw", amount: 3 }],
  },
  purity_water: {
    id: "purity_water",
    name: "정화수",
    short: "정화",
    desc: "약화 해제 + 방어도 +8",
    flavor: "“규칙에 찍힌 얼룩을 지운다.”",
    color: "#e9d5ff",
    icon: "🫧",
    ops: [
      { op: "cleanse" },
      { op: "block", amount: 8 },
    ],
  },

  /* ───── 신규 포션 ───── */
  dopamine_bomb: {
    id: "dopamine_bomb",
    name: "도파민 폭탄",
    short: "폭탄",
    desc: "모든 적에게 피해 14 + 도파민 +2",
    flavor: "“터질 때의 그 소리. 아직도 기억하지?”",
    color: "#ff3ea5",
    icon: "💣",
    ops: [
      { op: "damage_all", amount: 14 },
      { op: "dopamine", amount: 2 },
    ],
  },
  mirror_shield: {
    id: "mirror_shield",
    name: "거울 방패",
    short: "거울",
    desc: "방어도 +12, 이번 턴 피해 반사 +4",
    flavor: "“네가 때린 만큼, 네 얼굴에 돌아간다.”",
    color: "#a5f3fc",
    icon: "🪞",
    ops: [
      { op: "block", amount: 12 },
      { op: "reflect", amount: 4 },
    ],
  },
  lucky_dice: {
    id: "lucky_dice",
    name: "행운 주사위",
    short: "주사위",
    desc: "무작위: 체력 8 회복 / 방어도 12 / 드로우 2·에너지 1",
    flavor: "“주사위는 정직하다. 결과만 숨긴다.”",
    color: "#fde68a",
    icon: "🎲",
    ops: [{ op: "random_buff" }],
  },
  time_warp: {
    id: "time_warp",
    name: "시간 왜곡",
    short: "왜곡",
    desc: "에너지 +1, 카드 2장 드로우",
    flavor: "“1초가 두 번 있으면, 한 번은 도망칠 수 있다.”",
    color: "#c4b5fd",
    icon: "⏳",
    ops: [
      { op: "energy", amount: 1 },
      { op: "draw", amount: 2 },
    ],
  },
  toxic_fog: {
    id: "toxic_fog",
    name: "독성 안개",
    short: "안개",
    desc: "모든 적 중독 +5, 약화 1",
    flavor: "“숨을 쉬는 순간 이미 절반은 진 것이다.”",
    color: "#bef264",
    icon: "🌫",
    ops: [
      { op: "poison_all", amount: 5 },
      { op: "weak_all", amount: 1 },
    ],
  },
  alchemy_catalyst: {
    id: "alchemy_catalyst",
    name: "연금 촉매",
    short: "촉매",
    desc: "보유 유물 수 × 2 피해(전체) + 유물 수 × 1 회복",
    flavor: "“가진 것이 많을수록 폭발도 커진다.”",
    color: "#f0abfc",
    icon: "⚗",
    ops: [
      { op: "damage_per_relic", amount: 2 },
      { op: "heal_per_relic", amount: 1 },
    ],
  },
  berserk_serum: {
    id: "berserk_serum",
    name: "광폭 혈청",
    short: "혈청",
    desc: "힘 +3, 체력 6 잃음",
    flavor: "“이기는 데 이유가 필요해? 지면 아프고, 이기면 아프고.”",
    color: "#fb7185",
    icon: "🩸",
    ops: [
      { op: "strength", amount: 3 },
      { op: "hp_loss", amount: 6 },
    ],
  },
  phoenix_ash: {
    id: "phoenix_ash",
    name: "불사조 재",
    short: "재",
    desc: "체력 30 회복 + 약화 해제",
    flavor: "“타 버린 것에서 다시 시작하는 법을 배운다.”",
    color: "#fdba74",
    icon: "🪶",
    ops: [
      { op: "heal", amount: 30 },
      { op: "cleanse" },
    ],
  },
};

export const POTION_IDS = Object.keys(POTIONS);

/** 보상·상점에서 뽑는 포션 풀 */
export function rollPotion(rand: () => number): string {
  return POTION_IDS[Math.floor(rand() * POTION_IDS.length)];
}

export function potionById(id: string): PotionDef | undefined {
  return POTIONS[id];
}

export function potionNeedsTarget(id: string): boolean {
  return POTIONS[id]?.ops.some((o) => o.target) ?? false;
}
