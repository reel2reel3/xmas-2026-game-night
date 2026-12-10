import React, { useEffect, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { WHO_SAID_IT_QUOTES } from '../data/partyExtras';
import {
  DEFAULT_WHO_SAID_IT_DATA,
  type GameViewProps,
  type WhoSaidItData,
} from './WhoSaidItTV';

export const WhoSaidItHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: WhoSaidItData = {
    ...DEFAULT_WHO_SAID_IT_DATA,
    ...(state.gameData?.whoSaidIt || {}),
  };

  const patchData = (patch: Partial<WhoSaidItData>) => {
    updateGameData({
      whoSaidIt: {
        ...data,
        ...patch,
      },
    });
  };

  const filteredQuotes = useMemo(() => {
    return WHO_SAID_IT_QUOTES.filter((q) => {
      const themeOk = data.themeFilter === 'all' || q.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || q.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredQuotes.findIndex((q) => q.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredQuotes, data.currentId]);

  const currentQuote = filteredQuotes[currentIndex];

  useEffect(() => {
    if (
      filteredQuotes.length > 0 &&
      !filteredQuotes.some((q) => q.id === data.currentId)
    ) {
      patchData({
        currentId: filteredQuotes[0].id,
        hintShown: false,
        revealed: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredQuotes]);

  const loadQuote = (id: string) => {
    patchData({
      currentId: id,
      hintShown: false,
      revealed: false,
    });
  };

  const handlePrev = () => {
    if (filteredQuotes.length === 0) return;
    loadQuote(
      filteredQuotes[(currentIndex - 1 + filteredQuotes.length) % filteredQuotes.length].id
    );
  };

  const handleNext = () => {
    if (filteredQuotes.length === 0) return;
    loadQuote(filteredQuotes[(currentIndex + 1) % filteredQuotes.length].id);
  };

  const handleRandom = () => {
    if (filteredQuotes.length <= 1) return;
    const others = filteredQuotes.filter((q) => q.id !== currentQuote?.id);
    loadQuote(others[Math.floor(Math.random() * others.length)].id);
  };

  const handleToggleHint = () => {
    const next = !data.hintShown;
    patchData({ hintShown: next });
    if (next) playSfx('reveal');
  };

  const handleReveal = () => {
    patchData({ revealed: true });
    playSfx('fanfare');
    triggerConfetti();
  };

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Filters */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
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

          <div className="flex items-center gap-1.5">
            {(['all', 'easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => patchData({ difficultyFilter: d })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  data.difficultyFilter === d
                    ? 'bg-[#1B7A4E] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Quote Navigator & Answer Preview */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <span>
              Quote{' '}
              <span className="font-mono-score font-bold text-[#F5C542]">
                {filteredQuotes.length > 0 ? currentIndex + 1 : 0}
              </span>{' '}
              of{' '}
              <span className="font-mono-score font-bold text-white">
                {filteredQuotes.length}
              </span>
            </span>
            {state.mirrorMode && !data.revealed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/30 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                <EyeOff className="h-3 w-3" /> Mirror Mode
              </span>
            )}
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

        {currentQuote ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-[#070A1A]/75 p-4 text-lg font-bold italic text-white">
              &ldquo;{currentQuote.quote}&rdquo;
            </div>

            {!state.mirrorMode || data.revealed ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-[#1B7A4E]/25 px-4 py-3">
                  <div>
                    <div className="text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
                      Secret Answer
                    </div>
                    <div className="text-lg font-extrabold text-white">
                      {currentQuote.character}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-[#FFE28A]">
                      {currentQuote.source}
                    </div>
                    <div className="font-mono-score text-xs text-slate-300">
                      {currentQuote.year}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-[#F5C542]/25 bg-[#F5C542]/10 px-4 py-2 text-xs text-[#FFF4CC]">
                  <span className="font-bold text-[#F5C542]">Hint:</span> {currentQuote.hint}
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 bg-white/5 px-4 py-3 text-center text-xs text-slate-400">
                Secret character &amp; movie answer masked while Mirror Mode is on.
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No quotes match the current filters.
          </div>
        )}
      </div>

      {/* Hint & Reveal Controls */}
      <div className="glass-panel grid gap-3 rounded-2xl p-4 sm:grid-cols-2">
        <button
          onClick={handleToggleHint}
          disabled={data.revealed}
          className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/20 px-5 py-4 text-sm font-extrabold text-amber-200 transition hover:bg-amber-500/30 disabled:opacity-40"
        >
          <Lightbulb className="h-4 w-4" />
          {data.hintShown ? 'Hide Hint on TV' : 'Show Hint on TV'}
        </button>

        <button
          onClick={handleReveal}
          disabled={data.revealed}
          className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-4 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.38)] transition hover:brightness-110 disabled:opacity-50"
        >
          {data.revealed ? (
            <>
              <Sparkles className="h-5 w-5" /> ANSWER REVEALED
            </>
          ) : (
            <>
              <Eye className="h-5 w-5" /> REVEAL ANSWER
            </>
          )}
        </button>
      </div>

      {/* Quick +150 pt Contestant Awards */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            <Trophy className="h-4 w-4" /> Award +150 pts to Contestant
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                awardPoints(c.id, 150);
                playSfx('ding');
                triggerConfetti();
              }}
              className="flex items-center justify-between rounded-xl border border-white/15 bg-[#070A1A]/75 px-3.5 py-3 text-left transition hover:border-[#F5C542]/60 hover:bg-[#1B7A4E]/30 active:scale-[0.98]"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{c.avatar}</span>
                <div>
                  <div className="text-sm font-bold text-white">{c.name}</div>
                  <div className="font-mono-score text-xs text-slate-400">
                    {c.score.toLocaleString()} pts
                  </div>
                </div>
              </div>
              <span className="rounded-lg bg-[#1B7A4E] px-2.5 py-1 text-xs font-black text-white">
                +150
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default WhoSaidItHost;
