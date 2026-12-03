import type { ActiveRule, RuleId } from "./types";

export const RULES: Record<RuleId, ActiveRule> = {
  odd_cost_up: {
    id: "odd_cost_up",
    label: "홀수 코스트 +1",
    desc: "이번 턴 홀수 코스트 카드의 비용이 1 증가한다.",
  },
  even_cost_up: {
    id: "even_cost_up",
    label: "짝수 코스트 +1",
    desc: "이번 턴 짝수 코스트 카드의 비용이 1 증가한다.",
  },
  block_halved: {
    id: "block_halved",
    label: "방어도 50%",
    desc: "이번 턴 얻는 방어도가 절반이 된다.",
  },
  three_cards_stop: {
    id: "three_cards_stop",
    label: "3장 제한",
    desc: "이번 턴 카드 3장을 쓰면 강제로 턴이 끝난다.",
  },
  draw_minus: {
    id: "draw_minus",
    label: "드로우 -1",
    desc: "이번 턴 시작 드로우가 1장 줄어든다.",
  },
  damage_down: {
    id: "damage_down",
    label: "피해 -25%",
    desc: "이번 턴 내 공격 피해가 25% 감소한다.",
  },
  poison_halved: {
    id: "poison_halved",
    label: "중독 절반",
    desc: "이번 턴 부여하는 중독이 절반이 된다.",
  },
  energy_minus: {
    id: "energy_minus",
    label: "에너지 -1",
    desc: "이번 턴 에너지가 1 적게 시작한다.",
  },
};

export const RULE_POOL: RuleId[] = [
  "odd_cost_up",
  "even_cost_up",
  "block_halved",
  "three_cards_stop",
  "draw_minus",
  "damage_down",
  "poison_halved",
  "energy_minus",
];
