import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Lightbulb,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { WHO_SAID_IT_QUOTES } from '../data/partyExtras';
import { getSelectedPackItemIds } from '../data/gamePacks';
import { SUDDEN_DEATH_WHO_SAID_IT } from '../data/suddenDeath';
import { HostPlayToggle } from '../components/HostPlayToggle';
import {
  readUniversalMatch,
  type UniversalMatchData,
} from '../components/UniversalMatchHostBar';
import { getNextTeamTurnPatch, type TeamTurnData } from '../lib/teamTurnHelper';
import {
  DEFAULT_WHO_SAID_IT_DATA,
  type GameViewProps,
  type WhoSaidItData,
} from './WhoSaidItTV';

export const WhoSaidItHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
  awardNightPoints,
}) => {
  const data: WhoSaidItData = {
    ...DEFAULT_WHO_SAID_IT_DATA,
    ...(state.gameData?.whoSaidIt || {}),
  };
  const [hostReveal, setHostReveal] = useState(false);

  // Timer tick & SFX
  const [now, setNow] = useState(() => Date.now());
  const lastTickSecRef = useRef<number | null>(null);
  const timerTotal = data.timerTotal ?? 60;
  const isTimed = data.timerMode === 'timed';

  useEffect(() => {
    if (!isTimed || !data.timerEndAt) {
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
        if (left > 10) playSfx('tick');
        else if (left > 0) playSfx('tick-fast');
        else if (left === 0) playSfx('timer-end');
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [isTimed, data.timerEndAt, playSfx]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      const refNow = Math.max(now, Date.now());
      return Math.max(0, Math.ceil((data.timerEndAt - refNow) / 1000));
    }
    if (data.timerPausedLeft !== null && data.timerPausedLeft !== undefined) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, timerTotal, now]);

  const [customSecInput, setCustomSecInput] = useState(String(timerTotal));
  useEffect(() => {
    setCustomSecInput(String(timerTotal));
  }, [timerTotal]);

  const handleSetNoTimer = () => {
    patchData({
      timerMode: 'none',
      timerEndAt: null,
      timerPausedLeft: null,
      timerRemainingAtSync: null,
      timerSyncId: null,
    });
  };

  const handleSetTimerDuration = (seconds: number) => {
    const safe = Math.max(5, Math.min(600, Math.floor(seconds)));
    const isActivelyRunning = Boolean(data.timerEndAt && data.timerEndAt > Date.now());
    const nowMs = Date.now();
    patchData({
      timerMode: 'timed',
      timerTotal: safe,
      timerEndAt: isActivelyRunning ? nowMs + safe * 1000 : null,
      timerPausedLeft: null,
      timerRemainingAtSync: isActivelyRunning ? safe : null,
      timerSyncId: isActivelyRunning ? nowMs : null,
    });
  };

  const handleAddTimerSeconds = (delta: number) => {
    const isActivelyRunning = Boolean(data.timerEndAt && data.timerEndAt > Date.now());
    if (isActivelyRunning && data.timerEndAt) {
      const nowMs = Date.now();
      const remaining = Math.max(0, data.timerEndAt - nowMs);
      const nextRemainingSec = (remaining + delta * 1000) / 1000;
      patchData({
        timerMode: 'timed',
        timerTotal: Math.max(timerTotal, Math.ceil(nextRemainingSec)),
        timerEndAt: nowMs + remaining + delta * 1000,
        timerRemainingAtSync: nextRemainingSec,
        timerSyncId: nowMs,
      });
    } else if (data.timerPausedLeft !== null && data.timerPausedLeft !== undefined && data.timerPausedLeft > 0) {
      const nextLeft = Math.max(1, Math.ceil(data.timerPausedLeft) + delta);
      patchData({
        timerMode: 'timed',
        timerTotal: Math.max(timerTotal, nextLeft),
        timerPausedLeft: nextLeft,
      });
    } else {
      handleSetTimerDuration((isTimed ? timerTotal : 0) + delta);
    }
    playSfx('pop');
  };

  const handleStartPauseTimer = () => {
    const isActivelyRunning = Boolean(data.timerEndAt && data.timerEndAt > Date.now());
    if (isActivelyRunning && data.timerEndAt) {
      const left = Math.max(0, (data.timerEndAt - Date.now()) / 1000);
      patchData({
        timerEndAt: null,
        timerPausedLeft: left,
        timerRemainingAtSync: null,
        timerSyncId: null,
      });
    } else {
      const baseTotal = Math.max(5, timerTotal);
      const dur =
        data.timerPausedLeft !== null && data.timerPausedLeft !== undefined && data.timerPausedLeft > 0
          ? data.timerPausedLeft
          : baseTotal;
      const nowMs = Date.now();
      patchData({
        timerMode: 'timed',
        timerTotal: baseTotal,
        timerEndAt: nowMs + dur * 1000,
        timerPausedLeft: null,
        timerRemainingAtSync: dur,
        timerSyncId: nowMs,
        quoteRevealed: true,
      });
    }
  };

  const handleResetTimer = () => {
    patchData({
      timerTotal: Math.max(5, timerTotal),
      timerEndAt: null,
      timerPausedLeft: null,
      timerRemainingAtSync: null,
      timerSyncId: null,
    });
  };

  const patchData = (patch: Partial<WhoSaidItData>) => {
    updateGameData({
      whoSaidIt: {
        ...data,
        ...patch,
      },
    });
  };

  const selectedPackItemIds = getSelectedPackItemIds(state.gameData, 'who-said-it');

  const filteredQuotes = useMemo(() => {
    if (selectedPackItemIds) {
      const byId = new Map(WHO_SAID_IT_QUOTES.map((q) => [q.id, q]));
      return selectedPackItemIds
        .map((id) => byId.get(id))
        .filter((q): q is (typeof WHO_SAID_IT_QUOTES)[number] => Boolean(q));
    }
    return WHO_SAID_IT_QUOTES.filter((q) => {
      const themeOk = data.themeFilter === 'all' || q.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || q.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [selectedPackItemIds, data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredQuotes.findIndex((q) => q.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredQuotes, data.currentId]);

  const currentQuote =
    SUDDEN_DEATH_WHO_SAID_IT.find((q) => q.id === data.currentId) ??
    filteredQuotes[currentIndex];

  useEffect(() => {
    const isSd = SUDDEN_DEATH_WHO_SAID_IT.some((q) => q.id === data.currentId);
    if (
      !isSd &&
      filteredQuotes.length > 0 &&
      !filteredQuotes.some((q) => q.id === data.currentId)
    ) {
      patchData({
        currentId: filteredQuotes[0].id,
        quoteRevealed: false,
        hintShown: false,
        revealed: false,
        guesses: {},
        answersRevealed: false,
        goodVotes: {},
        goodVotesLocked: {},
        roundScored: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredQuotes]);

  const loadQuote = (id: string) => {
    const match = state.gameData?.universalMatch?.['who-said-it'];
    patchData({
      currentId: id,
      ...getNextTeamTurnPatch(match, data as TeamTurnData),
      quoteRevealed: false,
      hintShown: false,
      revealed: false,
      guesses: {},
      answersRevealed: false,
      goodVotes: {},
      goodVotesLocked: {},
      roundScored: false,
      timerEndAt: null,
      timerPausedLeft: null,
      timerRemainingAtSync: null,
      timerSyncId: null,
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
    patchData({ revealed: true, answersRevealed: true });
    playSfx('fanfare');
    triggerConfetti();
  };

  const submittedEntries = Object.entries(data.guesses || {}).filter(
    ([, g]) => g.trim().length > 0
  );

  const toggleHostGoodVote = (cid: string) => {
    const next = { ...(data.goodVotes || {}) };
    next[cid] = !next[cid];
    patchData({ goodVotes: next });
  };

  const handleAwardAndNextRound = () => {
    if (data.roundScored) return;

    const systemGamesCount = Math.max(
      1,
      Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
    );
    const match = readUniversalMatch(state.gameData, 'who-said-it', systemGamesCount);
    const tiedSet = new Set(match.tiedIds || []);
    const isTiebreak = Boolean(match.tiebreakerActive && tiedSet.size > 0);

    const active = state.contestants.filter((c) => c.active !== false);
    const basePool = active.length > 0 ? active : state.contestants;
    const partIds = Array.isArray(match.participatingIds) ? match.participatingIds : [];
    const eligible = partIds.includes('__NONE__')
      ? []
      : partIds.length > 0
      ? basePool.filter((c) => partIds.includes(c.id))
      : basePool;

    const nextWins: Record<string, number> = { ...(match.wins || {}) };
    const goodVotes = data.goodVotes || {};

    for (const c of eligible) {
      if (!goodVotes[c.id]) continue;
      if (match.playerMode === 'teams') {
        if (match.team1Ids.includes(c.id) && (!isTiebreak || tiedSet.has('team1'))) {
          nextWins.team1 = (nextWins.team1 ?? 0) + 1;
          awardPoints(c.id, 1);
        } else if (match.team2Ids.includes(c.id) && (!isTiebreak || tiedSet.has('team2'))) {
          nextWins.team2 = (nextWins.team2 ?? 0) + 1;
          awardPoints(c.id, 1);
        }
      } else if (!isTiebreak || tiedSet.has(c.id)) {
        nextWins[c.id] = (nextWins[c.id] ?? 0) + 1;
        awardPoints(c.id, 1);
      }
    }

    const nextRounds = isTiebreak ? match.roundsCompleted : match.roundsCompleted + 1;
    let nextMatch: UniversalMatchData = {
      ...match,
      wins: nextWins,
      roundsCompleted: nextRounds,
      lockedOutIds: [],
    };

    let pendingNightAward: { ids: string[]; pts: number } | null = null;

    if ((nextRounds >= match.packSize || isTiebreak) && !match.nightPointsAwarded) {
      let championName = 'Draw';
      let recipientIds: string[] = [];
      let nextTied: string[] = [];

      if (match.playerMode === 'teams') {
        const t1 = nextWins.team1 ?? 0;
        const t2 = nextWins.team2 ?? 0;
        if (t1 > t2) {
          championName = match.team1Name;
          recipientIds = match.team1Ids;
        } else if (t2 > t1) {
          championName = match.team2Name;
          recipientIds = match.team2Ids;
        } else {
          nextTied = ['team1', 'team2'];
        }
      } else {
        const pool = isTiebreak ? eligible.filter((c) => tiedSet.has(c.id)) : eligible;
        const maxW = Math.max(0, ...pool.map((c) => nextWins[c.id] ?? 0));
        const winners = pool.filter((c) => (nextWins[c.id] ?? 0) === maxW);
        if (winners.length === 1 && maxW > 0) {
          championName = winners[0].name;
          recipientIds = [winners[0].id];
        } else {
          nextTied = (winners.length > 0 ? winners : eligible).map((w) => w.id);
        }
      }

      if (nextTied.length > 1) {
        nextMatch = {
          ...nextMatch,
          tiebreakerActive: true,
          tiedIds: nextTied,
          suddenDeathRound: (match.suddenDeathRound ?? 0) + 1,
        };
      } else {
        const pts = Math.max(0, match.nightRewardPoints);
        if (!state.funOnly && pts > 0 && recipientIds.length > 0) {
          pendingNightAward = { ids: recipientIds, pts };
        }
        const completedPacks = Array.isArray(match.completedPackIds) ? match.completedPackIds : [];
        const selectedPacks = Array.isArray(match.selectedPackIds) ? match.selectedPackIds : [];
        const nextCompletedPacks =
          selectedPacks.length > 0
            ? Array.from(new Set([...completedPacks, ...selectedPacks]))
            : completedPacks;
        nextMatch = {
          ...nextMatch,
          championName,
          nightPointsAwarded: true,
          tiebreakerActive: false,
          tiedIds: [],
          completedPackIds: nextCompletedPacks,
        };
      }
    }

    const isMatchDone = Boolean(nextMatch.nightPointsAwarded);
    const sdQuote = nextMatch.tiebreakerActive
      ? SUDDEN_DEATH_WHO_SAID_IT[
          Math.max(0, (nextMatch.suddenDeathRound ?? 1) - 1) %
            SUDDEN_DEATH_WHO_SAID_IT.length
        ]
      : null;
    const nextQuote =
      filteredQuotes.length > 0
        ? filteredQuotes[(currentIndex + 1) % filteredQuotes.length]
        : currentQuote;

    updateState({
      gameData: {
        ...(state.gameData || {}),
        whoSaidIt: isMatchDone
          ? {
              ...data,
              revealed: true,
              answersRevealed: true,
              roundScored: true,
            }
          : {
              ...data,
              currentId: sdQuote ? sdQuote.id : nextQuote?.id ?? data.currentId,
              quoteRevealed: false,
              hintShown: false,
              revealed: false,
              guesses: {},
              answersRevealed: false,
              goodVotes: {},
              goodVotesLocked: {},
              roundScored: false,
              timerEndAt: null,
              timerPausedLeft: null,
              timerRemainingAtSync: null,
              timerSyncId: null,
            },
        universalMatch: {
          ...(state.gameData?.universalMatch || {}),
          'who-said-it': nextMatch,
        },
      },
    });
    if (pendingNightAward) {
      awardNightPoints?.(pendingNightAward.ids, pendingNightAward.pts);
    }
    playSfx('fanfare');
    triggerConfetti();
  };

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Timer Controls: No Timer / 30s / 60s / Custom */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-[#F5C542] uppercase">
              <Clock className="h-3.5 w-3.5" /> Timer:
            </span>
            <button
              type="button"
              onClick={handleSetNoTimer}
              className={`rounded-lg px-2.5 py-1 text-xs font-black transition ${
                !isTimed
                  ? 'bg-[#F5C542] text-[#0B1026]'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20'
              }`}
            >
              No Timer
            </button>
            {[30, 60].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleSetTimerDuration(sec)}
                className={`rounded-lg px-2.5 py-1 text-xs font-black transition ${
                  isTimed && timerTotal === sec
                    ? 'bg-[#F5C542] text-[#0B1026]'
                    : 'bg-white/10 text-slate-200 hover:bg-white/20'
                }`}
              >
                {sec}s
              </button>
            ))}
            <div className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1026] px-2 py-0.5">
              <span className="text-[10px] font-bold text-slate-400">Custom</span>
              <input
                type="number"
                min={5}
                max={600}
                value={customSecInput}
                onChange={(e) => {
                  setCustomSecInput(e.target.value);
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val) && val >= 5 && val <= 600) {
                    handleSetTimerDuration(val);
                  }
                }}
                onBlur={() => {
                  const val = parseInt(customSecInput, 10);
                  if (Number.isNaN(val) || val < 5) {
                    setCustomSecInput(String(timerTotal));
                  }
                }}
                aria-label="Custom Who Said It timer seconds"
                className="font-mono-score w-12 bg-transparent text-center text-xs font-black text-[#FFE28A] focus:outline-none"
              />
              <span className="text-[10px] font-bold text-slate-400">s</span>
            </div>
          </div>

          {isTimed && (
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleAddTimerSeconds(30)}
                className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-black text-emerald-200 hover:bg-emerald-500/25"
              >
                +30s
              </button>
              <button
                type="button"
                onClick={() => handleAddTimerSeconds(60)}
                className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-black text-emerald-200 hover:bg-emerald-500/25"
              >
                +60s
              </button>
              <button
                type="button"
                onClick={handleStartPauseTimer}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-black transition ${
                  data.timerEndAt && secondsLeft > 0
                    ? 'bg-amber-500 text-[#0B1026] hover:bg-amber-400'
                    : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
                }`}
              >
                {data.timerEndAt && secondsLeft > 0 ? (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Pause ({secondsLeft}s)
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" /> Start ({secondsLeft}s)
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleResetTimer}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-200 hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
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

            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                Host Answer Key
              </span>
              <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
            </div>

            {state.mirrorMode && !data.revealed ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-white/5 px-4 py-3 text-center text-xs text-slate-400">
                Secret character &amp; movie answer masked while Mirror Mode is on.
              </div>
            ) : !hostReveal && !data.revealed ? (
              <div className="rounded-xl border border-dashed border-emerald-400/30 bg-black/30 px-4 py-3 text-center text-xs font-semibold text-slate-400">
                Answer hidden — Host Play is ON (switch to Host Reveal to peek)
              </div>
            ) : (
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
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No quotes match the current filters.
          </div>
        )}
      </div>

      {/* Phone Submissions & 👍 Voting */}
      <div className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
              <Trophy className="h-4 w-4" /> Phone Answers &amp; Voting
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Reveal answers on TV so everyone can vote Good/Bad, then players tap 👍 on their phones.
            </p>
          </div>
          <span className="font-mono-score rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
            {submittedEntries.length} Submitted
          </span>
        </div>

        {submittedEntries.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#070A1A]/60 px-4 py-3 text-center text-xs text-slate-400">
            Waiting for players to submit their guesses on their phones...
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {submittedEntries.map(([cid, guess]) => {
              const name = state.contestants.find((c) => c.id === cid)?.name ?? 'Player';
              const isGood = Boolean(data.goodVotes?.[cid]);
              const isLocked = Boolean(data.goodVotesLocked?.[cid]);
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => toggleHostGoodVote(cid)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    isGood
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                      : 'border-white/15 bg-[#070A1A]/75 text-slate-200 hover:border-white/30'
                  }`}
                >
                  <span className="text-[#FFE28A]">{name}:</span>
                  <span>{guess}</span>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-black ${
                      isGood
                        ? 'bg-emerald-500 text-[#0B1026]'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    {isGood ? '+1' : '0'}
                  </span>
                  {isLocked && (
                    <span className="text-[10px] font-black text-emerald-300">✓</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-3">
          <button
            onClick={handleToggleHint}
            disabled={data.revealed}
            className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/20 px-4 py-3 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/30 disabled:opacity-40"
          >
            <Lightbulb className="h-4 w-4" />
            {data.hintShown ? 'Hide Hint' : 'Show Hint on TV'}
          </button>

          <button
            type="button"
            onClick={() => {
              patchData({ answersRevealed: !data.answersRevealed });
              if (!data.answersRevealed) playSfx('reveal');
            }}
            disabled={submittedEntries.length === 0}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-3 text-xs font-black text-[#FFE28A] transition hover:bg-[#F5C542]/25 disabled:opacity-40"
          >
            <Eye className="h-4 w-4" />
            {data.answersRevealed ? 'Hide Answers on TV' : "Reveal Players' Answers"}
          </button>

          <button
            onClick={handleReveal}
            disabled={data.revealed}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-4 py-3 text-xs font-black tracking-wide text-[#0B1026] shadow transition hover:brightness-110 disabled:opacity-50"
          >
            {data.revealed ? (
              <>
                <Sparkles className="h-4 w-4" /> QUOTE ANSWER REVEALED
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" /> REVEAL QUOTE ANSWER
              </>
            )}
          </button>
        </div>

        {!data.quoteRevealed ? (
          <button
            type="button"
            onClick={() => {
              if (isTimed) {
                const baseTotal = Math.max(5, timerTotal);
                const nowMs = Date.now();
                patchData({
                  quoteRevealed: true,
                  timerEndAt: nowMs + baseTotal * 1000,
                  timerPausedLeft: null,
                  timerRemainingAtSync: baseTotal,
                  timerSyncId: nowMs,
                });
              } else {
                patchData({ quoteRevealed: true });
              }
              playSfx('reveal');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] px-6 py-4 text-base font-black tracking-wide text-white shadow-lg transition hover:brightness-110"
          >
            <Play className="h-5 w-5" />
            {isTimed
              ? `START ${timerTotal}s TIMER & REVEAL QUOTE`
              : 'REVEAL QUOTE TO TV & PHONES'}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleAwardAndNextRound}
            disabled={data.roundScored}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] px-6 py-3.5 text-sm font-black tracking-wide text-white shadow-lg transition hover:brightness-110 disabled:opacity-45"
          >
            <Check className="h-4 w-4" />
            {data.roundScored
              ? 'Round Points Awarded'
              : 'Go to Next Round & Award Points'}
          </button>
        )}
      </div>
    </div>
  );
};

export default WhoSaidItHost;
