import type { EnemyIntent } from "./types";

export interface EnemyTemplate {
  key: string;
  name: string;
  sprite: string;
  hp: number;
  elite?: boolean;
  boss?: boolean;
  title: string;
  pattern: EnemyIntent[];
}

const atk = (value: number, label: string): EnemyIntent => ({
  kind: "attack",
  value,
  label,
  desc: `피해 ${value}`,
});

const multi = (value: number, hits: number, label: string): EnemyIntent => ({
  kind: "attack_multi",
  value,
  hits,
  label,
  desc: `피해 ${value} × ${hits}회`,
});

export const ENEMIES: Record<string, EnemyTemplate> = {
  doll: {
    key: "doll",
    name: "글리치 인형",
    title: "도파민을 삼킨 솔로몬의 인형",
    sprite: "/sprites/enemy_mob.png",
    hp: 46,
    pattern: [
      atk(8, "글리치 슬램"),
      multi(4, 2, "이중 스티치"),
      { kind: "block", value: 7, label: "재봉질", desc: "방어도 7" },
      atk(11, "광란의 웃음"),
    ],
  },
  imp: {
    key: "imp",
    name: "스크롤 마귀",
    title: "알고리즘에 굶주린 잔해",
    sprite: "/sprites/enemy_mob.png",
    hp: 38,
    pattern: [
      atk(6, "스크롤 찢기"),
      { kind: "debuff", value: 1, label: "알고리즘 오염", desc: "플레이어 약화 1" },
      atk(10, "무한 스크롤"),
    ],
  },
  elite: {
    key: "elite",
    name: "야망",
    title: "엘리트 · AIM-01 스트라이커",
    sprite: "/sprites/enemy_elite.png",
    hp: 138,
    elite: true,
    pattern: [
      atk(11, "저격"),
      multi(5, 3, "연사"),
      { kind: "block", value: 12, label: "재장전", desc: "방어도 12" },
      atk(18, "관통 사격"),
    ],
  },
  boss: {
    key: "boss",
    name: "Mystery",
    title: "최종 보스 · 규칙파괴자",
    sprite: "/sprites/mystery_boss.png",
    hp: 198,
    boss: true,
    pattern: [
      atk(12, "룰 브레이크 슬래시"),
      multi(5, 3, "가시 왕관"),
      { kind: "buff", value: 14, label: "규칙 개정", desc: "방어도 14 · 약화 해제" },
      atk(20, "최종 조항"),
    ],
  },
};

export const FLOOR_ENEMIES: Record<number, string[]> = {
  1: ["doll"],
  2: ["doll", "imp"],
  4: ["elite"],
  5: ["boss"],
};
