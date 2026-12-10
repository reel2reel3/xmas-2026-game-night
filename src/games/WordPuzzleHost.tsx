import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Dices,
  Eye,
  EyeOff,
  Flame,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Type,
  X,
  Zap,
} from 'lucide-react';
import type { Difficulty, ThemeFilter, WordScrambleItem } from '../types/game';
import { WORD_SCRAMBLES } from '../data/wordPuzzles';
import {
  DEFAULT_WORD_PUZZLE_DATA,
  type GameViewProps,
  type WordPuzzleData,
} from './WordPuzzleTV';

function shuffleWord(source: string, avoid1: string, avoid2: string): string {
  const letters = source.split('');
  if (letters.length <= 1) return source;
  for (let attempt = 0; attempt < 12; attempt++) {
    const arr = [...letters];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const candidate = arr.join('');
    if (candidate !== avoid1 && candidate !== avoid2) {
      return candidate;
    }
  }
  return letters.reverse().join('');
}

export const WordPuzzleHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: WordPuzzleData = {
    ...DEFAULT_WORD_PUZZLE_DATA,
    ...(state.gameData?.wordPuzzle || {}),
  };

  const patchData = (patch: Partial<WordPuzzleData>) => {
    updateGameData({
      wordPuzzle: {
        ...data,
        ...patch,
      },
    });
  };

  const filteredItems = useMemo(() => {
    return WORD_SCRAMBLES.filter((item) => {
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

  const currentItem: WordScrambleItem | undefined = filteredItems[currentIndex];

  useEffect(() => {
    if (filteredItems.length > 0 && !filteredItems.some((i) => i.id === data.currentId)) {
      patchData({
        currentId: filteredItems[0].id,
        customScrambled: null,
        showHint: false,
        revealedLetterCount: 0,
        answerRevealed: false,
        timerEndAt: null,
        timerPausedLeft: null,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredItems]);

  // Live timer display & last-5-second tick SFX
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
        if (left > 0 && left <= 5) {
          playSfx('tick');
        } else if (left === 0) {
          playSfx('wrong');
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

  const totalLetters = useMemo(() => {
    if (!currentItem) return 0;
    return currentItem.answer.replace(/[^A-Za-z0-9]/g, '').length;
  }, [currentItem]);

  const loadItem = (
    item: WordScrambleItem,
    extra: Partial<WordPuzzleData> = {}
  ) => {
    patchData({
      currentId: item.id,
      customScrambled: null,
      showHint: false,
      revealedLetterCount: 0,
      answerRevealed: false,
      timerEndAt: null,
      timerPausedLeft: null,
      ...extra,
    });
  };

  const handleGameModeChange = (gameMode: 'classic' | 'speed') => {
    const newTotal = gameMode === 'speed' ? 15 : 30;
    patchData({
      gameMode,
      timerTotal: newTotal,
      timerEndAt: null,
      timerPausedLeft: null,
      speedStreak: 0,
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

  const handleReshuffleLetters = () => {
    if (!currentItem) return;
    const prev = data.customScrambled || currentItem.scrambled;
    const next = shuffleWord(currentItem.scrambled, currentItem.answer.toUpperCase(), prev);
    patchData({
      customScrambled: next,
      shuffleCount: data.shuffleCount + 1,
    });
    playSfx('pop');
  };

  const handleSpeedSolvedNext = () => {
    if (filteredItems.length === 0) return;
    const nextItem = filteredItems[(currentIndex + 1) % filteredItems.length];
    const nextStreak = data.speedStreak + 1;
    playSfx('ding');
    if (nextStreak % 3 === 0) {
      triggerConfetti();
    }
    loadItem(nextItem, {
      speedStreak: nextStreak,
      timerTotal: 15,
      timerEndAt: Date.now() + 15000,
      timerPausedLeft: null,
    });
  };

  const handleSpeedResetStreak = () => {
    playSfx('wrong');
    patchData({
      speedStreak: 0,
      timerEndAt: null,
      timerPausedLeft: null,
    });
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
    const total = newTotal ?? data.timerTotal;
    patchData({
      timerTotal: total,
      timerEndAt: null,
      timerPausedLeft: null,
    });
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

  const isSpeedMode = data.gameMode === 'speed';
  const displayedScrambled = currentItem
    ? data.customScrambled || currentItem.scrambled
    : '';

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Mode & Filters */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Classic vs Speed Round Toggle */}
          <div className="flex rounded-xl border border-white/10 bg-[#070A1A]/80 p-1">
            <button
              onClick={() => handleGameModeChange('classic')}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                !isSpeedMode
                  ? 'bg-[#F5C542] text-[#0B1026] shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              🔤 Classic Mode
            </button>
            <button
              onClick={() => handleGameModeChange('speed')}
              className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition ${
                isSpeedMode
                  ? 'bg-amber-400 text-[#0B1026] shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Zap className="h-4 w-4" /> Speed Round (15s)
            </button>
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

          {/* Difficulty Filter */}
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

      {/* Speed Round Rapid-Fire Bar */}
      {isSpeedMode && (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4">
          <div className="flex items-center gap-2.5">
            <Flame className="h-6 w-6 text-amber-400" />
            <div>
              <div className="text-xs font-extrabold tracking-widest text-amber-300 uppercase">
                Speed Round Streak
              </div>
              <div className="font-mono-score text-2xl font-black text-white">
                {data.speedStreak} Solved
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSpeedSolvedNext}
              className="flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-4 py-2.5 text-sm font-black text-white shadow transition hover:bg-[#25A168]"
            >
              <Check className="h-4 w-4" /> Solved! Next (+Streak & 15s)
            </button>
            <button
              onClick={handleSpeedResetStreak}
              className="flex items-center gap-1.5 rounded-xl border border-rose-400/40 bg-[#C81D25]/25 px-3.5 py-2.5 text-sm font-bold text-rose-200 transition hover:bg-[#C81D25]/45"
            >
              <X className="h-4 w-4" /> Missed / Reset
            </button>
          </div>
        </div>
      )}

      {/* Puzzle Preview & Navigation */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-300">
            Scramble{' '}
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
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                  On TV Screen
                </span>
                <button
                  onClick={handleReshuffleLetters}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C542]/40 bg-[#F5C542]/15 px-2.5 py-1 text-xs font-bold text-[#FFE28A] transition hover:bg-[#F5C542]/25 active:scale-95"
                >
                  <Dices className="h-3.5 w-3.5" /> Reshuffle Letters
                </button>
              </div>
              <div className="mt-2 text-3xl font-black tracking-wider text-white">
                {displayedScrambled}
              </div>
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
            No scrambles match the current filters.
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
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
              Countdown Timer
            </span>
            <div className="flex items-center gap-1.5">
              {(isSpeedMode ? [15] : [20, 30]).map((sec) => (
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

          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#070A1A]/70 px-4 py-3">
            <span
              className={`font-mono-score text-4xl font-black ${
                secondsLeft <= 5 && data.timerEndAt ? 'text-rose-400' : 'text-[#FFE28A]'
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

export const WordScrambleHost = WordPuzzleHost;
export default WordPuzzleHost;
