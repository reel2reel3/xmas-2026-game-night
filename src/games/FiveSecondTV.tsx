import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Flame, Lock, Sparkles, Timer, XCircle } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { FIVE_SECOND_PROMPTS, type FiveSecondPrompt } from '../data/partyExtras';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface FiveSecondData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  timerTotal: number;
  timerEndAt: number | null;
  status: 'idle' | 'running' | 'passed' | 'buzzed';
  showSamples: boolean;
}

export const DEFAULT_FIVE_SECOND_DATA: FiveSecondData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: FIVE_SECOND_PROMPTS[0]?.id ?? 'fs-1',
  timerTotal: 5,
  timerEndAt: null,
  status: 'idle',
  showSamples: false,
};

const RING_RADIUS = 88;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const FiveSecondTV: React.FC<GameViewProps> = ({ state }) => {
  const data: FiveSecondData = {
    ...DEFAULT_FIVE_SECOND_DATA,
    ...(state.gameData?.fiveSecond || {}),
  };

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 50);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  const currentPrompt: FiveSecondPrompt | undefined = useMemo(() => {
    return (
      FIVE_SECOND_PROMPTS.find((p) => p.id === data.currentId) ?? FIVE_SECOND_PROMPTS[0]
    );
  }, [data.currentId]);

  const msLeft = useMemo(() => {
    if (data.status === 'passed') return 0;
    if (data.status === 'buzzed') return 0;
    if (data.timerEndAt) {
      return Math.max(0, data.timerEndAt - now);
    }
    return data.timerTotal * 1000;
  }, [data.status, data.timerEndAt, data.timerTotal, now]);

  const secondsLeft = msLeft / 1000;
  const totalMs = Math.max(1, data.timerTotal) * 1000;
  const fraction = data.status === 'passed'
    ? 1
    : data.status === 'buzzed'
    ? 0
    : Math.max(0, Math.min(1, msLeft / totalMs));

  const dashOffset = RING_CIRCUMFERENCE * (1 - fraction);
  const isCritical =
    (data.timerEndAt !== null && secondsLeft < 2 && secondsLeft > 0) ||
    (data.timerEndAt !== null && secondsLeft === 0) ||
    data.status === 'buzzed';
  const isPassed = data.status === 'passed';
  const isBuzzed =
    data.status === 'buzzed' || (data.timerEndAt !== null && msLeft === 0);
  const isPromptVisible = data.status !== 'idle';

  if (!currentPrompt) return null;

  const ringColor = isPassed
    ? '#34D399'
    : isCritical
    ? '#E62E38'
    : '#F5C542';

  const ringGlow = isPassed
    ? 'drop-shadow(0 0 18px rgba(52,211,153,0.75))'
    : isCritical
    ? 'drop-shadow(0 0 22px rgba(230,46,56,0.85))'
    : 'drop-shadow(0 0 16px rgba(245,197,66,0.65))';

  return (
    <div className="relative flex w-full max-h-[520px] flex-col items-center justify-center gap-4 px-4 py-2 text-white">
      {/* Top Badges */}
      <div className="flex w-full max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Timer className="h-3.5 w-3.5 text-[#F5C542]" />
            5-Second Rule
          </span>
          {isPromptVisible && (
            <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold text-white">
              {currentPrompt.category}
            </span>
          )}
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3 py-1 text-xs font-semibold text-slate-200">
            {currentPrompt.theme === 'christmas' ? '🎄 Christmas' : '✨ General'}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              currentPrompt.difficulty === 'easy'
                ? 'border-emerald-400/40 bg-[#1B7A4E]/30 text-emerald-300'
                : currentPrompt.difficulty === 'medium'
                ? 'border-[#F5C542]/40 bg-[#F5C542]/20 text-[#FFE28A]'
                : 'border-rose-400/40 bg-[#C81D25]/30 text-rose-300'
            }`}
          >
            {currentPrompt.difficulty}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#141C3A]/80 px-3.5 py-1 text-xs font-bold tracking-wider text-slate-200 uppercase">
          <Flame className="h-3.5 w-3.5 text-[#F5C542]" />
          Beat the {data.timerTotal}.0s Clock!
        </span>
      </div>

      {/* Main Split Stage: Prompt Card + Giant Circular 5.0s Ring */}
      <div className="grid w-full max-w-6xl grid-cols-1 items-center gap-5 md:grid-cols-[1.45fr_0.95fr]">
        {/* Giant Prompt Card */}
        <div
          className={`glass-panel relative flex min-h-[270px] flex-col items-center justify-center rounded-3xl border-2 px-7 py-6 text-center transition-all duration-300 ${
            isPassed
              ? 'border-emerald-400/80 shadow-[0_0_45px_rgba(27,122,78,0.55)]'
              : isBuzzed
              ? 'border-[#E62E38]/80 shadow-[0_0_45px_rgba(200,29,37,0.6)]'
              : 'gold-border-glow'
          }`}
        >
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_50%_0%,rgba(245,197,66,0.16),transparent_68%)]" />

          {isPromptVisible ? (
            <>
              <span className="relative z-10 mb-2 text-xs font-black tracking-[0.22em] text-[#F5C542] uppercase">
                Say 3 Things in {data.timerTotal} Seconds
              </span>

              <h2 className="font-display animate-strike-pop relative z-10 text-3xl leading-tight font-extrabold text-white md:text-5xl">
                {currentPrompt.prompt}!
              </h2>
            </>
          ) : (
            <div className="relative z-10 flex flex-col items-center gap-3">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#F5C542]/45 bg-[#F5C542]/15 text-[#FFE28A] shadow-[0_0_24px_rgba(245,197,66,0.25)]">
                <Lock className="h-8 w-8" />
              </div>
              <span className="text-xs font-black tracking-[0.24em] text-[#F5C542] uppercase">
                Get Ready!
              </span>
              <h2 className="font-display text-3xl leading-tight font-extrabold text-white md:text-4xl">
                Eyes on the Screen...
              </h2>
              <p className="max-w-md text-sm font-medium text-slate-300">
                The question will appear the instant the host starts the {data.timerTotal}-second clock!
              </p>
            </div>
          )}

          {/* Result Banner */}
          {isPassed && (
            <div className="animate-strike-pop relative z-10 mt-5 inline-flex items-center gap-2 rounded-2xl border border-emerald-300/70 bg-[#1B7A4E]/80 px-5 py-2 text-lg font-black tracking-wide text-white shadow-[0_0_24px_rgba(52,211,153,0.45)]">
              <CheckCircle2 className="h-6 w-6 text-[#FFE28A]" />
              PASSED! +100 PTS!
            </div>
          )}

          {isBuzzed && !isPassed && (
            <div className="animate-strike-pop relative z-10 mt-5 inline-flex items-center gap-2 rounded-2xl border border-rose-300/70 bg-[#C81D25]/85 px-5 py-2 text-lg font-black tracking-wide text-white shadow-[0_0_24px_rgba(200,29,37,0.55)]">
              <XCircle className="h-6 w-6 text-rose-200" />
              BUZZED OUT!
            </div>
          )}

          {/* Optional Sample Answers */}
          {data.showSamples && (
            <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-2">
              {currentPrompt.sampleAnswers.map((ans, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/15 px-3 py-1 text-xs font-bold text-[#FFF4CC]"
                >
                  <Sparkles className="h-3 w-3 text-[#F5C542]" />
                  {ans}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Dramatic 5.0s Circular Countdown Ring */}
        <div
          className={`glass-panel relative flex flex-col items-center justify-center rounded-3xl border px-6 py-5 transition-all duration-200 ${
            isCritical && !isPassed
              ? 'animate-pulse border-[#E62E38]/80 bg-[#C81D25]/20 shadow-[0_0_45px_rgba(200,29,37,0.5)]'
              : isPassed
              ? 'border-emerald-400/70 bg-[#1B7A4E]/20 shadow-[0_0_40px_rgba(27,122,78,0.45)]'
              : 'border-[#F5C542]/35 bg-[#141C3A]/75'
          }`}
        >
          <div className="relative flex h-[220px] w-[220px] items-center justify-center">
            <svg
              className="h-full w-full -rotate-90 transform"
              viewBox="0 0 210 210"
            >
              {/* Background Track */}
              <circle
                cx="105"
                cy="105"
                r={RING_RADIUS}
                fill="none"
                stroke="rgba(255,255,255,0.10)"
                strokeWidth="14"
              />
              {/* Animated Progress Ring */}
              <circle
                cx="105"
                cy="105"
                r={RING_RADIUS}
                fill="none"
                stroke={ringColor}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={dashOffset}
                style={{
                  filter: ringGlow,
                  transition: 'stroke 150ms ease',
                }}
              />
            </svg>

            {/* Center Time Readout */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              {isPassed ? (
                <>
                  <CheckCircle2 className="h-14 w-14 text-emerald-300 drop-shadow-[0_0_16px_rgba(52,211,153,0.7)]" />
                  <span className="mt-1 text-base font-black tracking-widest text-emerald-200 uppercase">
                    Cleared!
                  </span>
                </>
              ) : isBuzzed ? (
                <>
                  <span className="font-mono-score text-5xl font-black text-rose-200">
                    0.0s
                  </span>
                  <span className="mt-1 text-xs font-black tracking-widest text-rose-300 uppercase">
                    Time&apos;s Up!
                  </span>
                </>
              ) : (
                <>
                  <span
                    className={`font-mono-score text-6xl font-black tracking-tight ${
                      isCritical ? 'text-rose-200' : 'text-[#FFE28A]'
                    }`}
                  >
                    {secondsLeft.toFixed(1)}
                  </span>
                  <span className="text-xs font-bold tracking-[0.2em] text-slate-300 uppercase">
                    {data.timerEndAt ? 'Seconds Left' : 'Ready'}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FiveSecondTV;
