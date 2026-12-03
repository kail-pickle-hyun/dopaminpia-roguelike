import type { EnemyIntent } from "./types";

export interface EnemyTemplate {
  key: string;
  name: string;
  sprite: string;
  hp: number;
  elite?: boolean;
  boss?: boolean;
  ruleMaker?: boolean;
  act: 1 | 2 | 3;
  title: string;
  /** 세계관 한 줄 (도감 · 맵) */
  flavor: string;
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

const block = (value: number, label: string): EnemyIntent => ({
  kind: "block",
  value,
  label,
  desc: `방어도 ${value}`,
});

const buff = (value: number, label: string): EnemyIntent => ({
  kind: "buff",
  value,
  label,
  desc: `방어도 ${value} · 약화 해제`,
});

const debuff = (value: number, label: string): EnemyIntent => ({
  kind: "debuff",
  value,
  label,
  desc: `플레이어 약화 ${value}`,
});

export const ENEMIES: Record<string, EnemyTemplate> = {
  /* ─────────── 1막 · 외곽 폐허 ─────────── */
  doll: {
    key: "doll",
    name: "글리치 인형",
    title: "도파민을 삼킨 솔로몬의 인형",
    flavor: "“버려진 인형은 마지막 시청자를 기억한다.”",
    sprite: "/sprites/enemy_mob.png",
    act: 1,
    hp: 44,
    pattern: [
      atk(8, "글리치 슬램"),
      multi(4, 2, "이중 스티치"),
      block(6, "재봉질"),
      atk(11, "광란의 웃음"),
    ],
  },
  imp: {
    key: "imp",
    name: "스크롤 마귀",
    title: "알고리즘에 굶주린 잔해",
    flavor: "“무한 스크롤을 먹고 자란 작은 악마.”",
    sprite: "/sprites/enemy_mob.png",
    act: 1,
    hp: 36,
    pattern: [
      atk(6, "스크롤 찢기"),
      debuff(1, "알고리즘 오염"),
      atk(10, "무한 스크롤"),
    ],
  },
  elite: {
    key: "elite",
    name: "야망",
    title: "엘리트 · AIM-01 스트라이커",
    flavor: "“조준선 안에 들어온 것은 이미 팔린 물건이다.”",
    sprite: "/sprites/enemy_elite.png",
    act: 1,
    hp: 124,
    elite: true,
    pattern: [
      atk(11, "저격"),
      multi(5, 3, "연사"),
      block(10, "재장전"),
      atk(17, "관통 사격"),
    ],
  },
  boss_solomon: {
    key: "boss_solomon",
    name: "솔로몬",
    title: "1막 보스 · 도파민 인형술사",
    flavor: "“무대 위의 인형은 관객이 없어도 춤춘다. 내가 실을 당기니까.”",
    sprite: "/sprites/boss_solomon.png",
    act: 1,
    hp: 172,
    boss: true,
    pattern: [
      atk(12, "실타래 참격"),
      multi(5, 3, "인형들의 합창"),
      buff(12, "인형 극장 개막"),
      atk(19, "도파민 매듭"),
    ],
  },

  /* ─────────── 2막 · 네온 알고리즘 도심 ─────────── */
  neon_crawler: {
    key: "neon_crawler",
    name: "네온 크롤러",
    title: "광고판을 기어다니는 알고리즘 벌레",
    flavor: "“클릭 한 번에 알을 낳는다.”",
    sprite: "/sprites/enemy_act2_a.png",
    act: 2,
    hp: 58,
    pattern: [
      atk(10, "네온 물기"),
      multi(5, 2, "픽셀 산란"),
      block(9, "신호 대기"),
      atk(13, "형광 독침"),
    ],
  },
  algo_hound: {
    key: "algo_hound",
    name: "알고리즘 하운드",
    title: "추천 피드를 쫓는 사냥개",
    flavor: "“네 취향을 물고 늘어진다. 놓아주지 않는다.”",
    sprite: "/sprites/enemy_act2_b.png",
    act: 2,
    hp: 52,
    pattern: [
      atk(9, "피드 추적"),
      debuff(1, "알고리즘 오염"),
      multi(5, 2, "연쇄 클릭"),
    ],
  },
  act2_elite: {
    key: "act2_elite",
    name: "넥서스 집행자",
    title: "엘리트 · 도심 통제 프로토콜",
    flavor: "“통제되지 않는 밤은 존재하지 않는다.”",
    sprite: "/sprites/enemy_act2_elite.png",
    act: 2,
    hp: 158,
    elite: true,
    pattern: [
      atk(14, "통제 사격"),
      multi(6, 3, "그리드 락"),
      buff(14, "프로토콜 갱신"),
      atk(21, "강제 퇴거"),
    ],
  },
  boss_ambition: {
    key: "boss_ambition",
    name: "야망 Mk.II",
    title: "2막 보스 · 심판관",
    flavor: "“판결은 이미 내려졌다. 너는 지금 그 문장을 읽는 중이다.”",
    sprite: "/sprites/boss_ambition.png",
    act: 2,
    hp: 290,
    boss: true,
    pattern: [
      atk(16, "판결의 철퇴"),
      multi(7, 3, "삼단 선고"),
      buff(18, "법정 개정"),
      atk(24, "최종 판결"),
    ],
  },

  /* ─────────── 3막 · 룰브레이커의 왕좌 ─────────── */
  rule_shard: {
    key: "rule_shard",
    name: "룰 파편",
    title: "부서진 규칙의 날카로운 조각",
    flavor: "“읽히지 않는 조항은 칼날이 된다.”",
    sprite: "/sprites/enemy_act3_a.png",
    act: 3,
    hp: 76,
    pattern: [
      atk(13, "조항 베기"),
      multi(6, 2, "규칙 파열"),
      atk(16, "예외 처리"),
    ],
  },
  clause_golem: {
    key: "clause_golem",
    name: "조항 골렘",
    title: "계약서로 빚어진 수호자",
    flavor: "“작은 글씨로 이루어진 몸. 그래서 더 단단하다.”",
    sprite: "/sprites/enemy_act3_b.png",
    act: 3,
    hp: 88,
    pattern: [
      block(14, "방어 조항"),
      atk(15, "위약금 강타"),
      debuff(2, "면책 조항"),
      multi(7, 2, "연대 보증"),
    ],
  },
  act3_elite: {
    key: "act3_elite",
    name: "조항 집행자",
    title: "엘리트 · 최종 조항의 집행자",
    flavor: "“집행은 협상이 아니다. 순서일 뿐이다.”",
    sprite: "/sprites/enemy_act3_elite.png",
    act: 3,
    hp: 228,
    elite: true,
    pattern: [
      atk(18, "집행 선고"),
      multi(7, 3, "삼중 압류"),
      buff(20, "규칙 동결"),
      atk(27, "파산 선고"),
    ],
  },
  boss_mystery: {
    key: "boss_mystery",
    name: "Mystery",
    title: "최종 보스 · 규칙파괴자",
    flavor: "“규칙을 부순다고? 아니. 규칙을 다시 쓰는 거야. 매 턴.”",
    sprite: "/sprites/mystery_boss.png",
    act: 3,
    hp: 440,
    boss: true,
    ruleMaker: true,
    pattern: [
      atk(15, "룰 브레이크 슬래시"),
      multi(6, 3, "가시 왕관"),
      buff(16, "규칙 개정"),
      atk(23, "최종 조항"),
    ],
  },
};

export const ACT_MOB_POOLS: Record<1 | 2 | 3, string[][]> = {
  1: [["doll"], ["imp"], ["doll", "imp"]],
  2: [["neon_crawler"], ["algo_hound"], ["neon_crawler", "algo_hound"]],
  3: [["rule_shard"], ["clause_golem"], ["rule_shard", "clause_golem"]],
};

export const ACT_ELITES: Record<1 | 2 | 3, string> = {
  1: "elite",
  2: "act2_elite",
  3: "act3_elite",
};

export const ACT_BOSSES: Record<1 | 2 | 3, string> = {
  1: "boss_solomon",
  2: "boss_ambition",
  3: "boss_mystery",
};
