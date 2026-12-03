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
  | "enemy_hit";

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
  forcedEnd: boolean;
  fx: FxEvent[];
  log: LogLine[];
  seq: number;
  goldEarned: number;
  target: number;
  poisonTotal: number;
  frenzy: boolean;
  relics: string[];
}

export interface RunState {
  char: CharId;
  hp: number;
  maxHp: number;
  gold: number;
  deck: CardInstance[];
  relics: string[];
  floor: number;
  maxFloor: number;
  seed: number;
  cleared: boolean;
  dead: boolean;
  battlesWon: number;
  score: number;
}
