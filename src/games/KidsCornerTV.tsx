import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Gift,
  Lightbulb,
  PartyPopper,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
import {
  JUNIOR_CHARADES,
  JUNIOR_ISPY,
  JUNIOR_RIDDLES,
  LITTLE_ODD_ONE_OUT,
  LITTLE_QUIZ,
  LITTLE_TRUE_FALSE,
  TEEN_EMOJI_DECODE,
  TEEN_FACT_OR_CAP,
  TEEN_FIVE_SECOND,
  TEEN_HIGHER_LOWER,
  TEEN_TRIVIA,
  TEEN_WOULD_YOU_RATHER,
} from '../data/kidsGames';

export interface KidsCornerProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export type AgeTier = 'little' | 'teen' | 'toddler' | 'junior';
export type LittleSubMode =
  | 'quiz'
  | 'true-false'
  | 'odd-one-out'
  | 'ispy'
  | 'riddles'
  | 'charades';
export type TeenSubMode =
  | 'higher-lower'
  | 'emoji-decode'
  | 'fact-or-cap'
  | 'trivia'
  | 'five-second'
  | 'wyr';

export interface KidsCornerData {
  ageTier: AgeTier;
  littleMode: LittleSubMode;
  teenMode: TeenSubMode;

  // Little Elves (Age 7) indices
  quizIndex: number;
  trueFalseIndex: number;
  oddOneOutIndex: number;
  ispyIndex: number;
  riddlesIndex: number;
  charadesIndex: number;

  // Teen Challenge (Age 14) indices
  higherLowerIndex: number;
  emojiDecodeIndex: number;
  factOrCapIndex: number;
  triviaIndex: number;
  fiveSecondIndex: number;
  wyrIndex: number;

  // Solo Prize Challenge Meters (independent per boy!)
  littleScore: number;
  littleGoal: number;
  teenScore: number;
  teenGoal: number;

  revealed: boolean;
  hintVisible: boolean;
  wyrVotesA: number;
  wyrVotesB: number;
  timerTotal: number;
  timerEndAt: number | null;
  timerPausedLeft: number | null;
  cheerBurstId: number;
}

export const DEFAULT_KIDS_CORNER_DATA: KidsCornerData = {
  ageTier: 'little',
  littleMode: 'quiz',
  teenMode: 'higher-lower',
  quizIndex: 0,
  trueFalseIndex: 0,
  oddOneOutIndex: 0,
  ispyIndex: 0,
  riddlesIndex: 0,
  charadesIndex: 0,
  higherLowerIndex: 0,
  emojiDecodeIndex: 0,
  factOrCapIndex: 0,
  triviaIndex: 0,
  fiveSecondIndex: 0,
  wyrIndex: 0,
  littleScore: 0,
  littleGoal: 500,
  teenScore: 0,
  teenGoal: 500,
  revealed: false,
  hintVisible: false,
  wyrVotesA: 0,
  wyrVotesB: 0,
  timerTotal: 45,
  timerEndAt: null,
  timerPausedLeft: null,
  cheerBurstId: 0,
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function safeItem<T>(list: T[], index: number): T {
  const len = list.length;
  const normalized = ((index % len) + len) % len;
  return list[normalized];
}

export const LITTLE_MODE_LABELS: Record<LittleSubMode, string> = {
  quiz: '🦖 Dino, Hero & Gaming Quiz',
  'true-false': '⚡ True or Silly?',
  'odd-one-out': '🧩 Odd One Out',
  ispy: '🔍 I Spy & Count',
  riddles: '💡 Picture Riddles',
  charades: '🎭 Silly Charades',
};

export const TEEN_MODE_LABELS: Record<TeenSubMode, string> = {
  'higher-lower': '📈 Higher or Lower',
  'emoji-decode': '🎬 Emoji Movie & Game',
  'fact-or-cap': '🧠 Fact or Cap?',
  trivia: '🎮 Gaming & Pop Trivia',
  'five-second': '⏱️ 5-Second Rule',
  wyr: '🔥 Would You Rather',
};

export const KidsCornerTV: React.FC<KidsCornerProps> = ({ state }) => {
  const data: KidsCornerData = {
    ...DEFAULT_KIDS_CORNER_DATA,
    ...(state.gameData?.kidsCorner || {}),
  };

  const isTeen = data.ageTier === 'teen';
  const currentScore = isTeen ? data.teenScore : data.littleScore;
  const currentGoal = Math.max(100, isTeen ? data.teenGoal : data.littleGoal);
  const progressPct = Math.min(100, Math.round((currentScore / currentGoal) * 100));
  const prizeUnlocked = currentScore >= currentGoal;

  // High-resolution local clock for smooth countdowns (Charades 45s & Teen 5s)
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 50);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  // Brief joyful celebration overlay whenever Host taps YAY!
  const [showCheerBanner, setShowCheerBanner] = useState(false);
  useEffect(() => {
    if (!data.cheerBurstId) return;
    setShowCheerBanner(true);
    const t = window.setTimeout(() => setShowCheerBanner(false), 2600);
    return () => window.clearTimeout(t);
  }, [data.cheerBurstId]);

  const exactSecondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, (data.timerEndAt - now) / 1000);
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, data.timerPausedLeft);
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const ceilSecondsLeft = Math.ceil(exactSecondsLeft);
  const timerPct = Math.max(
    0,
    Math.min(100, (exactSecondsLeft / Math.max(1, data.timerTotal)) * 100)
  );
  const isTimeUp = data.timerEndAt !== null && exactSecondsLeft <= 0.02;

  const subLabel = isTeen
    ? TEEN_MODE_LABELS[data.teenMode] || TEEN_MODE_LABELS['higher-lower']
    : LITTLE_MODE_LABELS[data.littleMode] || LITTLE_MODE_LABELS.quiz;

  return (
    <div className="relative flex w-full max-w-6xl flex-col items-center justify-center gap-2.5 px-4 py-1 text-white">
      {/* Cheer Overlay */}
      {showCheerBanner && (
        <div className="animate-strike-pop pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center">
          <div className="flex items-center gap-3 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-emerald-400 via-[#F5C542] to-amber-400 px-8 py-3 text-2xl font-black tracking-wide text-[#0B1026] shadow-[0_0_45px_rgba(245,197,66,0.85)]">
            <PartyPopper className="h-7 w-7" />
            AWESOME JOB!! 🌟🎉
            <PartyPopper className="h-7 w-7" />
          </div>
        </div>
      )}

      {/* Top Tier Header + Live Prize Challenge Meter */}
      <div className="flex w-full flex-col gap-2 rounded-2xl border border-[#F5C542]/35 bg-[#0B1026]/85 px-4 py-2.5 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/55 bg-[#F5C542]/15 px-3 py-0.5 text-xs font-black tracking-widest text-[#FFE28A] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
              Just For Fun Challenge
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-black ${
                isTeen
                  ? 'border-violet-300/60 bg-violet-500/25 text-violet-100'
                  : 'border-emerald-300/60 bg-emerald-500/25 text-emerald-100'
              }`}
            >
              {isTeen ? '⚡ Teen Challenge · Age 14' : '⭐ Little Elves · Age 7'}
            </span>
          </div>
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-0.5 text-xs font-extrabold text-white">
            {subLabel}
          </span>
        </div>

        {/* Glowing Prize Progress Bar */}
        <div className="flex items-center gap-3">
          <div className="flex shrink-0 items-center gap-1.5 text-xs font-black uppercase">
            <Gift className={`h-4 w-4 ${prizeUnlocked ? 'animate-bounce text-[#F5C542]' : 'text-emerald-300'}`} />
            <span className="font-mono-score text-sm text-[#FFE28A]">
              {currentScore.toLocaleString()} / {currentGoal.toLocaleString()} pts
            </span>
          </div>
          <div className="relative h-4 flex-1 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                prizeUnlocked
                  ? 'bg-gradient-to-r from-[#F5C542] via-emerald-400 to-[#FFE28A]'
                  : isTeen
                  ? 'bg-gradient-to-r from-violet-500 via-cyan-400 to-emerald-400'
                  : 'bg-gradient-to-r from-emerald-500 via-amber-400 to-[#F5C542]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span
            className={`shrink-0 rounded-full px-3 py-0.5 text-[11px] font-black uppercase ${
              prizeUnlocked
                ? 'animate-pulse bg-[#F5C542] text-[#0B1026] shadow-[0_0_20px_rgba(245,197,66,0.7)]'
                : 'bg-white/10 text-slate-300'
            }`}
          >
            {prizeUnlocked ? '🏆 PRIZE UNLOCKED!' : `${Math.max(0, currentGoal - currentScore)} pts to Prize`}
          </span>
        </div>
      </div>

      {/* Big Prize Unlocked Celebration Banner */}
      {prizeUnlocked && (
        <div className="flex w-full items-center justify-center gap-3 rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E]/45 via-[#F5C542]/30 to-[#C81D25]/45 px-5 py-2 text-center shadow-[0_0_35px_rgba(245,197,66,0.45)]">
          <Trophy className="h-6 w-6 text-[#FFE28A]" />
          <span className="font-display text-lg font-black tracking-wide text-white sm:text-2xl">
            PRIZE UNLOCKED!! GO PICK YOUR PRIZE!! 🎁🎉
          </span>
          <Trophy className="h-6 w-6 text-[#FFE28A]" />
        </div>
      )}

      {/* ================================================================= */}
      {/* LITTLE ELVES (AGE 7 BOY CHALLENGE) — 6 GAMES                      */}
      {/* ================================================================= */}

      {/* 1. DINO, HERO & GAMING QUIZ */}
      {!isTeen && data.littleMode === 'quiz' && (() => {
        const item = safeItem(LITTLE_QUIZ, data.quizIndex);
        return (
          <div className="glass-panel flex w-full flex-col gap-3 rounded-3xl border-2 border-emerald-400/45 p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-full border border-emerald-300/40 bg-emerald-500/20 px-3 py-0.5 text-xs font-black tracking-widest text-emerald-200 uppercase">
                {item.category}
              </span>
              <span className="text-5xl">{item.emoji}</span>
            </div>

            <div className="font-display text-center text-2xl font-black leading-snug text-white sm:text-4xl">
              {item.question}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {item.options.map((opt, idx) => {
                const isCorrect = idx === item.correctIndex;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                      data.revealed
                        ? isCorrect
                          ? 'scale-[1.02] border-emerald-300 bg-emerald-500/30 text-white shadow-[0_0_25px_rgba(52,211,153,0.45)]'
                          : 'border-white/10 bg-white/5 text-slate-400 opacity-50'
                        : 'border-white/15 bg-[#0B1026]/80 text-white'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono-score text-lg font-black ${
                        data.revealed && isCorrect
                          ? 'bg-emerald-400 text-[#0B1026]'
                          : 'bg-[#F5C542]/20 text-[#FFE28A]'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-lg font-extrabold sm:text-xl">{opt}</span>
                    {data.revealed && isCorrect && (
                      <CheckCircle2 className="ml-auto h-6 w-6 shrink-0 text-emerald-300" />
                    )}
                  </div>
                );
              })}
            </div>

            {data.revealed && (
              <div className="rounded-2xl border border-[#F5C542]/45 bg-[#F5C542]/15 px-4 py-2 text-center text-sm font-bold text-[#FFE28A] sm:text-base">
                ⭐ Fun Fact: {item.funFact}
              </div>
            )}
          </div>
        );
      })()}

      {/* 2. TRUE OR SILLY? */}
      {!isTeen && data.littleMode === 'true-false' && (() => {
        const item = safeItem(LITTLE_TRUE_FALSE, data.trueFalseIndex);
        return (
          <div className="glass-panel flex min-h-[380px] w-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-amber-400/45 p-6 text-center">
            <span className="rounded-full border border-amber-300/45 bg-amber-500/20 px-3.5 py-0.5 text-xs font-black tracking-widest text-amber-200 uppercase">
              {item.category} • TRUE OR SILLY?
            </span>
            <div className="text-7xl">{item.emoji}</div>
            <div className="font-display max-w-3xl text-3xl font-black leading-snug text-white sm:text-4xl">
              “{item.statement}”
            </div>

            {!data.revealed ? (
              <div className="mt-2 flex items-center gap-4">
                <span className="rounded-2xl border-2 border-emerald-400/50 bg-emerald-500/20 px-8 py-3 text-xl font-black text-emerald-200">
                  ✅ TRUE!
                </span>
                <span className="rounded-2xl border-2 border-rose-400/50 bg-rose-500/20 px-8 py-3 text-xl font-black text-rose-200">
                  🤪 SILLY (FALSE)!
                </span>
              </div>
            ) : (
              <div
                className={`mt-2 max-w-3xl rounded-2xl border-2 px-6 py-3 text-lg font-black sm:text-xl ${
                  item.isTrue
                    ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100'
                    : 'border-rose-300 bg-rose-500/25 text-rose-100'
                }`}
              >
                {item.explanation}
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. ODD ONE OUT */}
      {!isTeen && data.littleMode === 'odd-one-out' && (() => {
        const item = safeItem(LITTLE_ODD_ONE_OUT, data.oddOneOutIndex);
        return (
          <div className="glass-panel flex w-full flex-col items-center gap-4 rounded-3xl border-2 border-sky-400/45 p-6 text-center">
            <div className="font-display text-3xl font-black text-[#FFE28A] sm:text-4xl">
              {item.prompt}
            </div>
            <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-4">
              {item.items.map((opt, idx) => {
                const isOdd = idx === item.oddIndex;
                return (
                  <div
                    key={idx}
                    className={`flex flex-col items-center justify-center gap-2 rounded-3xl border-2 p-5 transition-all ${
                      data.revealed
                        ? isOdd
                          ? 'scale-105 border-[#FFE28A] bg-[#F5C542]/25 shadow-[0_0_30px_rgba(245,197,66,0.5)]'
                          : 'border-white/10 bg-white/5 opacity-45'
                        : 'border-white/15 bg-[#0B1026]/85'
                    }`}
                  >
                    <span className="text-6xl sm:text-7xl">{opt.emoji}</span>
                    <span className="text-lg font-black text-white">{opt.label}</span>
                  </div>
                );
              })}
            </div>
            {data.revealed && (
              <div className="rounded-2xl border border-emerald-300/50 bg-emerald-500/20 px-5 py-2.5 text-lg font-black text-emerald-100">
                🎯 {item.reason}
              </div>
            )}
          </div>
        );
      })()}

      {/* 4. I SPY & COUNT */}
      {!isTeen && data.littleMode === 'ispy' && (() => {
        const item = safeItem(JUNIOR_ISPY, data.ispyIndex);
        return (
          <div className="glass-panel flex w-full flex-col items-center gap-3 rounded-3xl border-2 border-emerald-400/45 p-5 text-center">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="text-4xl">{item.targetEmoji}</span>
              <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
                {item.title}
              </h2>
            </div>

            <div className="grid w-full max-w-3xl grid-cols-6 gap-2 rounded-2xl border border-white/10 bg-[#070A1A]/75 p-4">
              {item.grid.map((em, idx) => {
                const isMatch = em === item.targetEmoji;
                return (
                  <div
                    key={idx}
                    className={`flex h-16 items-center justify-center rounded-xl text-4xl transition-all sm:h-20 sm:text-5xl ${
                      data.revealed
                        ? isMatch
                          ? 'scale-110 border-2 border-[#FFE28A] bg-[#F5C542]/30 shadow-[0_0_20px_rgba(245,197,66,0.6)]'
                          : 'opacity-25'
                        : 'bg-white/5'
                    }`}
                  >
                    {em}
                  </div>
                );
              })}
            </div>

            {data.revealed && (
              <div className="rounded-2xl border-2 border-[#FFE28A] bg-[#F5C542]/20 px-6 py-2 text-2xl font-black text-[#FFE28A]">
                🎉 There are {item.correctCount} {item.targetName}!
              </div>
            )}
          </div>
        );
      })()}

      {/* 5. PICTURE RIDDLES */}
      {!isTeen && data.littleMode === 'riddles' && (() => {
        const item = safeItem(JUNIOR_RIDDLES, data.riddlesIndex);
        return (
          <div className="glass-panel flex min-h-[370px] w-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-teal-400/45 p-6 text-center">
            <div className="font-display max-w-3xl text-3xl font-black leading-snug text-white sm:text-4xl">
              “{item.riddle}”
            </div>

            {data.hintVisible && !data.revealed && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-300/50 bg-amber-500/20 px-5 py-2 text-lg font-bold text-amber-100">
                <Lightbulb className="h-5 w-5 text-[#F5C542]" />
                Hint: {item.hint}
              </div>
            )}

            {data.revealed && (
              <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-[#FFE28A] bg-[#1B7A4E]/30 px-8 py-4">
                <span className="text-7xl">{item.emoji}</span>
                <span className="font-display text-3xl font-black text-[#FFE28A]">
                  {item.answer}
                </span>
              </div>
            )}
          </div>
        );
      })()}

      {/* 6. SILLY CHARADES */}
      {!isTeen && data.littleMode === 'charades' && (() => {
        const item = safeItem(JUNIOR_CHARADES, data.charadesIndex);
        return (
          <div className="glass-panel flex min-h-[370px] w-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-emerald-400/45 p-6 text-center">
            {!data.revealed ? (
              <>
                <span className="text-7xl">🎭</span>
                <div className="font-display text-4xl font-black text-[#FFE28A]">
                  ACT IT OUT!
                </div>
                <p className="text-lg font-semibold text-slate-300">
                  No talking! Everyone else guess what he’s acting out!
                </p>
              </>
            ) : (
              <>
                <span className="text-8xl">{item.emoji}</span>
                <div className="font-display text-4xl font-black text-[#FFE28A]">
                  {item.prompt}
                </div>
              </>
            )}

            <div className="mt-2 flex w-full max-w-md flex-col items-center gap-2">
              <div className="flex items-center gap-2 font-mono-score text-3xl font-black text-white">
                <Clock className="h-6 w-6 text-[#F5C542]" />
                {isTimeUp ? "TIME'S UP!" : `${ceilSecondsLeft}s`}
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full transition-all duration-100 ${
                    ceilSecondsLeft <= 10 ? 'bg-rose-500' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${timerPct}%` }}
                />
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* TEEN CHALLENGE (AGE 14 BOY CHALLENGE) — 6 GAMES                   */}
      {/* ================================================================= */}

      {/* 1. HIGHER OR LOWER */}
      {isTeen && data.teenMode === 'higher-lower' && (() => {
        const item = safeItem(TEEN_HIGHER_LOWER, data.higherLowerIndex);
        return (
          <div className="glass-panel flex w-full flex-col gap-4 rounded-3xl border-2 border-violet-400/45 p-6 text-center">
            <div className="flex flex-col items-center gap-1">
              <span className="rounded-full border border-violet-300/45 bg-violet-500/20 px-3.5 py-0.5 text-xs font-black tracking-widest text-violet-200 uppercase">
                {item.category} • HIGHER OR LOWER?
              </span>
              <h2 className="font-display text-2xl font-black text-white sm:text-3xl">
                {item.prompt}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {/* Anchor Card */}
              <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border-2 border-white/15 bg-[#0B1026]/85 p-6">
                <span className="text-xs font-black tracking-widest text-slate-400 uppercase">
                  Benchmark
                </span>
                <div className="font-display text-2xl font-black text-white sm:text-3xl">
                  {item.anchorLabel}
                </div>
                <div className="font-mono-score mt-1 text-3xl font-black text-[#F5C542] sm:text-4xl">
                  {item.anchorValue}
                </div>
              </div>

              {/* Challenger Card */}
              <div
                className={`flex flex-col items-center justify-center gap-2 rounded-3xl border-2 p-6 transition-all ${
                  data.revealed
                    ? 'border-emerald-300 bg-emerald-500/20 shadow-[0_0_30px_rgba(52,211,153,0.35)]'
                    : 'border-violet-400/50 bg-violet-950/35'
                }`}
              >
                <span className="text-xs font-black tracking-widest text-violet-300 uppercase">
                  Higher or Lower?
                </span>
                <div className="font-display text-2xl font-black text-white sm:text-3xl">
                  {item.challengerLabel}
                </div>
                {data.revealed ? (
                  <>
                    <div className="font-mono-score mt-1 text-3xl font-black text-emerald-300 sm:text-4xl">
                      {item.challengerValue}
                    </div>
                    <span className="rounded-full bg-[#F5C542] px-4 py-1 text-sm font-black text-[#0B1026] uppercase">
                      {item.answer === 'higher' ? '⬆️ HIGHER!' : '⬇️ LOWER!'}
                    </span>
                  </>
                ) : (
                  <div className="mt-2 flex items-center gap-3">
                    <span className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-2 text-lg font-black text-emerald-200">
                      ⬆️ HIGHER
                    </span>
                    <span className="rounded-xl border border-rose-400/50 bg-rose-500/20 px-4 py-2 text-lg font-black text-rose-200">
                      ⬇️ LOWER
                    </span>
                  </div>
                )}
              </div>
            </div>

            {data.revealed && (
              <div className="rounded-2xl border border-[#F5C542]/45 bg-[#F5C542]/15 px-4 py-2 text-sm font-bold text-[#FFE28A] sm:text-base">
                💡 {item.funFact}
              </div>
            )}
          </div>
        );
      })()}

      {/* 2. EMOJI MOVIE & GAME DECODE */}
      {isTeen && data.teenMode === 'emoji-decode' && (() => {
        const item = safeItem(TEEN_EMOJI_DECODE, data.emojiDecodeIndex);
        return (
          <div className="glass-panel flex min-h-[370px] w-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-cyan-400/45 p-6 text-center">
            <span className="rounded-full border border-cyan-300/45 bg-cyan-500/20 px-3.5 py-0.5 text-xs font-black tracking-widest text-cyan-200 uppercase">
              {item.category} • DECODE THE EMOJIS
            </span>
            <div className="text-6xl tracking-widest sm:text-8xl">{item.emojis}</div>

            {data.hintVisible && !data.revealed && (
              <div className="inline-flex items-center gap-2 rounded-2xl border border-amber-300/50 bg-amber-500/20 px-5 py-2 text-lg font-bold text-amber-100">
                <Lightbulb className="h-5 w-5 text-[#F5C542]" />
                Hint: {item.hint}
              </div>
            )}

            {data.revealed && (
              <div className="rounded-3xl border-2 border-[#FFE28A] bg-[#1B7A4E]/30 px-8 py-3 font-display text-4xl font-black text-[#FFE28A]">
                {item.answer}
              </div>
            )}
          </div>
        );
      })()}

      {/* 3. FACT OR CAP? */}
      {isTeen && data.teenMode === 'fact-or-cap' && (() => {
        const item = safeItem(TEEN_FACT_OR_CAP, data.factOrCapIndex);
        return (
          <div className="glass-panel flex min-h-[370px] w-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-indigo-400/45 p-6 text-center">
            <span className="rounded-full border border-indigo-300/45 bg-indigo-500/20 px-3.5 py-0.5 text-xs font-black tracking-widest text-indigo-200 uppercase">
              {item.category} • FACT OR CAP?
            </span>
            <div className="font-display max-w-3xl text-3xl font-black leading-snug text-white sm:text-4xl">
              “{item.statement}”
            </div>

            {!data.revealed ? (
              <div className="mt-2 flex items-center gap-4">
                <span className="rounded-2xl border-2 border-emerald-400/50 bg-emerald-500/20 px-8 py-3 text-xl font-black text-emerald-200">
                  ✅ FACT
                </span>
                <span className="rounded-2xl border-2 border-rose-400/50 bg-rose-500/20 px-8 py-3 text-xl font-black text-rose-200">
                  🧢 CAP (FAKE)
                </span>
              </div>
            ) : (
              <div
                className={`mt-2 max-w-3xl rounded-2xl border-2 px-6 py-3 text-lg font-black sm:text-xl ${
                  item.isFact
                    ? 'border-emerald-300 bg-emerald-500/25 text-emerald-100'
                    : 'border-rose-300 bg-rose-500/25 text-rose-100'
                }`}
              >
                {item.explanation}
              </div>
            )}
          </div>
        );
      })()}

      {/* 4. GAMING & POP CULTURE TRIVIA */}
      {isTeen && data.teenMode === 'trivia' && (() => {
        const item = safeItem(TEEN_TRIVIA, data.triviaIndex);
        return (
          <div className="glass-panel flex w-full flex-col gap-3 rounded-3xl border-2 border-violet-400/45 p-5">
            <span className="self-start rounded-full border border-violet-300/40 bg-violet-500/20 px-3 py-0.5 text-xs font-black tracking-widest text-violet-200 uppercase">
              {item.category}
            </span>

            <div className="font-display text-center text-2xl font-black leading-snug text-white sm:text-3xl">
              {item.question}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {item.options.map((opt, idx) => {
                const isCorrect = idx === item.correctIndex;
                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all ${
                      data.revealed
                        ? isCorrect
                          ? 'scale-[1.02] border-emerald-300 bg-emerald-500/30 text-white shadow-[0_0_25px_rgba(52,211,153,0.45)]'
                          : 'border-white/10 bg-white/5 text-slate-400 opacity-50'
                        : 'border-white/15 bg-[#0B1026]/80 text-white'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-mono-score text-lg font-black ${
                        data.revealed && isCorrect
                          ? 'bg-emerald-400 text-[#0B1026]'
                          : 'bg-violet-500/25 text-violet-200'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="text-lg font-extrabold sm:text-xl">{opt}</span>
                    {data.revealed && isCorrect && (
                      <CheckCircle2 className="ml-auto h-6 w-6 shrink-0 text-emerald-300" />
                    )}
                  </div>
                );
              })}
            </div>

            {data.revealed && (
              <div className="rounded-2xl border border-[#F5C542]/45 bg-[#F5C542]/15 px-4 py-2 text-center text-sm font-bold text-[#FFE28A] sm:text-base">
                ⚡ {item.funFact}
              </div>
            )}
          </div>
        );
      })()}

      {/* 5. TEEN 5-SECOND RULE */}
      {isTeen && data.teenMode === 'five-second' && (() => {
        const item = safeItem(TEEN_FIVE_SECOND, data.fiveSecondIndex);
        return (
          <div className="glass-panel flex min-h-[370px] w-full flex-col items-center justify-center gap-4 rounded-3xl border-2 border-amber-400/45 p-6 text-center">
            <span className="rounded-full border border-amber-300/45 bg-amber-500/20 px-3.5 py-0.5 text-xs font-black tracking-widest text-amber-200 uppercase">
              <Zap className="mr-1 inline h-3.5 w-3.5" />
              {item.category} • 5-SECOND RULE
            </span>
            <div className="font-display max-w-3xl text-3xl font-black text-white sm:text-5xl">
              {item.prompt}
            </div>

            <div className="flex w-full max-w-md flex-col items-center gap-2">
              <div
                className={`font-mono-score text-6xl font-black ${
                  isTimeUp ? 'animate-pulse text-rose-400' : 'text-[#F5C542]'
                }`}
              >
                {isTimeUp ? "TIME'S UP!" : `${ceilSecondsLeft}s`}
              </div>
              <div className="h-3.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-gradient-to-r from-rose-500 to-amber-400 transition-all duration-75"
                  style={{ width: `${timerPct}%` }}
                />
              </div>
            </div>

            {data.revealed && (
              <div className="flex flex-wrap items-center justify-center gap-2">
                {item.sampleAnswers.map((ans, idx) => (
                  <span
                    key={idx}
                    className="rounded-full border border-emerald-300/50 bg-emerald-500/20 px-4 py-1 text-sm font-black text-emerald-100"
                  >
                    {ans}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* 6. WOULD YOU RATHER */}
      {isTeen && data.teenMode === 'wyr' && (() => {
        const item = safeItem(TEEN_WOULD_YOU_RATHER, data.wyrIndex);
        const total = data.wyrVotesA + data.wyrVotesB;
        const pctA = total > 0 ? Math.round((data.wyrVotesA / total) * 100) : 0;
        const pctB = total > 0 ? Math.round((data.wyrVotesB / total) * 100) : 0;
        return (
          <div className="glass-panel flex w-full flex-col gap-4 rounded-3xl border-2 border-violet-400/45 p-6 text-center">
            <span className="self-center rounded-full border border-violet-300/45 bg-violet-500/20 px-3.5 py-0.5 text-xs font-black tracking-widest text-violet-200 uppercase">
              {item.category} • WOULD YOU RATHER?
            </span>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-cyan-400/50 bg-cyan-950/35 p-6">
                <span className="text-6xl">{item.emojiA}</span>
                <div className="font-display text-2xl font-black text-white">{item.optionA}</div>
                {total > 0 && (
                  <span className="rounded-full bg-cyan-400/20 px-4 py-1 font-mono-score text-sm font-black text-cyan-200">
                    {data.wyrVotesA} votes ({pctA}%)
                  </span>
                )}
              </div>
              <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border-2 border-rose-400/50 bg-rose-950/35 p-6">
                <span className="text-6xl">{item.emojiB}</span>
                <div className="font-display text-2xl font-black text-white">{item.optionB}</div>
                {total > 0 && (
                  <span className="rounded-full bg-rose-400/20 px-4 py-1 font-mono-score text-sm font-black text-rose-200">
                    {data.wyrVotesB} votes ({pctB}%)
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};

export default KidsCornerTV;
