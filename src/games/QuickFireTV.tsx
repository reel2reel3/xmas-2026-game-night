import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock, Flame, Sparkles, Zap } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  QuickFireQuestion,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { QUICK_FIRE_QUESTIONS } from '../data/quickFire';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface QuickFireData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  eliminatedIndices: number[];
  answerRevealed: boolean;
  timerTotal: number;
  timerEndAt: number | null;
  timerPausedLeft: number | null;
}

export const DEFAULT_QUICK_FIRE_DATA: QuickFireData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: QUICK_FIRE_QUESTIONS[0]?.id ?? 'qf-1',
  eliminatedIndices: [],
  answerRevealed: false,
  timerTotal: 15,
  timerEndAt: null,
  timerPausedLeft: null,
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuickFireTV: React.FC<GameViewProps> = ({ state }) => {
  const data: QuickFireData = {
    ...DEFAULT_QUICK_FIRE_DATA,
    ...(state.gameData?.quickFire || {}),
  };

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 80);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const exactPct = useMemo(() => {
    const totalMs = Math.max(1, data.timerTotal) * 1000;
    if (data.timerEndAt) {
      return Math.max(0, Math.min(100, ((data.timerEndAt - now) / totalMs) * 100));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.min(100, (data.timerPausedLeft / Math.max(1, data.timerTotal)) * 100));
    }
    return 100;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const isUrgent = data.timerEndAt !== null && secondsLeft <= 5 && secondsLeft > 0;
  const isTimeUp = data.timerEndAt !== null && secondsLeft === 0;

  const currentQuestion: QuickFireQuestion | undefined = useMemo(() => {
    return (
      QUICK_FIRE_QUESTIONS.find((q) => q.id === data.currentId) ?? QUICK_FIRE_QUESTIONS[0]
    );
  }, [data.currentId]);

  if (!currentQuestion) return null;

  const hasHotStreak = state.contestants.some((c) => c.streak >= 2);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between gap-5 px-6 py-5 text-white">
      {/* Top Bar: Badges + Countdown */}
      <div className="flex w-full max-w-6xl flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-1.5 text-sm font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Zap className="h-4 w-4 text-[#F5C542]" />
            Quick-Fire Trivia
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-bold text-white">
            {currentQuestion.category}
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3.5 py-1.5 text-xs font-semibold text-slate-200">
            {currentQuestion.theme === 'christmas' ? '🎄 Christmas' : '✨ General'}
          </span>
          <span
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ${
              currentQuestion.difficulty === 'easy'
                ? 'border-emerald-400/40 bg-[#1B7A4E]/30 text-emerald-300'
                : currentQuestion.difficulty === 'medium'
                ? 'border-[#F5C542]/40 bg-[#F5C542]/20 text-[#FFE28A]'
                : 'border-rose-400/40 bg-[#C81D25]/30 text-rose-300'
            }`}
          >
            {currentQuestion.difficulty}
          </span>
          {data.eliminatedIndices.length > 0 && (
            <span className="rounded-full border border-sky-400/50 bg-sky-500/20 px-3.5 py-1.5 text-xs font-extrabold tracking-wider text-sky-200 uppercase">
              50/50 Active
            </span>
          )}
        </div>

        {/* High-energy Countdown Pill */}
        <div
          className={`flex items-center gap-3 rounded-2xl border px-5 py-2 transition-all ${
            isUrgent || isTimeUp
              ? 'animate-pulse border-[#E62E38] bg-[#C81D25]/30 shadow-[0_0_30px_rgba(200,29,37,0.6)]'
              : 'border-[#F5C542]/40 bg-[#141C3A]/85'
          }`}
        >
          <Clock
            className={`h-6 w-6 ${
              isUrgent || isTimeUp ? 'text-rose-300' : 'text-[#F5C542]'
            }`}
          />
          <span
            className={`font-mono-score text-4xl font-black ${
              isUrgent || isTimeUp ? 'text-rose-200' : 'text-[#FFE28A]'
            }`}
          >
            {isTimeUp ? "TIME!" : `${secondsLeft}s`}
          </span>
        </div>
      </div>

      {/* Countdown Bar */}
      <div className="h-3 w-full max-w-6xl overflow-hidden rounded-full bg-white/10 shadow-inner">
        <div
          className={`h-full rounded-full transition-all duration-100 ${
            isTimeUp || isUrgent
              ? 'bg-gradient-to-r from-[#C81D25] to-[#FF5E66]'
              : secondsLeft <= 8
              ? 'bg-gradient-to-r from-[#D99B1E] to-[#FFE28A]'
              : 'bg-gradient-to-r from-[#1B7A4E] to-[#34D399]'
          }`}
          style={{ width: `${exactPct}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="glass-panel gold-border-glow relative flex w-full max-w-6xl flex-col items-center justify-center rounded-3xl px-8 py-8 text-center">
        <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_50%_0%,rgba(245,197,66,0.14),transparent_65%)]" />
        <h2 className="font-display relative z-10 text-3xl leading-tight font-bold text-white md:text-5xl">
          {currentQuestion.question}
        </h2>
      </div>

      {/* 4 Glowing A / B / C / D Answer Cards */}
      <div className="grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 md:grid-cols-2">
        {currentQuestion.options.map((opt, idx) => {
          const isEliminated = data.eliminatedIndices.includes(idx);
          const isCorrect = idx === currentQuestion.correctIndex;
          const showCorrectHighlight = data.answerRevealed && isCorrect;
          const showDimmedWrong = data.answerRevealed && !isCorrect;

          return (
            <div
              key={`${currentQuestion.id}-${idx}`}
              className={`relative flex items-center gap-5 rounded-3xl border-2 px-6 py-5 transition-all duration-500 ${
                showCorrectHighlight
                  ? 'scale-[1.02] border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E]/75 via-[#1B7A4E]/55 to-[#F5C542]/30 shadow-[0_0_50px_rgba(245,197,66,0.5)]'
                  : isEliminated
                  ? 'scale-95 border-white/5 bg-[#070A1A]/35 opacity-20'
                  : showDimmedWrong
                  ? 'border-white/10 bg-[#070A1A]/50 opacity-40'
                  : 'border-[#F5C542]/35 bg-gradient-to-br from-[#141C3A]/90 to-[#0B1026]/95 shadow-[0_8px_30px_rgba(0,0,0,0.4)]'
              }`}
            >
              {/* Letter Badge */}
              <div
                className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-black transition-all md:h-16 md:w-16 md:text-3xl ${
                  showCorrectHighlight
                    ? 'bg-[#F5C542] text-[#0B1026] shadow-[0_0_20px_rgba(245,197,66,0.75)]'
                    : isEliminated
                    ? 'bg-white/10 text-slate-500'
                    : 'border border-[#F5C542]/50 bg-[#F5C542]/15 text-[#FFE28A]'
                }`}
              >
                {OPTION_LETTERS[idx]}
              </div>

              {/* Option Text */}
              <div className="flex-1 text-left">
                <span
                  className={`text-2xl font-bold md:text-3xl ${
                    isEliminated
                      ? 'text-slate-500 line-through'
                      : showCorrectHighlight
                      ? 'text-[#FFF8DC]'
                      : 'text-white'
                  }`}
                >
                  {opt}
                </span>
              </div>

              {showCorrectHighlight && (
                <CheckCircle2 className="h-10 w-10 shrink-0 text-[#FFE28A] drop-shadow-[0_0_12px_rgba(245,197,66,0.8)]" />
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Explanation Banner OR Active Streaks */}
      {data.answerRevealed ? (
        <div className="animate-strike-pop flex w-full max-w-6xl items-center gap-4 rounded-2xl border border-[#FFE28A]/60 bg-gradient-to-r from-[#1B7A4E]/35 via-[#141C3A]/95 to-[#F5C542]/20 px-6 py-4 shadow-[0_0_30px_rgba(245,197,66,0.25)]">
          <Sparkles className="h-6 w-6 shrink-0 text-[#F5C542]" />
          <p className="text-lg font-semibold text-[#FFF4CC] md:text-xl">
            {currentQuestion.explanation}
          </p>
        </div>
      ) : hasHotStreak ? (
        <div className="flex w-full max-w-6xl flex-wrap items-center justify-center gap-3">
          {state.contestants
            .filter((c) => c.streak >= 2)
            .map((c) => (
              <span
                key={c.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/20 px-4 py-1 text-sm font-extrabold text-amber-200"
              >
                <Flame className="h-4 w-4 text-amber-400" />
                {c.avatar} {c.name}: {c.streak}x Streak!
              </span>
            ))}
        </div>
      ) : null}
    </div>
  );
};

export default QuickFireTV;
