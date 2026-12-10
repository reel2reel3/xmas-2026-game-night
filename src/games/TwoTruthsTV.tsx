import React, { useMemo } from 'react';
import { CheckCircle2, Scale, ShieldAlert, Sparkles } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { TWO_TRUTHS_ITEMS, type TwoTruthsItem } from '../data/partyExtras';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface TwoTruthsData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  revealed: boolean;
}

export const DEFAULT_TWO_TRUTHS_DATA: TwoTruthsData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: TWO_TRUTHS_ITEMS[0]?.id ?? 'tt-1',
  revealed: false,
};

const LETTERS = ['A', 'B', 'C'] as const;

export const TwoTruthsTV: React.FC<GameViewProps> = ({ state }) => {
  const data: TwoTruthsData = {
    ...DEFAULT_TWO_TRUTHS_DATA,
    ...(state.gameData?.twoTruths || {}),
  };

  const currentItem: TwoTruthsItem | undefined = useMemo(() => {
    return (
      TWO_TRUTHS_ITEMS.find((item) => item.id === data.currentId) ?? TWO_TRUTHS_ITEMS[0]
    );
  }, [data.currentId]);

  if (!currentItem) return null;

  return (
    <div className="relative flex w-full max-h-[520px] flex-col items-center justify-center gap-3.5 px-4 py-2 text-white">
      {/* Top Bar */}
      <div className="flex w-full max-w-6xl flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Scale className="h-3.5 w-3.5 text-[#F5C542]" />
            Two Truths &amp; a Holiday Lie
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3 py-1 text-xs font-semibold text-slate-200">
            {currentItem.theme === 'christmas' ? '🎄 Christmas' : '✨ General'}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              currentItem.difficulty === 'easy'
                ? 'border-emerald-400/40 bg-[#1B7A4E]/30 text-emerald-300'
                : currentItem.difficulty === 'medium'
                ? 'border-[#F5C542]/40 bg-[#F5C542]/20 text-[#FFE28A]'
                : 'border-rose-400/40 bg-[#C81D25]/30 text-rose-300'
            }`}
          >
            {currentItem.difficulty}
          </span>
        </div>

        <span className="text-xs font-bold tracking-widest text-slate-300 uppercase">
          Spot the 1 Fake Statement!
        </span>
      </div>

      {/* Topic Header */}
      <div className="glass-panel gold-border-glow relative flex w-full max-w-6xl items-center justify-center rounded-2xl px-6 py-3 text-center">
        <div className="pointer-events-none absolute inset-0 rounded-2xl bg-[radial-gradient(circle_at_50%_0%,rgba(245,197,66,0.16),transparent_70%)]" />
        <h2 className="font-display relative z-10 text-2xl font-extrabold text-[#FFF8DC] md:text-3xl">
          Topic: {currentItem.topic}
        </h2>
      </div>

      {/* 3 Sleek Numbered Cards (A, B, C) */}
      <div className="flex w-full max-w-6xl flex-col gap-3">
        {currentItem.statements.map((stmt, idx) => {
          const isLie = idx === currentItem.lieIndex;
          const showLie = data.revealed && isLie;
          const showTruth = data.revealed && !isLie;

          return (
            <div
              key={`${currentItem.id}-${idx}`}
              className={`relative flex items-center gap-4 rounded-2xl border-2 px-5 py-3.5 transition-all duration-500 ${
                showLie
                  ? 'scale-[1.01] border-[#FF5E66] bg-gradient-to-r from-[#C81D25]/60 via-[#C81D25]/35 to-[#141C3A]/95 shadow-[0_0_38px_rgba(200,29,37,0.6)]'
                  : showTruth
                  ? 'border-emerald-400/80 bg-gradient-to-r from-[#1B7A4E]/55 via-[#1B7A4E]/30 to-[#141C3A]/90 shadow-[0_0_28px_rgba(27,122,78,0.4)]'
                  : 'border-[#F5C542]/35 bg-gradient-to-br from-[#141C3A]/90 to-[#0B1026]/95 shadow-[0_6px_22px_rgba(0,0,0,0.4)]'
              }`}
            >
              {/* Letter Badge */}
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl font-black transition-all md:h-12 md:w-12 md:text-2xl ${
                  showLie
                    ? 'bg-[#C81D25] text-white shadow-[0_0_16px_rgba(200,29,37,0.75)]'
                    : showTruth
                    ? 'bg-emerald-400 text-[#0B1026] shadow-[0_0_16px_rgba(52,211,153,0.65)]'
                    : 'border border-[#F5C542]/50 bg-[#F5C542]/15 text-[#FFE28A]'
                }`}
              >
                {LETTERS[idx]}
              </div>

              {/* Statement Text */}
              <p
                className={`flex-1 text-left text-lg leading-snug font-bold md:text-2xl ${
                  showLie
                    ? 'text-rose-100'
                    : showTruth
                    ? 'text-emerald-50'
                    : 'text-white'
                }`}
              >
                {stmt}
              </p>

              {/* Dramatic Reveal Stamp */}
              {showLie && (
                <div className="animate-strike-pop flex shrink-0 -rotate-3 items-center gap-1.5 rounded-xl border-2 border-rose-200 bg-[#C81D25] px-4 py-1.5 text-sm font-black tracking-widest text-white uppercase shadow-[0_0_24px_rgba(200,29,37,0.85)] md:text-base">
                  <ShieldAlert className="h-5 w-5" />
                  THE LIE!
                </div>
              )}

              {showTruth && (
                <div className="animate-strike-pop flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300/70 bg-[#1B7A4E]/80 px-3.5 py-1.5 text-xs font-black tracking-widest text-emerald-100 uppercase md:text-sm">
                  <CheckCircle2 className="h-4 w-4 text-emerald-200" />
                  TRUTH
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Explanation Banner */}
      {data.revealed && (
        <div className="animate-strike-pop flex w-full max-w-6xl items-center gap-3 rounded-2xl border border-[#FFE28A]/60 bg-gradient-to-r from-[#1B7A4E]/35 via-[#141C3A]/95 to-[#F5C542]/20 px-5 py-3 shadow-[0_0_24px_rgba(245,197,66,0.25)]">
          <Sparkles className="h-5 w-5 shrink-0 text-[#F5C542]" />
          <p className="text-base font-semibold text-[#FFF4CC] md:text-lg">
            {currentItem.explanation}
          </p>
        </div>
      )}
    </div>
  );
};

export default TwoTruthsTV;
