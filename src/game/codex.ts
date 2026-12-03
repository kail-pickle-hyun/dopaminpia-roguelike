import type { RelicRarity } from "./relics";

/**
 * 도감 획득 기록. localStorage에 남겨 런이 끝나도 유지한다.
 * (SSR/프라이빗 모드에서는 조용히 무시)
 */
export interface CodexLog {
  relics: string[];
  potions: string[];
  cards: string[];
  enemies: string[];
}

const KEY = "dopaminpia.codex.v1";

const EMPTY: CodexLog = { relics: [], potions: [], cards: [], enemies: [] };

export function readCodex(): CodexLog {
  if (typeof window === "undefined") return { ...EMPTY };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed = JSON.parse(raw) as Partial<CodexLog>;
    return {
      relics: Array.isArray(parsed.relics) ? parsed.relics : [],
      potions: Array.isArray(parsed.potions) ? parsed.potions : [],
      cards: Array.isArray(parsed.cards) ? parsed.cards : [],
      enemies: Array.isArray(parsed.enemies) ? parsed.enemies : [],
    };
  } catch {
    return { ...EMPTY };
  }
}

export function markCodex(part: keyof CodexLog, ids: string[]): void {
  if (typeof window === "undefined" || ids.length === 0) return;
  try {
    const log = readCodex();
    const set = new Set(log[part]);
    let changed = false;
    for (const id of ids) {
      if (id && !set.has(id)) {
        set.add(id);
        changed = true;
      }
    }
    if (!changed) return;
    log[part] = Array.from(set);
    window.localStorage.setItem(KEY, JSON.stringify(log));
  } catch {
    /* 저장 실패는 게임 진행에 영향을 주지 않는다 */
  }
}

export function clearCodex(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

export const RELIC_RARITY_LABEL: Record<RelicRarity, string> = {
  starter: "시작",
  common: "일반",
  uncommon: "희귀",
  rare: "전설",
  boss: "보스",
};

export const RELIC_RARITY_COLOR: Record<RelicRarity, string> = {
  starter: "#c084fc",
  common: "#c9d1e8",
  uncommon: "#7dd3fc",
  rare: "#f0b429",
  boss: "#ff6b81",
};

export const RELIC_RARITY_ORDER: RelicRarity[] = ["starter", "common", "uncommon", "rare", "boss"];
