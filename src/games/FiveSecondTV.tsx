import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, CheckCircle2, Flame, Lock, Sparkles, ThumbsUp, Timer, XCircle } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { FIVE_SECOND_PROMPTS, type FiveSecondPrompt } from '../data/partyExtras';
import { SUDDEN_DEATH_FIVE_SECOND } from '../data/suddenDeath';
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

export interface FiveSecondData {
  playMode?: 'buzzer-race' | 'hot-seat';
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  timerTotal: number;
  timerEndAt: number | null;
  status: 'idle' | 'armed' | 'running' | 'passed' | 'buzzed';
  showSamples: boolean;
  turnIndex?: number;
  lockedOutIds?: string[];
  stealOpen?: boolean;
  teamTurnMode?: boolean;
  rotateTeamPlayers?: boolean;
  activeTeamTurn?: 'team1' | 'team2';
  team1TurnIndex?: number;
  team2TurnIndex?: number;
  answers?: Record<string, string>;
  goodIds?: Record<string, boolean>;
  goodVotesLocked?: Record<string, boolean>;
  answersRevealed?: boolean;
  roundScored?: boolean;
}

export const DEFAULT_FIVE_SECOND_DATA: FiveSecondData = {
  playMode: 'buzzer-race',
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: FIVE_SECOND_PROMPTS[0]?.id ?? 'fs-1',
  timerTotal: 15,
  timerEndAt: null,
  status: 'idle',
  showSamples: false,
  turnIndex: 0,
  lockedOutIds: [],
  stealOpen: false,
  teamTurnMode: false,
  rotateTeamPlayers: true,
  activeTeamTurn: 'team1',
  team1TurnIndex: 0,
  team2TurnIndex: 0,
  answers: {},
  goodIds: {},
  goodVotesLocked: {},
  answersRevealed: false,
  roundScored: false,
};

const RING_RADIUS = 88;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export const FiveSecondTV: React.FC<GameViewProps> = ({ state }) => {
  const data: FiveSecondData = {
    ...DEFAULT_FIVE_SECOND_DATA,
    ...(state.gameData?.fiveSecond || {}),
  };

  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 50);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  const currentPrompt: FiveSecondPrompt | undefined = useMemo(() => {
    return (
      FIVE_SECOND_PROMPTS.find((p) => p.id === data.currentId) ??
      SUDDEN_DEATH_FIVE_SECOND.find((p) => p.id === data.currentId) ??
      FIVE_SECOND_PROMPTS[0]
    );
  }, [data.currentId]);

  const msLeft = useMemo(() => {
    if (data.status === 'passed') return 0;
    if (data.status === 'buzzed') return 0;
    if (data.timerEndAt) {
      return Math.max(0, data.timerEndAt - now);
    }
    return data.timerTotal * 1000;
  }, [data.status, data.timerEndAt, data.timerTotal, now]);

  const secondsLeft = msLeft / 1000;
  const totalMs = Math.max(1, data.timerTotal) * 1000;
  const fraction = data.status === 'passed'
    ? 1
    : data.status === 'buzzed'
    ? 0
    : Math.max(0, Math.min(1, msLeft / totalMs));

  const dashOffset = RING_CIRCUMFERENCE * (1 - fraction);
  const isCritical =
    (data.timerEndAt !== null && secondsLeft < 2 && secondsLeft > 0) ||
    (data.timerEndAt !== null && secondsLeft === 0) ||
    data.status === 'buzzed';
  const isPassed = data.status === 'passed';
  const isBuzzed =
    data.status === 'buzzed' || (data.timerEndAt !== null && msLeft === 0);
  const isPromptVisible = data.status !== 'idle';

  const fsMatch = state.gameData?.universalMatch?.['five-second'];
  const isTeamTurnActive =
    fsMatch?.playerMode === 'teams' && Boolean(data.teamTurnMode);
  const activeTeamTurn = data.activeTeamTurn === 'team2' ? 'team2' : 'team1';
  const activeTeamName =
    activeTeamTurn === 'team2'
      ? fsMatch?.team2Name || 'Team Two'
      : fsMatch?.team1Name || 'Team One';

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  const isRotateActive = data.rotateTeamPlayers !== false;
  const activeTeamIds: string[] =
    activeTeamTurn === 'team2' ? fsMatch?.team2Ids || [] : fsMatch?.team1Ids || [];
  const activeTeamIdx =
    activeTeamTurn === 'team2' ? data.team2TurnIndex ?? 0 : data.team1TurnIndex ?? 0;
  const activeTeamPlayerId =
    isRotateActive && activeTeamIds.length > 0
      ? activeTeamIds[activeTeamIdx % activeTeamIds.length]
      : null;
  const activeTeamPlayerName = activeTeamPlayerId
    ? contestantById.get(activeTeamPlayerId)?.name ?? null
    : null;

  const submittedEntries = useMemo(
    () =>
      Object.entries(data.answers || {}).filter(
        ([, ans]) => typeof ans === 'string' && ans.trim().length > 0
      ),
    [data.answers]
  );

  if (!currentPrompt) return null;

  const showFullScreenReveal = Boolean(data.answersRevealed && !data.roundScored);

  const fullScreenRevealOverlay =
    showFullScreenReveal && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#070B1E] via-[#141C3A] to-[#0B1026] p-6 text-white md:p-10">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(245,197,66,0.18),transparent_60%)]" />

            {/* Top Header */}
            <div className="relative z-10 flex w-full max-w-7xl flex-col items-center text-center">
              <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/60 bg-[#F5C542]/20 px-4 py-1 text-xs font-black tracking-[0.22em] text-[#FFE28A] uppercase">
                  <Timer className="h-4 w-4" /> 5-Second Rule · Answers Revealed
                </span>
                {isTeamTurnActive && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1 text-xs font-black uppercase ${
                      activeTeamTurn === 'team2'
                        ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                        : 'border-rose-400/60 bg-rose-500/25 text-rose-100'
                    }`}
                  >
                    🔥 {activeTeamName}
                    {activeTeamPlayerName ? ` · ${activeTeamPlayerName}` : ''}&apos;s Round
                  </span>
                )}
              </div>

              <h2 className="font-display text-3xl leading-tight font-extrabold text-[#FFF8DC] sm:text-4xl md:text-5xl">
                {currentPrompt.prompt}!
              </h2>

              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-5 py-2 text-sm font-black text-emerald-200 shadow">
                <ThumbsUp className="h-4 w-4" />
                Vote together, then tap 👍 Good &amp; Lock In on your phone if your answer counts!
              </div>
            </div>

            {/* Main Area: Large Readable Player Answers */}
            <div className="relative z-10 my-6 flex min-h-0 w-full max-w-7xl flex-1 items-center justify-center">
              {submittedEntries.length === 0 ? (
                <div className="rounded-3xl border border-white/10 bg-[#070A1A]/70 px-10 py-12 text-center text-xl font-bold text-slate-400">
                  No player answers submitted this round.
                </div>
              ) : (
                <div className="grid max-h-full w-full grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {submittedEntries.map(([cid, answer]) => {
                    const name = contestantById.get(cid)?.name ?? 'Player';
                    const isGood = Boolean(data.goodIds?.[cid]);
                    return (
                      <div
                        key={cid}
                        className={`flex items-center justify-between gap-4 rounded-2xl border-2 px-5 py-4 text-left shadow-lg transition ${
                          isGood
                            ? 'border-emerald-400 bg-emerald-500/25 text-emerald-50 shadow-[0_0_24px_rgba(16,185,129,0.28)]'
                            : 'border-white/15 bg-[#070A1A]/85 text-slate-100'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-black tracking-wider text-[#FFE28A] uppercase">
                            {name}
                          </div>
                          <div className="mt-1 text-2xl leading-snug font-extrabold break-words text-white md:text-3xl">
                            {answer}
                          </div>
                        </div>
                        {isGood && (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-black text-[#0B1026]">
                            <ThumbsUp className="h-4 w-4" /> GOOD +1
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  const ringColor = isPassed
    ? '#34D399'
    : isCritical
    ? '#E62E38'
    : '#F5C542';

  const ringGlow = isPassed
    ? 'drop-shadow(0 0 18px rgba(52,211,153,0.75))'
    : isCritical
    ? 'drop-shadow(0 0 22px rgba(230,46,56,0.85))'
    : 'drop-shadow(0 0 16px rgba(245,197,66,0.65))';

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-3 px-4 py-2 text-white">
      {fullScreenRevealOverlay}
      {/* Top Badges */}
      <div className="flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Timer className="h-3.5 w-3.5 text-[#F5C542]" />
            5-Second Rule
          </span>
          {isTeamTurnActive && (
            <span
              className={`rounded-full border px-3.5 py-1 text-xs font-black uppercase ${
                activeTeamTurn === 'team2'
                  ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                  : 'border-rose-400/60 bg-rose-500/25 text-rose-100'
              }`}
            >
              🔥 {activeTeamName}
              {activeTeamPlayerName ? ` · ${activeTeamPlayerName}` : ''}&apos;s Turn
            </span>
          )}
          {isPromptVisible && (
            <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold text-white">
              {currentPrompt.category}
            </span>
          )}
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3 py-1 text-xs font-semibold text-slate-200">
            {currentPrompt.theme === 'christmas' ? '🎄 Christmas' : '✨ General'}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              currentPrompt.difficulty === 'easy'
                ? 'border-emerald-400/40 bg-[#1B7A4E]/30 text-emerald-300'
                : currentPrompt.difficulty === 'medium'
                ? 'border-[#F5C542]/40 bg-[#F5C542]/20 text-[#FFE28A]'
                : 'border-rose-400/40 bg-[#C81D25]/30 text-rose-300'
            }`}
          >
            {currentPrompt.difficulty}
          </span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#141C3A]/80 px-3.5 py-1 text-xs font-bold tracking-wider text-slate-200 uppercase">
          <Flame className="h-3.5 w-3.5 text-[#F5C542]" />
          Beat the {data.timerTotal}.0s Clock!
        </span>
      </div>

      {/* Main Split Stage: Left = Prompt + 5.0s Ring, Right = Contestants */}
      <div className="grid w-full max-w-[1320px] grid-cols-12 gap-4">
        {/* Left: Prompt Card + Compact 5.0s Countdown Ring */}
        <div
          className={`glass-panel relative col-span-7 flex flex-col items-center justify-between gap-4 rounded-3xl border-2 px-6 py-5 text-center transition-all duration-300 ${
            isPassed
              ? 'border-emerald-400/80 shadow-[0_0_45px_rgba(27,122,78,0.55)]'
              : isBuzzed
              ? 'border-[#E62E38]/80 shadow-[0_0_45px_rgba(200,29,37,0.6)]'
              : 'gold-border-glow'
          }`}
        >
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_50%_0%,rgba(245,197,66,0.16),transparent_68%)]" />

          {isPromptVisible ? (
            <div className="relative z-10 flex flex-col items-center">
              <span className="mb-1.5 text-xs font-black tracking-[0.22em] text-[#F5C542] uppercase">
                Say 3 Things in {data.timerTotal} Seconds
              </span>
              <h2 className="font-display animate-strike-pop text-2xl leading-tight font-extrabold text-white md:text-4xl">
                {currentPrompt.prompt}!
              </h2>
            </div>
          ) : (
            <div className="relative z-10 flex flex-col items-center gap-2">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#F5C542]/45 bg-[#F5C542]/15 text-[#FFE28A]">
                <Lock className="h-6 w-6" />
              </div>
              <span className="text-xs font-black tracking-[0.24em] text-[#F5C542] uppercase">
                Get Ready!
              </span>
              <h2 className="font-display text-2xl leading-tight font-extrabold text-white md:text-3xl">
                Eyes on the Screen...
              </h2>
              <p className="max-w-md text-xs font-medium text-slate-300 md:text-sm">
                The question will appear the instant the host starts the {data.timerTotal}-second clock!
              </p>
            </div>
          )}

          {/* Result / Status Banner */}
          {data.status === 'armed' && !state.activeBuzzer && (
            <div className="animate-pulse relative z-10 inline-flex items-center gap-2 rounded-2xl border border-[#F5C542]/70 bg-[#F5C542]/20 px-5 py-2 text-sm font-black tracking-wide text-[#FFE28A] uppercase">
              {data.stealOpen
                ? '🚨 STEAL OPEN! Buzz in on your phone!'
                : '⚡ BUZZ IN ON YOUR PHONE TO START THE 5s CLOCK!'}
            </div>
          )}

          {state.activeBuzzer && data.status === 'running' && (
            <div className="relative z-10 inline-flex items-center gap-2 rounded-2xl border border-[#FFE28A] bg-[#F5C542]/25 px-4 py-1.5 text-sm font-black text-[#FFE28A]">
              🔔 {state.activeBuzzer.contestantName} is answering!
            </div>
          )}

          {isPassed && (
            <div className="animate-strike-pop relative z-10 inline-flex items-center gap-2 rounded-2xl border border-emerald-300/70 bg-[#1B7A4E]/80 px-5 py-2 text-base font-black tracking-wide text-white shadow-[0_0_24px_rgba(52,211,153,0.45)]">
              <CheckCircle2 className="h-5 w-5 text-[#FFE28A]" />
              PASSED! +1 PT!
            </div>
          )}

          {isBuzzed && !isPassed && (
            <div className="animate-strike-pop relative z-10 inline-flex items-center gap-2 rounded-2xl border border-rose-300/70 bg-[#C81D25]/85 px-5 py-2 text-base font-black tracking-wide text-white shadow-[0_0_24px_rgba(200,29,37,0.55)]">
              <XCircle className="h-5 w-5 text-rose-200" />
              BUZZED OUT!
            </div>
          )}

          {/* Optional Sample Answers */}
          {data.showSamples && (
            <div className="relative z-10 flex flex-wrap items-center justify-center gap-2">
              {currentPrompt.sampleAnswers.map((ans, idx) => (
                <span
                  key={idx}
                  className="inline-flex items-center gap-1 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/15 px-3 py-1 text-xs font-bold text-[#FFF4CC]"
                >
                  <Sparkles className="h-3 w-3 text-[#F5C542]" />
                  {ans}
                </span>
              ))}
            </div>
          )}

          {submittedEntries.length > 0 && (
            <div className="relative z-10 flex flex-wrap items-center justify-center gap-1.5">
              <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
                Submitted:
              </span>
              {submittedEntries.map(([cid]) => (
                <span
                  key={cid}
                  className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-200"
                >
                  <Check className="h-3 w-3" />
                  {contestantById.get(cid)?.name ?? 'Player'}
                </span>
              ))}
            </div>
          )}

          {/* Compact 5.0s Circular Countdown Ring */}
          <div
            className={`relative z-10 flex items-center justify-center rounded-3xl border px-5 py-3 transition-all duration-200 ${
              isCritical && !isPassed
                ? 'animate-pulse border-[#E62E38]/80 bg-[#C81D25]/20 shadow-[0_0_35px_rgba(200,29,37,0.45)]'
                : isPassed
                ? 'border-emerald-400/70 bg-[#1B7A4E]/20'
                : 'border-[#F5C542]/35 bg-[#070A1A]/60'
            }`}
          >
            <div className="relative flex h-[148px] w-[148px] items-center justify-center">
              <svg className="h-full w-full -rotate-90 transform" viewBox="0 0 210 210">
                <circle
                  cx="105"
                  cy="105"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="rgba(255,255,255,0.10)"
                  strokeWidth="14"
                />
                <circle
                  cx="105"
                  cy="105"
                  r={RING_RADIUS}
                  fill="none"
                  stroke={ringColor}
                  strokeWidth="14"
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={dashOffset}
                  style={{
                    filter: ringGlow,
                    transition: 'stroke 150ms ease',
                  }}
                />
              </svg>

              {/* Center Time Readout */}
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                {isPassed ? (
                  <>
                    <CheckCircle2 className="h-10 w-10 text-emerald-300 drop-shadow-[0_0_16px_rgba(52,211,153,0.7)]" />
                    <span className="mt-1 text-xs font-black tracking-widest text-emerald-200 uppercase">
                      Cleared!
                    </span>
                  </>
                ) : isBuzzed ? (
                  <>
                    <span className="font-mono-score text-3xl font-black text-rose-200">
                      0.0s
                    </span>
                    <span className="mt-0.5 text-[10px] font-black tracking-widest text-rose-300 uppercase">
                      Time&apos;s Up!
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      className={`font-mono-score text-4xl font-black tracking-tight ${
                        isCritical ? 'text-rose-200' : 'text-[#FFE28A]'
                      }`}
                    >
                      {secondsLeft.toFixed(1)}
                    </span>
                    <span className="text-[10px] font-bold tracking-[0.2em] text-slate-300 uppercase">
                      {data.timerEndAt ? 'Seconds' : 'Ready'}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <TVContestantsPanel state={state} gameId="five-second" />
      </div>
    </div>
  );
};

export default FiveSecondTV;
