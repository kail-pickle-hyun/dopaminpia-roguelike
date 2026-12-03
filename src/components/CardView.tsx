"use client";

import { CARDS, cardBaseCost, cardText } from "@/game/cards";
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
  const cost = costOverride ?? cardBaseCost(def, card.upgraded);
  const name = def.name;
  const upColor = "#f0b429";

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
          : card.upgraded
            ? `inset 0 0 0 2px ${upColor}bb, inset 0 -4px 0 rgba(0,0,0,0.35), 0 0 10px rgba(240,180,41,0.25)`
            : `inset 0 0 0 2px ${rarity}55, inset 0 -4px 0 rgba(0,0,0,0.35)`,
        width: compact ? 110 : undefined,
        height: compact ? 150 : 160,
      }}
    >
      <div className="flex items-start gap-1">
        <div
          className="font-arcade flex h-6 w-6 shrink-0 items-center justify-center text-[11px]"
          style={{
            background: card.upgraded ? `${upColor}22` : `${accent}22`,
            boxShadow: `inset 0 0 0 2px ${card.upgraded ? upColor : accent}88`,
            color: card.upgraded ? upColor : accent,
          }}
        >
          {cost}
        </div>
        <div className="min-w-0 flex-1 text-right">
          <div className="line-clamp-2 min-h-[27px] text-[12px] font-bold leading-[1.15]" style={{ color: card.upgraded ? "#ffe9a8" : "#f1eefb" }}>
            {name}
            {card.upgraded ? <span style={{ color: upColor }}>+</span> : null}
          </div>
          <div className="truncate text-[9.5px] uppercase tracking-wider" style={{ color: rarity }}>
            {TYPE_LABEL[def.type] ?? def.type}
            {def.exhaust ? " · 소모" : ""}
            {card.upgraded ? " · 강화" : ""}
          </div>
        </div>
      </div>

      <div
        className="my-1 min-h-0 flex-1 overflow-hidden px-0.5 text-[11.5px] leading-[1.55] text-white/80"
        style={{ borderTop: "1px solid rgba(255,255,255,0.07)", paddingTop: 5 }}
      >
        {cardText(def, card.upgraded)}
      </div>

      <div className="flex items-center justify-between">
        {def.tag ? <span className="tag-chip">{def.tag}</span> : <span className="text-[9px] text-white/25">—</span>}
        {card.upgraded ? <span className="text-[9px] font-bold" style={{ color: upColor }}>강화</span> : null}
      </div>
    </div>
  );
}
