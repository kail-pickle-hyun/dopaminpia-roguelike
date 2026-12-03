"use client";

import { CARDS } from "@/game/cards";
import { RARITY_COLOR, CHARACTERS } from "@/game/characters";
import type { CardInstance } from "@/game/types";

const TYPE_LABEL: Record<string, string> = {
  attack: "공격",
  skill: "스킬",
  power: "능력",
};

export default function CardView({
  card,
  playable = true,
  selected = false,
  costOverride,
  onClick,
  compact = false,
  dimmed = false,
}: {
  card: CardInstance;
  playable?: boolean;
  selected?: boolean;
  costOverride?: number;
  onClick?: () => void;
  compact?: boolean;
  dimmed?: boolean;
}) {
  const def = CARDS[card.id];
  if (!def) return null;
  const accent = CHARACTERS.find((c) => c.id === def.char)?.accent ?? "#a855f7";
  const rarity = RARITY_COLOR[def.rarity];
  const cost = costOverride ?? def.cost;
  const name = def.name + (card.upgraded ? "+" : "");

  return (
    <div
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") onClick?.();
      }}
      className={[
        "card flex flex-col",
        playable ? "card-playable" : "card-disabled",
        selected ? "card-selected" : "",
        dimmed ? "opacity-60" : "",
      ].join(" ")}
      style={{
        boxShadow: selected
          ? `inset 0 0 0 2px ${accent}, 0 0 20px ${accent}bb`
          : `inset 0 0 0 2px ${rarity}55, inset 0 -4px 0 rgba(0,0,0,0.35)`,
        width: compact ? 108 : undefined,
        height: compact ? 140 : 150,
      }}
    >
      <div className="flex items-start gap-1">
        <div
          className="font-arcade flex h-6 w-6 shrink-0 items-center justify-center text-[11px]"
          style={{ background: `${accent}22`, boxShadow: `inset 0 0 0 2px ${accent}88`, color: accent }}
        >
          {cost}
        </div>
        <div className="min-w-0 flex-1 text-right">
          <div className="line-clamp-2 min-h-[25px] text-[11.5px] font-bold leading-[1.1]" style={{ color: "#f1eefb" }}>
            {name}
          </div>
          <div className="truncate text-[9px] uppercase tracking-wider" style={{ color: rarity }}>
            {TYPE_LABEL[def.type] ?? def.type}
            {def.exhaust ? " · 소모" : ""}
          </div>
        </div>
      </div>

      <div
        className="my-1 min-h-0 flex-1 overflow-hidden px-0.5 text-[10.5px] leading-[1.35] text-white/75"
        style={{ borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 4 }}
      >
        {def.text}
      </div>

      <div className="flex items-center justify-between">
        {def.tag ? <span className="tag-chip">{def.tag}</span> : <span className="text-[9px] text-white/25">—</span>}
        {card.upgraded ? <span className="text-[9px] text-amber-300">강화</span> : null}
      </div>
    </div>
  );
}
