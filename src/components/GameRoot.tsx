"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import TitleScreen from "./TitleScreen";
import CharacterSelect from "./CharacterSelect";
import MapScreen, { type FloorMode } from "./MapScreen";
import BattleScreen from "./BattleScreen";
import RewardScreen from "./RewardScreen";
import ShopScreen from "./ShopScreen";
import EventScreen, { type EventAction, type EventKind } from "./EventScreen";
import ResultScreen from "./ResultScreen";
import DeckModal from "./DeckModal";
import { battleGold, createRun, floorInfo, rollRewards, rollShop, type CardChoice, type ShopItem } from "@/game/run";
import { createCombat, endTurn, makeInst, playCard } from "@/game/engine";
import { CARDS } from "@/game/cards";
import type { CardInstance, CharId, CombatState, RunState } from "@/game/types";
import { initAudio, isMuted, setMuted as setAudioMuted, sfx } from "@/game/audio";

type Screen = "title" | "select" | "map" | "battle" | "reward" | "shop" | "event" | "result";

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
  const [battleFloor, setBattleFloor] = useState(1);
  const [rewards, setRewards] = useState<CardChoice[]>([]);
  const [rewardGold, setRewardGold] = useState(0);
  const [stock, setStock] = useState<ShopItem[]>([]);
  const [eventKind, setEventKind] = useState<EventKind>("osha");
  const [modal, setModal] = useState<ModalState | null>(null);
  const [muted, setMutedState] = useState(false);
  const [victory, setVictory] = useState(false);

  const resolvedRef = useRef(false);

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
    setScreen("map");
  };

  const advanceFloor = () => {
    setRun((prev) => (prev ? { ...prev, floor: Math.min(prev.maxFloor, prev.floor + 1) } : prev));
    setScreen("map");
  };

  /* ── 노드 진입 ── */
  const enterFloor = (floor: number, mode: FloorMode) => {
    if (!run) return;
    sfx("click");
    if (floor === 3) {
      setStock(rollShop(run.char, Date.now(), run.relics));
      setScreen("shop");
      return;
    }
    if (floor === 2 && mode === "event") {
      setEventKind(Math.random() < 0.5 ? "osha" : "dansimi");
      setScreen("event");
      return;
    }
    const info = floorInfo(floor);
    if (!info.enemies) return;
    resolvedRef.current = false;
    setBattleFloor(floor);
    setCombat(
      createCombat({
        char: run.char,
        deck: run.deck,
        enemyKeys: info.enemies,
        seed: Date.now() >>> 0,
        hp: run.hp,
        maxHp: run.maxHp,
        relics: run.relics,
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

  const winBattle = useCallback(
    (state: CombatState, floor: number) => {
      if (!run) return;
      const bonus = run.relics.includes("badge") ? 10 : 0;
      const gold = battleGold(floor) + bonus + state.goldEarned;
      setRewardGold(gold);
      setRewards(rollRewards(run.char, Date.now(), 3));
      setRun((prev) =>
        prev
          ? {
              ...prev,
              hp: Math.max(1, state.player.hp),
              gold: prev.gold + gold,
              battlesWon: prev.battlesWon + 1,
            }
          : prev,
      );
      sfx("coin");
      setScreen("reward");
    },
    [run],
  );

  const loseBattle = useCallback((state: CombatState) => {
    setRun((prev) => (prev ? { ...prev, hp: 0, dead: true } : prev));
    setVictory(false);
    setScreen("result");
    sfx("lose");
    void state;
  }, []);

  useEffect(() => {
    if (!combat || resolvedRef.current) return;
    if (combat.phase === "won") {
      resolvedRef.current = true;
      winBattle(combat, battleFloor);
    } else if (combat.phase === "lost") {
      resolvedRef.current = true;
      loseBattle(combat);
    }
  }, [combat, battleFloor, winBattle, loseBattle]);

  // 3장 제한 규칙 등 강제 턴 종료
  useEffect(() => {
    if (!combat || combat.phase !== "player" || !combat.forcedEnd) return;
    const t = setTimeout(() => {
      setCombat((prev) => (prev && prev.forcedEnd && prev.phase === "player" ? endTurn(prev) : prev));
    }, 850);
    return () => clearTimeout(t);
  }, [combat]);

  /* ── 보상 ── */
  const finishReward = () => {
    if (battleFloor >= 5) {
      setRun((prev) => (prev ? { ...prev, cleared: true, score: prev.battlesWon * 100 + prev.gold + 500 } : prev));
      setVictory(true);
      setScreen("result");
      return;
    }
    advanceFloor();
  };

  const pickReward = (choice: CardChoice) => {
    sfx("card");
    setRun((prev) => (prev ? { ...prev, deck: [...prev.deck, makeInst(choice.def.id, choice.upgraded, `${choice.def.id}-r${Date.now()}`)] } : prev));
    finishReward();
  };

  /* ── 상점 ── */
  const buyItem = (index: number) => {
    if (!run) return;
    const item = stock[index];
    if (!item || item.sold || run.gold < item.price) return;
    sfx(item.kind === "card" ? "card" : "coin");
    setStock((prev) => prev.map((s, i) => (i === index ? { ...s, sold: true } : s)));
    setRun((prev) => {
      if (!prev) return prev;
      if (item.kind === "card") {
        return { ...prev, gold: prev.gold - item.price, deck: [...prev.deck, makeInst(item.id, !!item.upgraded, `${item.id}-s${Date.now()}`)] };
      }
      if (item.kind === "relic") {
        return { ...prev, gold: prev.gold - item.price, relics: [...prev.relics, item.id] };
      }
      return { ...prev, gold: prev.gold - item.price, hp: Math.min(prev.maxHp, prev.hp + 15) };
    });
  };

  /* ── 이벤트 ── */
  const handleEvent = (action: EventAction) => {
    if (!run) return;
    if (action === "maxhp") {
      sfx("heal");
      setRun({ ...run, maxHp: run.maxHp + 8, hp: Math.min(run.maxHp + 8, run.hp + 8) });
      advanceFloor();
      return;
    }
    if (action === "gold") {
      sfx("coin");
      setRun({ ...run, gold: run.gold + 25 });
      advanceFloor();
      return;
    }
    if (action === "heal") {
      sfx("heal");
      setRun({ ...run, hp: Math.min(run.maxHp, run.hp + 12) });
      advanceFloor();
      return;
    }
    if (action === "upgrade") {
      setModal({
        cards: run.deck,
        title: "강화할 카드 선택",
        selectLabel: "강화(+)할 카드를 클릭하세요. 이미 강화된 카드는 제외됩니다.",
        onSelect: (i) => {
          const target = run.deck[i];
          if (!target || target.upgraded) return;
          sfx("card");
          setRun({ ...run, deck: run.deck.map((c, ci) => (ci === i ? { ...c, upgraded: true } : c)) });
          setModal(null);
          advanceFloor();
        },
      });
      return;
    }
    if (action === "remove") {
      setModal({
        cards: run.deck,
        title: "삭제할 카드 선택",
        selectLabel: "삭제할 카드를 클릭하세요. 되돌릴 수 없습니다.",
        onSelect: (i) => {
          sfx("hit");
          setRun({ ...run, deck: run.deck.filter((_, ci) => ci !== i) });
          setModal(null);
          advanceFloor();
        },
      });
    }
  };

  /* ── 렌더 ── */
  if (screen === "title") {
    return <TitleScreen onStart={() => setScreen("select")} />;
  }

  if (screen === "select" || !run) {
    return <CharacterSelect onPick={startRun} onBack={() => setScreen("title")} />;
  }

  return (
    <>
      {screen === "map" ? (
        <MapScreen run={run} onEnter={enterFloor} onDeck={() => setModal({ cards: run.deck, title: "내 덱" })} onMute={toggleMute} muted={muted} />
      ) : null}

      {screen === "battle" && combat ? (
        <BattleScreen
          combat={combat}
          charId={run.char}
          floorLabel={floorInfo(battleFloor).title}
          onPlay={handlePlay}
          onEndTurn={handleEndTurn}
          onOpenDeck={(cards, title) => setModal({ cards, title, emptyText: "아직 카드가 없다" })}
          onMute={toggleMute}
          muted={muted}
        />
      ) : null}

      {screen === "reward" ? (
        <RewardScreen gold={rewardGold} choices={rewards} onPick={pickReward} onSkip={finishReward} isBoss={battleFloor >= 5} />
      ) : null}

      {screen === "shop" ? (
        <ShopScreen run={run} stock={stock} onBuy={buyItem} onLeave={advanceFloor} onMute={toggleMute} muted={muted} />
      ) : null}

      {screen === "event" ? <EventScreen kind={eventKind} run={run} onOption={handleEvent} onMute={toggleMute} muted={muted} /> : null}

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
    </>
  );
}
