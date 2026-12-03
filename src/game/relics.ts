import type { EffectKind } from "./types";

export type RelicRarity = "starter" | "common" | "uncommon" | "rare" | "boss";

export interface RelicDef {
  id: string;
  name: string;
  owner?: string;
  rarity: RelicRarity;
  desc: string;
  /** 세계관 한 줄 (이탤릭 서브 텍스트) */
  flavor: string;
  /** 보스 유물 선택지 풀 (1막/2막 보스) */
  bossPool?: 1 | 2;
  /* ── 정적 효과 ── */
  drawBonus?: number;
  energyBonus?: number;
  startDopamine?: number;
  startReflect?: number;
  startBlock?: number;
  startStrength?: number;
  startPoisonAll?: number;
  startHeal?: number;
  goldBonus?: number;
  /** 획득 골드 배율 (1.25 = +25%) */
  goldMult?: number;
  maxHpBonus?: number;
  potionSlots?: number;
  /** 상점 할인 (0.25 = 25%) */
  shopDiscount?: number;
  /** 휴식 회복량 보너스 (0.5 = +50%) */
  restBonus?: number;
  firstTurnEnergy?: number;
  firstTurnDraw?: number;
  /** 엘리트 승리 골드 보너스 */
  eliteGold?: number;
}

/**
 * 유물 63종. 엔진 훅은 id로 판별한다(engine.ts의 hasRelic 참고).
 * 일반 유물은 빌드 축(0코스트·자해·골드·중독·반사·드로우·포션)별로 조합되도록 설계했다.
 */
export const RELICS: Record<string, RelicDef> = {
  /* ───── 캐릭터 시작 유물 ───── */
  core: {
    id: "core",
    name: "창작자의 코어",
    owner: "mk",
    rarity: "starter",
    desc: "공격 카드마다 코어 +6, 턴 종료 시 남은 에너지 1당 코어 +14. 코어 100에서 타이탄 TV맨으로 3턴 각성(공격·방어 +4, 피해 반사).",
    flavor: "“코어가 가득 차면, 규칙 따위는 부숴버려.”",
  },
  glove: {
    id: "glove",
    name: "차원 장갑",
    owner: "ordinary",
    rarity: "starter",
    desc: "직전 카드와 다른 무기 태그 카드를 낼 때마다 순환 +1, 피해 +5. 3순환마다 에너지 +1 또는 드로우 +1.",
    flavor: "“같은 무기를 두 번 들지 마. 그게 예의다.”",
  },
  stinger: {
    id: "stinger",
    name: "스팅어 클로",
    owner: "editb",
    rarity: "starter",
    desc: "공격 카드 3번째 타격마다 중독 +1 (20% 확률 추가 부여).",
    flavor: "“한 번 긁히면, 그 독은 네 것이 된다.”",
  },
  medici: {
    id: "medici",
    name: "Medici 후원 계약서",
    owner: "pudding",
    rarity: "starter",
    desc: "투자 성공 시 효과 2배·골드 획득. 실패해도 도파민 +3. 체력 50% 이하에서 모든 카드 피해·방어 1.4배.",
    flavor: "“서명만 하면 돼. 책임은… 음, 나중에.”",
  },

  /* ───── 일반 유물 ───── */
  injector: {
    id: "injector",
    name: "도파민 인젝터",
    rarity: "common",
    desc: "매 턴 에너지 +1.",
    flavor: "“접속할 때마다 한 대. 의사는 없다.”",
    energyBonus: 1,
  },
  badge: {
    id: "badge",
    name: "구독자 배지",
    rarity: "common",
    desc: "전투 승리 시 골드 +10.",
    flavor: "“구독과 좋아요는 골드로 환산됩니다.”",
    goldBonus: 10,
  },
  cable: {
    id: "cable",
    name: "무한 루프 케이블",
    rarity: "common",
    desc: "매 턴 카드 1장 추가 드로우.",
    flavor: "“끝이 없는 피드. 끝나지 않는 밤.”",
    drawBonus: 1,
  },
  crownshard: {
    id: "crownshard",
    name: "가시 왕관 조각",
    rarity: "common",
    desc: "전투 시작 시 피해 반사 +3.",
    flavor: "“왕관은 쓴 자를 먼저 찌른다.”",
    startReflect: 3,
  },
  contract: {
    id: "contract",
    name: "수상한 계약서",
    rarity: "common",
    desc: "전투 시작 시 도파민 +2.",
    flavor: "“읽지 않고 서명했다. 그게 시작이었다.”",
    startDopamine: 2,
  },
  adrenaline: {
    id: "adrenaline",
    name: "아드레날린 주사",
    rarity: "uncommon",
    desc: "첫 턴에만 에너지 +1, 카드 2장 추가 드로우.",
    flavor: "“심장이 먼저 전투를 시작한다.”",
    firstTurnEnergy: 1,
    firstTurnDraw: 2,
  },
  metronome: {
    id: "metronome",
    name: "메트로놈",
    rarity: "common",
    desc: "매 턴 3번째 카드 사용 시 에너지 +1.",
    flavor: "“박자를 세면, 공격이 리듬이 된다.”",
  },
  zerocore: {
    id: "zerocore",
    name: "제로코어 커패시터",
    rarity: "uncommon",
    desc: "0코스트 카드를 낼 때마다 방어도 +3.",
    flavor: "“공짜로 시작한 일이 가장 위험하다.”",
  },
  combochip: {
    id: "combochip",
    name: "연타 칩",
    rarity: "uncommon",
    desc: "공격 카드의 타격 1회마다 피해 +1 (다단히트와 시너지).",
    flavor: "“한 번 더, 한 번 더, 한 번 더.”",
  },
  skillbook: {
    id: "skillbook",
    name: "스킬북",
    rarity: "uncommon",
    desc: "스킬 카드 3장마다 에너지 +1.",
    flavor: "“이 동작은 12쪽에 나온다.”",
  },
  venomfang: {
    id: "venomfang",
    name: "독니",
    rarity: "rare",
    desc: "적의 중독이 턴마다 1만 감소한다(기본 3).",
    flavor: "“독은 빨리 팔릴수록 비싸다.”",
  },
  catalyst: {
    id: "catalyst",
    name: "촉매제",
    rarity: "rare",
    desc: "중독 피해가 20% 증가한다.",
    flavor: "“한 방울이면 달콤함이 두 배.”",
  },
  shatteredmirror: {
    id: "shatteredmirror",
    name: "깨진 거울",
    rarity: "uncommon",
    desc: "약화 상태인 적에게 주는 피해 +25%.",
    flavor: "“약해진 얼굴은 더 잘 깨진다.”",
  },
  thornmail: {
    id: "thornmail",
    name: "가시 갑옷",
    rarity: "uncommon",
    desc: "피해를 반사할 때마다 방어도 +2.",
    flavor: "“맞으면 맞을수록 단단해진다.”",
  },
  dopaminepump: {
    id: "dopaminepump",
    name: "도파민 펌프",
    rarity: "uncommon",
    desc: "반사·가시가 발동할 때마다 도파민 +1.",
    flavor: "“고통이 지나가면 즐거움이 남는다.”",
  },
  battery: {
    id: "battery",
    name: "예비 배터리",
    rarity: "uncommon",
    desc: "턴 종료 시 남은 에너지 1당 방어도 +3.",
    flavor: "“남은 힘은 버리지 않는다. 갑옷으로 바꾼다.”",
  },
  goldstandard: {
    id: "goldstandard",
    name: "금본위제",
    rarity: "rare",
    desc: "보유 골드 15당 공격 피해 +1.",
    flavor: "“이 도시에서 가장 강한 무기는 잔고다.”",
  },
  loyaltycard: {
    id: "loyaltycard",
    name: "단골 카드",
    rarity: "common",
    desc: "상점의 모든 가격 25% 할인.",
    flavor: "“다섯 번 째 방문부터 당신은 '가족'입니다.”",
    shopDiscount: 0.25,
  },
  sleepingbag: {
    id: "sleepingbag",
    name: "침낭",
    rarity: "common",
    desc: "휴식소 회복량 +50%.",
    flavor: "“모닥불 옆 한 칸. 오늘은 여기까지.”",
    restBonus: 0.5,
  },
  luckycoin: {
    id: "luckycoin",
    name: "행운의 동전",
    rarity: "common",
    desc: "전투 승리 시 35% 확률로 포션 획득.",
    flavor: "“앞면이면 포션, 뒷면이면… 앞면이다.”",
  },
  extrabelt: {
    id: "extrabelt",
    name: "포션 파우치",
    rarity: "uncommon",
    desc: "포션을 사용할 때마다 방어도 +5.",
    flavor: "“유리병이 깨지지 않는 이유는 천이 두 겹이라서.”",
  },
  heartcontainer: {
    id: "heartcontainer",
    name: "심장 용기",
    rarity: "rare",
    desc: "최대 체력 +14.",
    flavor: "“한 개 더 들고 다닐 수 있다면, 그건 심장이다.”",
    maxHpBonus: 14,
  },
  firstaid: {
    id: "firstaid",
    name: "구급 상자",
    rarity: "common",
    desc: "전투 시작 시 체력 5 회복.",
    flavor: "“붕대 3개, 소독약 1개, 희망 0개.”",
    startHeal: 5,
  },
  amplifier: {
    id: "amplifier",
    name: "증폭기",
    rarity: "rare",
    desc: "3코스트 이상 카드의 피해 +30%.",
    flavor: "“비싼 카드는 크게 터져야 한다.”",
  },
  sniper: {
    id: "sniper",
    name: "정밀 조준경",
    rarity: "common",
    desc: "단일 대상 공격 피해 +2.",
    flavor: "“많이 때리는 것보다, 한 번에 끝내는 것.”",
  },

  /* ───── 신규 일반 유물: 0코스트 덱 ───── */
  zero_wire: {
    id: "zero_wire",
    name: "제로 와이어",
    rarity: "common",
    desc: "0코스트 카드의 피해 +2.",
    flavor: "“전기가 통하지 않는 선. 그래서 더 위험하다.”",
  },
  echo_chip: {
    id: "echo_chip",
    name: "잔향 칩",
    rarity: "uncommon",
    desc: "0코스트 카드를 2장 낼 때마다 카드 1장 드로우.",
    flavor: "“공짜 소리가 공짜로 되돌아온다.”",
  },
  cheap_thrill: {
    id: "cheap_thrill",
    name: "값싼 쾌락",
    rarity: "common",
    desc: "0코스트 카드를 낼 때마다 도파민 +1.",
    flavor: "“가장 싼 중독이 가장 오래간다.”",
  },

  /* ───── 신규 일반 유물: 자해 · 광폭 덱 ───── */
  blood_pact: {
    id: "blood_pact",
    name: "혈서 계약",
    rarity: "uncommon",
    desc: "피해를 받을 때마다 방어도 +4.",
    flavor: "“피로 쓴 서명은 지워지지 않는다.”",
  },
  berserk_heart: {
    id: "berserk_heart",
    name: "광폭의 심장",
    rarity: "rare",
    desc: "체력 50% 이하일 때 공격 피해 +15%.",
    flavor: "“죽기 직전의 심장이 가장 크게 뛴다.”",
  },
  pain_engine: {
    id: "pain_engine",
    name: "고통 엔진",
    rarity: "uncommon",
    desc: "턴 시작 시 체력 30% 이하라면 방어도 +6.",
    flavor: "“아플수록 출력이 올라간다. 결함인가? 기능이다.”",
  },

  /* ───── 신규 일반 유물: 골드 · 미다스 덱 ───── */
  midas_connection: {
    id: "midas_connection",
    name: "미다스 커넥션",
    rarity: "rare",
    desc: "획득하는 골드 +25%.",
    flavor: "“황금의 손을 가진 자는 악수도 하지 않는다.”",
    goldMult: 1.25,
  },
  gold_coupon: {
    id: "gold_coupon",
    name: "황금 쿠폰",
    rarity: "uncommon",
    desc: "상점의 모든 가격 15% 추가 할인.",
    flavor: "“만료일은 없다. 아마도.”",
    shopDiscount: 0.15,
  },
  greedy_hand: {
    id: "greedy_hand",
    name: "탐욕의 손",
    rarity: "common",
    desc: "전투 시작 시 보유 골드 25당 방어도 +1.",
    flavor: "“지갑이 두꺼울수록 등이 두껍다.”",
  },

  /* ───── 신규 일반 유물: 중독 폭발 덱 ───── */
  toxic_sac: {
    id: "toxic_sac",
    name: "독성 낭",
    rarity: "uncommon",
    desc: "부여하는 중독 +1.",
    flavor: "“한 모금만 더. 그 한 모금이 전부다.”",
  },
  venom_core: {
    id: "venom_core",
    name: "독심장",
    rarity: "rare",
    desc: "중독 15 이상인 적에게 주는 피해 +20%.",
    flavor: "“독에 잠긴 상대는 이미 반쯤 네 것이다.”",
  },
  plague_seed: {
    id: "plague_seed",
    name: "역병의 씨앗",
    rarity: "rare",
    desc: "전투 시작 시 모든 적 중독 +3.",
    flavor: "“심은 씨앗은 전장 전체에 퍼진다.”",
    startPoisonAll: 3,
  },

  /* ───── 신규 일반 유물: 방어 반사 요새 덱 ───── */
  mirror_shell: {
    id: "mirror_shell",
    name: "거울 껍질",
    rarity: "common",
    desc: "전투 시작 시 방어도 +8.",
    flavor: "“네 얼굴이 비친다. 조금 더 단단하게.”",
    startBlock: 8,
  },
  iron_wall: {
    id: "iron_wall",
    name: "철벽",
    rarity: "uncommon",
    desc: "턴 종료 시 방어도 15 이상이면 다음 턴 시작 방어도 +5.",
    flavor: "“무너지지 않은 벽은 다음 날에도 벽이다.”",
  },
  bulwark_amp: {
    id: "bulwark_amp",
    name: "방벽 증폭기",
    rarity: "uncommon",
    desc: "카드로 얻는 방어도 +20%.",
    flavor: "“방어는 예술이다. 수치로 그린 예술.”",
  },

  /* ───── 신규 일반 유물: 드로우 순환 덱 ───── */
  cyclone_gear: {
    id: "cyclone_gear",
    name: "순환의 톱니",
    rarity: "rare",
    desc: "버린 더미를 재순환할 때 카드 2장 드로우.",
    flavor: "“버린 것은 사라지지 않는다. 돌아온다.”",
  },
  windmill: {
    id: "windmill",
    name: "풍차",
    rarity: "common",
    desc: "카드를 내서 손패가 비면 카드 1장 드로우.",
    flavor: "“빈손이 바람을 잡는다.”",
  },
  archive_records: {
    id: "archive_records",
    name: "기록 보관소",
    rarity: "uncommon",
    desc: "매 턴 첫 스킬 카드 사용 시 카드 1장 드로우.",
    flavor: "“기록되지 않은 전투는 없었던 전투다.”",
  },

  /* ───── 신규 일반 유물: 포션 연금술 덱 ───── */
  alembic: {
    id: "alembic",
    name: "연금 증류기",
    rarity: "rare",
    desc: "포션을 사용할 때마다 모든 적 중독 +2.",
    flavor: "“마시는 것과 붓는 것의 차이는 용기뿐.”",
  },
  flask: {
    id: "flask",
    name: "휴대용 플라스크",
    rarity: "uncommon",
    desc: "포션을 사용할 때마다 에너지 +1.",
    flavor: "“한 모금에 한 번 더 움직일 힘이 생긴다.”",
  },

  /* ───── 신규 일반 유물: 처형 · 흡혈 ───── */
  vamp_fang: {
    id: "vamp_fang",
    name: "흡혈 이빨",
    rarity: "uncommon",
    desc: "적을 처치할 때마다 체력 4 회복.",
    flavor: "“축하는 피로 한다.”",
  },
  executioner: {
    id: "executioner",
    name: "처형인의 표식",
    rarity: "rare",
    desc: "체력 30% 이하인 적에게 주는 피해 +50%.",
    flavor: "“끝을 아는 자는 망설이지 않는다.”",
  },

  /* ───── 1막 보스 유물 (솔로몬) ───── */
  solomon_thread: {
    id: "solomon_thread",
    name: "솔로몬의 인형 실",
    rarity: "boss",
    bossPool: 1,
    desc: "전투 시작 시 모든 적을 약화 1로 만든다.",
    flavor: "“실을 잡으면 인형은 고개를 숙인다.”",
  },
  puppet_string: {
    id: "puppet_string",
    name: "인형술사의 실",
    rarity: "boss",
    bossPool: 1,
    desc: "매 턴 첫 공격 카드의 피해 +8.",
    flavor: "“네 손끝은 이미 내 것이었다.”",
  },
  dopamine_crown: {
    id: "dopamine_crown",
    name: "도파민 왕관",
    rarity: "boss",
    bossPool: 1,
    desc: "최대 체력 +20, 전투 시작 시 도파민 +3.",
    flavor: "“왕관은 머리를 아프게 한다. 그래서 더 원하게 된다.”",
    maxHpBonus: 20,
    startDopamine: 3,
  },
  marionette_hand: {
    id: "marionette_hand",
    name: "꼭두각시 손",
    rarity: "boss",
    bossPool: 1,
    desc: "적을 처치할 때마다 에너지 +1, 카드 1장 드로우.",
    flavor: "“다음 인형을 준비해라.”",
  },
  puppet_theater: {
    id: "puppet_theater",
    name: "인형 극장",
    rarity: "boss",
    bossPool: 1,
    desc: "전투 시작 시 방어도 +10, 도파민 +2.",
    flavor: "“막이 오를 때는 언제나 관객이 먼저 운다.”",
    startBlock: 10,
    startDopamine: 2,
  },
  string_cutter: {
    id: "string_cutter",
    name: "실끊기 가위",
    rarity: "boss",
    bossPool: 1,
    desc: "매 턴 첫 공격 카드가 대상을 약화 1로 만든다.",
    flavor: "“보여줄 때는 조종하고, 필요 없을 때는 자른다.”",
  },

  /* ───── 2막 보스 유물 (야망 Mk.II) ───── */
  judge_gavel: {
    id: "judge_gavel",
    name: "심판관의 의뢰",
    rarity: "boss",
    bossPool: 2,
    desc: "매 턴 에너지 +1.",
    flavor: "“의뢰 완료. 수수료는 생명으로 받는다.”",
    energyBonus: 1,
  },
  verdict_seal: {
    id: "verdict_seal",
    name: "판결 인장",
    rarity: "boss",
    bossPool: 2,
    desc: "카드 4장을 낼 때마다 방어도 +5.",
    flavor: "“도장이 찍히면 끝난다. 예외는 없다.”",
  },
  ambition_core: {
    id: "ambition_core",
    name: "야망의 동력로",
    rarity: "boss",
    bossPool: 2,
    desc: "공격 카드 3장마다 에너지 +1.",
    flavor: "“야망은 출력이 좋다. 대신 삽니다.”",
  },
  court_record: {
    id: "court_record",
    name: "법정 기록",
    rarity: "boss",
    bossPool: 2,
    desc: "매 턴 4번째 카드 사용 시 에너지 +1.",
    flavor: "“모든 발언은 기록된다. 모든 기록은 무기가 된다.”",
  },
  iron_verdict: {
    id: "iron_verdict",
    name: "철의 판결",
    rarity: "boss",
    bossPool: 2,
    desc: "모든 공격 피해 +10%.",
    flavor: "“판결은 감정이 아니다. 비율이다.”",
  },
  appeal: {
    id: "appeal",
    name: "항소장",
    rarity: "boss",
    bossPool: 2,
    desc: "전투 시작 시 힘 +2.",
    flavor: "“한 번 더 말할 기회. 그게 삶을 무겁게 만든다.”",
    startStrength: 2,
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

/** 유물 id → 획득 골드 배율 (미다스 커넥션) */
export function goldMultOf(relics: string[]): number {
  return relics.reduce((acc, id) => acc * (RELICS[id]?.goldMult ?? 1), 1);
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
  zero_wire: "⓿",
  echo_chip: "📡",
  cheap_thrill: "🍬",
  blood_pact: "🩸",
  berserk_heart: "❤‍🔥",
  pain_engine: "⚙",
  midas_connection: "👑",
  gold_coupon: "🎟",
  greedy_hand: "🤲",
  toxic_sac: "🫧",
  venom_core: "🖤",
  plague_seed: "🌱",
  mirror_shell: "🪞",
  iron_wall: "🧱",
  bulwark_amp: "🔊",
  cyclone_gear: "🌀",
  windmill: "🌬",
  archive_records: "🗄",
  alembic: "⚗",
  flask: "🧫",
  vamp_fang: "🦷",
  executioner: "🪓",
  solomon_thread: "🧵",
  puppet_string: "🎭",
  dopamine_crown: "👑",
  marionette_hand: "🖐",
  puppet_theater: "🎪",
  string_cutter: "✂",
  judge_gavel: "⚖",
  verdict_seal: "🔖",
  ambition_core: "⚙",
  court_record: "📋",
  iron_verdict: "🔨",
  appeal: "📨",
};
