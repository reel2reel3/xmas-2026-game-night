import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, Dices, ListChecks, Sparkles } from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
import { SCATTERGORIES_LISTS, type ScattergoriesList } from '../data/partyExtras';
import { SUDDEN_DEATH_SCATTERGORIES } from '../data/suddenDeath';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export const SCATTERGORIES_LETTERS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J',
  'K', 'L', 'M', 'N', 'O', 'P', 'R', 'S', 'T', 'W',
] as const;

export interface ScattergoriesData {
  listId: string;
  letter: string;
  spinning: boolean;
  spinNonce: number;
  timerTotal: number;
  timerEndAt: number | null;
  timerPausedLeft: number | null;
  timerRemainingAtSync?: number | null;
  timerSyncId?: number | null;
  submissions: Record<string, string[]>;
  goodVotes?: Record<string, number[]>;
  goodVotesLocked?: Record<string, boolean>;
  rejectedKeys: Record<string, boolean>;
  bonusKeys: Record<string, boolean>;
  revealAnswersOnTV: boolean;
  revealedCategoryIndices: number[];
  focusedCategoryIndex?: number | null;
  roundScored: boolean;
  boardRevealed: boolean;
}

export const DEFAULT_SCATTERGORIES_DATA: ScattergoriesData = {
  listId: SCATTERGORIES_LISTS[0]?.id ?? 'scat-1',
  letter: 'S',
  spinning: false,
  spinNonce: 0,
  timerTotal: 60,
  timerEndAt: null,
  timerPausedLeft: null,
  submissions: {},
  goodVotes: {},
  goodVotesLocked: {},
  rejectedKeys: {},
  bonusKeys: {},
  revealAnswersOnTV: false,
  revealedCategoryIndices: [],
  focusedCategoryIndex: null,
  roundScored: false,
  boardRevealed: false,
};

export interface JudgedAnswer {
  contestantId: string;
  answer: string;
  isDuplicate: boolean;
  isRejected: boolean;
  isBonus: boolean;
  isVotedGood: boolean;
  offLetter: boolean;
  points: number;
}

export function judgeScattergoriesAnswers(
  data: ScattergoriesData,
  contestantIds: string[]
): {
  byCategory: JudgedAnswer[][];
  totals: Record<string, number>;
} {
  const submissions = data.submissions || {};
  const goodVotes = data.goodVotes || {};
  const anyPlayerVoted = Object.keys(goodVotes).length > 0;
  const rejected = data.rejectedKeys || {};
  const bonus = data.bonusKeys || {};
  const targetLetter = (data.letter || '').trim().toUpperCase();

  const byCategory: JudgedAnswer[][] = [];
  const totals: Record<string, number> = {};
  for (const cid of contestantIds) totals[cid] = 0;

  for (let catIdx = 0; catIdx < 6; catIdx++) {
    const counts = new Map<string, number>();
    for (const cid of contestantIds) {
      const raw = (submissions[cid]?.[catIdx] ?? '').trim();
      if (!raw) continue;
      const key = `${cid}:${catIdx}`;
      if (rejected[key]) continue;
      const norm = raw.toLowerCase();
      counts.set(norm, (counts.get(norm) ?? 0) + 1);
    }

    const row: JudgedAnswer[] = [];
    for (const cid of contestantIds) {
      const answer = (submissions[cid]?.[catIdx] ?? '').trim();
      if (!answer) continue;
      const key = `${cid}:${catIdx}`;
      const isRejected = Boolean(rejected[key]);
      const isDuplicate = !isRejected && (counts.get(answer.toLowerCase()) ?? 0) > 1;
      const playerVotes = goodVotes[cid];
      const isVotedGood = Array.isArray(playerVotes)
        ? playerVotes.includes(catIdx)
        : !anyPlayerVoted;
      const isBonus = !isRejected && !isDuplicate && isVotedGood && Boolean(bonus[key]);
      const offLetter =
        Boolean(targetLetter) && !answer.toUpperCase().startsWith(targetLetter);
      const points = isRejected || isDuplicate || !isVotedGood ? 0 : isBonus ? 2 : 1;
      totals[cid] = (totals[cid] ?? 0) + points;
      row.push({
        contestantId: cid,
        answer,
        isDuplicate,
        isRejected,
        isBonus,
        isVotedGood,
        offLetter,
        points,
      });
    }
    byCategory.push(row);
  }

  return { byCategory, totals };
}

export const ScattergoriesTV: React.FC<GameViewProps> = ({ state }) => {
  const data: ScattergoriesData = {
    ...DEFAULT_SCATTERGORIES_DATA,
    ...(state.gameData?.scattergories || {}),
  };

  const [now, setNow] = useState(() => Date.now());
  const [displayLetter, setDisplayLetter] = useState(data.letter);
  const [localEndAt, setLocalEndAt] = useState<number | null>(null);
  const lastSyncIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!data.timerEndAt) {
      setLocalEndAt(null);
      lastSyncIdRef.current = null;
      return;
    }
    if (
      typeof data.timerSyncId === 'number' &&
      typeof data.timerRemainingAtSync === 'number'
    ) {
      if (lastSyncIdRef.current !== data.timerSyncId) {
        lastSyncIdRef.current = data.timerSyncId;
        const target = Date.now() + Math.max(0, data.timerRemainingAtSync) * 1000;
        setLocalEndAt(target);
        setNow(Date.now());
      }
    } else {
      setLocalEndAt(data.timerEndAt);
      setNow(Date.now());
    }
  }, [data.timerEndAt, data.timerSyncId, data.timerRemainingAtSync]);

  // Rapidly cycle letter display while spinning
  useEffect(() => {
    if (!data.spinning) {
      setDisplayLetter(data.letter);
      return;
    }
    let idx = Math.floor(Math.random() * SCATTERGORIES_LETTERS.length);
    const id = window.setInterval(() => {
      idx = (idx + 1) % SCATTERGORIES_LETTERS.length;
      setDisplayLetter(SCATTERGORIES_LETTERS[idx]);
    }, 65);
    return () => window.clearInterval(id);
  }, [data.spinning, data.letter, data.spinNonce]);

  useEffect(() => {
    if (!localEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 80);
    return () => window.clearInterval(id);
  }, [localEndAt]);

  const currentList: ScattergoriesList | undefined = useMemo(() => {
    return (
      SCATTERGORIES_LISTS.find((l) => l.id === data.listId) ??
      SUDDEN_DEATH_SCATTERGORIES.find((l) => l.id === data.listId) ??
      SCATTERGORIES_LISTS[0]
    );
  }, [data.listId]);

  const secondsLeft = useMemo(() => {
    if (localEndAt) {
      const refNow = Math.max(now, Date.now());
      return Math.max(0, Math.ceil((localEndAt - refNow) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [localEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const exactPct = useMemo(() => {
    const totalMs = Math.max(1, data.timerTotal) * 1000;
    if (localEndAt) {
      const refNow = Math.max(now, Date.now());
      return Math.max(0, Math.min(100, ((localEndAt - refNow) / totalMs) * 100));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(
        0,
        Math.min(100, (data.timerPausedLeft / Math.max(1, data.timerTotal)) * 100)
      );
    }
    return 100;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const isUrgent = data.timerEndAt !== null && secondsLeft <= 10 && secondsLeft > 0;
  const isTimeUp = data.timerEndAt !== null && secondsLeft === 0;

  const submittedIds = useMemo(
    () =>
      Object.keys(data.submissions || {}).filter((id) =>
        (data.submissions[id] || []).some((a) => a.trim().length > 0)
      ),
    [data.submissions]
  );

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  const revealedIndices = data.revealedCategoryIndices || [];
  const revealedSet = useMemo(
    () => new Set(revealedIndices),
    [data.revealedCategoryIndices]
  );
  const anyRevealed = data.revealAnswersOnTV || revealedSet.size > 0;

  // When host reveals answers one at a time (not Reveal All), spotlight only that single category on TV
  const spotlightIdx: number | null = useMemo(() => {
    if (data.revealAnswersOnTV) return null;
    if (
      typeof data.focusedCategoryIndex === 'number' &&
      data.focusedCategoryIndex >= 0 &&
      data.focusedCategoryIndex < currentList.categories.length
    ) {
      return data.focusedCategoryIndex;
    }
    if (revealedIndices.length > 0) {
      const last = revealedIndices[revealedIndices.length - 1];
      if (typeof last === 'number' && last >= 0 && last < currentList.categories.length) {
        return last;
      }
    }
    return null;
  }, [data.revealAnswersOnTV, data.focusedCategoryIndex, revealedIndices, currentList.categories.length]);

  const judged = useMemo(
    () => judgeScattergoriesAnswers(data, submittedIds),
    [data, submittedIds]
  );

  if (!currentList) return null;

  const showFullScreenSpotlight =
    data.boardRevealed &&
    spotlightIdx !== null &&
    !data.revealAnswersOnTV &&
    !data.roundScored;

  const fullScreenSpotlightOverlay =
    showFullScreenSpotlight && spotlightIdx !== null && typeof document !== 'undefined'
      ? createPortal(
          (() => {
            const cat = currentList.categories[spotlightIdx];
            const answers = judged.byCategory[spotlightIdx] ?? [];
            return (
              <div className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#070B1E] via-[#141C3A] to-[#0B1026] p-6 text-white md:p-10">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(245,197,66,0.18),transparent_60%)]" />

                {/* Top Header: Letter + Category + 1..6 Progress */}
                <div className="relative z-10 flex w-full max-w-7xl flex-col gap-4 border-b border-white/15 pb-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase">
                        <ListChecks className="h-3.5 w-3.5 text-[#F5C542]" />
                        Scattergories
                      </span>
                      <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-4 py-1 text-sm font-black text-[#0B1026]">
                        Letter: {data.letter}
                      </span>
                      <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold text-slate-200">
                        {currentList.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {currentList.categories.map((_, i) => {
                        const isCurrent = i === spotlightIdx;
                        const isSeen = revealedSet.has(i);
                        return (
                          <span
                            key={i}
                            className={`flex h-8 w-8 items-center justify-center rounded-xl font-mono-score text-sm font-black transition ${
                              isCurrent
                                ? 'bg-[#F5C542] text-[#0B1026] shadow-[0_0_16px_rgba(245,197,66,0.65)]'
                                : isSeen
                                ? 'border border-[#F5C542]/50 bg-[#F5C542]/20 text-[#FFE28A]'
                                : 'border border-white/15 bg-white/5 text-slate-400'
                            }`}
                          >
                            {i + 1}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] font-mono-score text-3xl font-black text-[#0B1026] shadow-lg">
                        {spotlightIdx + 1}
                      </div>
                      <h2 className="text-left text-3xl leading-tight font-black text-white sm:text-4xl md:text-5xl">
                        {cat}
                      </h2>
                    </div>

                    <div className="rounded-xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-2 text-xs font-black text-[#FFE28A]">
                      👍 Vote on answers together, then tap 👍 &amp; Lock In on your phone!
                    </div>
                  </div>
                </div>

                {/* Main Area: Large Readable Player Answers */}
                <div className="relative z-10 my-6 flex min-h-0 w-full max-w-7xl flex-1 items-center justify-center">
                  {answers.length === 0 ? (
                    <div className="rounded-3xl border border-white/10 bg-[#070A1A]/70 px-10 py-12 text-center text-xl font-bold text-slate-400">
                      No answers submitted for #{spotlightIdx + 1}
                    </div>
                  ) : (
                    <div className="grid max-h-full w-full grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                      {answers.map((item) => {
                        const name = contestantById.get(item.contestantId)?.name ?? 'Player';
                        return (
                          <div
                            key={item.contestantId}
                            className={`flex items-center justify-between gap-4 rounded-2xl border-2 px-5 py-4 transition ${
                              item.isRejected || item.isDuplicate
                                ? 'border-rose-400/35 bg-rose-500/12 text-rose-200/80'
                                : item.isBonus
                                ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] shadow-[0_0_24px_rgba(245,197,66,0.25)]'
                                : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                            }`}
                          >
                            <div className="min-w-0 flex-1 text-left">
                              <div className="text-xs font-black tracking-wider uppercase opacity-80">
                                {name}
                              </div>
                              <div
                                className={`mt-1 text-2xl leading-snug font-black break-words md:text-3xl ${
                                  item.isRejected || item.isDuplicate ? 'line-through' : 'text-white'
                                }`}
                              >
                                {item.answer}
                              </div>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1.5">
                              <span
                                className={`font-mono-score rounded-xl px-3 py-1.5 text-base font-black ${
                                  item.isRejected || item.isDuplicate
                                    ? 'bg-rose-500/25 text-rose-200'
                                    : item.isBonus
                                    ? 'bg-[#F5C542] text-[#0B1026]'
                                    : 'bg-emerald-500/25 text-emerald-200'
                                }`}
                              >
                                {item.isRejected
                                  ? '✕ 0'
                                  : item.isDuplicate
                                  ? 'DUP'
                                  : `+${item.points}`}
                              </span>
                              {item.offLetter && !item.isRejected && !item.isDuplicate && (
                                <span className="rounded bg-amber-500/25 px-2 py-0.5 text-[11px] font-black text-amber-200 uppercase">
                                  ≠{data.letter}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Bottom Strip: Live Player Totals */}
                {submittedIds.length > 0 && (
                  <div className="relative z-10 flex w-full max-w-7xl flex-wrap items-center justify-center gap-2 border-t border-white/10 pt-4">
                    <span className="text-xs font-black tracking-widest text-slate-400 uppercase">
                      Totals:
                    </span>
                    {submittedIds.map((id) => {
                      const name = contestantById.get(id)?.name ?? 'Player';
                      const pts = judged.totals[id] ?? 0;
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3 py-1 text-sm font-bold text-emerald-200"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {name}
                          <span className="font-mono-score text-[#FFE28A]">({pts} pts)</span>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })(),
          document.body
        )
      : null;

  return (
    <div className="relative flex w-full max-h-[520px] flex-col items-center justify-center gap-3.5 px-4 py-2 text-white">
      {fullScreenSpotlightOverlay}
      {/* Top Bar */}
      <div className="flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <ListChecks className="h-3.5 w-3.5 text-[#F5C542]" />
            Scattergories
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold text-white">
            {currentList.title}
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3 py-1 text-xs font-semibold text-slate-200">
            {currentList.theme === 'christmas' ? '🎄 Holiday List' : '✨ Party List'}
          </span>
        </div>

        {/* 60-Second Countdown */}
        <div
          className={`flex items-center gap-2 rounded-2xl border px-4 py-1.5 transition-all ${
            isUrgent || isTimeUp
              ? 'animate-pulse border-[#E62E38] bg-[#C81D25]/35 shadow-[0_0_26px_rgba(200,29,37,0.65)]'
              : 'border-[#F5C542]/45 bg-[#141C3A]/90'
          }`}
        >
          <Clock
            className={`h-5 w-5 ${
              isUrgent || isTimeUp ? 'text-rose-300' : 'text-[#F5C542]'
            }`}
          />
          <span
            className={`font-mono-score text-2xl font-black md:text-3xl ${
              isUrgent || isTimeUp ? 'text-rose-200' : 'text-[#FFE28A]'
            }`}
          >
            {isTimeUp ? 'TIME!' : `${secondsLeft}s`}
          </span>
        </div>
      </div>

      {/* Timer Bar */}
      <div className="h-2 w-full max-w-6xl overflow-hidden rounded-full bg-white/10 shadow-inner">
        <div
          className={`h-full rounded-full transition-all duration-100 ${
            isTimeUp || isUrgent
              ? 'bg-gradient-to-r from-[#C81D25] to-[#FF5E66]'
              : secondsLeft <= 20
              ? 'bg-gradient-to-r from-[#D99B1E] to-[#FFE28A]'
              : 'bg-gradient-to-r from-[#1B7A4E] to-[#34D399]'
          }`}
          style={{ width: `${exactPct}%` }}
        />
      </div>

      {/* Main Split: Get Ready Curtain OR Giant Letter Spinner + 2x3 Glowing Categories Grid */}
      {!data.boardRevealed ? (
        <div className="glass-panel gold-border-glow flex w-full max-w-4xl flex-col items-center justify-center rounded-3xl border-2 px-8 py-12 text-center shadow-[0_0_45px_rgba(245,197,66,0.25)]">
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-lg">
            <Clock className="h-8 w-8" />
          </div>
          <h2 className="font-display text-gold-gradient text-4xl font-black tracking-wide md:text-5xl">
            Players, Get Ready!
          </h2>
          <p className="mt-3 max-w-md text-base font-semibold text-slate-300">
            The letter and 6 categories will appear as soon as the Host starts the 60-second timer.
          </p>
        </div>
      ) : (
      <div className="grid w-full max-w-6xl grid-cols-1 items-center gap-4 md:grid-cols-[240px_1fr]">
        {/* Giant Animated Letter Badge */}
        <div
          className={`glass-panel relative flex flex-col items-center justify-center rounded-3xl border-2 px-5 py-6 text-center transition-all ${
            data.spinning
              ? 'animate-pulse border-[#FFE28A] bg-gradient-to-b from-[#C81D25]/35 to-[#141C3A]/95 shadow-[0_0_45px_rgba(245,197,66,0.55)]'
              : 'gold-border-glow bg-gradient-to-b from-[#141C3A]/95 to-[#0B1026]/95'
          }`}
        >
          <span className="mb-2 inline-flex items-center gap-1.5 text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
            <Dices className="h-3.5 w-3.5" />
            {data.spinning ? 'Spinning...' : 'Starts With'}
          </span>

          <div
            key={data.spinning ? 'spin' : `${data.letter}-${data.spinNonce}`}
            className={`flex h-36 w-36 items-center justify-center rounded-3xl border-2 border-[#FFE28A]/80 bg-gradient-to-br from-[#F5C542] via-[#FFE28A] to-[#D99B1E] shadow-[0_0_38px_rgba(245,197,66,0.5)] ${
              data.spinning ? 'scale-105' : 'animate-strike-pop'
            }`}
          >
            <span className="font-display text-8xl font-black text-[#0B1026] drop-shadow-sm">
              {displayLetter}
            </span>
          </div>

          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
            All 6 answers start with &ldquo;{data.spinning ? '?' : data.letter}&rdquo;
          </span>
        </div>

        {/* Single-Question Spotlight when Host reveals 1 at a time, OR 6-Category 2x3 Grid */}
        {spotlightIdx !== null ? (
          (() => {
            const cat = currentList.categories[spotlightIdx];
            const answers = judged.byCategory[spotlightIdx] ?? [];
            return (
              <div className="flex flex-col gap-4 rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#141C3A]/95 to-[#0B1026]/95 p-5 shadow-[0_0_34px_rgba(245,197,66,0.28)]">
                {/* Spotlight Question Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
                  <div className="flex items-center gap-3.5">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] font-mono-score text-2xl font-black text-[#0B1026] shadow-md">
                      {spotlightIdx + 1}
                    </div>
                    <div className="text-left text-2xl leading-tight font-black text-white md:text-3xl">
                      {cat}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {currentList.categories.map((_, i) => {
                      const isCurrent = i === spotlightIdx;
                      const isSeen = revealedSet.has(i);
                      return (
                        <span
                          key={i}
                          className={`flex h-6 w-6 items-center justify-center rounded-lg font-mono-score text-xs font-black transition ${
                            isCurrent
                              ? 'bg-[#F5C542] text-[#0B1026] shadow-[0_0_12px_rgba(245,197,66,0.6)]'
                              : isSeen
                              ? 'border border-[#F5C542]/50 bg-[#F5C542]/20 text-[#FFE28A]'
                              : 'border border-white/15 bg-white/5 text-slate-400'
                          }`}
                        >
                          {i + 1}
                        </span>
                      );
                    })}
                  </div>
                </div>

                {/* Large Readable Player Answers */}
                {answers.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-[#070A1A]/60 py-8 text-center text-base font-bold text-slate-400">
                    No answers submitted for #{spotlightIdx + 1}
                  </div>
                ) : (
                  <div className="grid max-h-[270px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                    {answers.map((item) => {
                      const name = contestantById.get(item.contestantId)?.name ?? 'Player';
                      return (
                        <div
                          key={item.contestantId}
                          className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition ${
                            item.isRejected || item.isDuplicate
                              ? 'border-rose-400/35 bg-rose-500/12 text-rose-200/80'
                              : item.isBonus
                              ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] shadow-[0_0_18px_rgba(245,197,66,0.2)]'
                              : 'border-emerald-400/45 bg-emerald-500/15 text-emerald-100'
                          }`}
                        >
                          <div className="min-w-0 flex-1 text-left">
                            <div className="text-xs font-black tracking-wider uppercase opacity-80">
                              {name}
                            </div>
                            <div
                              className={`mt-0.5 text-lg leading-snug font-black break-words md:text-xl ${
                                item.isRejected || item.isDuplicate ? 'line-through' : 'text-white'
                              }`}
                            >
                              {item.answer}
                            </div>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <span
                              className={`font-mono-score rounded-xl px-2.5 py-1 text-sm font-black ${
                                item.isRejected || item.isDuplicate
                                  ? 'bg-rose-500/25 text-rose-200'
                                  : item.isBonus
                                  ? 'bg-[#F5C542] text-[#0B1026]'
                                  : 'bg-emerald-500/25 text-emerald-200'
                              }`}
                            >
                              {item.isRejected
                                ? '✕ 0'
                                : item.isDuplicate
                                ? 'DUP'
                                : `+${item.points}`}
                            </span>
                            {item.offLetter && !item.isRejected && !item.isDuplicate && (
                              <span className="rounded bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-black text-amber-200 uppercase">
                                ≠{data.letter}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()
        ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {currentList.categories.map((cat, idx) => {
            const isCatRevealed = data.revealAnswersOnTV || revealedSet.has(idx);
            const answers = isCatRevealed ? judged.byCategory[idx] ?? [] : [];
            return (
              <div
                key={`${currentList.id}-${idx}`}
                className={`flex flex-col gap-2 rounded-2xl border bg-gradient-to-br from-[#141C3A]/90 to-[#0B1026]/95 px-4 py-3.5 shadow-[0_6px_22px_rgba(0,0,0,0.4)] transition-all ${
                  isCatRevealed
                    ? 'border-[#FFE28A] shadow-[0_0_24px_rgba(245,197,66,0.25)]'
                    : 'border-[#F5C542]/35'
                }`}
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F5C542]/50 bg-[#F5C542]/15 font-mono-score text-lg font-black text-[#FFE28A]">
                    {idx + 1}
                  </div>
                  <div className="text-left text-base leading-snug font-bold text-white md:text-lg">
                    {cat}
                  </div>
                </div>
                {isCatRevealed && answers.length > 0 && (
                  <div className="mt-1 grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {answers.map((item) => {
                      const name = contestantById.get(item.contestantId)?.name ?? 'Player';
                      return (
                        <div
                          key={item.contestantId}
                          className={`flex items-center justify-between gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${
                            item.isRejected || item.isDuplicate
                              ? 'border-rose-400/30 bg-rose-500/10 text-rose-300/75 line-through'
                              : item.isBonus
                              ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                              : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                          }`}
                        >
                          <span className="truncate">
                            <span className="mr-1 text-[10px] opacity-75">{name}:</span>
                            {item.answer}
                          </span>
                          <span className="font-mono-score shrink-0 text-[10px] font-black">
                            {item.isRejected
                              ? '✕'
                              : item.isDuplicate
                              ? 'DUP'
                              : `+${item.points}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        )}
      </div>
      )}

      {/* Live Phone Submission Strip */}
      {/* Live Phone Submission Strip */}
      {data.boardRevealed && isTimeUp && !data.roundScored && (
        <div className="rounded-xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-1.5 text-center text-xs font-black text-[#FFE28A]">
          👍 Time&apos;s Up! Vote on answers together, then tap 👍 &amp; Lock In your Good answers on your phone!
        </div>
      )}

      {submittedIds.length > 0 && (
        <div className="flex w-full max-w-6xl flex-wrap items-center justify-center gap-2">
          <span className="text-[11px] font-black tracking-widest text-slate-400 uppercase">
            Submitted:
          </span>
          {submittedIds.map((id) => {
            const name = contestantById.get(id)?.name ?? 'Player';
            const pts = judged.totals[id] ?? 0;
            return (
              <span
                key={id}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-200"
              >
                <Check className="h-3 w-3" />
                {name}
                {anyRevealed && (
                  <span className="font-mono-score text-[#FFE28A]">({pts} pts)</span>
                )}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ScattergoriesTV;
