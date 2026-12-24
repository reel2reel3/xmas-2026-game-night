import React, { useMemo } from 'react';
import { CheckCircle2, Clock, Scale, ShieldAlert, Sparkles } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { TWO_TRUTHS_ITEMS, type TwoTruthsItem } from '../data/partyExtras';
import { SUDDEN_DEATH_TWO_TRUTHS } from '../data/suddenDeath';
import { TVContestantsPanel } from '../components/TVContestantsPanel';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export interface TwoTruthsData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  statementsRevealed: boolean;
  revealed: boolean;
  selections: Record<string, number>;
}

export const DEFAULT_TWO_TRUTHS_DATA: TwoTruthsData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: TWO_TRUTHS_ITEMS[0]?.id ?? 'tt-1',
  statementsRevealed: false,
  revealed: false,
  selections: {},
};

const NUMBERS = ['1', '2', '3'] as const;

export const TwoTruthsTV: React.FC<GameViewProps> = ({ state }) => {
  const data: TwoTruthsData = {
    ...DEFAULT_TWO_TRUTHS_DATA,
    ...(state.gameData?.twoTruths || {}),
  };

  const currentItem: TwoTruthsItem | undefined = useMemo(() => {
    return (
      TWO_TRUTHS_ITEMS.find((item) => item.id === data.currentId) ??
      SUDDEN_DEATH_TWO_TRUTHS.find((item) => item.id === data.currentId) ??
      TWO_TRUTHS_ITEMS[0]
    );
  }, [data.currentId]);

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  const lockedInCount = Object.keys(data.selections || {}).length;

  if (!currentItem) return null;

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-3 px-4 py-2 text-white">
      {/* Top Bar */}
      <div className="flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2">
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
          {!data.statementsRevealed
            ? 'Get Ready to Play!'
            : data.revealed
            ? 'The Lie Is Revealed!'
            : lockedInCount > 0
            ? `Pick 1, 2, or 3 on Phone · ${lockedInCount} Locked In`
            : 'Pick 1, 2, or 3 on Your Phone!'}
        </span>
      </div>

      {/* Main Split Stage (Left: Get Ready OR Topic + 1/2/3 Cards, Right: Contestants) */}
      <div className="grid w-full max-w-[1320px] grid-cols-12 gap-4">
        <div className="col-span-7 flex flex-col gap-3">
          {!data.statementsRevealed ? (
            <div className="glass-panel gold-border-glow flex min-h-[320px] flex-col items-center justify-center rounded-3xl border-2 px-8 py-10 text-center shadow-[0_0_45px_rgba(245,197,66,0.22)]">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-lg">
                <Clock className="h-7 w-7" />
              </div>
              <h2 className="font-display text-gold-gradient text-4xl font-black tracking-wide">
                Get Ready to Play!
              </h2>
              <p className="mt-2.5 max-w-md text-base font-semibold text-slate-300">
                The 3 statements will appear here and on your phones as soon as the Host reveals them.
              </p>
            </div>
          ) : (
            <>
          {/* Topic Header */}
          <div className="glass-panel gold-border-glow relative flex items-center justify-center rounded-2xl px-5 py-3 text-center">
            <div className="pointer-events-none absolute inset-0 rounded-2xl bg-[radial-gradient(circle_at_50%_0%,rgba(245,197,66,0.16),transparent_70%)]" />
            <h2 className="font-display relative z-10 text-xl font-extrabold text-[#FFF8DC] md:text-2xl">
              Topic: {currentItem.topic}
            </h2>
          </div>

          {/* 3 Sleek Numbered Cards (1, 2, 3) */}
          <div className="flex flex-col gap-2.5">
            {currentItem.statements.map((stmt, idx) => {
              const isLie = idx === currentItem.lieIndex;
              const showLie = data.revealed && isLie;
              const showTruth = data.revealed && !isLie;
              const pickers = data.revealed
                ? Object.entries(data.selections || {})
                    .filter(([, pickedIdx]) => pickedIdx === idx)
                    .map(([cid]) => contestantById.get(cid)?.name)
                    .filter((n): n is string => Boolean(n))
                : [];

              return (
                <div
                  key={`${currentItem.id}-${idx}`}
                  className={`relative flex flex-col gap-2 rounded-2xl border-2 px-4 py-3 transition-all duration-500 ${
                    showLie
                      ? 'scale-[1.01] border-[#FF5E66] bg-gradient-to-r from-[#C81D25]/60 via-[#C81D25]/35 to-[#141C3A]/95 shadow-[0_0_38px_rgba(200,29,37,0.6)]'
                      : showTruth
                      ? 'border-emerald-400/80 bg-gradient-to-r from-[#1B7A4E]/55 via-[#1B7A4E]/30 to-[#141C3A]/90 shadow-[0_0_28px_rgba(27,122,78,0.4)]'
                      : 'border-[#F5C542]/35 bg-gradient-to-br from-[#141C3A]/90 to-[#0B1026]/95 shadow-[0_6px_22px_rgba(0,0,0,0.4)]'
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    {/* Number Badge */}
                    <div
                      className={`font-mono-score flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-black transition-all ${
                        showLie
                          ? 'bg-[#C81D25] text-white shadow-[0_0_16px_rgba(200,29,37,0.75)]'
                          : showTruth
                          ? 'bg-emerald-400 text-[#0B1026] shadow-[0_0_16px_rgba(52,211,153,0.65)]'
                          : 'border border-[#F5C542]/50 bg-[#F5C542]/15 text-[#FFE28A]'
                      }`}
                    >
                      {NUMBERS[idx]}
                    </div>

                    {/* Statement Text */}
                    <p
                      className={`flex-1 text-left text-base leading-snug font-bold md:text-lg ${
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
                      <div className="animate-strike-pop flex shrink-0 -rotate-3 items-center gap-1 rounded-xl border-2 border-rose-200 bg-[#C81D25] px-3 py-1 text-xs font-black tracking-widest text-white uppercase shadow-[0_0_24px_rgba(200,29,37,0.85)]">
                        <ShieldAlert className="h-4 w-4" />
                        THE LIE!
                      </div>
                    )}

                    {showTruth && (
                      <div className="animate-strike-pop flex shrink-0 items-center gap-1 rounded-xl border border-emerald-300/70 bg-[#1B7A4E]/80 px-2.5 py-1 text-xs font-black tracking-widest text-emerald-100 uppercase">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-200" />
                        TRUTH
                      </div>
                    )}
                  </div>

                  {data.revealed && pickers.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pl-13">
                      {pickers.map((name) => (
                        <span
                          key={name}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                            isLie
                              ? 'bg-emerald-500/25 text-emerald-200'
                              : 'bg-white/10 text-slate-300'
                          }`}
                        >
                          {isLie ? `✓ ${name} (+1)` : name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Explanation Banner */}
          {data.revealed && (
            <div className="animate-strike-pop flex items-center gap-2.5 rounded-2xl border border-[#FFE28A]/60 bg-gradient-to-r from-[#1B7A4E]/35 via-[#141C3A]/95 to-[#F5C542]/20 px-4 py-2.5 shadow-[0_0_24px_rgba(245,197,66,0.25)]">
              <Sparkles className="h-4 w-4 shrink-0 text-[#F5C542]" />
              <p className="text-sm font-semibold text-[#FFF4CC] md:text-base">
                {currentItem.explanation}
              </p>
            </div>
          )}
            </>
          )}
        </div>

        <TVContestantsPanel state={state} gameId="two-truths" />
      </div>
    </div>
  );
};

export default TwoTruthsTV;
