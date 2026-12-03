import type { CharId, CardDef, Rarity } from "./types";
import { STARTER_DECKS } from "./cards";

export interface CharacterDef {
  id: CharId;
  name: string;
  title: string;
  sprite: string;
  titanSprite?: string;
  accent: string;
  hp: number;
  resource: string;
  gimmick: string;
  relic: string;
  relicDesc: string;
  cards: string[];
  quote: string;
}

export const CHARACTERS: CharacterDef[] = [
  {
    id: "mk",
    name: "MK",
    title: "화이트 아바타 · 창작자의 코어",
    sprite: "/sprites/mk_white.png",
    titanSprite: "/sprites/mk_titan.png",
    accent: "#a855f7",
    hp: 76,
    resource: "코어 게이지 0~100",
    gimmick: "공격 카드와 턴 종료 시 남은 에너지(1당 +14)로 코어를 충전한다. 100이 되면 3턴간 타이탄 TV맨으로 각성해 공격·방어 +4와 피해 반사를 얻는다.",
    relic: "창작자의 코어",
    relicDesc: "공격마다 코어 +6 · 남은 에너지 1당 +14",
    cards: ["mk_blade", "mk_shield", "mk_redscreen"],
    quote: "\"코어가 가득 차면, 규칙 따위는 부숴버려.\"",
  },
  {
    id: "ordinary",
    name: "평범한 인간",
    title: "차원 장갑 · 무기 순환 콤보",
    sprite: "/sprites/ordinary.png",
    accent: "#7dd3fc",
    hp: 75,
    resource: "직전 무기 태그 (렌스/샷건/카타나/대검)",
    gimmick: "직전과 다른 무기 태그를 이어 쓰면 순환 스택이 쌓여 피해 +5. 3순환마다 에너지 또는 드로우를 얻는다.",
    relic: "차원 장갑",
    relicDesc: "다른 무기 태그 연계 시 피해 +5 · 3순환 보너스",
    cards: ["od_lance", "od_shotgun", "od_katana"],
    quote: "\"무기를 바꾸는 순간, 콤보가 터진다.\"",
  },
  {
    id: "editb",
    name: "에딧비",
    title: "스팅어 클로 · 고속 중독",
    sprite: "/sprites/editb.png",
    accent: "#facc15",
    hp: 65,
    resource: "중독 스택",
    gimmick: "적 턴 시작에 중독만큼 방어 무시 피해를 주고 3 감소. 8스택 이상이면 '달콤한 독'으로 피해 +15%.",
    relic: "스팅어 클로",
    relicDesc: "3번째 타격마다 중독 +1 · 20% 확률 추가",
    cards: ["eb_claw", "eb_dash", "eb_guard"],
    quote: "\"달콤한 독 한 모금 어때?\"",
  },
  {
    id: "pudding",
    name: "푸딩",
    title: "Medici 후원 계약서 · 무지성 투자",
    sprite: "/sprites/pudding.png",
    accent: "#ff7ab8",
    hp: 78,
    resource: "도파민 스택 + 투자 판정",
    gimmick: "투자는 기본 40% 성공. 성공하면 효과 2배와 골드, 실패해도 도파민 +3. 체력 50% 이하에서는 모든 카드가 1.4배 폭주한다.",
    relic: "Medici 후원 계약서",
    relicDesc: "투자 성공 2배 · 실패 도파민 +3 · 위기 시 1.4배",
    cards: ["pd_invest", "pd_scan", "pd_burst"],
    quote: "\"서명만 하면 돼. 책임은... 음, 나중에.\"",
  },
];

export function characterById(id: CharId): CharacterDef {
  const found = CHARACTERS.find((c) => c.id === id);
  if (!found) throw new Error(`unknown character ${id}`);
  return found;
}

export function starterDeck(id: CharId): string[] {
  return STARTER_DECKS[id] ?? [];
}

export const RARITY_COLOR: Record<Rarity, string> = {
  basic: "#8b8fa3",
  common: "#c9d1e8",
  uncommon: "#7dd3fc",
  rare: "#f0b429",
};

export function cardAccent(card: CardDef): string {
  const c = CHARACTERS.find((x) => x.id === card.char);
  return c?.accent ?? "#a855f7";
}
