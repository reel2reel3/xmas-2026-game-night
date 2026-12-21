import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  Clock,
  Crown,
  Flame,
  Lightbulb,
  Lock,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import type {
  Contestant,
  Difficulty,
  GameState,
  SoundEffect,
  ThemeFilter,
  WordScrambleItem,
} from '../types/game';
import { WORD_SCRAMBLES } from '../data/wordPuzzles';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export type WordScrambleStage = 'ready' | 'live' | 'solved';
export type WordScramblePlayerMode = 'individual' | 'teams';

export interface WordPuzzleData {
  gameMode: 'classic' | 'speed';
  scrambleStage: WordScrambleStage;
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  customScrambled: string | null;
  shuffleCount: number;
  speedStreak: number;
  showHint: boolean;
  revealedLetterCount: number;
  answerRevealed: boolean;
  timerTotal: number;
  timerEndAt: number | null;
  timerPausedLeft: number | null;
  // Smart Buzzer + 5s Answer Timer + Lockout
  buzzAnswerEndAt: number | null;
  buzzAnswerForId: string | null;
  lockedOutIds: string[];
  roundWinnerKey: string | null;
  // Pack & Scoring
  packSize: number;
  scramblesCompleted: number;
  nightRewardPoints: number;
  playerMode: WordScramblePlayerMode;
  team1Name: string;
  team2Name: string;
  team1Ids: string[];
  team2Ids: string[];
  scrambleWins: Record<string, number>;
  matchScores: Record<string, number>;
  penalties: Record<string, number>;
  packWinnerKey: string | null;
  nightPointsAwarded: boolean;
  lastNightAwardLabel: string | null;
}

export const DEFAULT_WORD_PUZZLE_DATA: WordPuzzleData = {
  gameMode: 'classic',
  scrambleStage: 'ready',
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: WORD_SCRAMBLES[0]?.id ?? 'ws-1',
  customScrambled: null,
  shuffleCount: 0,
  speedStreak: 0,
  showHint: false,
  revealedLetterCount: 0,
  answerRevealed: false,
  timerTotal: 30,
  timerEndAt: null,
  timerPausedLeft: null,
  buzzAnswerEndAt: null,
  buzzAnswerForId: null,
  lockedOutIds: [],
  roundWinnerKey: null,
  packSize: 1,
  scramblesCompleted: 0,
  nightRewardPoints: 1,
  playerMode: 'individual',
  team1Name: 'Team One',
  team2Name: 'Team Two',
  team1Ids: [],
  team2Ids: [],
  scrambleWins: {},
  matchScores: {},
  penalties: {},
  packWinnerKey: null,
  nightPointsAwarded: false,
  lastNightAwardLabel: null,
};

export interface ScrambleStanding {
  key: string;
  name: string;
  avatar: string;
  color: string;
  wins: number;
  score: number;
  penalties: number;
  memberIds: string[];
}

export function buildWordScrambleStandings(
  data: WordPuzzleData,
  contestants: Contestant[]
): ScrambleStanding[] {
  if (data.playerMode === 'teams') {
    const t1 = {
      key: 'team1',
      name: data.team1Name || 'Team One',
      avatar: '🎄',
      color: '#C81D25',
      wins: data.scrambleWins?.team1 ?? 0,
      score: data.matchScores?.team1 ?? 0,
      penalties: data.penalties?.team1 ?? 0,
      memberIds: data.team1Ids ?? [],
    };
    const t2 = {
      key: 'team2',
      name: data.team2Name || 'Team Two',
      avatar: '⭐',
      color: '#1B7A4E',
      wins: data.scrambleWins?.team2 ?? 0,
      score: data.matchScores?.team2 ?? 0,
      penalties: data.penalties?.team2 ?? 0,
      memberIds: data.team2Ids ?? [],
    };
    return [t1, t2];
  }

  return contestants.map((c) => ({
    key: c.id,
    name: c.name,
    avatar: c.avatar,
    color: c.color,
    wins: data.scrambleWins?.[c.id] ?? 0,
    score: data.matchScores?.[c.id] ?? 0,
    penalties: data.penalties?.[c.id] ?? 0,
    memberIds: [c.id],
  }));
}

export function computeWordScrambleChampion(
  standings: ScrambleStanding[]
): {
  winnerKey: string | null;
  winnerLabel: string;
  winnerPlayerIds: string[];
  isTie: boolean;
} {
  if (standings.length === 0) {
    return { winnerKey: null, winnerLabel: '', winnerPlayerIds: [], isTie: false };
  }
  const sorted = [...standings].sort((a, b) => {
    if (b.wins !== a.wins) return b.wins - a.wins;
    return b.score - a.score;
  });
  const top = sorted[0];
  if (top.wins === 0 && top.score <= 0) {
    return { winnerKey: null, winnerLabel: '', winnerPlayerIds: [], isTie: false };
  }
  const tied = sorted.filter((s) => s.wins === top.wins && s.score === top.score);
  if (tied.length > 1) {
    const allIds = Array.from(new Set(tied.flatMap((t) => t.memberIds)));
    return {
      winnerKey: 'tie',
      winnerLabel: tied.map((t) => t.name).join(' & '),
      winnerPlayerIds: allIds,
      isTie: true,
    };
  }
  return {
    winnerKey: top.key,
    winnerLabel: top.name,
    winnerPlayerIds: top.memberIds,
    isTie: false,
  };
}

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

  const stage: WordScrambleStage =
    data.answerRevealed ? 'solved' : data.scrambleStage ?? 'ready';
  const isReady = stage === 'ready';
  const isLive = stage === 'live';
  const isSolved = stage === 'solved';

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!data.timerEndAt && !data.buzzAnswerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 80);
    return () => window.clearInterval(id);
  }, [data.timerEndAt, data.buzzAnswerEndAt]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const buzzMsLeft = useMemo(() => {
    if (!data.buzzAnswerEndAt || !state.activeBuzzer) return null;
    return Math.max(0, data.buzzAnswerEndAt - now);
  }, [data.buzzAnswerEndAt, state.activeBuzzer, now]);

  const buzzSecondsDisplay =
    buzzMsLeft !== null ? (buzzMsLeft / 1000).toFixed(1) : null;
  const isBuzzTimeUp = buzzMsLeft !== null && buzzMsLeft <= 0;

  const timerProgress = Math.max(
    0,
    Math.min(100, (secondsLeft / Math.max(1, data.timerTotal)) * 100)
  );
  const isUrgent = data.timerEndAt !== null && secondsLeft <= 5 && secondsLeft > 0;
  const isTimeUp = data.timerEndAt !== null && secondsLeft === 0;

  const currentItem: WordScrambleItem | undefined = useMemo(() => {
    return WORD_SCRAMBLES.find((i) => i.id === data.currentId) ?? WORD_SCRAMBLES[0];
  }, [data.currentId]);

  const standings = useMemo(
    () => buildWordScrambleStandings(data, state.contestants),
    [data, state.contestants]
  );

  const lockedSet = useMemo(
    () => new Set<string>(data.lockedOutIds ?? []),
    [data.lockedOutIds]
  );

  // Resolve active buzzer team/player key
  const activeBuzzKey = useMemo(() => {
    const active = state.activeBuzzer;
    if (!active) return null;
    if (data.playerMode === 'teams') {
      if ((data.team1Ids ?? []).includes(active.contestantId)) return 'team1';
      if ((data.team2Ids ?? []).includes(active.contestantId)) return 'team2';
    }
    return active.contestantId;
  }, [state.activeBuzzer, data.playerMode, data.team1Ids, data.team2Ids]);

  const activeBuzzTeamLabel = useMemo(() => {
    if (!state.activeBuzzer || data.playerMode !== 'teams') return null;
    if ((data.team1Ids ?? []).includes(state.activeBuzzer.contestantId)) {
      return data.team1Name || 'Team One';
    }
    if ((data.team2Ids ?? []).includes(state.activeBuzzer.contestantId)) {
      return data.team2Name || 'Team Two';
    }
    return null;
  }, [state.activeBuzzer, data.playerMode, data.team1Ids, data.team2Ids, data.team1Name, data.team2Name]);

  if (!currentItem) return null;

  const displayedScrambled = data.customScrambled || currentItem.scrambled;
  const isSpeedMode = data.gameMode === 'speed';
  const packSize = Math.max(
    1,
    Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? data.packSize ?? 1) || 1)
  );
  const currentScrambleNumber = Math.min(
    packSize,
    isSolved ? Math.max(1, data.scramblesCompleted) : data.scramblesCompleted + 1
  );
  const isPackFinished = data.scramblesCompleted >= packSize || Boolean(data.packWinnerKey);

  // Build progressive letter reveal slots
  const answerChars = currentItem.answer.toUpperCase().split('');
  let letterIndex = 0;
  const progressiveSlots = answerChars.map((ch, idx) => {
    const isAlnum = /[A-Z0-9]/.test(ch);
    if (!isAlnum) {
      return { idx, ch, isSpace: ch === ' ', revealed: true, isPunct: ch !== ' ' };
    }
    const revealed = isSolved || letterIndex < data.revealedLetterCount;
    letterIndex += 1;
    return { idx, ch, isSpace: false, revealed, isPunct: false };
  });

  // Circular timer math
  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - timerProgress / 100);

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-2.5 px-4 py-1.5 text-white">
      {/* Top Stage Header */}
      <div className="flex w-full max-w-6xl items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3 py-1 text-xs font-bold tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
            Word Scramble
          </span>
          <span className="font-mono-score rounded-full border border-amber-400/50 bg-amber-500/20 px-3 py-1 text-xs font-extrabold tracking-wider text-amber-200 uppercase">
            Scramble {currentScrambleNumber} of {packSize}
          </span>
          {isSpeedMode && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/60 bg-amber-500/25 px-3 py-1 text-xs font-black tracking-wider text-amber-200 uppercase">
              <Zap className="h-3 w-3 text-[#F5C542]" />
              Speed
              <span className="ml-0.5 inline-flex items-center gap-0.5 rounded-full bg-[#0B1026]/70 px-1.5 py-0.2 text-[#FFE28A]">
                <Flame className="h-3 w-3 text-amber-400" />
                {data.speedStreak}
              </span>
            </span>
          )}
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-slate-100">
            {currentItem.category}
          </span>
          <span
            className={`rounded-full border px-2.5 py-1 text-xs font-bold uppercase tracking-wider ${getDifficultyColor(
              currentItem.difficulty
            )}`}
          >
            {currentItem.difficulty}
          </span>
        </div>

        {/* Circular Countdown Timer */}
        <div
          className={`glass-card flex items-center gap-2 rounded-2xl px-3 py-1 transition-all ${
            isUrgent || isTimeUp
              ? 'animate-pulse border-[#C81D25] shadow-[0_0_25px_rgba(200,29,37,0.55)]'
              : 'border-[#F5C542]/30'
          }`}
        >
          <div className="relative flex h-12 w-12 items-center justify-center">
            <svg className="h-12 w-12 -rotate-90" viewBox="0 0 54 54">
              <circle
                cx="27"
                cy="27"
                r={radius}
                fill="none"
                stroke="rgba(255,255,255,0.12)"
                strokeWidth="4.5"
              />
              <circle
                cx="27"
                cy="27"
                r={radius}
                fill="none"
                stroke={
                  isTimeUp || isUrgent
                    ? '#E62E38'
                    : secondsLeft <= 10
                    ? '#F5C542'
                    : '#25A168'
                }
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-150"
              />
            </svg>
            <span
              className={`font-mono-score absolute text-lg font-extrabold ${
                isTimeUp || isUrgent ? 'text-rose-400' : 'text-[#FFE28A]'
              }`}
            >
              {secondsLeft}
            </span>
          </div>
          <div className="pr-1 text-left">
            <div className="flex items-center gap-1 text-[10px] font-semibold tracking-widest text-slate-400 uppercase">
              <Clock className="h-3 w-3" />
              {isSpeedMode ? 'Speed' : 'Timer'}
            </div>
            <div className="text-[11px] font-bold text-slate-100">
              {isReady
                ? 'WAIT'
                : isSolved
                ? 'SOLVED'
                : isTimeUp
                ? "TIME'S UP!"
                : data.timerEndAt
                ? 'LIVE'
                : 'PAUSED'}
            </div>
          </div>
        </div>
      </div>

      {/* Live 5-Second Buzz-In Countdown Banner */}
      {isLive && state.activeBuzzer && (
        <div
          className={`animate-strike-pop flex w-full max-w-6xl items-center justify-between gap-4 rounded-2xl border-2 px-5 py-2.5 shadow-[0_0_35px_rgba(245,197,66,0.45)] ${
            isBuzzTimeUp
              ? 'border-[#E62E38] bg-gradient-to-r from-[#C81D25]/85 via-[#8B1118]/90 to-[#C81D25]/85'
              : 'border-[#FFE28A] bg-gradient-to-r from-[#D99B1E]/35 via-[#141C3A]/95 to-[#D99B1E]/35'
          }`}
        >
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-lg"
              style={{ backgroundColor: state.activeBuzzer.color }}
            >
              <BellRing className="h-5 w-5 animate-bounce" />
            </span>
            <div>
              <div className="text-[11px] font-extrabold tracking-[0.25em] text-[#FFE28A] uppercase">
                Buzzed In — Answer Now!
              </div>
              <div className="text-xl font-black text-white md:text-2xl">
                {state.activeBuzzer.contestantName}
                {activeBuzzTeamLabel && (
                  <span className="ml-2 text-base font-bold text-[#FFE28A]">
                    ({activeBuzzTeamLabel})
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-[#070A1A]/80 px-4 py-1.5 border border-white/15">
            {isBuzzTimeUp ? (
              <span className="font-mono-score text-xl font-black text-rose-300 md:text-2xl">
                ⏰ TIME&apos;S UP!
              </span>
            ) : (
              <>
                <span className="text-xs font-bold tracking-wider text-slate-300 uppercase">
                  Answer in
                </span>
                <span
                  className={`font-mono-score text-3xl font-black ${
                    buzzMsLeft !== null && buzzMsLeft <= 2000
                      ? 'animate-pulse text-rose-400'
                      : 'text-[#FFE28A]'
                  }`}
                >
                  {buzzSecondsDisplay ?? '5.0'}s
                </span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Main Puzzle Stage */}
      <div className="glass-panel gold-border-glow relative flex w-full max-w-6xl flex-col items-center justify-center overflow-hidden rounded-3xl px-6 py-5">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(245,197,66,0.14),transparent_65%)]" />

        {isReady ? (
          /* PRE-REVEAL GET READY STAGE */
          <div className="relative z-10 flex flex-col items-center gap-3 py-4 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-4 py-1 text-xs font-extrabold tracking-[0.26em] text-[#FFE28A] uppercase">
              <Lock className="h-3.5 w-3.5 text-[#F5C542]" />
              Buzzers Locked — Hands Ready!
            </div>
            <h2 className="font-display text-gold-gradient text-4xl font-black tracking-wide md:text-6xl">
              GET READY FOR SCRAMBLE #{currentScrambleNumber}!
            </h2>
            <p className="text-base font-semibold text-slate-300 md:text-lg">
              Category: <span className="text-white">{currentItem.category}</span> •{' '}
              <span className="capitalize text-[#FFE28A]">{currentItem.difficulty}</span>
              {' • '}First to buzz gets <span className="text-[#FFE28A]">5 seconds</span>!
            </p>
          </div>
        ) : (
          /* LIVE OR SOLVED LETTER TILES */
          <div className="relative z-10 flex flex-col items-center gap-3">
            <p className="text-xs font-bold tracking-[0.28em] text-[#FFE28A]/80 uppercase">
              {isSolved ? 'Scrambled Letters' : 'Unscramble the Letters — Buzz In!'}
            </p>
            <div
              key={`${currentItem.id}-${data.shuffleCount}`}
              className="animate-strike-pop flex flex-wrap items-center justify-center gap-2 md:gap-2.5"
            >
              {displayedScrambled.split('').map((letter, idx) => (
                <div
                  key={`${currentItem.id}-${data.shuffleCount}-${idx}`}
                  className={`flex items-center justify-center rounded-2xl border-2 border-[#F5C542]/70 bg-gradient-to-b from-[#1E2B58] to-[#0E1636] font-black text-[#FFF4CC] shadow-[0_8px_20px_rgba(0,0,0,0.5),inset_0_2px_0_rgba(255,226,138,0.45)] transition-all duration-300 ${
                    isSolved
                      ? 'h-12 w-10 text-2xl md:h-14 md:w-12 md:text-3xl opacity-75'
                      : 'h-15 w-12 text-3xl md:h-20 md:w-16 md:text-5xl'
                  }`}
                >
                  {letter}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Progressive Letter Reveal Slots */}
        {isLive && data.revealedLetterCount > 0 && (
          <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {progressiveSlots.map((slot) =>
              slot.isSpace ? (
                <div key={slot.idx} className="w-5 md:w-6" />
              ) : slot.isPunct ? (
                <span
                  key={slot.idx}
                  className="px-1 text-2xl font-black text-[#F5C542] md:text-3xl"
                >
                  {slot.ch}
                </span>
              ) : (
                <div
                  key={slot.idx}
                  className={`flex h-9 w-8 items-center justify-center rounded-xl border-2 text-lg font-black transition-all duration-300 md:h-11 md:w-10 md:text-2xl ${
                    slot.revealed
                      ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] shadow-[0_0_16px_rgba(245,197,66,0.35)]'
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
        {isLive && data.showHint && (
          <div className="relative z-10 mt-3.5 flex max-w-3xl items-center gap-2.5 rounded-2xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-5 py-2 text-center shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Lightbulb className="h-4 w-4 shrink-0 text-[#F5C542]" />
            <span className="text-base font-semibold text-[#FFF4CC] md:text-lg">
              {currentItem.hint}
            </span>
          </div>
        )}

        {/* Dramatic Golden Answer Reveal Banner */}
        {isSolved && (
          <div className="animate-strike-pop relative z-20 mt-4 w-full max-w-4xl rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] p-1 shadow-[0_0_45px_rgba(245,197,66,0.5)]">
            <div className="flex flex-col items-center rounded-[20px] bg-gradient-to-b from-[#162044] to-[#0B1026] px-6 py-3 text-center">
              <div className="mb-0.5 inline-flex items-center gap-2 text-[11px] font-extrabold tracking-[0.28em] text-[#F5C542] uppercase">
                <Trophy className="h-3.5 w-3.5" />
                {isPackFinished ? 'Pack Complete — Answer Revealed' : 'Answer Revealed'}
                <Trophy className="h-3.5 w-3.5" />
              </div>
              <div className="font-display text-gold-gradient text-3xl font-black tracking-wide md:text-5xl">
                {currentItem.answer}
              </div>
              <p className="mt-0.5 text-sm font-medium text-slate-300">
                {currentItem.hint}
              </p>
              {data.lastNightAwardLabel && isPackFinished && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-[#FFE28A]/60 bg-[#F5C542]/20 px-4 py-1 text-xs font-black text-[#FFE28A]">
                  <Crown className="h-3.5 w-3.5 text-[#F5C542]" />
                  {data.lastNightAwardLabel}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Compact Match Standings & Lockout Status Strip */}
      <div className="flex w-full max-w-6xl flex-wrap items-center justify-center gap-2">
        {standings.map((entry) => {
          const isLocked = lockedSet.has(entry.key);
          const isBuzzed = activeBuzzKey === entry.key && isLive;
          const isRoundWin = data.roundWinnerKey === entry.key && isSolved;
          const isPackChamp =
            isPackFinished &&
            (data.packWinnerKey === entry.key ||
              (data.packWinnerKey === 'tie' && entry.wins > 0));

          return (
            <div
              key={entry.key}
              className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                isBuzzed
                  ? 'scale-105 animate-pulse border-[#FFE28A] bg-[#F5C542]/25 text-white shadow-[0_0_20px_rgba(245,197,66,0.5)]'
                  : isPackChamp
                  ? 'border-[#FFE28A] bg-gradient-to-r from-[#F5C542]/25 to-[#1B7A4E]/35 text-[#FFE28A]'
                  : isRoundWin
                  ? 'border-emerald-400 bg-[#1B7A4E]/35 text-emerald-100'
                  : isLocked
                  ? 'border-rose-500/40 bg-[#C81D25]/20 text-rose-300 opacity-75'
                  : 'border-white/15 bg-[#141C3A]/80 text-slate-100'
              }`}
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              <span>{entry.avatar}</span>
              <span className={isLocked ? 'line-through' : ''}>{entry.name}</span>
              {isBuzzed && <BellRing className="h-3.5 w-3.5 text-[#FFE28A]" />}
              {isPackChamp && <Crown className="h-3.5 w-3.5 text-[#F5C542]" />}
              <span className="font-mono-score rounded-md bg-black/35 px-1.5 py-0.5 text-[11px] text-[#FFE28A]">
                {entry.wins}W • {entry.score}pt
              </span>
              {isLocked && (
                <span className="rounded bg-[#C81D25]/60 px-1.5 py-0.5 text-[10px] font-black text-white uppercase">
                  OUT
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Linear Progress Bar */}
      <div className="h-1.5 w-full max-w-6xl overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-150 ${
            isTimeUp || isUrgent
              ? 'bg-[#E62E38]'
              : secondsLeft <= 10
              ? 'bg-[#F5C542]'
              : 'bg-[#25A168]'
          }`}
          style={{ width: `${isReady ? 100 : timerProgress}%` }}
        />
      </div>
    </div>
  );
};

export const WordScrambleTV = WordPuzzleTV;
export default WordPuzzleTV;
