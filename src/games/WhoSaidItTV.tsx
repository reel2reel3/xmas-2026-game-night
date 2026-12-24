import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Clock, Film, Lightbulb, MessageSquareQuote, Sparkles, ThumbsUp, User } from 'lucide-react';
import type {
  Difficulty,
  GameState,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { WHO_SAID_IT_QUOTES, type WhoSaidItQuote } from '../data/partyExtras';
import { SUDDEN_DEATH_WHO_SAID_IT } from '../data/suddenDeath';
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

export interface WhoSaidItData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  quoteRevealed?: boolean;
  hintShown: boolean;
  revealed: boolean;
  guesses?: Record<string, string>;
  answersRevealed?: boolean;
  goodVotes?: Record<string, boolean>;
  goodVotesLocked?: Record<string, boolean>;
  roundScored?: boolean;
  timerMode?: 'none' | 'timed';
  timerTotal?: number;
  timerEndAt?: number | null;
  timerPausedLeft?: number | null;
  timerRemainingAtSync?: number | null;
  timerSyncId?: number | null;
}

export const DEFAULT_WHO_SAID_IT_DATA: WhoSaidItData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: WHO_SAID_IT_QUOTES[0]?.id ?? 'wsi-1',
  quoteRevealed: false,
  hintShown: false,
  revealed: false,
  guesses: {},
  answersRevealed: false,
  goodVotes: {},
  goodVotesLocked: {},
  roundScored: false,
  timerMode: 'none',
  timerTotal: 60,
  timerEndAt: null,
  timerPausedLeft: null,
  timerRemainingAtSync: null,
  timerSyncId: null,
};

export const WhoSaidItTV: React.FC<GameViewProps> = ({ state }) => {
  const data: WhoSaidItData = {
    ...DEFAULT_WHO_SAID_IT_DATA,
    ...(state.gameData?.whoSaidIt || {}),
  };

  const currentQuote: WhoSaidItQuote | undefined = useMemo(() => {
    return (
      WHO_SAID_IT_QUOTES.find((q) => q.id === data.currentId) ??
      SUDDEN_DEATH_WHO_SAID_IT.find((q) => q.id === data.currentId) ??
      WHO_SAID_IT_QUOTES[0]
    );
  }, [data.currentId]);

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

  const timerTotal = data.timerTotal ?? 60;
  const secondsLeft = useMemo(() => {
    if (localEndAt) {
      const refNow = Math.max(now, Date.now());
      return Math.max(0, Math.ceil((localEndAt - refNow) / 1000));
    }
    if (data.timerPausedLeft !== null && data.timerPausedLeft !== undefined) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return timerTotal;
  }, [localEndAt, data.timerPausedLeft, timerTotal, now]);

  const isTimed = data.timerMode === 'timed';
  const isUrgent = isTimed && data.timerEndAt !== null && secondsLeft <= 10 && secondsLeft > 0;
  const isTimeUp = isTimed && data.timerEndAt !== null && secondsLeft === 0;

  if (!currentQuote) return null;

  const submittedGuesses = Object.entries(data.guesses || {}).filter(
    ([, g]) => typeof g === 'string' && g.trim().length > 0
  );
  const showFullScreenReveal = Boolean(
    (data.answersRevealed || data.revealed) && !data.roundScored
  );

  const fullScreenRevealOverlay =
    showFullScreenReveal && typeof document !== 'undefined'
      ? createPortal(
          <div className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#070B1E] via-[#141C3A] to-[#0B1026] p-6 text-white md:p-10">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(245,197,66,0.18),transparent_60%)]" />

            {/* Top Header: Quote + Optional Answer Reveal */}
            <div className="relative z-10 flex w-full max-w-7xl flex-col items-center text-center">
              <div className="mb-3 flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/60 bg-[#F5C542]/20 px-4 py-1 text-xs font-black tracking-[0.22em] text-[#FFE28A] uppercase">
                  <MessageSquareQuote className="h-4 w-4" />
                  {data.revealed ? 'Answer & Guesses Revealed' : "Players' Answers Revealed"}
                </span>
                {data.revealed && (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#FFE28A] bg-[#F5C542] px-4 py-1 text-xs font-black text-[#0B1026]">
                    <User className="h-3.5 w-3.5" />
                    {currentQuote.character} · {currentQuote.source} ({currentQuote.year})
                  </span>
                )}
              </div>

              <blockquote className="font-display max-w-5xl text-2xl leading-snug font-extrabold text-[#FFF8DC] sm:text-3xl md:text-4xl">
                &ldquo;{currentQuote.quote}&rdquo;
              </blockquote>

              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-400/50 bg-emerald-500/20 px-5 py-2 text-sm font-black text-emerald-200 shadow">
                <ThumbsUp className="h-4 w-4" />
                Vote Good / Bad, then tap 👍 &amp; Lock In on your phone!
              </div>
            </div>

            {/* Main Area: Large Readable Player Answers */}
            <div className="relative z-10 my-6 flex min-h-0 w-full max-w-7xl flex-1 items-center justify-center">
              {submittedGuesses.length === 0 ? (
                <div className="rounded-3xl border border-white/10 bg-[#070A1A]/70 px-10 py-12 text-center text-xl font-bold text-slate-400">
                  No player answers submitted yet.
                </div>
              ) : (
                <div className="grid max-h-full w-full grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                  {submittedGuesses.map(([cid, guess]) => {
                    const name =
                      state.contestants.find((c) => c.id === cid)?.name ?? 'Player';
                    const isGood = Boolean(data.goodVotes?.[cid]);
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
                            &ldquo;{guess}&rdquo;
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
    <div className="relative flex w-full flex-col items-center justify-center gap-3 px-4 py-2 text-white">
      {fullScreenRevealOverlay}
      {/* Top Bar */}
      <div className="flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            <MessageSquareQuote className="h-3.5 w-3.5 text-[#F5C542]" />
            Who Said It?
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3 py-1 text-xs font-semibold text-slate-200">
            {currentQuote.theme === 'christmas' ? '🎄 Holiday Classic' : '🎬 Pop Culture'}
          </span>
          <span
            className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${
              currentQuote.difficulty === 'easy'
                ? 'border-emerald-400/40 bg-[#1B7A4E]/30 text-emerald-300'
                : currentQuote.difficulty === 'medium'
                ? 'border-[#F5C542]/40 bg-[#F5C542]/20 text-[#FFE28A]'
                : 'border-rose-400/40 bg-[#C81D25]/30 text-rose-300'
            }`}
          >
            {currentQuote.difficulty}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {isTimed && (
            <div
              className={`flex items-center gap-1.5 rounded-2xl border px-3.5 py-1 transition-all ${
                isUrgent || isTimeUp
                  ? 'animate-pulse border-[#E62E38] bg-[#C81D25]/35 shadow-[0_0_20px_rgba(200,29,37,0.6)]'
                  : 'border-[#F5C542]/45 bg-[#141C3A]/90'
              }`}
            >
              <Clock
                className={`h-4 w-4 ${
                  isUrgent || isTimeUp ? 'text-rose-300' : 'text-[#F5C542]'
                }`}
              />
              <span
                className={`font-mono-score text-lg font-black ${
                  isUrgent || isTimeUp ? 'text-rose-200' : 'text-[#FFE28A]'
                }`}
              >
                {isTimeUp ? 'TIME!' : `${secondsLeft}s`}
              </span>
            </div>
          )}
          <span className="text-xs font-bold tracking-widest text-slate-300 uppercase">
            Name the Character &amp; Movie!
          </span>
        </div>
      </div>

      {/* Main Split Stage (Left: Get Ready OR Quote & Reveal, Right: Contestants) */}
      <div className="grid w-full max-w-[1320px] grid-cols-12 gap-4">
        <div className="col-span-7 flex flex-col gap-3">
          {!data.quoteRevealed ? (
            <div className="glass-panel gold-border-glow flex min-h-[300px] flex-col items-center justify-center rounded-3xl border-2 px-8 py-10 text-center shadow-[0_0_45px_rgba(245,197,66,0.22)]">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-lg">
                <Clock className="h-7 w-7" />
              </div>
              <h2 className="font-display text-gold-gradient text-4xl font-black tracking-wide">
                Players, Get Ready!
              </h2>
              <p className="mt-2.5 max-w-md text-base font-semibold text-slate-300">
                The quote will appear here and on your phones as soon as the Host starts the round.
              </p>
            </div>
          ) : (
            <>
          {/* Spotlight Quote Card */}
          <div className="glass-panel gold-border-glow relative flex flex-1 flex-col items-center justify-center rounded-3xl px-7 py-6 text-center">
            <div className="pointer-events-none absolute inset-0 rounded-3xl bg-[radial-gradient(circle_at_50%_0%,rgba(245,197,66,0.18),transparent_65%)]" />

            <span className="font-display pointer-events-none absolute top-2 left-5 text-6xl leading-none text-[#F5C542]/25 select-none">
              &ldquo;
            </span>
            <span className="font-display pointer-events-none absolute right-5 bottom-0 text-6xl leading-none text-[#F5C542]/25 select-none">
              &rdquo;
            </span>

            <blockquote className="font-display relative z-10 text-2xl leading-snug font-bold italic text-white md:text-3xl">
              &ldquo;{currentQuote.quote}&rdquo;
            </blockquote>

            {/* Optional Hint Badge */}
            {data.hintShown && !data.revealed && (
              <div className="animate-strike-pop relative z-10 mt-4 inline-flex items-center gap-2 rounded-2xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-2 text-sm font-semibold text-[#FFF4CC] shadow-[0_0_20px_rgba(245,197,66,0.2)]">
                <Lightbulb className="h-4 w-4 shrink-0 text-[#F5C542]" />
                <span>Hint: {currentQuote.hint}</span>
              </div>
            )}
          </div>

          {/* Players' Revealed Guesses (for Room Voting) */}
          {(data.answersRevealed || data.revealed) && (
            <div className="rounded-2xl border-2 border-[#F5C542]/60 bg-[#0B1026]/90 px-5 py-3.5 shadow-[0_0_24px_rgba(245,197,66,0.2)]">
              <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-black tracking-wider text-[#FFE28A] uppercase">
                <span>Players&apos; Answers</span>
                {!data.roundScored && (
                  <span className="text-emerald-300">
                    👍 Vote Good / Bad, then tap 👍 &amp; Lock In on your phone!
                  </span>
                )}
              </div>
              {Object.entries(data.guesses || {}).filter(([, g]) => g.trim().length > 0).length === 0 ? (
                <div className="text-xs italic text-slate-400">No player answers submitted yet.</div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {Object.entries(data.guesses || {})
                    .filter(([, g]) => g.trim().length > 0)
                    .map(([cid, g]) => {
                      const name =
                        state.contestants.find((c) => c.id === cid)?.name ?? 'Player';
                      const isGood = Boolean(data.goodVotes?.[cid]);
                      return (
                        <span
                          key={cid}
                          className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-1.5 text-sm font-bold ${
                            isGood
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                              : 'border-white/20 bg-white/10 text-white'
                          }`}
                        >
                          <span className="text-[#FFE28A]">{name}:</span>
                          <span>&ldquo;{g}&rdquo;</span>
                          {isGood && (
                            <span className="font-mono-score text-emerald-300">👍 +1</span>
                          )}
                        </span>
                      );
                    })}
                </div>
              )}
            </div>
          )}

          {/* Dramatic Gold REVEAL Card */}
          {data.revealed ? (
            <div className="animate-strike-pop flex flex-wrap items-center justify-between gap-3 rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E]/35 via-[#141C3A]/95 to-[#1B7A4E]/40 px-5 py-3.5 shadow-[0_0_45px_rgba(245,197,66,0.4)]">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#F5C542] text-[#0B1026] shadow-[0_0_20px_rgba(245,197,66,0.65)]">
                  <User className="h-5 w-5" />
                </div>
                <div className="text-left">
                  <div className="text-[11px] font-black tracking-[0.2em] text-[#F5C542] uppercase">
                    Spoken By
                  </div>
                  <div className="font-display text-xl font-extrabold text-white md:text-2xl">
                    {currentQuote.character}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 rounded-2xl border border-white/20 bg-white/10 px-3 py-1.5">
                  <Film className="h-4 w-4 text-[#FFE28A]" />
                  <span className="text-sm font-extrabold text-[#FFF8DC] md:text-base">
                    {currentQuote.source}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl border border-[#F5C542]/50 bg-[#F5C542]/20 px-3 py-1.5">
                  <Calendar className="h-4 w-4 text-[#FFE28A]" />
                  <span className="font-mono-score text-sm font-black text-[#FFE28A] md:text-base">
                    {currentQuote.year}
                  </span>
                </div>
              </div>
            </div>
          ) : !data.answersRevealed ? (
            <div className="flex items-center justify-center gap-2 rounded-full border border-white/10 bg-[#141C3A]/70 px-5 py-2 text-sm font-semibold text-slate-300">
              <Sparkles className="h-4 w-4 text-[#F5C542]" />
              Type who said this quote on your phone!
            </div>
          ) : null}
            </>
          )}
        </div>

        <TVContestantsPanel state={state} gameId="who-said-it" />
      </div>
    </div>
  );
};

export default WhoSaidItTV;
