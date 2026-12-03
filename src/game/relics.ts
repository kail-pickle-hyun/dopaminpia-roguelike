import type { CardDef, EffectKind } from "./types";

export interface RelicDef {
  id: string;
  name: string;
  owner?: string;
  desc: string;
  drawBonus?: number;
  energyBonus?: number;
  startDopamine?: number;
  startReflect?: number;
  goldBonus?: number;
  maxHpBonus?: number;
}

export const RELICS: Record<string, RelicDef> = {
  core: {
    id: "core",
    name: "창작자의 코어",
    owner: "mk",
    desc: "공격 카드마다 코어 +6, 턴 종료 시 남은 에너지 1당 코어 +18. 코어 100에서 타이탄 TV맨으로 2턴 각성(공격·방어 +4, 피해 반사).",
  },
  glove: {
    id: "glove",
    name: "차원 장갑",
    owner: "ordinary",
    desc: "직전 카드와 다른 무기 태그 카드를 낼 때마다 순환 +1, 피해 +3. 3순환마다 에너지 +1 또는 드로우 +1.",
  },
  stinger: {
    id: "stinger",
    name: "스팅어 클로",
    owner: "editb",
    desc: "공격 카드 3번째 타격마다 중독 +1 (20% 확률 추가 부여).",
  },
  medici: {
    id: "medici",
    name: "Medici 후원 계약서",
    owner: "pudding",
    desc: "투자 성공 시 효과 2배·골드 획득. 실패해도 도파민 +3. 체력 50% 이하에서 모든 카드 피해·방어 1.5배.",
  },
  injector: {
    id: "injector",
    name: "도파민 인젝터",
    desc: "매 턴 에너지 +1.",
    energyBonus: 1,
  },
  badge: {
    id: "badge",
    name: "구독자 배지",
    desc: "전투 승리 시 골드 +10.",
    goldBonus: 10,
  },
  cable: {
    id: "cable",
    name: "무한 루프 케이블",
    desc: "매 턴 카드 1장 추가 드로우.",
    drawBonus: 1,
  },
  crownshard: {
    id: "crownshard",
    name: "가시 왕관 조각",
    desc: "전투 시작 시 반사 +3.",
    startReflect: 3,
  },
  contract: {
    id: "contract",
    name: "수상한 계약서",
    desc: "전투 시작 시 도파민 +2.",
    startDopamine: 2,
  },
};

export type { EffectKind };
