"use client";

import { useMemo, useState } from "react";
import CardView from "./CardView";
import { CARDS, cardText } from "@/game/cards";
import { CHARACTERS } from "@/game/characters";
import { ENEMIES } from "@/game/enemies";
import { POTIONS } from "@/game/potions";
import { RELICS, RELIC_ICON, type RelicRarity } from "@/game/relics";
import { INTENT_INFO, STATUS, STATUS_ORDER } from "@/game/status";
import {
  RELIC_RARITY_COLOR,
  RELIC_RARITY_LABEL,
  RELIC_RARITY_ORDER,
  readCodex,
} from "@/game/codex";

type Tab = "relics" | "potions" | "cards" | "enemies" | "status";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "relics", label: "유물", icon: "★" },
  { id: "potions", label: "포션", icon: "🧪" },
  { id: "cards", label: "카드", icon: "▣" },
  { id: "enemies", label: "적 · 보스", icon: "👁" },
  { id: "status", label: "상태이상", icon: "☠" },
];

export default function CodexModal({ onClose }: { onClose: () => void }) {
  const [tab, setTab] = useState<Tab>("relics");
  const [rarity, setRarity] = useState<RelicRarity | "all">("all");
  const log = useMemo(() => readCodex(), []);

  const relics = useMemo(
    () =>
      Object.values(RELICS)
        .filter((r) => rarity === "all" || r.rarity === rarity)
        .sort(
          (a, b) =>
            RELIC_RARITY_ORDER.indexOf(a.rarity) - RELIC_RARITY_ORDER.indexOf(b.rarity) ||
            a.name.localeCompare(b.name, "ko"),
        ),
    [rarity],
  );

  const seen = (part: keyof typeof log, id: string) => log[part].includes(id);

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/85 p-2 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="pixel-frame flex h-[92svh] w-full max-w-3xl flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex shrink-0 items-start justify-between gap-2 border-b border-white/10 px-3 pb-2 pt-3 sm:px-4">
          <div className="min-w-0">
            <div className="text-[9px] uppercase tracking-[0.3em]" style={{ color: "#c084fc" }}>
              DOPAMINPIA CODEX
            </div>
            <h2 className="truncate text-[17px] font-bold text-white sm:text-[19px]">도파민피아 도감</h2>
            <div className="mt-0.5 text-[10.5px] leading-snug text-white/45">
              유물 {Object.keys(RELICS).length}종 · 포션 {Object.keys(POTIONS).length}종 · 카드 {Object.keys(CARDS).length}종
            </div>
          </div>
          <button className="btn-pixel btn-ghost shrink-0 px-2.5 py-1.5 text-[11px]" onClick={onClose}>
            닫기 ✕
          </button>
        </div>

        {/* 탭 */}
        <div className="shrink-0 overflow-x-auto border-b border-white/10 px-2 py-1.5">
          <div className="flex min-w-max gap-1">
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  className="px-2.5 py-1.5 text-[11.5px] font-bold transition-colors"
                  style={{
                    background: active ? "rgba(168,85,247,0.22)" : "rgba(255,255,255,0.03)",
                    boxShadow: `inset 0 0 0 1px ${active ? "#c084fc" : "#2c2d45"}`,
                    color: active ? "#e9d5ff" : "#8b8fa3",
                  }}
                  onClick={() => setTab(t.id)}
                >
                  {t.icon} {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 본문 */}
        <div className="min-h-0 flex-1 overflow-y-auto px-2.5 py-2.5 sm:px-4">
          {tab === "relics" ? (
            <>
              <div className="mb-2 flex flex-wrap gap-1">
                {(["all", ...RELIC_RARITY_ORDER] as (RelicRarity | "all")[]).map((r) => {
                  const active = rarity === r;
                  const color = r === "all" ? "#c084fc" : RELIC_RARITY_COLOR[r];
                  return (
                    <button
                      key={r}
                      className="px-2 py-[3px] text-[10.5px]"
                      style={{
                        background: active ? `${color}26` : "rgba(255,255,255,0.03)",
                        boxShadow: `inset 0 0 0 1px ${active ? color : "#2c2d45"}`,
                        color: active ? color : "#8b8fa3",
                      }}
                      onClick={() => setRarity(r)}
                    >
                      {r === "all" ? "전체" : RELIC_RARITY_LABEL[r]}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1.5">
                {relics.map((rel) => {
                  const got = seen("relics", rel.id);
                  const color = RELIC_RARITY_COLOR[rel.rarity];
                  return (
                    <div
                      key={rel.id}
                      className="px-2.5 py-2"
                      style={{
                        background: got ? "rgba(240,180,41,0.06)" : "rgba(255,255,255,0.02)",
                        boxShadow: `inset 0 0 0 1px ${got ? "rgba(240,180,41,0.3)" : "#242538"}`,
                      }}
                    >
                      <div className="flex items-start gap-2">
                        <span className="mt-[1px] text-[17px] leading-none">{RELIC_ICON[rel.id] ?? "★"}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[13px] font-bold" style={{ color: got ? "#f0b429" : "#c9c9d6" }}>
                              {rel.name}
                            </span>
                            <span
                              className="px-1.5 py-[1px] text-[9.5px]"
                              style={{ color, background: `${color}1a`, boxShadow: `inset 0 0 0 1px ${color}66` }}
                            >
                              {RELIC_RARITY_LABEL[rel.rarity]}
                            </span>
                            <span className="text-[9.5px]" style={{ color: got ? "#86efac" : "#6b6f8c" }}>
                              {got ? "● 획득 기록" : "○ 미획득"}
                            </span>
                          </div>
                          <div className="mt-[3px] text-[11.5px] leading-relaxed text-white/75">{rel.desc}</div>
                          <div className="mt-[3px] text-[10.5px] italic leading-snug text-white/40">{rel.flavor}</div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : null}

          {tab === "potions" ? (
            <div className="space-y-1.5">
              {Object.values(POTIONS).map((p) => {
                const got = seen("potions", p.id);
                return (
                  <div
                    key={p.id}
                    className="px-2.5 py-2"
                    style={{
                      background: got ? `${p.color}12` : "rgba(255,255,255,0.02)",
                      boxShadow: `inset 0 0 0 1px ${got ? `${p.color}55` : "#242538"}`,
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-[1px] text-[19px] leading-none">{p.icon}</span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[13px] font-bold" style={{ color: got ? p.color : "#c9c9d6" }}>
                            {p.name}
                          </span>
                          <span className="text-[9.5px]" style={{ color: got ? "#86efac" : "#6b6f8c" }}>
                            {got ? "● 획득 기록" : "○ 미획득"}
                          </span>
                        </div>
                        <div className="mt-[3px] text-[11.5px] leading-relaxed text-white/75">{p.desc}</div>
                        <div className="mt-[3px] text-[10.5px] italic leading-snug text-white/40">{p.flavor}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {tab === "cards" ? (
            <div className="space-y-3">
              {CHARACTERS.map((c) => {
                const cards = Object.values(CARDS).filter((d) => d.char === c.id);
                return (
                  <div key={c.id}>
                    <div className="mb-1.5 flex items-center gap-1.5">
                      <span className="text-[12.5px] font-bold" style={{ color: c.accent }}>
                        {c.name}
                      </span>
                      <span className="text-[10px] text-white/35">{cards.length}장 · {c.resource}</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {cards.map((d) => (
                        <div key={d.id} className="relative">
                          <CardView card={{ uid: d.id, id: d.id, upgraded: false }} compact />
                          {seen("cards", d.id) ? null : (
                            <span
                              className="pointer-events-none absolute right-1 top-1 px-1 py-[1px] text-[8px]"
                              style={{ background: "rgba(8,9,16,0.88)", color: "#8b8fa3", boxShadow: "inset 0 0 0 1px #2c2d45" }}
                            >
                              미획득
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              <div className="text-[10px] leading-relaxed text-white/30">
                카드는 캐릭터별 10~13장. 강화(+) 수치는 휴식소 단조·이벤트로 확인할 수 있다.
              </div>
            </div>
          ) : null}

          {tab === "enemies" ? (
            <div className="space-y-1.5">
              {Object.values(ENEMIES).map((e) => {
                const got = seen("enemies", e.key);
                const color = e.boss ? "#ff6b81" : e.elite ? "#f0b429" : "#9aa0b8";
                return (
                  <div
                    key={e.key}
                    className="px-2 py-2"
                    style={{
                      background: got ? `${color}0f` : "rgba(255,255,255,0.02)",
                      boxShadow: `inset 0 0 0 1px ${got ? `${color}44` : "#242538"}`,
                    }}
                  >
                    <div className="flex items-start gap-2">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#0d0e18]">
                        <img src={e.sprite} alt={e.name} className="pixel h-11 w-auto object-contain" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[13px] font-bold" style={{ color: got ? color : "#c9c9d6" }}>
                            {e.name}
                          </span>
                          <span className="text-[9.5px] text-white/45">
                            {e.act}막 · {e.boss ? "보스" : e.elite ? "엘리트" : "일반"} · HP {e.hp}
                          </span>
                          <span className="text-[9.5px]" style={{ color: got ? "#86efac" : "#6b6f8c" }}>
                            {got ? "● 조우" : "○ 미조우"}
                          </span>
                        </div>
                        <div className="text-[10.5px] leading-snug text-white/50">{e.title}</div>
                        <div className="mt-[3px] text-[10.5px] italic leading-snug text-white/40">{e.flavor}</div>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {e.pattern.map((it, i) => (
                            <span
                              key={`${e.key}-p${i}`}
                              className="px-1.5 py-[1px] text-[9.5px]"
                              style={{ background: "rgba(255,255,255,0.04)", boxShadow: "inset 0 0 0 1px #2c2d45", color: "#b9bccd" }}
                            >
                              {INTENT_INFO[it.kind]?.icon} {it.label} · {it.desc}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          {tab === "status" ? (
            <div className="space-y-1.5">
              {STATUS_ORDER.map((id) => {
                const st = STATUS[id];
                if (!st) return null;
                return (
                  <div
                    key={id}
                    className="px-2.5 py-2"
                    style={{ background: `${st.color}0d`, boxShadow: `inset 0 0 0 1px ${st.color}44` }}
                  >
                    <div className="flex items-start gap-2">
                      <span className="mt-[1px] text-[17px] leading-none" style={{ color: st.color }}>
                        {st.icon}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-[13px] font-bold" style={{ color: st.color }}>
                            {st.name}
                          </span>
                          <span className="text-[10px] text-white/40">{st.short}</span>
                        </div>
                        <div className="mt-[3px] text-[11.5px] leading-relaxed text-white/75">{st.desc}</div>
                        {st.flavor ? <div className="mt-[3px] text-[10.5px] italic leading-snug text-white/35">{st.flavor}</div> : null}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>

        <div className="shrink-0 border-t border-white/10 px-3 py-2 text-[10px] leading-snug text-white/30">
          획득 기록은 이 기기에 저장된다. 미획득 항목도 효과를 전부 읽을 수 있으니 조합을 미리 연구해 보자.
        </div>
      </div>
    </div>
  );
}
