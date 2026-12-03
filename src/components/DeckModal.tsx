"use client";

import CardView from "./CardView";
import type { CardInstance } from "@/game/types";

export default function DeckModal({
  cards,
  title,
  onClose,
  onSelect,
  selectLabel,
  emptyText = "카드가 없다",
}: {
  cards: CardInstance[];
  title: string;
  onClose: () => void;
  onSelect?: (index: number) => void;
  selectLabel?: string;
  emptyText?: string;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3" onClick={onClose}>
      <div
        className="pixel-frame max-h-[86svh] w-full max-w-3xl overflow-y-auto p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[15px] font-bold text-white">
            {title} <span className="text-[11px] font-normal text-white/40">({cards.length}장)</span>
          </h3>
          <button className="btn-pixel btn-ghost px-2 py-1 text-[11px]" onClick={onClose}>
            닫기 ✕
          </button>
        </div>
        {selectLabel ? <div className="mb-2 text-[11.5px] leading-relaxed text-amber-300">{selectLabel}</div> : null}
        {cards.length === 0 ? (
          <div className="py-8 text-center text-[12.5px] text-white/40">{emptyText}</div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {cards.map((c, i) => (
              <CardView key={c.uid} card={c} compact onClick={onSelect ? () => onSelect(i) : undefined} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
