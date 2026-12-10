import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Dices, ListChecks, Sparkles } from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
import { SCATTERGORIES_LISTS, type ScattergoriesList } from '../data/partyExtras';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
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
}

export const DEFAULT_SCATTERGORIES_DATA: ScattergoriesData = {
  listId: SCATTERGORIES_LISTS[0]?.id ?? 'scat-1',
  letter: 'S',
  spinning: false,
  spinNonce: 0,
  timerTotal: 60,
  timerEndAt: null,
  timerPausedLeft: null,
};

export const ScattergoriesTV: React.FC<GameViewProps> = ({ state }) => {
  const data: ScattergoriesData = {
    ...DEFAULT_SCATTERGORIES_DATA,
    ...(state.gameData?.scattergories || {}),
  };

  const [now, setNow] = useState(() => Date.now());
  const [displayLetter, setDisplayLetter] = useState(data.letter);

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
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 80);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  const currentList: ScattergoriesList | undefined = useMemo(() => {
    return (
      SCATTERGORIES_LISTS.find((l) => l.id === data.listId) ?? SCATTERGORIES_LISTS[0]
    );
  }, [data.listId]);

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

  const isUrgent = data.timerEndAt !== null && secondsLeft <= 10 && secondsLeft > 0;
  const isTimeUp = data.timerEndAt !== null && secondsLeft === 0;

  if (!currentList) return null;

  return (
    <div className="relative flex w-full max-h-[520px] flex-col items-center justify-center gap-3.5 px-4 py-2 text-white">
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

      {/* Main Split: Giant Letter Spinner + 2x3 Glowing Categories Grid */}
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

        {/* 6 Numbered Categories in 2x3 Glowing Grid */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {currentList.categories.map((cat, idx) => (
            <div
              key={`${currentList.id}-${idx}`}
              className="flex items-center gap-3.5 rounded-2xl border border-[#F5C542]/35 bg-gradient-to-br from-[#141C3A]/90 to-[#0B1026]/95 px-4 py-4 shadow-[0_6px_22px_rgba(0,0,0,0.4)]"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#F5C542]/50 bg-[#F5C542]/15 font-mono-score text-xl font-black text-[#FFE28A]">
                {idx + 1}
              </div>
              <div className="text-left text-lg leading-snug font-bold text-white md:text-xl">
                {cat}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ScattergoriesTV;
