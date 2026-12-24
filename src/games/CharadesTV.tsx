import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, Drama, Eye, Lock, Sparkles, ThumbsUp } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { CHARADES_PROMPTS, type CharadesPrompt } from '../data/partyExtras';
import { SUDDEN_DEATH_CHARADES } from '../data/suddenDeath';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export interface CharadesData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  wordRevealed: boolean;
  timerTotal: number;
  timerEndAt: number | null;
  timerPausedLeft: number | null;
  timerRemainingAtSync?: number | null;
  timerSyncId?: number | null;
  guesses: Record<string, string>;
  goodIds: Record<string, boolean>;
  goodVotesLocked?: Record<string, boolean>;
  roundScored: boolean;
  teamTurnMode?: boolean;
  rotateTeamPlayers?: boolean;
  activeTeamTurn?: 'team1' | 'team2';
  team1TurnIndex?: number;
  team2TurnIndex?: number;
}

export const DEFAULT_CHARADES_DATA: CharadesData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: CHARADES_PROMPTS[0]?.id ?? 'ch-1',
  wordRevealed: false,
  timerTotal: 60,
  timerEndAt: null,
  timerPausedLeft: null,
  timerRemainingAtSync: null,
  timerSyncId: null,
  guesses: {},
  goodIds: {},
  goodVotesLocked: {},
  roundScored: false,
  teamTurnMode: false,
  rotateTeamPlayers: true,
  activeTeamTurn: 'team1',
  team1TurnIndex: 0,
  team2TurnIndex: 0,
};

export const CharadesTV: React.FC<GameViewProps> = ({ state }) => {
  const data: CharadesData = {
    ...DEFAULT_CHARADES_DATA,
    ...(state.gameData?.charades || {}),
  };

  const [now, setNow] = useState(() => Date.now());
  const [localEndAt, setLocalEndAt] = useState<number | null>(null);
  const lastSyncIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!data.timerEndAt) {
      setLocalEndAt(null);
      lastSyncIdRef.current = null;
      return;
    }
    if (
      typeof data.timerSyncId === 'number' &&
      typeof data.timerRemainingAtSync === 'number'
    ) {
      if (lastSyncIdRef.current !== data.timerSyncId) {
        lastSyncIdRef.current = data.timerSyncId;
        setLocalEndAt(Date.now() + Math.max(0, data.timerRemainingAtSync) * 1000);
        setNow(Date.now());
      }
    } else {
      setLocalEndAt(data.timerEndAt);
      setNow(Date.now());
    }
  }, [data.timerEndAt, data.timerSyncId, data.timerRemainingAtSync]);

  useEffect(() => {
    if (!localEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 80);
    return () => window.clearInterval(id);
  }, [localEndAt]);

  const currentPrompt: CharadesPrompt | undefined = useMemo(() => {
    return (
      CHARADES_PROMPTS.find((p) => p.id === data.currentId) ??
      SUDDEN_DEATH_CHARADES.find((p) => p.id === data.currentId) ??
      CHARADES_PROMPTS[0]
    );
  }, [data.currentId]);

  const secondsLeft = useMemo(() => {
    if (localEndAt) {
      const refNow = Math.max(now, Date.now());
      return Math.max(0, Math.ceil((localEndAt - refNow) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [localEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const exactPct = useMemo(() => {
    const totalMs = Math.max(1, data.timerTotal) * 1000;
    if (localEndAt) {
      const refNow = Math.max(now, Date.now());
      return Math.max(0, Math.min(100, ((localEndAt - refNow) / totalMs) * 100));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(
        0,
        Math.min(100, (data.timerPausedLeft / Math.max(1, data.timerTotal)) * 100)
      );
    }
    return 100;
  }, [localEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  const submittedEntries = useMemo(
    () =>
      Object.entries(data.guesses || {}).filter(
        ([, g]) => typeof g === 'string' && g.trim().length > 0
      ),
    [data.guesses]
  );

  const isRunning = data.timerEndAt !== null && secondsLeft > 0;
  const isUrgent = data.timerEndAt !== null && secondsLeft <= 10 && secondsLeft > 0;
  const isTimeUp = data.timerEndAt !== null && secondsLeft === 0;

  const charadesMatch = state.gameData?.universalMatch?.charades;
  const isTeamTurnActive =
    charadesMatch?.playerMode === 'teams' && Boolean(data.teamTurnMode);
  const activeTeamTurn = data.activeTeamTurn === 'team2' ? 'team2' : 'team1';
  const activeTeamName =
    activeTeamTurn === 'team2'
      ? charadesMatch?.team2Name || 'Team Two'
      : charadesMatch?.team1Name || 'Team One';
  const isRotateActive = data.rotateTeamPlayers !== false;
  const activeTeamIds: string[] =
    activeTeamTurn === 'team2' ? charadesMatch?.team2Ids || [] : charadesMatch?.team1Ids || [];
  const activeTeamIdx =
    activeTeamTurn === 'team2' ? data.team2TurnIndex ?? 0 : data.team1TurnIndex ?? 0;
  const activeActorId =
    isRotateActive && activeTeamIds.length > 0
      ? activeTeamIds[activeTeamIdx % activeTeamIds.length]
      : null;
  const activeActorName = activeActorId
    ? contestantById.get(activeActorId)?.name ?? null
    : null;

  if (!currentPrompt) return null;

  const showFullScreenReveal = data.wordRevealed && !data.roundScored;

  const fullScreenRevealOverlay =
    showFullScreenReveal && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#070B1E] via-[#141C3A] to-[#0B1026] p-6 text-white md:p-10">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(245,197,66,0.18),transparent_60%)]" />

            {/* Top Header: Secret Prompt Revealed */}
            <div className="relative z-10 flex w-full max-w-7xl flex-col items-center text-center">
              <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/60 bg-[#F5C542]/20 px-4 py-1 text-xs font-black tracking-[0.22em] text-[#FFE28A] uppercase">
                  <Eye className="h-4 w-4" /> Secret Prompt Revealed
                </span>
                {isTeamTurnActive && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1 text-xs font-black uppercase ${
                      activeTeamTurn === 'team2'
                        ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                        : 'border-rose-400/60 bg-rose-500/25 text-rose-100'
                    }`}
                  >
                    🎭 {activeTeamName}
                    {activeActorName ? ` · Actor: ${activeActorName}` : ''}&apos;s Round
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-1 text-xs font-semibold text-slate-200">
                  <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
                  Category: {currentPrompt.category}
                </span>
              </div>

              <h2 className="font-display text-4xl leading-tight font-extrabold text-[#FFF8DC] sm:text-5xl md:text-6xl">
                {currentPrompt.prompt}
              </h2>

              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-5 py-2 text-sm font-black text-emerald-200 shadow">
                <ThumbsUp className="h-4 w-4" />
                Tap 👍 Good &amp; Lock In on your phone if your guess counts!
              </div>
            </div>

            {/* Main Area: Large Readable Player Answers */}
            <div className="relative z-10 my-6 flex min-h-0 w-full max-w-7xl flex-1 items-center justify-center">
              {submittedEntries.length === 0 ? (
                <div className="rounded-3xl border border-white/10 bg-[#070A1A]/70 px-10 py-12 text-center text-xl font-bold text-slate-400">
                  No player guesses submitted this round.
                </div>
              ) : (
                <div className="grid max-h-full w-full grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {submittedEntries.map(([cid, guess]) => {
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
                          <div className="text-xs font-black tracking-wider text-slate-400 uppercase">
                            {name}
                          </div>
                          <div className="mt-1 text-2xl leading-snug font-extrabold break-words text-white md:text-3xl">
                            {guess}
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

  return (
    <div className="relative flex w-full max-h-[520px] flex-col items-center justify-center gap-4 px-4 py-2 text-white">
      {fullScreenRevealOverlay}
      {/* Top Bar: Badges + 60s Countdown */}
      <div className="flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <Drama className="h-3.5 w-3.5 text-[#F5C542]" />
            Charades · Act It Out
          </span>
          {isTeamTurnActive && (
            <span
              className={`rounded-full border px-3.5 py-1 text-xs font-black uppercase ${
                activeTeamTurn === 'team2'
                  ? 'border-emerald-400/60 bg-emerald-500/25 text-emerald-100'
                  : 'border-rose-400/60 bg-rose-500/25 text-rose-100'
              }`}
            >
              🎭 {activeTeamName}
              {activeActorName ? ` · Actor: ${activeActorName}` : ''}&apos;s Turn
            </span>
          )}
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-bold text-white">
            {currentPrompt.category}
          </span>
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

        {/* 60-Second Countdown Pill */}
        <div
          className={`flex items-center gap-2.5 rounded-2xl border px-5 py-2 transition-all ${
            isUrgent || isTimeUp
              ? 'animate-pulse border-[#E62E38] bg-[#C81D25]/35 shadow-[0_0_28px_rgba(200,29,37,0.65)]'
              : isRunning
              ? 'border-[#F5C542]/70 bg-[#141C3A]/90 shadow-[0_0_20px_rgba(245,197,66,0.25)]'
              : 'border-white/20 bg-[#141C3A]/80'
          }`}
        >
          <Clock
            className={`h-6 w-6 ${
              isUrgent || isTimeUp ? 'text-rose-300' : 'text-[#F5C542]'
            }`}
          />
          <span
            className={`font-mono-score text-3xl font-black md:text-4xl ${
              isUrgent || isTimeUp ? 'text-rose-200' : 'text-[#FFE28A]'
            }`}
          >
            {isTimeUp ? 'TIME!' : `${secondsLeft}s`}
          </span>
        </div>
      </div>

      {/* Countdown Progress Bar */}
      <div className="h-2.5 w-full max-w-6xl overflow-hidden rounded-full bg-white/10 shadow-inner">
        <div
          className={`h-full rounded-full transition-all duration-100 ${
            isTimeUp || isUrgent
              ? 'bg-gradient-to-r from-[#C81D25] to-[#FF5E66]'
              : secondsLeft <= 20
              ? 'bg-gradient-to-r from-[#D99B1E] to-[#FFE28A]'
              : 'bg-gradient-to-r from-[#1B7A4E] to-[#34D399]'
          }`}
          style={{ width: `${exactPct}%` }}
        />
      </div>

      {/* Center Stage Card */}
      {data.wordRevealed ? (
        <div className="animate-strike-pop glass-panel relative flex min-h-[260px] w-full max-w-5xl flex-col items-center justify-center rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#1B7A4E]/40 via-[#141C3A]/95 to-[#F5C542]/20 px-8 py-6 text-center shadow-[0_0_50px_rgba(245,197,66,0.4)]">
          <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/60 bg-[#F5C542]/20 px-4 py-1 text-xs font-black tracking-[0.22em] text-[#FFE28A] uppercase">
            <Eye className="h-3.5 w-3.5" /> Secret Prompt Revealed
          </span>
          <h2 className="font-display text-3xl leading-tight font-extrabold text-[#FFF8DC] md:text-5xl">
            {currentPrompt.prompt}
          </h2>
          <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-4 py-1 text-xs font-semibold text-slate-200">
            <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
            Category: {currentPrompt.category}
          </div>

          {!data.roundScored && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-4 py-1.5 text-xs font-black text-emerald-200 shadow">
              <ThumbsUp className="h-3.5 w-3.5" />
              Tap 👍 Good &amp; Lock In on your phone if your guess counts!
            </div>
          )}

          {submittedEntries.length > 0 && (
            <div className="mt-4 grid w-full max-w-3xl grid-cols-1 gap-2 sm:grid-cols-2">
              {submittedEntries.map(([cid, guess]) => {
                const name = contestantById.get(cid)?.name ?? 'Player';
                const isGood = Boolean(data.goodIds?.[cid]);
                return (
                  <div
                    key={cid}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-xs font-bold ${
                      isGood
                        ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                        : 'border-white/15 bg-[#070A1A]/75 text-slate-200'
                    }`}
                  >
                    <span className="truncate">
                      <span className="mr-1.5 text-[10px] text-slate-400">{name}:</span>
                      {guess}
                    </span>
                    {isGood && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-[#0B1026]">
                        <ThumbsUp className="h-3 w-3" /> GOOD +1
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        <div className="glass-panel gold-border-glow relative flex min-h-[260px] w-full max-w-5xl flex-col items-center justify-center rounded-3xl px-8 py-6 text-center">
          <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_50%_15%,rgba(245,197,66,0.16),transparent_65%)]" />

          <div className="relative z-10 mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#F5C542]/50 bg-[#F5C542]/15 shadow-[0_0_30px_rgba(245,197,66,0.3)]">
            <Lock className="h-8 w-8 text-[#FFE28A]" />
          </div>

          <h2 className="font-display relative z-10 text-3xl font-black tracking-wide text-white uppercase md:text-5xl">
            {isRunning
              ? 'ACTING IN PROGRESS...'
              : isTimeUp
              ? "TIME'S UP! READY TO REVEAL!"
              : 'GET READY TO ACT!'}
          </h2>

          <p className="relative z-10 mt-2.5 max-w-2xl text-base font-medium text-slate-300 md:text-lg">
            {isTeamTurnActive
              ? `${activeTeamName} acts & guesses on their phones before the clock hits zero!`
              : 'No talking, no sound effects — type your guess on your phone before the clock hits zero!'}
          </p>

          <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-3">
            <span className="rounded-xl border border-[#F5C542]/40 bg-[#141C3A]/85 px-4 py-1.5 text-sm font-bold text-[#FFE28A]">
              Category: {currentPrompt.category}
            </span>
            <span className="rounded-xl border border-white/15 bg-white/10 px-4 py-1.5 text-sm font-bold text-slate-200 capitalize">
              Difficulty: {currentPrompt.difficulty}
            </span>
          </div>

          {submittedEntries.length > 0 && (
            <div className="relative z-10 mt-4 flex flex-wrap items-center justify-center gap-1.5">
              <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
                Guessed:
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
        </div>
      )}
    </div>
  );
};

export default CharadesTV;
