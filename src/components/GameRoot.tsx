"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import TitleScreen from "./TitleScreen";
import CharacterSelect from "./CharacterSelect";
import MapScreen from "./MapScreen";
import BattleScreen from "./BattleScreen";
import RewardScreen from "./RewardScreen";
import ShopScreen from "./ShopScreen";
import EventScreen, { type EventAction, type EventKind } from "./EventScreen";
import RestScreen from "./RestScreen";
import BossRelicScreen from "./BossRelicScreen";
import ResultScreen from "./ResultScreen";
import DeckModal from "./DeckModal";
import CodexModal from "./CodexModal";
import { ACT_META, actMapOf } from "@/game/map";
import { ENEMIES } from "@/game/enemies";
import { markCodex } from "@/game/codex";
import { NORMAL_RELICS } from "@/game/relics";
import {
  addRelic,
  advanceFloor,
  battleBonusGold,
  battleGold,
  createRun,
  currentActName,
  goldMultiplier,
  healRun,
  nextAct,
  potionSlotsFor,
  removeCardAt,
  restHealAmount,
  rollBossRelics,
  rollPotionReward,
  rollRewards,
  rollShop,
  upgradeCardAt,
  type CardChoice,
  type ShopItem,
} from "@/game/run";
import { createCombat, discardPotion, endTurn, makeInst, playCard, usePotion } from "@/game/engine";
import { CARDS } from "@/game/cards";
import type { CardInstance, CharId, CombatState, MapNode, RunState } from "@/game/types";
import { initAudio, isMuted, setMuted as setAudioMuted, sfx } from "@/game/audio";

type Screen = "title" | "select" | "map" | "battle" | "reward" | "shop" | "event" | "rest" | "bossRelic" | "result";

interface ModalState {
  cards: CardInstance[];
  title: string;
  selectLabel?: string;
  onSelect?: (index: number) => void;
  emptyText?: string;
}

export default function GameRoot() {
  const [screen, setScreen] = useState<Screen>("title");
  const [run, setRun] = useState<RunState | null>(null);
  const [combat, setCombat] = useState<CombatState | null>(null);
  const [node, setNode] = useState<MapNode | null>(null);
  const [rewards, setRewards] = useState<CardChoice[]>([]);
  const [rewardGold, setRewardGold] = useState(0);
  const [rewardPotion, setRewardPotion] = useState<string | null>(null);
  const [stock, setStock] = useState<ShopItem[]>([]);
  const [eventKind, setEventKind] = useState<EventKind>("osha");
  const [bossChoices, setBossChoices] = useState<string[]>([]);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [muted, setMutedState] = useState(false);
  const [victory, setVictory] = useState(false);
  const [codex, setCodex] = useState(false);
  const [banner, setBanner] = useState<{ id: number; title: string; sub: string; color: string; kicker: string } | null>(null);

  const resolvedRef = useRef(false);
  const bannerTimer = useRef<number | null>(null);

  const showBanner = useCallback((b: { title: string; sub: string; color: string; kicker: string }) => {
    setBanner({ ...b, id: Date.now() });
    if (bannerTimer.current) window.clearTimeout(bannerTimer.current);
    bannerTimer.current = window.setTimeout(() => setBanner(null), 2100);
  }, []);

  // 도감 획득 기록 (보유 유물·포션·덱) — 런이 바뀔 때마다 갱신
  useEffect(() => {
    if (!run) return;
    markCodex("relics", run.relics);
    markCodex("potions", run.potions);
    markCodex("cards", run.deck.map((c) => c.id));
  }, [run]);

  useEffect(() => {
    initAudio();
    setMutedState(isMuted());
  }, []);

  const toggleMute = useCallback(() => {
    const next = !muted;
    setAudioMuted(next);
    setMutedState(next);
    if (!next) sfx("click");
  }, [muted]);

  /* ── 시작 ── */
  const startRun = (char: CharId) => {
    sfx("click");
    const r = createRun(char, Date.now());
    setRun(r);
    setNode(null);
    setCombat(null);
    setVictory(false);
    setScreen("map");
  };

  /* ── 노드 진입 ── */
  const enterNode = (n: MapNode) => {
    if (!run) return;
    sfx("click");
    setNode(n);
    if (n.kind === "shop") {
      setStock(rollShop(run, Date.now(), run.act));
      setScreen("shop");
      return;
    }
    if (n.kind === "rest") {
      setScreen("rest");
      return;
    }
    if (n.kind === "event") {
      setEventKind(n.event ?? "osha");
      setScreen("event");
      return;
    }
    if (!n.enemies) return;
    resolvedRef.current = false;
    markCodex("enemies", n.enemies);
    if (n.kind === "boss") {
      const boss = ENEMIES[n.enemies[0]];
      showBanner({
        kicker: `ACT ${run.act} BOSS`,
        title: boss?.name ?? "BOSS",
        sub: boss?.title ?? "막 보스 등장",
        color: "#ff6b81",
      });
    } else if (n.kind === "elite") {
      showBanner({
        kicker: "ELITE ENCOUNTER",
        title: ENEMIES[n.enemies[0]]?.name ?? "엘리트",
        sub: n.subtitle,
        color: "#f0b429",
      });
    }
    setCombat(
      createCombat({
        char: run.char,
        deck: run.deck,
        enemyKeys: n.enemies,
        seed: Date.now() >>> 0,
        hp: run.hp,
        maxHp: run.maxHp,
        relics: run.relics,
        potions: run.potions,
        potionSlots: potionSlotsFor(run.relics),
        gold: run.gold,
      }),
    );
    setScreen("battle");
  };

  /* ── 전투 ── */
  const handlePlay = (index: number, target?: number) => {
    if (!combat || combat.phase !== "player") return;
    const inst = combat.hand[index];
    const def = inst ? CARDS[inst.id] : undefined;
    const next = playCard(combat, index, target);
    if (next === combat) return;
    setCombat(next);
    if (def) {
      if (def.effects.some((e) => e.kind === "damage")) sfx("hit");
      else if (def.effects.some((e) => e.kind === "poison")) sfx("poison");
      else if (def.effects.some((e) => e.kind === "heal")) sfx("heal");
      else sfx("card");
    }
    if (next.titan > combat.titan) sfx("transform");
  };

  const handleEndTurn = () => {
    if (!combat || combat.phase !== "player") return;
    const next = endTurn(combat);
    setCombat(next);
    if (next.phase === "won") sfx("win");
    else if (next.phase === "lost") sfx("lose");
    else sfx("block");
  };

  const handleUsePotion = (index: number, target?: number) => {
    if (!combat) return;
    const next = usePotion(combat, index, target);
    setCombat(next);
    sfx("heal");
  };

  const handleDiscardPotion = (index: number) => {
    if (!combat) return;
    setCombat(discardPotion(combat, index));
  };

  const winBattle = useCallback(
    (state: CombatState, n: MapNode | null) => {
      if (!run || !n) return;
      const kind = n.kind === "boss" ? "boss" : n.kind === "elite" ? "elite" : "battle";
      const gold = Math.round((battleGold(run.act, kind) + battleBonusGold(run, kind)) * goldMultiplier(run)) + state.goldEarned;
      const seed = Date.now();
      setRewardGold(gold);

      if (n.kind === "boss") {
        setBossChoices(run.act < 3 ? rollBossRelics(run.act as 1 | 2, seed) : []);
        setRun((prev) =>
          prev
            ? {
                ...prev,
                hp: Math.max(1, state.player.hp),
                gold: prev.gold + gold,
                potions: state.potions,
                battlesWon: prev.battlesWon + 1,
              }
            : prev,
        );
        sfx("coin");
        if (run.act >= 3) {
          setRun((prev) =>
            prev
              ? { ...prev, cleared: true, score: prev.battlesWon * 150 + prev.gold + 1500 }
              : prev,
          );
          setVictory(true);
          setScreen("result");
        } else {
          setScreen("bossRelic");
        }
        return;
      }

      setRewards(rollRewards(run.char, seed, 3, run.act));
      const dropChance = 0.25 + (run.relics.includes("luckycoin") ? 0.35 : 0);
      setRewardPotion(Math.random() < dropChance ? rollPotionReward(seed) : null);
      setRun((prev) =>
        prev
          ? {
              ...prev,
              hp: Math.max(1, state.player.hp),
              gold: prev.gold + gold,
              potions: state.potions,
              battlesWon: prev.battlesWon + 1,
            }
          : prev,
      );
      sfx("coin");
      setScreen("reward");
    },
    [run],
  );

  const loseBattle = useCallback(() => {
    setRun((prev) => (prev ? { ...prev, hp: 0, dead: true } : prev));
    setVictory(false);
    setScreen("result");
    sfx("lose");
  }, []);

  useEffect(() => {
    if (!combat || resolvedRef.current) return;
    if (combat.phase === "won") {
      resolvedRef.current = true;
      winBattle(combat, node);
    } else if (combat.phase === "lost") {
      resolvedRef.current = true;
      loseBattle();
    }
  }, [combat, node, winBattle, loseBattle]);

  // 3장 제한 규칙 등 강제 턴 종료
  useEffect(() => {
    if (!combat || combat.phase !== "player" || !combat.forcedEnd) return;
    const t = setTimeout(() => {
      setCombat((prev) => (prev && prev.forcedEnd && prev.phase === "player" ? endTurn(prev) : prev));
    }, 850);
    return () => clearTimeout(t);
  }, [combat]);

  /* ── 진행 ── */
  const advance = () => {
    setRun((prev) => (prev ? advanceFloor(prev) : prev));
    setNode(null);
    setScreen("map");
  };

  const afterBattle = () => {
    setRun((prev) => (prev ? advanceFloor(prev) : prev));
    setNode(null);
    setScreen("map");
  };

  const pickBossRelic = (id: string) => {
    if (!run) return;
    sfx("coin");
    const nextActId = Math.min(3, run.act + 1) as 1 | 2 | 3;
    setRun((prev) => {
      if (!prev) return prev;
      const withRelic = addRelic(prev, id);
      const healed = healRun(withRelic, Math.round(withRelic.maxHp * 0.25));
      return nextAct(healed);
    });
    const meta = ACT_META[nextActId];
    showBanner({ kicker: `ACT ${nextActId}`, title: meta.name, sub: meta.tagline, color: meta.accent });
    setBossChoices([]);
    setNode(null);
    setScreen("map");
  };

  /* ── 보상 ── */
  const pickReward = (choice: CardChoice) => {
    sfx("card");
    setRun((prev) => (prev ? { ...prev, deck: [...prev.deck, makeInst(choice.def.id, choice.upgraded, `${choice.def.id}-r${Date.now()}`)] } : prev));
    afterBattle();
  };

  const takeRewardPotion = () => {
    if (!run || !rewardPotion) return;
    setRun((prev) => {
      if (!prev) return prev;
      if (prev.potions.length >= potionSlotsFor(prev.relics)) return prev;
      return { ...prev, potions: [...prev.potions, rewardPotion] };
    });
    setRewardPotion(null);
    sfx("heal");
  };

  /* ── 상점 ── */
  const buyItem = (index: number) => {
    if (!run) return;
    const item = stock[index];
    if (!item || item.sold || run.gold < item.price) return;

    if (item.kind === "remove") {
      setModal({
        cards: run.deck,
        title: "삭제할 카드 선택",
        selectLabel: `${item.price}G — 삭제할 카드를 클릭하세요. 되돌릴 수 없습니다.`,
        onSelect: (i) => {
          sfx("hit");
          setRun((prev) => (prev ? { ...removeCardAt(prev, i), gold: prev.gold - item.price, removeCost: prev.removeCost + 25 } : prev));
          setStock((prev) => prev.map((s, si) => (si === index ? { ...s, sold: true } : s)));
          setModal(null);
        },
      });
      return;
    }

    if (item.kind === "potion" && run.potions.length >= potionSlotsFor(run.relics)) return;

    sfx(item.kind === "card" ? "card" : "coin");
    setStock((prev) => prev.map((s, i) => (i === index ? { ...s, sold: true } : s)));
    setRun((prev) => {
      if (!prev) return prev;
      if (item.kind === "card") {
        return { ...prev, gold: prev.gold - item.price, deck: [...prev.deck, makeInst(item.id, !!item.upgraded, `${item.id}-s${Date.now()}`)] };
      }
      if (item.kind === "relic") {
        const withRelic = addRelic(prev, item.id);
        return { ...withRelic, gold: prev.gold - item.price };
      }
      if (item.kind === "potion") {
        return { ...prev, gold: prev.gold - item.price, potions: [...prev.potions, item.id] };
      }
      return { ...prev, gold: prev.gold - item.price, hp: Math.min(prev.maxHp, prev.hp + 15) };
    });
  };

  /* ── 휴식 ── */
  const restHeal = () => {
    if (!run) return;
    sfx("heal");
    setRun((prev) => (prev ? advanceFloor(healRun(prev, restHealAmount(prev))) : prev));
    setNode(null);
    setScreen("map");
  };

  const restSmith = () => {
    if (!run) return;
    setModal({
      cards: run.deck.filter((c) => !c.upgraded),
      title: "단조 · 강화할 카드 선택",
      selectLabel: "이미 강화된 카드는 제외됩니다.",
      emptyText: "강화할 카드가 없다",
      onSelect: (i) => {
        const target = run.deck.filter((c) => !c.upgraded)[i];
        if (!target) return;
        const deckIndex = run.deck.findIndex((c) => c.uid === target.uid);
        sfx("card");
        setRun((prev) => (prev ? advanceFloor(upgradeCardAt(prev, deckIndex)) : prev));
        setModal(null);
        setNode(null);
        setScreen("map");
      },
    });
  };

  /* ── 이벤트 ── */
  const handleEvent = (action: EventAction) => {
    if (!run) return;
    const finish = (r: RunState) => {
      setRun(advanceFloor(r));
      setNode(null);
      setScreen("map");
    };
    const openUpgrade = () =>
      setModal({
        cards: run.deck.filter((c) => !c.upgraded),
        title: "강화할 카드 선택",
        selectLabel: "강화(+)할 카드를 클릭하세요. 이미 강화된 카드는 제외됩니다.",
        emptyText: "강화할 카드가 없다",
        onSelect: (i) => {
          const target = run.deck.filter((c) => !c.upgraded)[i];
          if (!target) return;
          const deckIndex = run.deck.findIndex((c) => c.uid === target.uid);
          sfx("card");
          finish(upgradeCardAt(run, deckIndex));
          setModal(null);
        },
      });

    switch (action) {
      case "maxhp": {
        const gain = eventKind === "tribunal" ? 10 : 8;
        sfx("heal");
        finish({ ...run, maxHp: run.maxHp + gain, hp: Math.min(run.maxHp + gain, run.hp + gain) });
        return;
      }
      case "gold": {
        sfx("coin");
        finish({ ...run, gold: run.gold + (eventKind === "auction" ? 20 : 25) });
        return;
      }
      case "heal":
        sfx("heal");
        finish(healRun(run, 12));
        return;
      case "upgrade":
        openUpgrade();
        return;
      case "remove":
        setModal({
          cards: run.deck,
          title: "삭제할 카드 선택",
          selectLabel: "삭제할 카드를 클릭하세요. 되돌릴 수 없습니다.",
          onSelect: (i) => {
            sfx("hit");
            finish(removeCardAt(run, i));
            setModal(null);
          },
        });
        return;
      case "potion": {
        if (run.potions.length >= potionSlotsFor(run.relics)) {
          sfx("coin");
          finish({ ...run, gold: run.gold + 15 });
          return;
        }
        sfx("heal");
        finish({ ...run, potions: [...run.potions, rollPotionReward(Date.now())] });
        return;
      }
      case "buyRelic": {
        const cost = eventKind === "tribunal" ? 25 : 45;
        const pool = NORMAL_RELICS.filter((r) => !run.relics.includes(r.id));
        if (pool.length === 0) {
          finish({ ...run, gold: run.gold + 10 });
          return;
        }
        const pick = pool[Math.floor(Math.random() * pool.length)].id;
        const withRelic = addRelic({ ...run, gold: Math.max(0, run.gold - cost) }, pick);
        sfx("coin");
        finish(withRelic);
        return;
      }
      case "none":
      default:
        finish(run);
    }
  };

  /* ── 렌더 ── */
  if (screen === "title") {
    return (
      <>
        <TitleScreen onStart={() => setScreen("select")} onCodex={() => setCodex(true)} />
        {codex ? <CodexModal onClose={() => setCodex(false)} /> : null}
      </>
    );
  }

  if (screen === "select" || !run) {
    return (
      <>
        <CharacterSelect onPick={startRun} onBack={() => setScreen("title")} />
        {codex ? <CodexModal onClose={() => setCodex(false)} /> : null}
      </>
    );
  }

  const actMeta = actMapOf(run.map, run.act);

  return (
    <>
      {screen === "map" ? (
        <MapScreen
          run={run}
          onEnter={enterNode}
          onDeck={() => setModal({ cards: run.deck, title: "내 덱" })}
          onCodex={() => setCodex(true)}
          onMute={toggleMute}
          muted={muted}
        />
      ) : null}

      {screen === "battle" && combat ? (
        <BattleScreen
          combat={combat}
          charId={run.char}
          actLabel={`${actMeta.name} · ${run.floorInAct}층`}
          floorLabel={node?.title ?? currentActName(run)}
          onPlay={handlePlay}
          onEndTurn={handleEndTurn}
          onOpenDeck={(cards, title) => setModal({ cards, title, emptyText: "아직 카드가 없다" })}
          onUsePotion={handleUsePotion}
          onDiscardPotion={handleDiscardPotion}
          onMute={toggleMute}
          onCodex={() => setCodex(true)}
          muted={muted}
        />
      ) : null}

      {screen === "reward" ? (
        <RewardScreen
          gold={rewardGold}
          choices={rewards}
          potion={rewardPotion}
          potionFull={run.potions.length >= potionSlotsFor(run.relics)}
          onPick={pickReward}
          onTakePotion={takeRewardPotion}
          onSkip={afterBattle}
        />
      ) : null}

      {screen === "bossRelic" ? (
        <BossRelicScreen act={run.act} relics={bossChoices} healAmount={Math.round(run.maxHp * 0.25)} onPick={pickBossRelic} />
      ) : null}

      {screen === "shop" ? (
        <ShopScreen run={run} stock={stock} onBuy={buyItem} onLeave={advance} onMute={toggleMute} muted={muted} />
      ) : null}

      {screen === "rest" ? (
        <RestScreen run={run} healAmount={restHealAmount(run)} onHeal={restHeal} onSmith={restSmith} onSkip={advance} />
      ) : null}

      {screen === "event" ? (
        <EventScreen kind={eventKind} run={run} act={run.act} onOption={handleEvent} onMute={toggleMute} muted={muted} />
      ) : null}

      {screen === "result" ? (
        <ResultScreen
          run={run}
          victory={victory}
          onRestart={() => {
            setVictory(false);
            setCombat(null);
            setScreen("select");
          }}
          onTitle={() => {
            setVictory(false);
            setCombat(null);
            setRun(null);
            setScreen("title");
          }}
        />
      ) : null}

      {modal ? (
        <DeckModal
          cards={modal.cards}
          title={modal.title}
          selectLabel={modal.selectLabel}
          emptyText={modal.emptyText}
          onClose={() => setModal(null)}
          onSelect={modal.onSelect}
        />
      ) : null}

      {codex ? <CodexModal onClose={() => setCodex(false)} /> : null}

      {/* 막 전환 · 보스 등장 배너 */}
      {banner ? (
        <div key={banner.id} className="anim-boss-banner pointer-events-none fixed inset-x-0 top-[18%] z-[70] flex flex-col items-center px-4">
          <div className="mb-2 h-[2px] w-40 anim-boss-line" style={{ background: banner.color, boxShadow: `0 0 12px ${banner.color}` }} />
          <div className="text-[10px] tracking-[0.42em]" style={{ color: banner.color }}>
            {banner.kicker}
          </div>
          <div
            className="mt-1 max-w-[92vw] truncate px-4 py-2 text-center font-arcade text-[19px] text-white sm:text-[26px]"
            style={{ background: "rgba(8,9,16,0.72)", boxShadow: `inset 0 0 0 2px ${banner.color}88, 0 0 26px ${banner.color}55` }}
          >
            {banner.title}
          </div>
          <div className="mt-1.5 max-w-[86vw] text-center text-[11px] leading-relaxed text-white/70">{banner.sub}</div>
          <div className="mt-2 h-[2px] w-40 anim-boss-line" style={{ background: banner.color, boxShadow: `0 0 12px ${banner.color}` }} />
        </div>
      ) : null}

      {/* 보유 포션은 맵·상점 화면 상단에서 확인한다 */}
    </>
  );
}
