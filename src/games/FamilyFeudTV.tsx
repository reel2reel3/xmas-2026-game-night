import React, { useEffect, useMemo, useState } from 'react';
import { Flame, Sparkles, Timer, Trophy, Zap } from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
import {
  FAMILY_FEUD_ROUNDS,
  FAST_MONEY_SETS,
  type FastMoneySet,
  type FeudRound,
} from '../data/familyFeud';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface FastMoneyEntry {
  answerText: string;
  points: number;
  revealed: boolean;
}

export interface FeudGameData {
  mode: 'survey' | 'fast-money';
  roundId: string;
  revealedIndices: number[];
  strikes: number;
  strikeOverlayId: number;
  strikeOverlayCount: number;
  stealMode: boolean;
  multiplier: 1 | 2 | 3;
  awardedToId: string | null;
  fastMoneySetId: string;
  fastMoneyEntries: FastMoneyEntry[];
  fastMoneyTimerSeconds: number;
  fastMoneyTimerRunning: boolean;
  fastMoneyTimerEndsAt: number | null;
  fastMoneyGoal: number;
}

export function createDefaultFeudData(): FeudGameData {
  return {
    mode: 'survey',
    roundId: FAMILY_FEUD_ROUNDS[0].id,
    revealedIndices: [],
    strikes: 0,
    strikeOverlayId: 0,
    strikeOverlayCount: 0,
    stealMode: false,
    multiplier: 1,
    awardedToId: null,
    fastMoneySetId: FAST_MONEY_SETS[0].id,
    fastMoneyEntries: Array.from({ length: 5 }, () => ({
      answerText: '',
      points: 0,
      revealed: false,
    })),
    fastMoneyTimerSeconds: 20,
    fastMoneyTimerRunning: false,
    fastMoneyTimerEndsAt: null,
    fastMoneyGoal: 200,
  };
}

export function getFeudData(gameData: Record<string, any>): FeudGameData {
  const defaults = createDefaultFeudData();
  const raw = gameData?.feud;
  if (!raw) return defaults;
  return {
    ...defaults,
    ...raw,
    revealedIndices: Array.isArray(raw.revealedIndices) ? raw.revealedIndices : [],
    fastMoneyEntries:
      Array.isArray(raw.fastMoneyEntries) && raw.fastMoneyEntries.length === 5
        ? raw.fastMoneyEntries
        : defaults.fastMoneyEntries,
  };
}

export const FamilyFeudTV: React.FC<GameViewProps> = ({ state }) => {
  const feud = useMemo(() => getFeudData(state.gameData), [state.gameData]);

  const currentRound: FeudRound = useMemo(
    () => FAMILY_FEUD_ROUNDS.find((r) => r.id === feud.roundId) ?? FAMILY_FEUD_ROUNDS[0],
    [feud.roundId]
  );

  const currentFastMoneySet: FastMoneySet = useMemo(
    () => FAST_MONEY_SETS.find((s) => s.id === feud.fastMoneySetId) ?? FAST_MONEY_SETS[0],
    [feud.fastMoneySetId]
  );

  // Giant X / XX / XXX overlay trigger
  const [visibleStrikeCount, setVisibleStrikeCount] = useState<number>(0);

  useEffect(() => {
    if (feud.strikeOverlayId > 0 && feud.strikeOverlayCount > 0) {
      setVisibleStrikeCount(feud.strikeOverlayCount);
      const timer = window.setTimeout(() => {
        setVisibleStrikeCount(0);
      }, 2100);
      return () => window.clearTimeout(timer);
    }
  }, [feud.strikeOverlayId, feud.strikeOverlayCount]);

  // Synced Fast Money countdown display
  const [displaySeconds, setDisplaySeconds] = useState<number>(feud.fastMoneyTimerSeconds);

  useEffect(() => {
    if (!feud.fastMoneyTimerRunning || !feud.fastMoneyTimerEndsAt) {
      setDisplaySeconds(feud.fastMoneyTimerSeconds);
      return;
    }
    const updateTick = () => {
      const remaining = Math.max(0, Math.ceil((feud.fastMoneyTimerEndsAt! - Date.now()) / 1000));
      setDisplaySeconds(remaining);
    };
    updateTick();
    const interval = window.setInterval(updateTick, 150);
    return () => window.clearInterval(interval);
  }, [feud.fastMoneyTimerRunning, feud.fastMoneyTimerEndsAt, feud.fastMoneyTimerSeconds]);

  const roundBank = useMemo(() => {
    const base = feud.revealedIndices.reduce((sum, idx) => {
      const ans = currentRound.answers[idx];
      return sum + (ans ? ans.points : 0);
    }, 0);
    return base * feud.multiplier;
  }, [feud.revealedIndices, feud.multiplier, currentRound]);

  const fastMoneyTotal = useMemo(
    () =>
      feud.fastMoneyEntries.reduce(
        (sum, entry) => sum + (entry.revealed ? Number(entry.points) || 0 : 0),
        0
      ),
    [feud.fastMoneyEntries]
  );

  const awardedContestant = useMemo(
    () => state.contestants.find((c) => c.id === feud.awardedToId) ?? null,
    [state.contestants, feud.awardedToId]
  );

  // Build classic 8-slot 2-column layout (1-4 left, 5-8 right)
  const leftSlots = [0, 1, 2, 3];
  const rightSlots = [4, 5, 6, 7];

  if (feud.mode === 'fast-money') {
    const goalMet = fastMoneyTotal >= feud.fastMoneyGoal;

    return (
      <div className="relative flex w-full flex-col items-center justify-center gap-2.5 px-4 py-2 select-none">
        {/* Header */}
        <div className="flex w-full max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-lg shadow-[#F5C542]/30">
              <Zap className="h-6 w-6 fill-current" />
            </div>
            <div>
              <p className="text-[11px] font-bold tracking-[0.25em] text-[#F5C542] uppercase">
                Family Feud • Bonus Round
              </p>
              <h1 className="font-display text-2xl font-black tracking-wide text-gold-gradient xl:text-3xl">
                FAST MONEY — {currentFastMoneySet.title}
              </h1>
            </div>
          </div>

          {/* 20s Countdown Clock */}
          <div
            className={`flex items-center gap-2.5 rounded-2xl border-2 px-5 py-2 shadow-2xl transition-all ${
              displaySeconds <= 5 && feud.fastMoneyTimerRunning
                ? 'border-[#E62E38] bg-[#C81D25]/25 text-[#FFE28A] animate-pulse'
                : 'border-[#F5C542]/60 bg-[#070A1A]/90 text-[#F5C542]'
            }`}
          >
            <Timer className="h-6 w-6" />
            <span className="font-mono-score text-4xl font-black leading-none xl:text-5xl">
              {String(displaySeconds).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* 5-Row Fast Money Scoreboard */}
        <div className="w-full max-w-5xl rounded-3xl border-2 border-[#F5C542]/60 bg-gradient-to-b from-[#141C3A]/95 to-[#070A1A]/98 p-4 shadow-[0_0_50px_rgba(245,197,66,0.2)]">
          <div className="flex flex-col gap-2">
            {feud.fastMoneyEntries.map((entry, idx) => {
              const isRevealed = entry.revealed;
              return (
                <div
                  key={idx}
                  className="grid grid-cols-[44px_1fr_92px] items-center gap-2.5 rounded-xl border border-[#F5C542]/30 bg-[#0B1026]/90 p-1.5 shadow-inner"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-gradient-to-b from-[#F5C542] to-[#C8941A] font-mono-score text-xl font-black text-[#0B1026] xl:h-13 xl:w-13 xl:text-2xl">
                    {idx + 1}
                  </div>
                  <div className="flex h-11 items-center overflow-hidden rounded-lg bg-[#0F1736] px-4 border border-white/10 xl:h-13">
                    {isRevealed ? (
                      <span className="truncate text-xl font-extrabold tracking-wide text-white uppercase xl:text-2xl animate-strike-pop">
                        {entry.answerText || '—'}
                      </span>
                    ) : (
                      <div className="flex items-center gap-2 text-slate-500">
                        <span className="h-2 w-36 rounded-full bg-slate-700/60" />
                      </div>
                    )}
                  </div>
                  <div
                    className={`flex h-11 items-center justify-center rounded-lg border font-mono-score text-2xl font-black transition-all duration-300 xl:h-13 xl:text-3xl ${
                      isRevealed
                        ? entry.points > 0
                          ? 'border-[#F5C542] bg-gradient-to-b from-[#1B7A4E] to-[#115234] text-[#FFE28A] shadow-lg shadow-[#1B7A4E]/40'
                          : 'border-[#C81D25]/60 bg-[#C81D25]/30 text-red-200'
                        : 'border-white/10 bg-[#070A1A] text-slate-600'
                    }`}
                  >
                    {isRevealed ? entry.points : '—'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Total Bar */}
          <div className="mt-3 flex items-center justify-between rounded-2xl border-2 border-[#F5C542]/70 bg-gradient-to-r from-[#0B1026] via-[#18224A] to-[#0B1026] px-5 py-2.5">
            <div className="flex items-center gap-3">
              <Trophy
                className={`h-7 w-7 ${goalMet ? 'text-[#F5C542] animate-bounce' : 'text-slate-400'}`}
              />
              <div>
                <p className="text-[11px] font-bold tracking-[0.2em] text-slate-300 uppercase">
                  Fast Money Target: {feud.fastMoneyGoal} Points
                </p>
                <p className="text-base font-bold text-[#FFE28A]">
                  {goalMet
                    ? '🎉 GRAND PRIZE WINNER! 200+ POINTS!'
                    : `${Math.max(0, feud.fastMoneyGoal - fastMoneyTotal)} points to win`}
                </p>
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                TOTAL
              </span>
              <span
                className={`font-mono-score text-4xl font-black xl:text-5xl ${
                  goalMet ? 'text-[#25A168]' : 'text-[#F5C542]'
                }`}
              >
                {fastMoneyTotal}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // === CLASSIC SURVEY MODE ===
  const renderTile = (slotIdx: number) => {
    const answer = currentRound.answers[slotIdx];
    const isRevealed = feud.revealedIndices.includes(slotIdx);

    if (!answer) {
      return (
        <div
          key={slotIdx}
          className="h-16 xl:h-20 rounded-xl border border-[#F5C542]/15 bg-[#070A1A]/75 shadow-inner flex items-center justify-center"
        >
          <div className="h-1.5 w-16 rounded-full bg-white/5" />
        </div>
      );
    }

    return (
      <div key={slotIdx} className="perspective-1000 h-16 xl:h-20 w-full">
        <div
          className={`relative h-full w-full transform-style-3d flip-transition ${
            isRevealed ? 'rotate-x-180' : ''
          }`}
        >
          {/* FRONT: Hidden Numbered Tile */}
          <div className="backface-hidden absolute inset-0 flex items-center justify-center rounded-xl border-2 border-[#F5C542]/70 bg-gradient-to-b from-[#1A2B6B] via-[#122052] to-[#0B1438] shadow-[inset_0_2px_12px_rgba(255,255,255,0.16),0_6px_18px_rgba(0,0,0,0.45)]">
            <div className="flex h-10 w-16 items-center justify-center rounded-full border-2 border-[#F5C542]/80 bg-gradient-to-b from-[#0E1842] to-[#070D28] shadow-inner xl:h-11 xl:w-18">
              <span className="font-mono-score text-2xl font-black text-[#FFE28A] drop-shadow xl:text-3xl">
                {slotIdx + 1}
              </span>
            </div>
          </div>

          {/* BACK: Revealed Answer + Point Badge */}
          <div className="backface-hidden rotate-x-180 absolute inset-0 flex items-center justify-between overflow-hidden rounded-xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#13295E] via-[#1D3E8A] to-[#13295E] pl-4 pr-1.5 shadow-[0_0_25px_rgba(245,197,66,0.35)]">
            <span className="truncate pr-3 text-lg font-extrabold tracking-wide text-white uppercase drop-shadow md:text-xl xl:text-2xl">
              {answer.text}
            </span>
            <div className="flex h-12 w-14 shrink-0 items-center justify-center rounded-lg border-2 border-[#FFE28A]/80 bg-gradient-to-b from-[#F5C542] to-[#C8941A] shadow-lg xl:h-15 xl:w-18">
              <span className="font-mono-score text-xl font-black text-[#0B1026] xl:text-2xl">
                {answer.points}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-2.5 px-4 py-2 select-none">
      {/* Top Bar: Bank Counter + Strikes + Multiplier */}
      <div className="flex w-full max-w-6xl items-center justify-between gap-4">
        {/* Strikes Indicator */}
        <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-[#070A1A]/80 px-3 py-1.5">
          {[1, 2, 3].map((n) => {
            const active = feud.strikes >= n;
            return (
              <div
                key={n}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border-2 font-black text-xl transition-all duration-300 xl:h-10 xl:w-10 ${
                  active
                    ? 'border-[#FF5C63] bg-[#C81D25] text-white shadow-[0_0_18px_rgba(200,29,37,0.85)] scale-105'
                    : 'border-white/10 bg-[#141C3A]/60 text-slate-600'
                }`}
              >
                ✕
              </div>
            );
          })}
        </div>

        {/* Center Live Round Bank */}
        <div className="relative flex flex-col items-center">
          <div className="flex items-center gap-3 rounded-2xl border-2 border-[#F5C542] bg-gradient-to-b from-[#192554] to-[#080D24] px-8 py-1.5 shadow-[0_0_35px_rgba(245,197,66,0.35)]">
            <span className="text-xs font-extrabold tracking-[0.25em] text-[#FFE28A] uppercase">
              ROUND BANK
            </span>
            <span className="font-mono-score text-4xl font-black text-gold-gradient xl:text-5xl">
              {roundBank}
            </span>
            {feud.multiplier > 1 && (
              <span className="rounded-lg bg-[#C81D25] px-2 py-0.5 text-sm font-black text-white shadow">
                {feud.multiplier}×
              </span>
            )}
          </div>
        </div>

        {/* Round Info Badge */}
        <div className="hidden items-center gap-2 rounded-2xl border border-[#F5C542]/30 bg-[#070A1A]/80 px-3.5 py-2 md:flex">
          <Sparkles className="h-4 w-4 text-[#F5C542]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#FFE28A]">
            {currentRound.answers.length} Answers
          </span>
        </div>
      </div>

      {/* Steal Mode Banner */}
      {feud.stealMode && (
        <div className="flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#C81D25] via-[#E62E38] to-[#C81D25] px-6 py-1 shadow-[0_0_30px_rgba(200,29,37,0.8)] animate-pulse">
          <Flame className="h-5 w-5 text-[#FFE28A]" />
          <span className="text-base font-black tracking-[0.22em] text-white uppercase xl:text-lg">
            STEAL OPPORTUNITY!
          </span>
          <Flame className="h-5 w-5 text-[#FFE28A]" />
        </div>
      )}

      {/* Awarded Celebration Banner */}
      {awardedContestant && (
        <div className="flex items-center gap-2.5 rounded-full border-2 border-[#F5C542] bg-[#1B7A4E]/90 px-6 py-1 shadow-[0_0_25px_rgba(27,122,78,0.7)] animate-strike-pop">
          <Trophy className="h-5 w-5 text-[#FFE28A]" />
          <span className="text-base font-black tracking-wide text-white xl:text-lg">
            {awardedContestant.avatar} {awardedContestant.name} WINS {roundBank} POINTS!
          </span>
        </div>
      )}

      {/* Survey Question Banner */}
      <div className="w-full max-w-5xl text-center">
        <h2 className="font-display text-xl font-bold leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] md:text-2xl xl:text-3xl">
          “{currentRound.question}”
        </h2>
      </div>

      {/* Classic Gold-Bordered 2-Column Flip-Tile Board */}
      <div className="w-full max-w-6xl rounded-[1.75rem] border-4 border-[#F5C542] bg-gradient-to-b from-[#16204A] via-[#0B1230] to-[#070B1E] p-3.5 shadow-[0_0_55px_rgba(245,197,66,0.22),inset_0_0_30px_rgba(0,0,0,0.65)] xl:p-5">
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 md:gap-4">
          <div className="flex flex-col gap-2.5">{leftSlots.map((idx) => renderTile(idx))}</div>
          <div className="flex flex-col gap-2.5">{rightSlots.map((idx) => renderTile(idx))}</div>
        </div>
      </div>

      {/* Giant Animated Red X / XX / XXX Strike Overlay */}
      {visibleStrikeCount > 0 && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
          <div className="flex items-center gap-6 animate-strike-pop">
            {Array.from({ length: visibleStrikeCount }).map((_, i) => (
              <div
                key={i}
                className="flex h-44 w-44 items-center justify-center rounded-3xl border-[8px] border-[#FFE28A] bg-gradient-to-b from-[#E62E38] to-[#991118] shadow-[0_0_80px_rgba(230,46,56,0.95)] md:h-56 md:w-56"
              >
                <span className="text-[8rem] font-black leading-none text-white drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)] md:text-[10rem]">
                  ✕
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
