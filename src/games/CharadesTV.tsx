import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Drama, Eye, Lock, Sparkles } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { CHARADES_PROMPTS, type CharadesPrompt } from '../data/partyExtras';
import { SUDDEN_DEATH_CHARADES } from '../data/suddenDeath';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface CharadesData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  wordRevealed: boolean;
  timerTotal: number;
  timerEndAt: number | null;
  timerPausedLeft: number | null;
}

export const DEFAULT_CHARADES_DATA: CharadesData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: CHARADES_PROMPTS[0]?.id ?? 'ch-1',
  wordRevealed: false,
  timerTotal: 60,
  timerEndAt: null,
  timerPausedLeft: null,
};

export const CharadesTV: React.FC<GameViewProps> = ({ state }) => {
  const data: CharadesData = {
    ...DEFAULT_CHARADES_DATA,
    ...(state.gameData?.charades || {}),
  };

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 80);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  const currentPrompt: CharadesPrompt | undefined = useMemo(() => {
    return (
      CHARADES_PROMPTS.find((p) => p.id === data.currentId) ??
      SUDDEN_DEATH_CHARADES.find((p) => p.id === data.currentId) ??
      CHARADES_PROMPTS[0]
    );
  }, [data.currentId]);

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
      return Math.max(
        0,
        Math.min(100, (data.timerPausedLeft / Math.max(1, data.timerTotal)) * 100)
      );
    }
    return 100;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const isRunning = data.timerEndAt !== null && secondsLeft > 0;
  const isUrgent = data.timerEndAt !== null && secondsLeft <= 10 && secondsLeft > 0;
  const isTimeUp = data.timerEndAt !== null && secondsLeft === 0;

  if (!currentPrompt) return null;

  return (
    <div className="relative flex w-full max-h-[520px] flex-col items-center justify-center gap-4 px-4 py-2 text-white">
      {/* Top Bar: Badges + 60s Countdown */}
      <div className="flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Drama className="h-3.5 w-3.5 text-[#F5C542]" />
            Charades · Act It Out
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold text-white">
            {currentPrompt.category}
          </span>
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

        {/* 60-Second Countdown Pill */}
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-5 py-2 transition-all ${
            isUrgent || isTimeUp
              ? 'animate-pulse border-[#E62E38] bg-[#C81D25]/35 shadow-[0_0_28px_rgba(200,29,37,0.65)]'
              : isRunning
              ? 'border-[#F5C542]/70 bg-[#141C3A]/90 shadow-[0_0_20px_rgba(245,197,66,0.25)]'
              : 'border-white/20 bg-[#141C3A]/80'
          }`}
        >
          <Clock
            className={`h-6 w-6 ${
              isUrgent || isTimeUp ? 'text-rose-300' : 'text-[#F5C542]'
            }`}
          />
          <span
            className={`font-mono-score text-3xl font-black md:text-4xl ${
              isUrgent || isTimeUp ? 'text-rose-200' : 'text-[#FFE28A]'
            }`}
          >
            {isTimeUp ? 'TIME!' : `${secondsLeft}s`}
          </span>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div className="h-2.5 w-full max-w-6xl overflow-hidden rounded-full bg-white/10 shadow-inner">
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

      {/* Center Stage Card */}
      {data.wordRevealed ? (
        <div className="animate-strike-pop glass-panel relative flex min-h-[290px] w-full max-w-5xl flex-col items-center justify-center rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#1B7A4E]/40 via-[#141C3A]/95 to-[#F5C542]/20 px-8 py-7 text-center shadow-[0_0_50px_rgba(245,197,66,0.4)]">
          <span className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/60 bg-[#F5C542]/20 px-4 py-1 text-xs font-black tracking-[0.22em] text-[#FFE28A] uppercase">
            <Eye className="h-3.5 w-3.5" /> Secret Prompt Revealed
          </span>
          <h2 className="font-display text-3xl leading-tight font-extrabold text-[#FFF8DC] md:text-5xl">
            {currentPrompt.prompt}
          </h2>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-semibold text-slate-200">
            <Sparkles className="h-4 w-4 text-[#F5C542]" />
            Category: {currentPrompt.category}
          </div>
        </div>
      ) : (
        <div className="glass-panel gold-border-glow relative flex min-h-[290px] w-full max-w-5xl flex-col items-center justify-center rounded-3xl px-8 py-7 text-center">
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_50%_15%,rgba(245,197,66,0.16),transparent_65%)]" />

          <div className="relative z-10 mb-4 flex h-20 w-20 items-center justify-center rounded-full border-2 border-[#F5C542]/50 bg-[#F5C542]/15 shadow-[0_0_30px_rgba(245,197,66,0.3)]">
            <Lock className="h-9 w-9 text-[#FFE28A]" />
          </div>

          <h2 className="font-display relative z-10 text-3xl font-black tracking-wide text-white uppercase md:text-5xl">
            {isRunning
              ? 'ACTING IN PROGRESS...'
              : isTimeUp
              ? "TIME'S UP! READY TO REVEAL!"
              : 'GET READY TO ACT!'}
          </h2>

          <p className="relative z-10 mt-3 max-w-2xl text-base font-medium text-slate-300 md:text-xl">
            No talking, no sound effects — shout out your guesses before the clock hits zero!
          </p>

          <div className="relative z-10 mt-5 flex flex-wrap items-center justify-center gap-3">
            <span className="rounded-xl border border-[#F5C542]/40 bg-[#141C3A]/85 px-4 py-1.5 text-sm font-bold text-[#FFE28A]">
              Category: {currentPrompt.category}
            </span>
            <span className="rounded-xl border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-bold text-slate-200 capitalize">
              Difficulty: {currentPrompt.difficulty}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CharadesTV;
