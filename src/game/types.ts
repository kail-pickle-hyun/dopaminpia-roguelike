/** 도파민피아: 룰브레이커 — 게임 전투 타입 정의 */

export type CharId = "mk" | "ordinary" | "editb" | "pudding";
export type WeaponTag = "렌스" | "샷건" | "카타나" | "대검";

export type EffectKind =
  | "damage"
  | "block"
  | "draw"
  | "energy"
  | "poison"
  | "core"
  | "dopamine"
  | "weaken"
  | "reflect"
  | "thorns"
  | "heal"
  | "invest"
  | "contract"
  | "hp_loss"
  | "addCard"
  | "exhaustHand";

export interface Effect {
  kind: EffectKind;
  amount?: number;
  hits?: number;
  all?: boolean;
  cardId?: string;
  to?: "hand" | "draw" | "discard";
  text?: string;
}

export type Rarity = "basic" | "common" | "uncommon" | "rare";

export interface CardUpgrade {
  /** 강화 시 코스트 (없으면 원래 코스트) */
  cost?: number;
  text: string;
  /** 강화 시 교체할 효과 목록 (없으면 원래 효과에서 수치만 보정) */
  effects?: Effect[];
}

export interface CardDef {
  id: string;
  name: string;
  char: CharId;
  cost: number;
  type: "attack" | "skill" | "power";
  rarity: Rarity;
  tag?: WeaponTag;
  text: string;
  effects: Effect[];
  exhaust?: boolean;
  up?: CardUpgrade;
}

export interface CardInstance {
  uid: string;
  id: string;
  upgraded: boolean;
}

export interface EnemyIntent {
  kind: "attack" | "attack_multi" | "block" | "buff" | "debuff" | "special";
  value: number;
  hits?: number;
  label: string;
  desc: string;
}

export interface Enemy {
  key: string;
  name: string;
  sprite: string;
  hp: number;
  maxHp: number;
  block: number;
  poison: number;
  weak: number;
  intent: EnemyIntent;
  turn: number;
  elite?: boolean;
  boss?: boolean;
  dead: boolean;
  /** 보스가 매 턴 규칙을 바꾸는지 */
  ruleMaker?: boolean;
}

export type RuleId =
  | "odd_cost_up"
  | "even_cost_up"
  | "block_halved"
  | "three_cards_stop"
  | "draw_minus"
  | "damage_down"
  | "poison_halved"
  | "energy_minus";

export interface ActiveRule {
  id: RuleId;
  label: string;
  desc: string;
}

export type FxKind =
  | "hit"
  | "block"
  | "poison"
  | "heal"
  | "transform"
  | "rule"
  | "invest_ok"
  | "invest_fail"
  | "enemy_hit"
  | "potion";

export interface FxEvent {
  id: number;
  kind: FxKind;
  target: "player" | "enemy" | "all";
  enemyKey?: string;
  amount?: number;
  text?: string;
}

export interface LogLine {
  id: number;
  text: string;
  tone?: "good" | "bad" | "info";
}

export interface PlayerState {
  hp: number;
  maxHp: number;
  block: number;
  energy: number;
  maxEnergy: number;
  reflect: number;
  thorns: number;
  weak: number;
  strength: number;
}

export type Phase = "player" | "enemy" | "won" | "lost";

export interface CombatState {
  seed: number;
  rng: number;
  char: CharId;
  phase: Phase;
  turn: number;
  player: PlayerState;
  enemies: Enemy[];
  hand: CardInstance[];
  drawPile: CardInstance[];
  discardPile: CardInstance[];
  exhaustPile: CardInstance[];
  core: number;
  titan: number;
  lastTag: WeaponTag | null;
  cycle: number;
  dopamine: number;
  investBonus: number;
  attackerHits: number;
  rules: ActiveRule[];
  cardsPlayedThisTurn: number;
  cardsPlayedTotal: number;
  skillsPlayed: number;
  attacksPlayed: number;
  zeroCostPlayed: number;
  forcedEnd: boolean;
  fx: FxEvent[];
  log: LogLine[];
  seq: number;
  gold: number;
  goldEarned: number;
  target: number;
  poisonTotal: number;
  frenzy: boolean;
  relics: string[];
  potions: string[];
  potionSlots: number;
  /** 전투 한정 누적 카운터 (유물 시너지) */
  counters: Record<string, number>;
  firstTurnDone: boolean;
  stage: number;
}

/* ─────────── 런 구조 ─────────── */

export type ActId = 1 | 2 | 3;
export type NodeKind = "battle" | "elite" | "shop" | "rest" | "event" | "boss";
export type EventKindId = "osha" | "dansimi" | "auction" | "tribunal";

export interface MapNode {
  kind: NodeKind;
  title: string;
  subtitle: string;
  sprite: string;
  enemies?: string[];
  event?: EventKindId;
}

export interface ActMap {
  act: ActId;
  name: string;
  tagline: string;
  accent: string;
  /** floors[n] = (n+1)층에서 고를 수 있는 노드들 */
  floors: MapNode[][];
  boss: MapNode;
}

export interface RunState {
  char: CharId;
  hp: number;
  maxHp: number;
  gold: number;
  deck: CardInstance[];
  relics: string[];
  potions: string[];
  potionSlots: number;
  act: ActId;
  /** 막 안에서의 층 (1~5 일반, 6 보스) */
  floorInAct: number;
  /** 전체 진행 층 (1~18) */
  floor: number;
  map: ActMap[];
  seed: number;
  cleared: boolean;
  dead: boolean;
  battlesWon: number;
  score: number;
  removeCost: number;
}
