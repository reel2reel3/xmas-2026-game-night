import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { CHARADES_PROMPTS } from '../data/partyExtras';
import {
  DEFAULT_CHARADES_DATA,
  type CharadesData,
  type GameViewProps,
} from './CharadesTV';

export const CharadesHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: CharadesData = {
    ...DEFAULT_CHARADES_DATA,
    ...(state.gameData?.charades || {}),
  };

  const [actorPeek, setActorPeek] = useState(false);

  const patchData = (patch: Partial<CharadesData>) => {
    updateGameData({
      charades: {
        ...data,
        ...patch,
      },
    });
  };

  const filteredPrompts = useMemo(() => {
    return CHARADES_PROMPTS.filter((p) => {
      const themeOk = data.themeFilter === 'all' || p.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || p.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredPrompts.findIndex((p) => p.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredPrompts, data.currentId]);

  const currentPrompt = filteredPrompts[currentIndex];

  useEffect(() => {
    if (
      filteredPrompts.length > 0 &&
      !filteredPrompts.some((p) => p.id === data.currentId)
    ) {
      setActorPeek(false);
      patchData({
        currentId: filteredPrompts[0].id,
        wordRevealed: false,
        timerEndAt: null,
        timerPausedLeft: null,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPrompts]);

  // Timer tick & buzzer SFX
  const [now, setNow] = useState(() => Date.now());
  const lastTickSecRef = useRef<number | null>(null);

  useEffect(() => {
    if (!data.timerEndAt) {
      lastTickSecRef.current = null;
      return;
    }
    setNow(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const left = Math.max(0, Math.ceil((data.timerEndAt! - t) / 1000));
      if (left !== lastTickSecRef.current) {
        lastTickSecRef.current = left;
        if (left > 10) {
          playSfx('tick');
        } else if (left > 0) {
          playSfx('tick-fast');
        } else if (left === 0) {
          playSfx('buzzer');
        }
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [data.timerEndAt, playSfx]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const loadPrompt = (id: string) => {
    setActorPeek(false);
    patchData({
      currentId: id,
      wordRevealed: false,
      timerTotal: 60,
      timerEndAt: null,
      timerPausedLeft: null,
    });
  };

  const handlePrev = () => {
    if (filteredPrompts.length === 0) return;
    loadPrompt(
      filteredPrompts[(currentIndex - 1 + filteredPrompts.length) % filteredPrompts.length].id
    );
  };

  const handleNext = () => {
    if (filteredPrompts.length === 0) return;
    loadPrompt(filteredPrompts[(currentIndex + 1) % filteredPrompts.length].id);
  };

  const handleRandom = () => {
    if (filteredPrompts.length <= 1) return;
    const others = filteredPrompts.filter((p) => p.id !== currentPrompt?.id);
    loadPrompt(others[Math.floor(Math.random() * others.length)].id);
  };

  const handleStartPauseTimer = () => {
    if (data.timerEndAt) {
      const left = Math.max(0, (data.timerEndAt - Date.now()) / 1000);
      patchData({ timerEndAt: null, timerPausedLeft: left });
    } else {
      const dur =
        data.timerPausedLeft !== null && data.timerPausedLeft > 0
          ? data.timerPausedLeft
          : 60;
      setActorPeek(false);
      patchData({
        timerTotal: 60,
        timerEndAt: Date.now() + dur * 1000,
        timerPausedLeft: null,
      });
    }
  };

  const handleResetTimer = () => {
    patchData({
      timerTotal: 60,
      timerEndAt: null,
      timerPausedLeft: null,
    });
  };

  const handleRevealWord = () => {
    patchData({
      wordRevealed: true,
      timerEndAt: null,
      timerPausedLeft: secondsLeft,
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const canSeeSecret = !state.mirrorMode || data.wordRevealed || actorPeek;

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

      {/* Prompt Navigator & Secret Actor Card */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <span>
              Prompt{' '}
              <span className="font-mono-score font-bold text-[#F5C542]">
                {filteredPrompts.length > 0 ? currentIndex + 1 : 0}
              </span>{' '}
              of{' '}
              <span className="font-mono-score font-bold text-white">
                {filteredPrompts.length}
              </span>
            </span>
            {currentPrompt && (
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-slate-200">
                {currentPrompt.category}
              </span>
            )}
            {state.mirrorMode && !data.wordRevealed && (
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

        {currentPrompt ? (
          <div className="space-y-3">
            {canSeeSecret ? (
              <>
                <div className="rounded-xl border border-[#F5C542]/40 bg-[#070A1A]/80 p-4">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[11px] font-black tracking-widest text-[#F5C542] uppercase">
                      Secret Prompt (For Actor)
                    </span>
                    {state.mirrorMode && !data.wordRevealed && (
                      <button
                        onClick={() => setActorPeek(false)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-rose-200 hover:bg-white/20"
                      >
                        <EyeOff className="h-3.5 w-3.5" /> Hide Again
                      </button>
                    )}
                  </div>
                  <div className="text-2xl font-extrabold text-white">
                    {currentPrompt.prompt}
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl border border-emerald-400/25 bg-[#1B7A4E]/15 px-4 py-2.5 text-sm text-emerald-100">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-[#F5C542]" />
                  <span>
                    <strong className="text-[#FFE28A]">Acting Tip:</strong>{' '}
                    {currentPrompt.hint}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[#F5C542]/40 bg-[#070A1A]/75 px-5 py-6 text-center">
                <p className="text-sm text-slate-300">
                  Mirror Mode is active — secret prompt is hidden so the audience can&apos;t see it!
                </p>
                <button
                  onClick={() => setActorPeek(true)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#F5C542]/60 bg-[#F5C542]/20 px-5 py-2.5 text-sm font-black text-[#FFE28A] transition hover:bg-[#F5C542]/30"
                >
                  <Eye className="h-4 w-4" /> Tap to Peek for Actor
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No charades prompts match the current filters.
          </div>
        )}
      </div>

      {/* Timer & Reveal Controls */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={handleStartPauseTimer}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold transition ${
              data.timerEndAt
                ? 'bg-amber-500 text-[#0B1026] hover:bg-amber-400'
                : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
            }`}
          >
            {data.timerEndAt ? (
              <>
                <Pause className="h-4 w-4" /> Pause Timer ({secondsLeft}s)
              </>
            ) : (
              <>
                <Play className="h-4 w-4" /> Start 60s Timer ({secondsLeft}s)
              </>
            )}
          </button>

          <button
            onClick={handleResetTimer}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-bold text-slate-200 transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" /> Reset 60s Timer
          </button>
        </div>

        <button
          onClick={handleRevealWord}
          disabled={data.wordRevealed}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-4 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.38)] transition hover:brightness-110 disabled:opacity-50"
        >
          {data.wordRevealed ? (
            <>
              <Sparkles className="h-5 w-5" /> WORD REVEALED ON TV
            </>
          ) : (
            <>
              <Eye className="h-5 w-5" /> REVEAL WORD ON TV
            </>
          )}
        </button>
      </div>

      {/* Quick +150 pt Contestant Awards */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            <Trophy className="h-4 w-4" /> Award +150 pts to Winning Team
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

export default CharadesHost;
