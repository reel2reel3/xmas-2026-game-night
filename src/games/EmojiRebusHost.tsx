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
  Type,
} from 'lucide-react';
import type { Difficulty, EmojiPuzzleItem, ThemeFilter } from '../types/game';
import { EMOJI_PUZZLES } from '../data/wordPuzzles';
import {
  DEFAULT_EMOJI_REBUS_DATA,
  type EmojiRebusData,
  type GameViewProps,
} from './EmojiRebusTV';

export const EmojiRebusHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: EmojiRebusData = {
    ...DEFAULT_EMOJI_REBUS_DATA,
    ...(state.gameData?.emojiRebus || {}),
  };

  const patchData = (patch: Partial<EmojiRebusData>) => {
    updateGameData({
      emojiRebus: {
        ...data,
        ...patch,
      },
    });
  };

  const filteredItems = useMemo(() => {
    return EMOJI_PUZZLES.filter((item) => {
      const themeOk = data.themeFilter === 'all' || item.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || item.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredItems.findIndex((i) => i.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredItems, data.currentId]);

  const currentItem: EmojiPuzzleItem | undefined = filteredItems[currentIndex];

  useEffect(() => {
    if (filteredItems.length > 0 && !filteredItems.some((i) => i.id === data.currentId)) {
      patchData({
        currentId: filteredItems[0].id,
        showHint: false,
        revealedLetterCount: 0,
        answerRevealed: false,
        timerEndAt: null,
        timerPausedLeft: null,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredItems]);

  const [now, setNow] = useState(() => Date.now());
  const [customSecondsInput, setCustomSecondsInput] = useState<string>(
    String(data.timerTotal || 30)
  );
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
        } else if (left >= 1) {
          playSfx('tick-fast');
        } else if (left === 0) {
          playSfx('buzzer');
        }
      }
    }, 120);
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

  const totalLetters = useMemo(() => {
    if (!currentItem) return 0;
    return currentItem.answer.replace(/[^A-Za-z0-9]/g, '').length;
  }, [currentItem]);

  const loadItem = (item: EmojiPuzzleItem) => {
    patchData({
      currentId: item.id,
      showHint: false,
      revealedLetterCount: 0,
      answerRevealed: false,
      timerEndAt: null,
      timerPausedLeft: null,
    });
  };

  const handlePrev = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex - 1 + filteredItems.length) % filteredItems.length]);
  };

  const handleNext = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex + 1) % filteredItems.length]);
  };

  const handleRandom = () => {
    if (filteredItems.length <= 1) return;
    const others = filteredItems.filter((i) => i.id !== currentItem?.id);
    loadItem(others[Math.floor(Math.random() * others.length)]);
  };

  const handleStartPauseTimer = () => {
    if (data.timerEndAt) {
      const left = Math.max(0, (data.timerEndAt - Date.now()) / 1000);
      patchData({ timerEndAt: null, timerPausedLeft: left });
    } else {
      const dur =
        data.timerPausedLeft !== null && data.timerPausedLeft > 0
          ? data.timerPausedLeft
          : data.timerTotal;
      patchData({
        timerEndAt: Date.now() + dur * 1000,
        timerPausedLeft: null,
      });
    }
  };

  const handleResetTimer = (newTotal?: number) => {
    const total = Math.max(5, Math.min(300, Math.round(newTotal ?? data.timerTotal)));
    setCustomSecondsInput(String(total));
    patchData({
      timerTotal: total,
      timerEndAt: null,
      timerPausedLeft: null,
    });
  };

  const handleSetCustomTimer = () => {
    const parsed = Number(customSecondsInput);
    if (!Number.isFinite(parsed)) return;
    handleResetTimer(parsed);
  };

  const handleAdd15Seconds = () => {
    if (data.timerEndAt) {
      const baseMs = Math.max(Date.now(), data.timerEndAt);
      const nextEnd = baseMs + 15000;
      const remainingAfter = Math.ceil((nextEnd - Date.now()) / 1000);
      patchData({
        timerEndAt: nextEnd,
        timerTotal: Math.max(data.timerTotal, remainingAfter),
      });
    } else if (data.timerPausedLeft !== null) {
      const nextLeft = Math.min(300, data.timerPausedLeft + 15);
      patchData({
        timerPausedLeft: nextLeft,
        timerTotal: Math.max(data.timerTotal, Math.ceil(nextLeft)),
      });
    } else {
      handleResetTimer(Math.min(300, data.timerTotal + 15));
    }
    playSfx('pop');
  };

  const handleToggleHint = () => {
    const next = !data.showHint;
    patchData({ showHint: next });
    if (next) playSfx('reveal');
  };

  const handleRevealNextLetter = () => {
    if (!currentItem) return;
    const nextCount = Math.min(totalLetters, data.revealedLetterCount + 1);
    patchData({ revealedLetterCount: nextCount });
    playSfx('ding');
  };

  const handleRevealAnswer = () => {
    patchData({
      answerRevealed: true,
      timerEndAt: null,
      timerPausedLeft: secondsLeft,
    });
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
                {t === 'all' ? 'All Themes' : t === 'christmas' ? '🎄 Xmas' : '🎬 Movies & Music'}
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

      {/* Puzzle Preview & Navigation */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-300">
            Emoji Puzzle{' '}
            <span className="font-mono-score font-bold text-[#F5C542]">
              {filteredItems.length > 0 ? currentIndex + 1 : 0}
            </span>{' '}
            of{' '}
            <span className="font-mono-score font-bold text-white">
              {filteredItems.length}
            </span>
            {currentItem && (
              <span className="ml-2 rounded-md bg-white/10 px-2 py-0.5 text-xs text-slate-200">
                {currentItem.category}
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
          <div className="grid gap-4 md:grid-cols-2">
            {/* Clue Box */}
            <div className="rounded-xl border border-white/10 bg-[#070A1A]/70 p-4">
              <div className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                On TV Screen
              </div>
              <div className="mt-2 text-4xl tracking-widest">{currentItem.emojis}</div>
              <div className="mt-2 text-sm text-slate-300">
                <span className="font-semibold text-[#F5C542]">Hint:</span>{' '}
                {currentItem.hint}
              </div>
            </div>

            {/* Secret Answer Preview (respects Mirror Mode) */}
            <div className="rounded-xl border border-[#F5C542]/30 bg-[#141C3A]/80 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                  Host Answer Key
                </span>
                {state.mirrorMode && !data.answerRevealed && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/30 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                    <EyeOff className="h-3 w-3" /> Mirror Mode
                  </span>
                )}
              </div>
              {state.mirrorMode && !data.answerRevealed ? (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-white/20 bg-black/30 px-4 py-3 text-sm font-semibold text-slate-400">
                  <EyeOff className="h-4 w-4" />
                  Answer hidden while Mirror Mode is ON
                </div>
              ) : (
                <div className="font-display mt-2 text-3xl font-extrabold text-[#FFE28A]">
                  {currentItem.answer}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No emoji puzzles match the current filters.
          </div>
        )}
      </div>

      {/* Action Controls & Timer */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Reveal & Hint Controls */}
        <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
          <div className="text-xs font-bold tracking-widest text-slate-400 uppercase">
            Clue & Reveal Controls
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={handleToggleHint}
              className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-bold transition ${
                data.showHint
                  ? 'border-[#F5C542] bg-[#F5C542]/25 text-[#FFE28A]'
                  : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
              }`}
            >
              <Lightbulb className="h-4 w-4" />
              {data.showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
            <button
              onClick={handleRevealNextLetter}
              disabled={data.answerRevealed || data.revealedLetterCount >= totalLetters}
              className="flex items-center justify-center gap-2 rounded-xl border border-sky-400/35 bg-sky-500/15 px-4 py-3 text-sm font-bold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-40"
            >
              <Type className="h-4 w-4" />
              Letter ({data.revealedLetterCount}/{totalLetters})
            </button>
          </div>

          <button
            onClick={handleRevealAnswer}
            disabled={data.answerRevealed}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-5 py-3.5 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.35)] transition hover:brightness-110 disabled:opacity-50"
          >
            {data.answerRevealed ? (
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

        {/* Timer Controls */}
        <div className="glass-panel flex flex-col justify-between gap-3 rounded-2xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
              Countdown Timer
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {[20, 30, 45, 60].map((sec) => (
                <button
                  key={sec}
                  onClick={() => handleResetTimer(sec)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                    data.timerTotal === sec
                      ? 'bg-[#F5C542] text-[#0B1026]'
                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* Custom Seconds Input + Set + +15s Quick-Add */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={5}
                max={300}
                value={customSecondsInput}
                onChange={(e) => setCustomSecondsInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSetCustomTimer();
                }}
                className="font-mono-score w-20 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-center text-xs font-bold text-[#FFE28A] focus:border-[#F5C542] focus:outline-none"
                placeholder="5-300"
                title="Custom timer seconds (5-300)"
              />
              <button
                onClick={handleSetCustomTimer}
                className="rounded-lg border border-[#F5C542]/45 bg-[#F5C542]/15 px-3 py-1.5 text-xs font-bold text-[#FFE28A] transition hover:bg-[#F5C542]/25"
              >
                Set
              </button>
            </div>
            <button
              onClick={handleAdd15Seconds}
              className="rounded-lg border border-emerald-400/40 bg-[#1B7A4E]/30 px-3 py-1.5 text-xs font-extrabold text-emerald-200 transition hover:bg-[#1B7A4E]/50 active:scale-95"
              title="Add 15 seconds while running or paused"
            >
              +15s
            </button>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070A1A]/70 px-4 py-3">
            <span
              className={`font-mono-score text-4xl font-black ${
                secondsLeft <= 10 && data.timerEndAt ? 'text-rose-400' : 'text-[#FFE28A]'
              }`}
            >
              {secondsLeft}s
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={handleStartPauseTimer}
                className={`flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-bold transition ${
                  data.timerEndAt
                    ? 'bg-amber-500 text-[#0B1026] hover:bg-amber-400'
                    : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
                }`}
              >
                {data.timerEndAt ? (
                  <>
                    <Pause className="h-4 w-4" /> Pause
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" /> Start
                  </>
                )}
              </button>
              <button
                onClick={() => handleResetTimer()}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm font-bold hover:bg-white/15"
              >
                <RotateCcw className="h-4 w-4" /> Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Award Points */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
          <Trophy className="h-4 w-4" /> Quick Award (+100 pts)
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                awardPoints(c.id, 100);
                playSfx('ding');
              }}
              className="flex items-center justify-between rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-left transition hover:border-[#F5C542]/60 hover:bg-white/10 active:scale-[0.98]"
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
              <span
                className="rounded-lg px-2.5 py-1 text-xs font-black text-white shadow"
                style={{ backgroundColor: c.color }}
              >
                +100
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default EmojiRebusHost;
