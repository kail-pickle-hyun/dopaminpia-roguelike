export type PotionOpKind =
  | "heal"
  | "block"
  | "poison"
  | "damage_all"
  | "energy"
  | "draw"
  | "strength"
  | "weak_all"
  | "cleanse";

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
  color: string;
  icon: string;
  ops: PotionOp[];
}

export const POTIONS: Record<string, PotionDef> = {
  dopamine_drink: {
    id: "dopamine_drink",
    name: "도파민 드링크",
    short: "드링크",
    desc: "즉시 체력 22 회복",
    color: "#ff7ab8",
    icon: "🥤",
    ops: [{ op: "heal", amount: 22 }],
  },
  nano_shield: {
    id: "nano_shield",
    name: "나노 실드",
    short: "실드",
    desc: "이번 턴 방어도 +16",
    color: "#7dd3fc",
    icon: "🛡",
    ops: [{ op: "block", amount: 16 }],
  },
  toxic_vial: {
    id: "toxic_vial",
    name: "독성 바이알",
    short: "독",
    desc: "대상 1명에게 중독 +9",
    color: "#c8ff3d",
    icon: "🧪",
    ops: [{ op: "poison", amount: 9, target: true }],
  },
  emergency_kit: {
    id: "emergency_kit",
    name: "응급 수복제",
    short: "수복",
    desc: "체력 12 회복 + 약화 해제",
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
    color: "#c084fc",
    icon: "⚡",
    ops: [{ op: "energy", amount: 2 }],
  },
  awakening_amp: {
    id: "awakening_amp",
    name: "각성 앰플",
    short: "각성",
    desc: "이번 전투 동안 힘 +2 (공격 피해 +2)",
    color: "#f0b429",
    icon: "💉",
    ops: [{ op: "strength", amount: 2 }],
  },
  firebomb: {
    id: "firebomb",
    name: "화염병",
    short: "화염",
    desc: "모든 적에게 피해 20",
    color: "#ff6b81",
    icon: "🔥",
    ops: [{ op: "damage_all", amount: 20 }],
  },
  focus_tonic: {
    id: "focus_tonic",
    name: "집중 토닉",
    short: "토닉",
    desc: "카드 3장 드로우",
    color: "#9ad1ff",
    icon: "📘",
    ops: [{ op: "draw", amount: 3 }],
  },
  purity_water: {
    id: "purity_water",
    name: "정화수",
    short: "정화",
    desc: "약화 해제 + 방어도 +8",
    color: "#e9d5ff",
    icon: "🫧",
    ops: [
      { op: "cleanse" },
      { op: "block", amount: 8 },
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
