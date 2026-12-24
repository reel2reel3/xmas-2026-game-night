import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Sparkles, Trophy, Users, Zap } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  QuickFireQuestion,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { QUICK_FIRE_QUESTIONS } from '../data/quickFire';
import { SUDDEN_DEATH_QUICK_FIRE } from '../data/suddenDeath';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export interface QuickFireData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  answerRevealed: boolean;
  selections?: Record<string, number>;
  usedQuestionIds?: string[];
  tiebreakerActive?: boolean;
  tiedKeys?: string[];
  timerTotal?: number;
  timerEndAt?: number | null;
  timerPausedLeft?: number | null;
  boardRevealed?: boolean;
}

export const DEFAULT_QUICK_FIRE_DATA: QuickFireData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: QUICK_FIRE_QUESTIONS[0]?.id ?? 'qf-1',
  answerRevealed: false,
  selections: {},
  usedQuestionIds: [],
  tiebreakerActive: false,
  tiedKeys: [],
  timerTotal: 15,
  timerEndAt: null,
  timerPausedLeft: null,
  boardRevealed: false,
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuickFireTV: React.FC<GameViewProps> = ({ state }) => {
  const data: QuickFireData = {
    ...DEFAULT_QUICK_FIRE_DATA,
    ...(state.gameData?.quickFire || {}),
  };

  const currentQuestion: QuickFireQuestion | undefined = useMemo(() => {
    return (
      QUICK_FIRE_QUESTIONS.find((q) => q.id === data.currentId) ??
      SUDDEN_DEATH_QUICK_FIRE.find((q) => q.id === data.currentId) ??
      QUICK_FIRE_QUESTIONS[0]
    );
  }, [data.currentId]);

  const participatingIds = useMemo<string[]>(() => {
    const raw = state.gameData?.universalMatch?.['quick-fire']?.participatingIds;
    return Array.isArray(raw) ? raw : [];
  }, [state.gameData?.universalMatch]);

  const visibleContestants = useMemo(() => {
    const active = state.contestants.filter((c) => c.active !== false);
    const base = active.length > 0 ? active : state.contestants;
    if (participatingIds.includes('__NONE__')) return [];
    if (participatingIds.length > 0) {
      return base.filter((c) => participatingIds.includes(c.id));
    }
    return base;
  }, [state.contestants, participatingIds]);

  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  const timerTotal = Math.max(5, data.timerTotal || 15);
  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null && data.timerPausedLeft !== undefined) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, timerTotal, now]);

  const isUrgent = data.timerEndAt !== null && secondsLeft <= 5 && secondsLeft > 0;
  const isTimeUp = data.timerEndAt !== null && secondsLeft === 0;

  if (!currentQuestion) return null;

  const selections = data.selections || {};
  const answeredCount = visibleContestants.filter(
    (c) => typeof selections[c.id] === 'number'
  ).length;

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-3 px-4 py-2 text-white">
      {/* Top Bar: Badges + Locked In Count */}
      <div className="flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Zap className="h-3.5 w-3.5 text-[#F5C542]" />
            Quick-Fire Trivia
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold text-white">
            {currentQuestion.category}
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3 py-1 text-xs font-semibold text-slate-200">
            {currentQuestion.theme === 'christmas' ? '🎄 Christmas' : '✨ General'}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              currentQuestion.difficulty === 'easy'
                ? 'border-emerald-400/40 bg-[#1B7A4E]/30 text-emerald-300'
                : currentQuestion.difficulty === 'medium'
                ? 'border-[#F5C542]/40 bg-[#F5C542]/20 text-[#FFE28A]'
                : 'border-rose-400/40 bg-[#C81D25]/30 text-rose-300'
            }`}
          >
            {currentQuestion.difficulty}
          </span>
        </div>

        {(data.timerEndAt !== null || data.timerPausedLeft !== null) && (
          <div
            className={`flex items-center gap-2 rounded-2xl border px-4 py-1.5 transition-all ${
              isUrgent || isTimeUp
                ? 'animate-pulse border-[#E62E38] bg-[#C81D25]/35 shadow-[0_0_24px_rgba(200,29,37,0.65)]'
                : 'border-[#F5C542]/45 bg-[#141C3A]/90'
            }`}
          >
            <Clock
              className={`h-4 w-4 ${
                isUrgent || isTimeUp ? 'text-rose-300' : 'text-[#F5C542]'
              }`}
            />
            <span
              className={`font-mono-score text-2xl font-black ${
                isUrgent || isTimeUp ? 'text-rose-200' : 'text-[#FFE28A]'
              }`}
            >
              {isTimeUp ? 'TIME!' : `${secondsLeft}s`}
            </span>
          </div>
        )}

        <div className="flex items-center gap-2">
          {data.tiebreakerActive && (
            <span className="animate-pulse rounded-full border border-amber-400 bg-amber-500/25 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase">
              ⚡ Tiebreaker · Final Answer
            </span>
          )}
          <div className="flex items-center gap-2 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-3.5 py-1">
            <Users className="h-3.5 w-3.5 text-[#F5C542]" />
            <span className="font-mono-score text-xs font-black tracking-wider text-[#FFE28A] uppercase">
              {answeredCount}/{visibleContestants.length} Locked In
            </span>
          </div>
        </div>
      </div>

      {/* Main Split Layout (Left: Question & A/B/C/D, Right: Contestant Picks) */}
      <div className="grid w-full max-w-[1320px] grid-cols-12 gap-4">
        {/* Left: Get Ready OR Question + 4 Options + Explanation */}
        <div className="glass-panel gold-border-glow relative col-span-7 flex flex-col justify-between gap-3.5 overflow-hidden rounded-3xl p-5">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(245,197,66,0.14),transparent_65%)]" />

          {!data.boardRevealed ? (
            <div className="relative z-10 flex min-h-[260px] flex-1 flex-col items-center justify-center py-6 text-center">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-lg">
                <Clock className="h-8 w-8" />
              </div>
              <h2 className="font-display text-gold-gradient text-3xl font-black tracking-wide md:text-4xl">
                Players, Get Ready!
              </h2>
              <p className="mt-2.5 max-w-md text-sm font-semibold text-slate-300 md:text-base">
                The question and A/B/C/D options will appear as soon as the Host starts the {timerTotal}s timer.
              </p>
            </div>
          ) : (
            <>
          <div className="relative z-10 text-center">
            <h2 className="font-display text-2xl leading-tight font-bold text-white md:text-3xl">
              {currentQuestion.question}
            </h2>
          </div>

          <div className="relative z-10 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {currentQuestion.options.map((opt, idx) => {
              const isCorrect = idx === currentQuestion.correctIndex;
              const showCorrectHighlight = data.answerRevealed && isCorrect;
              const showDimmedWrong = data.answerRevealed && !isCorrect;

              return (
                <div
                  key={`${currentQuestion.id}-${idx}`}
                  className={`relative flex items-center gap-3 rounded-2xl border-2 px-4 py-3 transition-all duration-500 ${
                    showCorrectHighlight
                      ? 'scale-[1.01] border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E]/75 via-[#1B7A4E]/55 to-[#F5C542]/30 shadow-[0_0_32px_rgba(245,197,66,0.45)]'
                      : showDimmedWrong
                      ? 'border-white/10 bg-[#070A1A]/50 opacity-40'
                      : 'border-[#F5C542]/35 bg-gradient-to-br from-[#141C3A]/90 to-[#0B1026]/95'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-black transition-all ${
                      showCorrectHighlight
                        ? 'bg-[#F5C542] text-[#0B1026] shadow-[0_0_16px_rgba(245,197,66,0.75)]'
                        : 'border border-[#F5C542]/50 bg-[#F5C542]/15 text-[#FFE28A]'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}
                  </div>

                  <div className="flex-1 text-left">
                    <span
                      className={`text-base font-bold md:text-lg ${
                        showCorrectHighlight ? 'text-[#FFF8DC]' : 'text-white'
                      }`}
                    >
                      {opt}
                    </span>
                  </div>

                  {showCorrectHighlight && (
                    <CheckCircle2 className="h-6 w-6 shrink-0 text-[#FFE28A]" />
                  )}
                </div>
              );
            })}
          </div>

          {data.answerRevealed && (
            <div className="animate-strike-pop relative z-10 flex items-center gap-2.5 rounded-2xl border border-[#FFE28A]/60 bg-gradient-to-r from-[#1B7A4E]/35 via-[#141C3A]/95 to-[#F5C542]/20 px-4 py-2.5">
              <Sparkles className="h-4 w-4 shrink-0 text-[#F5C542]" />
              <p className="text-sm font-semibold text-[#FFF4CC] md:text-base">
                {currentQuestion.explanation}
              </p>
            </div>
          )}
            </>
          )}
        </div>

        {/* Right: Contestant Picks (matches PriceYearTV Contestant Bids) */}
        <div className="glass-panel col-span-5 flex flex-col justify-between rounded-3xl p-4">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold tracking-wider text-[#FFE28A] uppercase">
                <Trophy className="h-4 w-4 text-[#F5C542]" />
                Contestant Picks
              </h3>
            </div>

            <div
              className={`grid gap-2.5 ${
                visibleContestants.length > 4 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {visibleContestants.map((c) => {
                const pickedIdx = selections[c.id];
                const hasPick = typeof pickedIdx === 'number';
                const isCorrect =
                  data.answerRevealed && hasPick && pickedIdx === currentQuestion.correctIndex;
                const isWrong =
                  data.answerRevealed && hasPick && pickedIdx !== currentQuestion.correctIndex;

                return (
                  <div
                    key={c.id}
                    className={`relative flex items-center justify-between rounded-2xl border-2 px-3.5 py-2.5 transition-all duration-300 ${
                      isCorrect
                        ? 'scale-[1.01] border-[#FFE28A] bg-gradient-to-r from-[#F5C542]/25 to-[#1B7A4E]/30 shadow-[0_0_20px_rgba(245,197,66,0.35)]'
                        : isWrong
                        ? 'border-rose-500/40 bg-[#C81D25]/15 opacity-75'
                        : 'border-white/10 bg-[#070A1A]/65'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="h-8 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <div className="min-w-0">
                        <div className="truncate text-base font-extrabold text-white">
                          {c.name}
                        </div>
                        {data.answerRevealed && hasPick && (
                          <div className="text-[11px] font-bold">
                            {isCorrect ? (
                              <span className="text-emerald-300">+1 PT ✅</span>
                            ) : (
                              <span className="text-rose-300">Incorrect ❌</span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {hasPick ? (
                        data.answerRevealed ? (
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-xl font-mono-score text-lg font-black ${
                              isCorrect
                                ? 'bg-[#F5C542] text-[#0B1026]'
                                : 'bg-[#C81D25]/40 text-rose-200'
                            }`}
                          >
                            {OPTION_LETTERS[pickedIdx]}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-1 text-xs font-black text-emerald-200">
                            ✓ Locked In
                          </span>
                        )
                      ) : (
                        <span className="text-xs font-semibold italic text-slate-500">
                          Waiting...
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default QuickFireTV;
