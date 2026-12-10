import React, { useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { TWO_TRUTHS_ITEMS } from '../data/partyExtras';
import {
  DEFAULT_TWO_TRUTHS_DATA,
  type GameViewProps,
  type TwoTruthsData,
} from './TwoTruthsTV';

const LETTERS = ['A', 'B', 'C'] as const;

export const TwoTruthsHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: TwoTruthsData = {
    ...DEFAULT_TWO_TRUTHS_DATA,
    ...(state.gameData?.twoTruths || {}),
  };

  const patchData = (patch: Partial<TwoTruthsData>) => {
    updateGameData({
      twoTruths: {
        ...data,
        ...patch,
      },
    });
  };

  const filteredItems = useMemo(() => {
    return TWO_TRUTHS_ITEMS.filter((item) => {
      const themeOk = data.themeFilter === 'all' || item.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || item.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredItems.findIndex((item) => item.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredItems, data.currentId]);

  const currentItem = filteredItems[currentIndex];

  useEffect(() => {
    if (
      filteredItems.length > 0 &&
      !filteredItems.some((item) => item.id === data.currentId)
    ) {
      patchData({
        currentId: filteredItems[0].id,
        revealed: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredItems]);

  const loadItem = (id: string) => {
    patchData({
      currentId: id,
      revealed: false,
    });
  };

  const handlePrev = () => {
    if (filteredItems.length === 0) return;
    loadItem(
      filteredItems[(currentIndex - 1 + filteredItems.length) % filteredItems.length].id
    );
  };

  const handleNext = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex + 1) % filteredItems.length].id);
  };

  const handleRandom = () => {
    if (filteredItems.length <= 1) return;
    const others = filteredItems.filter((item) => item.id !== currentItem?.id);
    loadItem(others[Math.floor(Math.random() * others.length)].id);
  };

  const handleRevealLie = () => {
    patchData({ revealed: true });
    playSfx('fanfare');
    triggerConfetti();
  };

  const showSecret = !state.mirrorMode || data.revealed;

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

      {/* Round Navigator & Statements Preview */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <span>
              Round{' '}
              <span className="font-mono-score font-bold text-[#F5C542]">
                {filteredItems.length > 0 ? currentIndex + 1 : 0}
              </span>{' '}
              of{' '}
              <span className="font-mono-score font-bold text-white">
                {filteredItems.length}
              </span>
            </span>
            {currentItem && (
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-[#FFE28A]">
                {currentItem.topic}
              </span>
            )}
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

        {currentItem ? (
          <div className="space-y-2.5">
            {currentItem.statements.map((stmt, idx) => {
              const isLie = idx === currentItem.lieIndex;
              const highlightLie = showSecret && isLie;
              const highlightTruth = showSecret && !isLie;

              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-semibold transition ${
                    highlightLie
                      ? 'border-rose-400 bg-[#C81D25]/30 text-rose-100'
                      : highlightTruth
                      ? 'border-emerald-400/50 bg-[#1B7A4E]/20 text-emerald-100'
                      : 'border-white/10 bg-[#070A1A]/75 text-slate-200'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                      highlightLie
                        ? 'bg-[#C81D25] text-white'
                        : highlightTruth
                        ? 'bg-emerald-400 text-[#0B1026]'
                        : 'bg-white/10 text-[#F5C542]'
                    }`}
                  >
                    {LETTERS[idx]}
                  </span>
                  <span className="flex-1">{stmt}</span>
                  {highlightLie && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#C81D25] px-2 py-0.5 text-[11px] font-black text-white uppercase">
                      <ShieldAlert className="h-3.5 w-3.5" /> LIE
                    </span>
                  )}
                  {highlightTruth && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  )}
                </div>
              );
            })}

            {showSecret ? (
              <div className="rounded-xl border border-[#F5C542]/25 bg-[#F5C542]/10 px-4 py-2.5 text-xs text-[#FFF4CC]">
                <span className="font-bold text-[#F5C542]">Explanation:</span>{' '}
                {currentItem.explanation}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 bg-white/5 px-4 py-2.5 text-center text-xs text-slate-400">
                Which statement is the lie is masked while Mirror Mode is on.
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No rounds match the current filters.
          </div>
        )}
      </div>

      {/* Reveal Button */}
      <div className="glass-panel rounded-2xl p-4">
        <button
          onClick={handleRevealLie}
          disabled={data.revealed}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C81D25] via-[#E62E38] to-[#C81D25] px-6 py-4 text-base font-black tracking-wide text-white shadow-[0_0_28px_rgba(200,29,37,0.45)] transition hover:brightness-110 disabled:opacity-50"
        >
          {data.revealed ? (
            <>
              <Sparkles className="h-5 w-5 text-[#FFE28A]" /> THE LIE HAS BEEN REVEALED
            </>
          ) : (
            <>
              <Eye className="h-5 w-5" /> REVEAL THE LIE!
            </>
          )}
        </button>
      </div>

      {/* Quick +100 pt Contestant Awards */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            <Trophy className="h-4 w-4" /> Award +100 pts to Players Who Spotted the Lie
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                awardPoints(c.id, 100);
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
                +100
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TwoTruthsHost;
