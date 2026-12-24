import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Crown, DollarSign, Sparkles, Tag, Trophy } from 'lucide-react';
import type {
  Contestant,
  GameState,
  PriceYearItem,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { PRICE_AND_YEAR_ITEMS } from '../data/priceAndYear';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface PriceYearData {
  modeFilter: 'all' | 'year' | 'price';
  themeFilter: ThemeFilter;
  currentId: string;
  guesses: Record<string, string>;
  noGoingOver: boolean;
  revealed: boolean;
  revealTimestamp: number;
  awardedRoundId: string | null;
}

export const DEFAULT_PRICE_YEAR_DATA: PriceYearData = {
  modeFilter: 'all',
  themeFilter: 'all',
  currentId: PRICE_AND_YEAR_ITEMS[0]?.id ?? 'py-y1',
  guesses: {},
  noGoingOver: true,
  revealed: false,
  revealTimestamp: 0,
  awardedRoundId: null,
};

export function formatPriceYearValue(value: number, unit: 'year' | 'usd'): string {
  if (unit === 'usd') {
    return `$${value.toLocaleString()}`;
  }
  return String(value);
}

export function computePriceYearWinners(
  contestants: Contestant[],
  guesses: Record<string, string>,
  actualValue: number,
  noGoingOver: boolean
): {
  winnerIds: string[];
  allOver: boolean;
  hasAnyGuess: boolean;
} {
  const parsed = contestants
    .map((c) => {
      const raw = (guesses[c.id] ?? '').trim();
      if (!raw) return null;
      const num = Number(raw);
      if (!Number.isFinite(num)) return null;
      return { id: c.id, guess: num, diff: Math.abs(actualValue - num), over: num > actualValue };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  if (parsed.length === 0) {
    return { winnerIds: [], allOver: false, hasAnyGuess: false };
  }

  const eligible = noGoingOver ? parsed.filter((p) => !p.over) : parsed;
  if (eligible.length === 0) {
    return { winnerIds: [], allOver: true, hasAnyGuess: true };
  }

  const minDiff = Math.min(...eligible.map((p) => p.diff));
  const winnerIds = eligible.filter((p) => p.diff === minDiff).map((p) => p.id);
  return { winnerIds, allOver: false, hasAnyGuess: true };
}

export const PriceYearTV: React.FC<GameViewProps> = ({ state }) => {
  const data: PriceYearData = {
    ...DEFAULT_PRICE_YEAR_DATA,
    ...(state.gameData?.priceYear || {}),
  };

  const currentItem: PriceYearItem | undefined = useMemo(() => {
    return (
      PRICE_AND_YEAR_ITEMS.find((i) => i.id === data.currentId) ?? PRICE_AND_YEAR_ITEMS[0]
    );
  }, [data.currentId]);

  // Dramatic slot-machine / count-up animation when revealed
  const [displayValue, setDisplayValue] = useState<number>(0);
  const [revealLocked, setRevealLocked] = useState<boolean>(false);

  useEffect(() => {
    if (!currentItem) return;
    if (!data.revealed) {
      setRevealLocked(false);
      setDisplayValue(0);
      return;
    }

    const durationMs = 1400;
    const elapsedAlready = data.revealTimestamp ? Date.now() - data.revealTimestamp : durationMs;
    if (elapsedAlready >= durationMs) {
      setDisplayValue(currentItem.actualValue);
      setRevealLocked(true);
      return;
    }

    setRevealLocked(false);
    const startTime = Date.now();
    const remaining = Math.max(250, durationMs - elapsedAlready);
    const minRoll = currentItem.unit === 'year' ? 1950 : Math.max(1, Math.floor(currentItem.actualValue * 0.2));
    const maxRoll = currentItem.unit === 'year' ? 2025 : Math.max(50, Math.ceil(currentItem.actualValue * 1.6));

    const intervalId = window.setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed >= remaining) {
        window.clearInterval(intervalId);
        setDisplayValue(currentItem.actualValue);
        setRevealLocked(true);
      } else {
        const progress = elapsed / remaining;
        if (progress < 0.72) {
          // Rapid slot-machine roll
          const rand = Math.floor(minRoll + Math.random() * (maxRoll - minRoll));
          setDisplayValue(rand);
        } else {
          // Ease toward exact answer
          const t = (progress - 0.72) / 0.28;
          const base = currentItem.unit === 'year' ? currentItem.actualValue - 12 : Math.round(currentItem.actualValue * 0.85);
          const val = Math.round(base + (currentItem.actualValue - base) * t);
          setDisplayValue(val);
        }
      }
    }, 55);

    return () => window.clearInterval(intervalId);
  }, [data.revealed, data.revealTimestamp, currentItem]);

  const participatingIds = useMemo<string[]>(() => {
    const raw = state.gameData?.universalMatch?.['price-year']?.participatingIds;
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

  const { winnerIds, allOver } = useMemo(() => {
    if (!currentItem) return { winnerIds: [] as string[], allOver: false };
    return computePriceYearWinners(
      visibleContestants,
      data.guesses,
      currentItem.actualValue,
      data.noGoingOver
    );
  }, [visibleContestants, data.guesses, currentItem, data.noGoingOver]);

  if (!currentItem) return null;

  const isYear = currentItem.mode === 'year';

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-3 px-4 py-2 text-white">
      {/* Top Mode & Rules Bar */}
      <div className="flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1 text-xs font-black tracking-[0.18em] uppercase shadow-lg ${
              isYear
                ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                : 'border-emerald-400/50 bg-[#1B7A4E]/35 text-emerald-200'
            }`}
          >
            {isYear ? <Calendar className="h-3.5 w-3.5" /> : <Tag className="h-3.5 w-3.5" />}
            {isYear ? 'GUESS THE RELEASE YEAR' : 'GUESS THE LAUNCH PRICE'}
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3 py-1 text-xs font-semibold text-slate-200">
            {currentItem.theme === 'christmas' ? '🎄 Holiday Showcase' : '✨ Retro Showcase'}
          </span>
        </div>

        <span className="rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-extrabold tracking-widest text-[#FFE28A] uppercase">
          Rule: {data.noGoingOver ? 'Closest Without Going Over' : 'Closest Overall'}
        </span>
      </div>

      {/* Main Showcase Split (always side-by-side left-to-right on TV) */}
      <div className="grid w-full max-w-[1320px] grid-cols-12 gap-4">
        {/* Left: Showcase Item Card + Slot Reveal */}
        <div className="glass-panel gold-border-glow relative col-span-5 flex flex-col items-center justify-center overflow-hidden rounded-3xl p-5 text-center">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(245,197,66,0.16),transparent_65%)]" />

          <div className="relative z-10 flex flex-col items-center">
            <div className="mb-3 flex h-24 w-24 items-center justify-center rounded-3xl border border-[#F5C542]/40 bg-[#070A1A]/75 text-6xl shadow-[0_0_40px_rgba(245,197,66,0.2)]">
              <span className="select-none drop-shadow-[0_6px_14px_rgba(0,0,0,0.6)]">
                {currentItem.emoji}
              </span>
            </div>

            <h2 className="font-display text-3xl font-black tracking-tight text-white md:text-4xl">
              {currentItem.title}
            </h2>
            <p className="mt-1 text-base font-medium text-slate-300 md:text-lg">
              {currentItem.subtitle}
            </p>

            {/* Dramatic Slot-Machine Reveal Box */}
            <div className="mt-4 w-full max-w-md">
              {data.revealed ? (
                <div
                  className={`rounded-3xl border-2 p-1 transition-all duration-300 ${
                    revealLocked
                      ? 'animate-strike-pop border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] shadow-[0_0_45px_rgba(245,197,66,0.55)]'
                      : 'border-[#F5C542]/60 bg-[#141C3A]'
                  }`}
                >
                  <div className="rounded-[20px] bg-gradient-to-b from-[#162044] to-[#0B1026] px-5 py-3">
                    <div className="text-[11px] font-extrabold tracking-[0.26em] text-[#F5C542] uppercase">
                      {revealLocked
                        ? isYear
                          ? 'Official Release Year'
                          : 'Actual Launch Price'
                        : 'Calculating...'}
                    </div>
                    <div className="font-mono-score text-gold-gradient mt-0.5 text-5xl font-black md:text-6xl">
                      {formatPriceYearValue(displayValue, currentItem.unit)}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border-2 border-dashed border-[#F5C542]/40 bg-[#070A1A]/60 px-5 py-3.5">
                  <div className="flex items-center justify-center gap-2 text-xs font-bold tracking-[0.2em] text-[#FFE28A]/80 uppercase">
                    {isYear ? (
                      <Calendar className="h-4 w-4 text-[#F5C542]" />
                    ) : (
                      <DollarSign className="h-4 w-4 text-[#F5C542]" />
                    )}
                    Lock In Your Guesses!
                  </div>
                  <div className="font-mono-score mt-0.5 text-4xl font-black tracking-widest text-white/30">
                    {isYear ? '????' : '$???'}
                  </div>
                </div>
              )}
            </div>

            {/* Fun Fact Banner */}
            {data.revealed && revealLocked && (
              <div className="mt-4 flex max-w-xl items-start gap-2.5 rounded-2xl border border-[#F5C542]/35 bg-[#F5C542]/10 px-4 py-2.5 text-left">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F5C542]" />
                <p className="text-sm font-medium text-[#FFF4CC] md:text-base">{currentItem.funFact}</p>
              </div>
            )}
          </div>
        </div>

        {/* Right: Contestant Guesses Leaderboard */}
        <div className="glass-panel col-span-7 flex flex-col justify-between rounded-3xl p-4">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold tracking-wider text-[#FFE28A] uppercase">
                <Trophy className="h-4 w-4 text-[#F5C542]" />
                Contestant Bids
              </h3>
              {data.revealed && revealLocked && allOver && (
                <span className="rounded-full bg-[#C81D25]/35 px-2.5 py-0.5 text-xs font-bold text-rose-200">
                  Everyone Went Over! 😱
                </span>
              )}
            </div>

            <div className={`grid gap-2.5 ${visibleContestants.length > 4 ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {visibleContestants.map((c) => {
                const raw = (data.guesses[c.id] ?? '').trim();
                const hasGuess = raw !== '' && Number.isFinite(Number(raw));
                const numGuess = hasGuess ? Number(raw) : null;
                const isWinner = revealLocked && winnerIds.includes(c.id);
                const isOver =
                  revealLocked &&
                  data.noGoingOver &&
                  numGuess !== null &&
                  numGuess > currentItem.actualValue;
                const diff =
                  revealLocked && numGuess !== null
                    ? Math.abs(currentItem.actualValue - numGuess)
                    : null;

                return (
                  <div
                    key={c.id}
                    className={`relative flex items-center justify-between rounded-2xl border-2 px-3.5 py-2.5 transition-all duration-300 ${
                      isWinner
                        ? 'scale-[1.01] border-[#FFE28A] bg-gradient-to-r from-[#F5C542]/25 to-[#1B7A4E]/30 shadow-[0_0_24px_rgba(245,197,66,0.38)]'
                        : isOver
                        ? 'border-rose-500/40 bg-[#C81D25]/15 opacity-75'
                        : 'border-white/10 bg-[#070A1A]/65'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="h-8 w-1.5 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <div>
                        <div className="flex items-center gap-1.5 text-lg font-extrabold text-white">
                          {c.name}
                          {isWinner && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C542] px-2 py-0.5 text-[11px] font-black text-[#0B1026]">
                              <Crown className="h-3 w-3" /> WINNER
                            </span>
                          )}
                        </div>
                        {revealLocked && numGuess !== null && (
                          <div className="text-xs font-bold">
                            {isOver ? (
                              <span className="text-rose-400">
                                OVER BY {formatPriceYearValue(numGuess - currentItem.actualValue, currentItem.unit)} ❌
                              </span>
                            ) : diff === 0 ? (
                              <span className="text-emerald-300">EXACT SPOT ON! 🎯</span>
                            ) : (
                              <span className="text-slate-300">
                                Off by {currentItem.unit === 'usd' ? `$${diff}` : `${diff} yr${diff === 1 ? '' : 's'}`}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      {hasGuess && numGuess !== null ? (
                        data.revealed ? (
                          <span
                            className={`font-mono-score text-2xl font-black ${
                              isWinner
                                ? 'text-[#FFE28A]'
                                : isOver
                                ? 'text-rose-300 line-through'
                                : 'text-white'
                            }`}
                          >
                            {formatPriceYearValue(numGuess, currentItem.unit)}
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

export default PriceYearTV;
