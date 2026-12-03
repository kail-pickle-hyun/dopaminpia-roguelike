/** 상태이상 · 자원 · 적 의도 설명 (전투 툴팁 + 도감 공용) */

export interface StatusDef {
  id: string;
  name: string;
  icon: string;
  color: string;
  short: string;
  desc: string;
  flavor?: string;
}

export const STATUS: Record<string, StatusDef> = {
  block: {
    id: "block",
    name: "방어도",
    icon: "🛡",
    color: "#7dd3fc",
    short: "이번 턴 피해 흡수",
    desc: "이번 턴 받는 공격 피해를 먼저 흡수한다. 남은 방어도는 턴이 끝나면 사라진다(철벽 등 일부 유물 예외).",
    flavor: "“네온으로 짠 갑옷. 맞을수록 식는다.”",
  },
  poison: {
    id: "poison",
    name: "중독",
    icon: "☠",
    color: "#c8ff3d",
    short: "방어 무시 지속 피해",
    desc: "적의 턴 시작에 중독 스택만큼 방어도를 무시하는 피해를 준다. 매 턴 3 감소(독니 보유 시 1). 8스택 이상이면 '달콤한 독'으로 피해 +15%.",
    flavor: "“달콤한 독은 천천히, 그러나 확실하게.”",
  },
  weak: {
    id: "weak",
    name: "약화",
    icon: "▼",
    color: "#9aa0b8",
    short: "주는 피해 -25%",
    desc: "약화된 대상이 주는 공격 피해가 25% 감소한다. 적은 약화 스택이 남아 있는 동안 계속 적용되고, 플레이어의 약화는 턴마다 1씩 줄어든다.",
    flavor: "“의욕이 깎이면 손끝도 깎인다.”",
  },
  strength: {
    id: "strength",
    name: "힘",
    icon: "💪",
    color: "#f0b429",
    short: "공격 피해 +N",
    desc: "이번 전투 동안 모든 공격 카드의 피해가 스택만큼 증가한다.",
    flavor: "“근성은 수치로 증명된다.”",
  },
  reflect: {
    id: "reflect",
    name: "피해 반사",
    icon: "🪞",
    color: "#e9d5ff",
    short: "피격 시 되돌려줌",
    desc: "이번 턴 적에게 공격받을 때, 공격한 적에게 반사 스택만큼 피해를 되돌려준다. 타이탄 각성 중에는 반사 +6이 더해진다.",
    flavor: "“네가 준 만큼, 정확히 돌려준다.”",
  },
  thorns: {
    id: "thorns",
    name: "가시",
    icon: "🦔",
    color: "#c8ff3d",
    short: "피격 시 중독 부여",
    desc: "이번 턴 공격받을 때마다 공격한 적에게 중독을 스택만큼 부여한다. 방어도와 별개로 적용된다.",
    flavor: "“만지면 아프다. 규칙이다.”",
  },
  dopamine: {
    id: "dopamine",
    name: "도파민",
    icon: "⚡",
    color: "#ff7ab8",
    short: "푸딩의 폭발 자원",
    desc: "푸딩 전용 자원. '대형 도파민 폭발'은 도파민 ×5(강화 ×7) 피해를 전체에 주고 전부 소모한다. 투자 실패·도파민 카드로 쌓인다.",
    flavor: "“한 잔 더. 내일의 나는 내일의 내가 책임진다.”",
  },
  core: {
    id: "core",
    name: "코어",
    icon: "◈",
    color: "#a855f7",
    short: "MK의 각성 게이지",
    desc: "MK 전용 코어 자원. 공격 카드마다 +6, 턴 종료 시 남은 에너지 1당 +14 충전된다. 100이 되면 3턴간 타이탄 TV맨으로 각성(공격·방어 +4, 피해 반사 6).",
    flavor: "“창작자의 코어는 감정을 연료로 쓴다.”",
  },
  cycle: {
    id: "cycle",
    name: "무기 순환",
    icon: "✋",
    color: "#7dd3fc",
    short: "태그 교체 콤보",
    desc: "평범한 인간 전용. 직전 카드와 다른 무기 태그를 쓰면 피해 +5. 3순환마다 에너지 +1 또는 드로우 +1(6순환은 드로우).",
    flavor: "“무기를 바꾸는 순간, 콤보가 터진다.”",
  },
  titan: {
    id: "titan",
    name: "타이탄 각성",
    icon: "⛓",
    color: "#e9d5ff",
    short: "3턴 강화 상태",
    desc: "코어 100을 태워 각성한 상태. 3턴 동안 공격·방어 +4, 피격 시 피해 반사 +6을 얻는다.",
    flavor: "“TV맨은 규칙 밖에서만 웃는다.”",
  },
  frenzy: {
    id: "frenzy",
    name: "폭주",
    icon: "🔥",
    color: "#ff7ab8",
    short: "위기 시 1.4배",
    desc: "푸딩이 체력 50% 이하일 때 모든 카드의 피해·방어도가 1.4배가 된다(Medici 후원 계약서).",
    flavor: "“바닥까지 가면, 오히려 무섭지 않아.”",
  },
  intent: {
    id: "intent",
    name: "적 의도",
    icon: "👁",
    color: "#ff8fa3",
    short: "다음 행동 예고",
    desc: "적 이름 위의 아이콘은 다음 턴 행동이다. ⚔ 단일 공격 · ⚡ 다단 공격 · 🛡 방어 · ✥ 강화(방어+약화 해제) · ☠ 약화 부여. 표시된 수치는 약화가 반영되지 않은 기본값이다.",
    flavor: "“읽을 수 있다면, 피할 수 있다.”",
  },
};

export const STATUS_ORDER = [
  "block",
  "poison",
  "weak",
  "strength",
  "reflect",
  "thorns",
  "dopamine",
  "core",
  "cycle",
  "titan",
  "frenzy",
  "intent",
];

/** 적 의도 종류별 한 줄 설명 */
export const INTENT_INFO: Record<string, { name: string; icon: string; desc: string; color: string }> = {
  attack: { name: "단일 공격", icon: "⚔", desc: "한 번에 표시된 피해를 준다.", color: "#ff6b81" },
  attack_multi: { name: "다단 공격", icon: "⚡", desc: "표시된 피해를 여러 번 나눠서 준다. 방어도는 합산으로 흡수된다.", color: "#ff6b81" },
  block: { name: "방어", icon: "🛡", desc: "자신의 방어도를 표시된 만큼 얻는다.", color: "#7dd3fc" },
  buff: { name: "강화", icon: "✥", desc: "방어도를 얻고 약화를 해제한다.", color: "#f0b429" },
  debuff: { name: "방해", icon: "☠", desc: "플레이어에게 약화를 부여한다.", color: "#c8ff3d" },
  special: { name: "특수", icon: "✧", desc: "적 고유의 특수 행동.", color: "#c084fc" },
};

/** 전투 중 상태 배지 → 상태 설명 키 */
export const BADGE_STATUS: Record<string, string> = {
  block: "block",
  poison: "poison",
  weak: "weak",
  strength: "strength",
  reflect: "reflect",
  thorns: "thorns",
  dopamine: "dopamine",
  core: "core",
  cycle: "cycle",
  titan: "titan",
  frenzy: "frenzy",
};

export function statusById(id: string): StatusDef | undefined {
  return STATUS[id];
}
