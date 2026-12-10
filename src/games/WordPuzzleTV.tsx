import React, { useEffect, useMemo, useState } from 'react';
import { Clock, Lightbulb, Sparkles, Trophy } from 'lucide-react';
import type {
  Difficulty,
  EmojiPuzzleItem,
  GameState,
  SoundEffect,
  ThemeFilter,
  WordScrambleItem,
} from '../types/game';
import { EMOJI_PUZZLES, WORD_SCRAMBLES } from '../data/wordPuzzles';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface WordPuzzleData {
  subMode: 'scramble' | 'emoji';
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  showHint: boolean;
  revealedLetterCount: number;
  answerRevealed: boolean;
  timerTotal: number;
  timerEndAt: number | null;
  timerPausedLeft: number | null;
}

const DEFAULT_WORD_PUZZLE_DATA: WordPuzzleData = {
  subMode: 'scramble',
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: WORD_SCRAMBLES[0]?.id ?? 'ws-1',
  showHint: false,
  revealedLetterCount: 0,
  answerRevealed: false,
  timerTotal: 30,
  timerEndAt: null,
  timerPausedLeft: null,
};

function getDifficultyColor(diff: string): string {
  switch (diff) {
    case 'easy':
      return 'bg-[#1B7A4E]/30 text-emerald-300 border-emerald-400/40';
    case 'medium':
      return 'bg-[#F5C542]/20 text-[#FFE28A] border-[#F5C542]/40';
    case 'hard':
      return 'bg-[#C81D25]/30 text-rose-300 border-rose-400/40';
    default:
      return 'bg-slate-700/40 text-slate-200 border-slate-500/40';
  }
}

export const WordPuzzleTV: React.FC<GameViewProps> = ({ state }) => {
  const data: WordPuzzleData = {
    ...DEFAULT_WORD_PUZZLE_DATA,
    ...(state.gameData?.wordPuzzle || {}),
  };

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const timerProgress = Math.max(
    0,
    Math.min(100, (secondsLeft / Math.max(1, data.timerTotal)) * 100)
  );
  const isUrgent = data.timerEndAt !== null && secondsLeft <= 5 && secondsLeft > 0;
  const isTimeUp = data.timerEndAt !== null && secondsLeft === 0;

  const currentItem: WordScrambleItem | EmojiPuzzleItem | undefined = useMemo(() => {
    if (data.subMode === 'scramble') {
      return WORD_SCRAMBLES.find((i) => i.id === data.currentId) ?? WORD_SCRAMBLES[0];
    }
    return EMOJI_PUZZLES.find((i) => i.id === data.currentId) ?? EMOJI_PUZZLES[0];
  }, [data.subMode, data.currentId]);

  if (!currentItem) return null;

  const isScramble = data.subMode === 'scramble';
  const scrambleItem = isScramble ? (currentItem as WordScrambleItem) : null;
  const emojiItem = !isScramble ? (currentItem as EmojiPuzzleItem) : null;

  // Build progressive letter reveal slots
  const answerChars = currentItem.answer.toUpperCase().split('');
  let letterIndex = 0;
  const progressiveSlots = answerChars.map((ch, idx) => {
    const isAlnum = /[A-Z0-9]/.test(ch);
    if (!isAlnum) {
      return { idx, ch, isSpace: ch === ' ', revealed: true, isPunct: ch !== ' ' };
    }
    const revealed = data.answerRevealed || letterIndex < data.revealedLetterCount;
    letterIndex += 1;
    return { idx, ch, isSpace: false, revealed, isPunct: false };
  });

  // Circular timer math
  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - timerProgress / 100);

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between gap-6 px-6 py-5 text-white">
      {/* Top Stage Header */}
      <div className="flex w-full max-w-6xl items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-1.5 text-sm font-bold tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Sparkles className="h-4 w-4 text-[#F5C542]" />
            {isScramble ? 'Word Scramble' : 'Emoji Rebus'}
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-semibold tracking-wide text-slate-100">
            {currentItem.category}
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3.5 py-1.5 text-xs font-semibold text-slate-200">
            {currentItem.theme === 'christmas' ? '🎄 Christmas' : '✨ Pop Culture'}
          </span>
          <span
            className={`rounded-full border px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider ${getDifficultyColor(
              currentItem.difficulty
            )}`}
          >
            {currentItem.difficulty}
          </span>
        </div>

        {/* Circular Countdown Timer */}
        <div
          className={`glass-card flex items-center gap-3 rounded-2xl px-4 py-2 transition-all ${
            isUrgent || isTimeUp
              ? 'border-[#C81D25] shadow-[0_0_30px_rgba(200,29,37,0.55)] animate-pulse'
              : 'border-[#F5C542]/30'
          }`}
        >
          <div className="relative flex h-18 w-18 items-center justify-center">
            <svg className="h-18 w-18 -rotate-90" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="6"
              />
              <circle
                cx="40"
                cy="40"
                r={radius}
                fill="none"
                stroke={
                  isTimeUp || isUrgent
                    ? '#E62E38'
                    : secondsLeft <= 10
                    ? '#F5C542'
                    : '#25A168'
                }
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-150"
              />
            </svg>
            <span
              className={`font-mono-score absolute text-2xl font-extrabold ${
                isTimeUp || isUrgent ? 'text-rose-400' : 'text-[#FFE28A]'
              }`}
            >
              {secondsLeft}
            </span>
          </div>
          <div className="pr-1 text-left">
            <div className="flex items-center gap-1 text-xs font-semibold tracking-widest text-slate-400 uppercase">
              <Clock className="h-3.5 w-3.5" />
              Timer
            </div>
            <div className="text-sm font-bold text-slate-100">
              {isTimeUp ? "TIME'S UP!" : data.timerEndAt ? 'RUNNING' : 'READY'}
            </div>
          </div>
        </div>
      </div>

      {/* Main Puzzle Showcase */}
      <div className="glass-panel gold-border-glow relative flex w-full max-w-6xl flex-1 flex-col items-center justify-center overflow-hidden rounded-3xl px-8 py-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(245,197,66,0.14),transparent_65%)]" />

        {isScramble && scrambleItem ? (
          <div className="relative z-10 flex flex-col items-center gap-8">
            <p className="text-sm font-bold tracking-[0.28em] text-[#FFE28A]/80 uppercase">
              Unscramble the Letters
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 md:gap-4">
              {scrambleItem.scrambled.split('').map((letter, idx) => (
                <div
                  key={`${scrambleItem.id}-${idx}`}
                  className="flex h-20 w-16 items-center justify-center rounded-2xl border-2 border-[#F5C542]/70 bg-gradient-to-b from-[#1E2B58] to-[#0E1636] text-4xl font-black text-[#FFF4CC] shadow-[0_10px_25px_rgba(0,0,0,0.5),inset_0_2px_0_rgba(255,226,138,0.45)] transition-transform duration-300 md:h-28 md:w-22 md:text-6xl"
                >
                  {letter}
                </div>
              ))}
            </div>
          </div>
        ) : emojiItem ? (
          <div className="relative z-10 flex flex-col items-center gap-6">
            <p className="text-sm font-bold tracking-[0.28em] text-[#FFE28A]/80 uppercase">
              Decode the Emoji Clue
            </p>
            <div className="rounded-3xl border border-[#F5C542]/35 bg-[#070A1A]/60 px-12 py-8 shadow-[0_0_60px_rgba(245,197,66,0.18)]">
              <div className="select-none text-7xl tracking-[0.22em] drop-shadow-[0_8px_24px_rgba(0,0,0,0.65)] md:text-9xl">
                {emojiItem.emojis}
              </div>
            </div>
          </div>
        ) : null}

        {/* Progressive Letter Reveal Slots (shown when letters revealed & not yet fully revealed) */}
        {!data.answerRevealed && data.revealedLetterCount > 0 && (
          <div className="relative z-10 mt-8 flex flex-wrap items-center justify-center gap-2">
            {progressiveSlots.map((slot) =>
              slot.isSpace ? (
                <div key={slot.idx} className="w-6 md:w-8" />
              ) : slot.isPunct ? (
                <span
                  key={slot.idx}
                  className="px-1 text-3xl font-black text-[#F5C542] md:text-4xl"
                >
                  {slot.ch}
                </span>
              ) : (
                <div
                  key={slot.idx}
                  className={`flex h-12 w-10 items-center justify-center rounded-xl border-2 text-2xl font-black transition-all duration-300 md:h-14 md:w-12 md:text-3xl ${
                    slot.revealed
                      ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] shadow-[0_0_18px_rgba(245,197,66,0.35)]'
                      : 'border-white/20 bg-white/5 text-transparent'
                  }`}
                >
                  {slot.revealed ? slot.ch : '_'}
                </div>
              )
            )}
          </div>
        )}

        {/* Hint Banner */}
        {data.showHint && !data.answerRevealed && (
          <div className="relative z-10 mt-7 flex max-w-3xl items-center gap-3 rounded-2xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-6 py-3.5 text-center shadow-[0_0_28px_rgba(245,197,66,0.2)]">
            <Lightbulb className="h-6 w-6 shrink-0 text-[#F5C542]" />
            <span className="text-xl font-semibold text-[#FFF4CC] md:text-2xl">
              {currentItem.hint}
            </span>
          </div>
        )}

        {/* Dramatic Golden Answer Reveal Banner */}
        {data.answerRevealed && (
          <div className="animate-strike-pop relative z-20 mt-8 w-full max-w-4xl rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] p-1 shadow-[0_0_60px_rgba(245,197,66,0.55)]">
            <div className="flex flex-col items-center rounded-[20px] bg-gradient-to-b from-[#162044] to-[#0B1026] px-8 py-6 text-center">
              <div className="mb-2 inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.3em] text-[#F5C542] uppercase">
                <Trophy className="h-4 w-4" />
                Answer Revealed
                <Trophy className="h-4 w-4" />
              </div>
              <div className="font-display text-gold-gradient text-4xl font-black tracking-wide md:text-6xl">
                {currentItem.answer}
              </div>
              <p className="mt-2 text-base font-medium text-slate-300 md:text-lg">
                {currentItem.hint}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Linear Progress Bar */}
      <div className="h-2.5 w-full max-w-6xl overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-150 ${
            isTimeUp || isUrgent
              ? 'bg-[#E62E38]'
              : secondsLeft <= 10
              ? 'bg-[#F5C542]'
              : 'bg-[#25A168]'
          }`}
          style={{ width: `${timerProgress}%` }}
        />
      </div>
    </div>
  );
};

export default WordPuzzleTV;
