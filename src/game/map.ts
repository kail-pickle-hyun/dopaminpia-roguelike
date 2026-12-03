import type { ActId, ActMap, MapNode, NodeKind } from "./types";
import { ACT_BOSSES, ACT_ELITES, ACT_MOB_POOLS, ENEMIES } from "./enemies";

export interface ActMeta {
  act: ActId;
  name: string;
  tagline: string;
  accent: string;
  bossName: string;
}

export const ACT_META: Record<ActId, ActMeta> = {
  1: {
    act: 1,
    name: "1막 · 외곽 폐허",
    tagline: "부서진 중계탑과 인형들의 무대",
    accent: "#7dd3fc",
    bossName: "솔로몬",
  },
  2: {
    act: 2,
    name: "2막 · 네온 알고리즘 도심",
    tagline: "추천 피드가 사람을 사냥하는 거리",
    accent: "#ff3ea5",
    bossName: "야망 Mk.II",
  },
  3: {
    act: 3,
    name: "3막 · 룰브레이커의 왕좌",
    tagline: "규칙 자체가 무너지는 왕좌",
    accent: "#f0b429",
    bossName: "Mystery",
  },
};

function lcg(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const SHOP_SPRITE = "/sprites/march_rabbit.png";
const REST_SPRITE = "/sprites/rest_campfire.png";

function battle(title: string, subtitle: string, enemies: string[]): MapNode {
  return {
    kind: "battle",
    title,
    subtitle,
    sprite: ENEMIES[enemies[0]]?.sprite ?? "/sprites/enemy_mob.png",
    enemies,
  };
}

function elite(title: string, subtitle: string, key: string): MapNode {
  return { kind: "elite", title, subtitle, sprite: ENEMIES[key].sprite, enemies: [key] };
}

function bossNode(act: ActId): MapNode {
  const key = ACT_BOSSES[act];
  return {
    kind: "boss",
    title: `${ACT_META[act].bossName} · 막 보스`,
    subtitle: ENEMIES[key].title,
    sprite: ENEMIES[key].sprite,
    enemies: [key],
  };
}

function shop(title: string, subtitle: string): MapNode {
  return { kind: "shop", title, subtitle, sprite: SHOP_SPRITE };
}

function rest(title: string, subtitle: string): MapNode {
  return { kind: "rest", title, subtitle, sprite: REST_SPRITE };
}

function event(title: string, subtitle: string, kind: "osha" | "dansimi" | "auction" | "tribunal"): MapNode {
  const sprite = kind === "osha" ? "/sprites/osha.png" : kind === "dansimi" ? "/sprites/dansimi.png" : kind === "auction" ? SHOP_SPRITE : "/sprites/mystery_boss.png";
  return { kind: "event", title, subtitle, sprite, event: kind };
}

/** 시드로 3막 전체 분기 맵을 만든다. 각 막 = 5개 분기 층 + 보스. */
export function createMap(seed: number): ActMap[] {
  const r = lcg(seed ^ 0x9e3779b9);
  const acts: ActMap[] = [];

  for (const act of [1, 2, 3] as ActId[]) {
    const pools = ACT_MOB_POOLS[act];
    const singles = pools.filter((p) => p.length === 1);
    const pair = pools.find((p) => p.length > 1) ?? pools[pools.length - 1];
    const idx = r() < 0.5 ? 0 : 1;
    const singleA = singles[idx % singles.length] ?? pools[0];
    const singleB = singles[(idx + 1) % singles.length] ?? pools[0];
    const meta = ACT_META[act];

    const floors: MapNode[][] = [
      act === 1
        ? [
            battle("폐허 입구", "글리치 인형이 길을 막는다", singleA),
            event("뒤틀린 골목", "편집실로 이어지는 지름길", "dansimi"),
          ]
        : act === 2
          ? [
              battle("네온 진입로", "광고판 아래에서 무언가 기어온다", singleA),
              event("전광판 골목", "경매인의 전광판이 깜빡인다", "auction"),
            ]
          : [
              battle("왕좌의 계단", "부서진 규칙이 날을 세운다", singleA),
              event("조항 회랑", "스스로를 심판하는 문", "tribunal"),
            ],
      act === 1
        ? [battle("중계 부스 습격", "인형과 마귀가 함께 몰려온다", pair), event("오사·단심이의 부스", "중계 버프냐, 편집이냐", "osha")]
        : act === 2
          ? [battle("추천 피드", "크롤러와 하운드의 협공", pair), event("알고리즘 경매", "경매장의 골드 냄새", "auction")]
          : [battle("규칙의 틈", "파편과 골렘의 포위", pair), event("규칙 재판", "스스로를 심판하는 법정", "tribunal")],
      act === 1
        ? [shop("3월토끼의 상점", "카드·유물·포션, 무엇이든 팔지", ), battle("버려진 상가", "골드 대신 피를 내는 길", singleA)]
        : act === 2
          ? [shop("3월토끼 프랜차이즈", "도심 지점 · 카드 제거 가능", ), battle("데이터 회랑", "패킷이 칼날이 되어 날아온다", singleA)]
          : [shop("마지막 상점", "왕좌 앞의 마지막 거래", ), battle("몰수 구역", "압류된 것들이 되살아난다", singleA)],
      [
        elite(
          act === 1 ? "결투장" : act === 2 ? "통제 구역" : "집행 광장",
          act === 1 ? "엘리트 · AIM-01 스트라이커" : act === 2 ? "엘리트 · 도심 통제 프로토콜" : "엘리트 · 최종 조항의 집행자",
          ACT_ELITES[act],
        ),
        rest(
          act === 1 ? "모닥불" : act === 2 ? "옥상 모닥불" : "꺼져가는 모닥불",
          "휴식(체력 회복) 또는 단조(카드 강화)",
        ),
      ],
      act === 1
        ? [
            rest("마지막 모닥불", "보스전 전 마지막 정비"),
            shop("떠돌이 행상인", "보스전 직전의 즉석 상점"),
            event("심야 방송", "누군가 마지막 중계를 건다", "dansimi"),
          ]
        : act === 2
          ? [
              rest("옥상 모닥불", "네온 아래 잠깐의 휴식"),
              shop("야시장 노점", "판결 전 마지막 거래"),
              event("심판정", "야망의 대리인이 소환한다", "tribunal"),
            ]
          : [
              rest("꺼져가는 모닥불", "최종 결전 전 정비"),
              shop("왕좌의 행상인", "마지막 골드의 쓰임"),
              event("최종 변론", "Mystery가 직접 변론을 연다", "auction"),
            ],
    ];

    acts.push({
      act,
      name: meta.name,
      tagline: meta.tagline,
      accent: meta.accent,
      floors,
      boss: bossNode(act),
    });
  }

  return acts;
}

export function actMapOf(map: ActMap[], act: ActId): ActMap {
  return map.find((m) => m.act === act) ?? map[0];
}

/** 해당 막의 n번째 층 선택지 (n: 1~5) */
export function floorOptions(map: ActMap[], act: ActId, floorInAct: number): MapNode[] {
  if (floorInAct >= 6) return [actMapOf(map, act).boss];
  return actMapOf(map, act).floors[Math.max(0, floorInAct - 1)] ?? [];
}

export const NODE_LABEL: Record<NodeKind, string> = {
  battle: "BATTLE",
  elite: "ELITE",
  shop: "SHOP",
  rest: "REST",
  event: "EVENT",
  boss: "BOSS",
};

export const NODE_COLOR: Record<NodeKind, string> = {
  battle: "#f0b429",
  elite: "#ff6b81",
  shop: "#86efac",
  rest: "#7dd3fc",
  event: "#c084fc",
  boss: "#e0354f",
};
