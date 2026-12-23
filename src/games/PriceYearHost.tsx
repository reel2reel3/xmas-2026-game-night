import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  Eye,
  EyeOff,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { ThemeFilter } from '../types/game';
import { PRICE_AND_YEAR_ITEMS } from '../data/priceAndYear';
import { HostPlayToggle } from '../components/HostPlayToggle';
import {
  computePriceYearWinners,
  DEFAULT_PRICE_YEAR_DATA,
  formatPriceYearValue,
  type GameViewProps,
  type PriceYearData,
} from './PriceYearTV';

export const PriceYearHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: PriceYearData = {
    ...DEFAULT_PRICE_YEAR_DATA,
    ...(state.gameData?.priceYear || {}),
  };
  const [hostReveal, setHostReveal] = useState(false);

  const revealTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (revealTimeoutRef.current) {
        window.clearTimeout(revealTimeoutRef.current);
      }
    };
  }, []);

  const patchData = (patch: Partial<PriceYearData>) => {
    updateGameData({
      priceYear: {
        ...data,
        ...patch,
      },
    });
  };

  const filteredItems = useMemo(() => {
    return PRICE_AND_YEAR_ITEMS.filter((item) => {
      const modeOk = data.modeFilter === 'all' || item.mode === data.modeFilter;
      const themeOk = data.themeFilter === 'all' || item.theme === data.themeFilter;
      return modeOk && themeOk;
    });
  }, [data.modeFilter, data.themeFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredItems.findIndex((i) => i.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredItems, data.currentId]);

  const currentItem = filteredItems[currentIndex];

  useEffect(() => {
    if (filteredItems.length > 0 && !filteredItems.some((i) => i.id === data.currentId)) {
      patchData({
        currentId: filteredItems[0].id,
        guesses: {},
        revealed: false,
        revealTimestamp: 0,
        awardedRoundId: null,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredItems]);

  const loadItem = (id: string) => {
    if (revealTimeoutRef.current) {
      window.clearTimeout(revealTimeoutRef.current);
      revealTimeoutRef.current = null;
    }
    patchData({
      currentId: id,
      guesses: {},
      revealed: false,
      revealTimestamp: 0,
      awardedRoundId: null,
    });
  };

  const handlePrev = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex - 1 + filteredItems.length) % filteredItems.length].id);
  };

  const handleNext = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex + 1) % filteredItems.length].id);
  };

  const handleRandom = () => {
    if (filteredItems.length <= 1) return;
    const others = filteredItems.filter((i) => i.id !== currentItem?.id);
    loadItem(others[Math.floor(Math.random() * others.length)].id);
  };

  const handleGuessChange = (contestantId: string, value: string) => {
    const sanitized = value.replace(/[^0-9.]/g, '');
    patchData({
      guesses: {
        ...data.guesses,
        [contestantId]: sanitized,
      },
    });
  };

  const handleReveal = () => {
    if (!currentItem || data.revealed) return;
    playSfx('drumroll');
    patchData({
      revealed: true,
      revealTimestamp: Date.now(),
    });
    if (revealTimeoutRef.current) {
      window.clearTimeout(revealTimeoutRef.current);
    }
    revealTimeoutRef.current = window.setTimeout(() => {
      playSfx('fanfare');
      triggerConfetti();
    }, 1420);
  };

  const winnerResult = useMemo(() => {
    if (!currentItem) return { winnerIds: [], allOver: false, hasAnyGuess: false };
    return computePriceYearWinners(
      state.contestants,
      data.guesses,
      currentItem.actualValue,
      data.noGoingOver
    );
  }, [state.contestants, data.guesses, currentItem, data.noGoingOver]);

  const winners = state.contestants.filter((c) => winnerResult.winnerIds.includes(c.id));

  const handleAwardWinners = () => {
    if (!currentItem || winners.length === 0) return;
    winners.forEach((w) => awardPoints(w.id, 200));
    playSfx('applause');
    patchData({ awardedRoundId: currentItem.id });
  };

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Filters & Rule Toggle */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Mode Filter */}
          <div className="flex rounded-xl border border-white/10 bg-[#070A1A]/80 p-1">
            {(
              [
                { id: 'all', label: 'All Modes' },
                { id: 'year', label: '📅 Guess the Year' },
                { id: 'price', label: '🏷️ Price Is Right' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => patchData({ modeFilter: m.id })}
                className={`rounded-lg px-3.5 py-2 text-xs font-bold transition sm:text-sm ${
                  data.modeFilter === m.id
                    ? 'bg-[#F5C542] text-[#0B1026] shadow'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Theme Filter */}
          <div className="flex items-center gap-1.5">
            {(['all', 'christmas', 'general'] as ThemeFilter[]).map((t) => (
              <button
                key={t}
                onClick={() => patchData({ themeFilter: t })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  data.themeFilter === t
                    ? 'bg-[#C81D25] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {t === 'all' ? 'All Themes' : t === 'christmas' ? '🎄 Xmas' : '✨ General'}
              </button>
            ))}
          </div>

          {/* Rule Toggle */}
          <button
            onClick={() => patchData({ noGoingOver: !data.noGoingOver })}
            className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold uppercase tracking-wider transition ${
              data.noGoingOver
                ? 'border-[#F5C542]/60 bg-[#F5C542]/20 text-[#FFE28A]'
                : 'border-sky-400/50 bg-sky-500/20 text-sky-200'
            }`}
          >
            Rule: {data.noGoingOver ? 'Without Going Over' : 'Closest Overall'}
          </button>
        </div>
      </div>

      {/* Item Preview & Navigation */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-300">
            Showcase{' '}
            <span className="font-mono-score font-bold text-[#F5C542]">
              {filteredItems.length > 0 ? currentIndex + 1 : 0}
            </span>{' '}
            of{' '}
            <span className="font-mono-score font-bold text-white">
              {filteredItems.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              onClick={handleRandom}
              className="flex items-center gap-1.5 rounded-xl border border-[#F5C542]/40 bg-[#F5C542]/15 px-3 py-2 text-sm font-semibold text-[#FFE28A] hover:bg-[#F5C542]/25"
            >
              <Shuffle className="h-4 w-4" /> Random
            </button>
            <button
              onClick={handleNext}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {currentItem ? (
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-[#070A1A]/70 p-4">
              <div className="text-5xl">{currentItem.emoji}</div>
              <div>
                <div className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                  {currentItem.mode === 'year' ? 'Guess the Year' : 'Price Is Right'}
                </div>
                <div className="font-display text-xl font-bold text-white">
                  {currentItem.title}
                </div>
                <div className="text-sm text-slate-300">{currentItem.subtitle}</div>
              </div>
            </div>

            <div className="rounded-xl border border-[#F5C542]/30 bg-[#141C3A]/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                  Actual Value
                </span>
                <div className="flex items-center gap-2">
                  {state.mirrorMode && !data.revealed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/30 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                      <EyeOff className="h-3 w-3" /> Mirror Mode
                    </span>
                  )}
                  <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
                </div>
              </div>
              {state.mirrorMode && !data.revealed ? (
                <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-dashed border-white/20 bg-black/30 px-4 py-2.5 text-sm font-semibold text-slate-400">
                  <EyeOff className="h-4 w-4" /> Hidden in Mirror Mode
                </div>
              ) : !hostReveal && !data.revealed ? (
                <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-dashed border-emerald-400/30 bg-black/30 px-4 py-2.5 text-sm font-semibold text-slate-400">
                  <EyeOff className="h-4 w-4 text-emerald-400" /> Answer hidden — Host Play is ON (switch to Host Reveal to peek)
                </div>
              ) : (
                <div className="mt-1">
                  <div className="font-mono-score text-3xl font-black text-[#FFE28A]">
                    {formatPriceYearValue(currentItem.actualValue, currentItem.unit)}
                  </div>
                  <div className="mt-1 text-xs text-slate-300">{currentItem.funFact}</div>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* Contestant Guess Inputs */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-xs font-bold tracking-widest text-slate-300 uppercase">
            Enter Contestant Guesses (Synced Live to TV)
          </span>
          <button
            onClick={() => patchData({ guesses: {} })}
            className="flex items-center gap-1 rounded-lg bg-white/5 px-2.5 py-1 text-xs font-semibold text-slate-300 hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Clear Bids
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => {
            const isWinner = data.revealed && winnerResult.winnerIds.includes(c.id);
            return (
              <div
                key={c.id}
                className={`flex flex-col gap-2 rounded-xl border p-3 transition ${
                  isWinner
                    ? 'border-[#F5C542] bg-[#F5C542]/15'
                    : 'border-white/15 bg-[#070A1A]/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white">{c.name}</span>
                  </div>
                  {isWinner && <Crown className="h-4 w-4 text-[#F5C542]" />}
                </div>
                <div className="relative flex items-center">
                  {currentItem?.unit === 'usd' && (
                    <span className="pointer-events-none absolute left-3 text-base font-bold text-[#F5C542]">
                      $
                    </span>
                  )}
                  <input
                    type="text"
                    inputMode="numeric"
                    value={data.guesses[c.id] ?? ''}
                    onChange={(e) => handleGuessChange(c.id, e.target.value)}
                    placeholder={currentItem?.unit === 'usd' ? 'e.g. 199' : 'e.g. 1985'}
                    className={`font-mono-score w-full rounded-lg border border-white/15 bg-[#141C3A] py-2 pr-3 text-lg font-bold text-white placeholder-slate-500 focus:border-[#F5C542] focus:outline-none ${
                      currentItem?.unit === 'usd' ? 'pl-7' : 'pl-3'
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Reveal & Auto-Award Winner */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        <button
          onClick={handleReveal}
          disabled={data.revealed}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-4 text-lg font-black tracking-wide text-[#0B1026] shadow-[0_0_28px_rgba(245,197,66,0.4)] transition hover:brightness-110 disabled:opacity-50"
        >
          {data.revealed ? (
            <>
              <Sparkles className="h-5 w-5" /> ACTUAL VALUE REVEALED
            </>
          ) : (
            <>
              <Eye className="h-5 w-5" /> REVEAL ACTUAL VALUE
            </>
          )}
        </button>

        {data.revealed && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5C542]/40 bg-[#141C3A]/90 px-4 py-3">
            {winners.length > 0 ? (
              <>
                <div className="flex items-center gap-2 text-sm font-bold text-[#FFE28A]">
                  <Crown className="h-5 w-5 text-[#F5C542]" />
                  Winner{winners.length > 1 ? 's (Tie!)' : ''}:{' '}
                  <span className="text-white">
                    {winners.map((w) => w.name).join(', ')}
                  </span>
                </div>
                <button
                  onClick={handleAwardWinners}
                  disabled={data.awardedRoundId === currentItem?.id}
                  className="flex items-center gap-2 rounded-xl bg-[#1B7A4E] px-4 py-2.5 text-sm font-black text-white shadow transition hover:bg-[#25A168] disabled:opacity-50"
                >
                  <Trophy className="h-4 w-4" />
                  {data.awardedRoundId === currentItem?.id
                    ? 'Awarded +200!'
                    : `Award Winner${winners.length > 1 ? 's' : ''} (+200 pts)`}
                </button>
              </>
            ) : (
              <div className="text-sm font-semibold text-rose-300">
                {winnerResult.allOver
                  ? 'Everyone went over! Switch rule to "Closest Overall" or move to next showcase.'
                  : 'No numeric guesses were entered for this round.'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PriceYearHost;
