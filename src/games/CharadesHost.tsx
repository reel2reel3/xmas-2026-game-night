import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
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
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import { CHARADES_PROMPTS } from '../data/partyExtras';
import { SUDDEN_DEATH_CHARADES } from '../data/suddenDeath';
import { getSelectedPackItemIds } from '../data/gamePacks';
import {
  DEFAULT_CHARADES_DATA,
  type CharadesData,
  type GameViewProps,
} from './CharadesTV';
import {
  readUniversalMatch,
  type UniversalMatchData,
} from '../components/UniversalMatchHostBar';

export const CharadesHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardNightPoints,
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

  const selectedPackItemIds = getSelectedPackItemIds(state.gameData, 'charades');

  const filteredPrompts = useMemo(() => {
    if (selectedPackItemIds) {
      const byId = new Map(CHARADES_PROMPTS.map((p) => [p.id, p]));
      return selectedPackItemIds
        .map((id) => byId.get(id))
        .filter((p): p is (typeof CHARADES_PROMPTS)[number] => Boolean(p));
    }
    return CHARADES_PROMPTS.filter((p) => {
      const themeOk = data.themeFilter === 'all' || p.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || p.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [selectedPackItemIds, data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredPrompts.findIndex((p) => p.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredPrompts, data.currentId]);

  const currentPrompt =
    CHARADES_PROMPTS.find((p) => p.id === data.currentId) ??
    SUDDEN_DEATH_CHARADES.find((p) => p.id === data.currentId) ??
    filteredPrompts[currentIndex];

  useEffect(() => {
    const isSd = SUDDEN_DEATH_CHARADES.some((p) => p.id === data.currentId);
    if (
      !isSd &&
      filteredPrompts.length > 0 &&
      !filteredPrompts.some((p) => p.id === data.currentId)
    ) {
      setActorPeek(false);
      patchData({
        currentId: filteredPrompts[0].id,
        wordRevealed: false,
        timerEndAt: null,
        timerPausedLeft: null,
        timerRemainingAtSync: null,
        timerSyncId: null,
        guesses: {},
        goodIds: {},
        goodVotesLocked: {},
        roundScored: false,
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
          playSfx('timer-end');
        }
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [data.timerEndAt, playSfx]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      const refNow = Math.max(now, Date.now());
      return Math.max(0, Math.ceil((data.timerEndAt - refNow) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const loadPrompt = (id: string) => {
    setActorPeek(false);
    const systemGamesCount = Math.max(
      1,
      Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
    );
    const currentMatch = readUniversalMatch(state.gameData, 'charades', systemGamesCount);
    const isTeamTurn =
      currentMatch.playerMode === 'teams' && Boolean(data.teamTurnMode);
    const isRotate =
      currentMatch.playerMode === 'teams' && data.rotateTeamPlayers !== false;
    const nextTeamTurn: 'team1' | 'team2' = isTeamTurn
      ? data.activeTeamTurn === 'team2'
        ? 'team1'
        : 'team2'
      : data.activeTeamTurn || 'team1';
    const nextTeam1Idx =
      isRotate && (!isTeamTurn || data.activeTeamTurn !== 'team2')
        ? (data.team1TurnIndex ?? 0) + 1
        : data.team1TurnIndex ?? 0;
    const nextTeam2Idx =
      isRotate && (!isTeamTurn || data.activeTeamTurn === 'team2')
        ? (data.team2TurnIndex ?? 0) + 1
        : data.team2TurnIndex ?? 0;

    const hasUnscoredProgress =
      !data.roundScored &&
      (data.wordRevealed || Object.values(data.goodIds || {}).some(Boolean));

    if (hasUnscoredProgress) {
      const scored = computeScoredUpdate();
      updateState({
        contestants: scored.nextContestants,
        gameData: {
          ...(state.gameData || {}),
          ...(scored.hasNightAward ? { completedGames: scored.nextCompletedGames } : {}),
          charades: {
            ...data,
            currentId: id,
            activeTeamTurn: nextTeamTurn,
            team1TurnIndex: nextTeam1Idx,
            team2TurnIndex: nextTeam2Idx,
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
          },
          universalMatch: {
            ...(state.gameData?.universalMatch || {}),
            charades: scored.nextMatch,
          },
        },
      });
      return;
    }

    patchData({
      currentId: id,
      activeTeamTurn: nextTeamTurn,
      team1TurnIndex: nextTeam1Idx,
      team2TurnIndex: nextTeam2Idx,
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
      const dur =
        data.timerPausedLeft !== null && data.timerPausedLeft > 0
          ? data.timerPausedLeft
          : 60;
      const nowMs = Date.now();
      setActorPeek(false);
      patchData({
        timerTotal: 60,
        timerEndAt: nowMs + dur * 1000,
        timerPausedLeft: null,
        timerRemainingAtSync: dur,
        timerSyncId: nowMs,
      });
    }
  };

  const handleResetTimer = () => {
    patchData({
      timerTotal: 60,
      timerEndAt: null,
      timerPausedLeft: null,
      timerRemainingAtSync: null,
      timerSyncId: null,
    });
  };

  const handleRevealWord = () => {
    patchData({
      wordRevealed: true,
      timerEndAt: null,
      timerPausedLeft: secondsLeft,
      timerRemainingAtSync: null,
      timerSyncId: null,
    });
    playSfx('fanfare');
    triggerConfetti();
  };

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

  const toggleGood = (contestantId: string) => {
    if (data.roundScored) return;
    const next = { ...(data.goodIds || {}) };
    if (next[contestantId]) delete next[contestantId];
    else next[contestantId] = true;
    patchData({ goodIds: next });
    playSfx('pop');
  };

  const computeScoredUpdate = () => {
    const systemGamesCount = Math.max(
      1,
      Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
    );
    const match = readUniversalMatch(state.gameData, 'charades', systemGamesCount);
    const tiedSet = new Set(match.tiedIds || []);
    const isTiebreak = Boolean(match.tiebreakerActive && tiedSet.size > 0);

    const activeContestants = state.contestants.filter((c) => c.active !== false);
    const baseContestants =
      activeContestants.length > 0 ? activeContestants : state.contestants;
    const partIds = Array.isArray(match.participatingIds) ? match.participatingIds : [];
    const eligibleContestants = partIds.includes('__NONE__')
      ? []
      : partIds.length > 0
      ? baseContestants.filter((c) => partIds.includes(c.id))
      : baseContestants;

    const nextWins: Record<string, number> = { ...(match.wins || {}) };
    const goodSet = new Set<string>();

    if (match.playerMode === 'teams') {
      const t1Allowed = !isTiebreak || tiedSet.has('team1');
      const t2Allowed = !isTiebreak || tiedSet.has('team2');
      let t1Good = 0;
      let t2Good = 0;
      for (const c of eligibleContestants) {
        if (data.goodIds?.[c.id]) {
          if (match.team1Ids.includes(c.id) && t1Allowed) {
            t1Good += 1;
            goodSet.add(c.id);
          } else if (match.team2Ids.includes(c.id) && t2Allowed) {
            t2Good += 1;
            goodSet.add(c.id);
          }
        }
      }
      if (t1Good > 0) nextWins.team1 = (nextWins.team1 ?? 0) + t1Good;
      if (t2Good > 0) nextWins.team2 = (nextWins.team2 ?? 0) + t2Good;
    } else {
      for (const c of eligibleContestants) {
        const allowed = !isTiebreak || tiedSet.has(c.id);
        if (allowed && data.goodIds?.[c.id]) {
          nextWins[c.id] = (nextWins[c.id] ?? 0) + 1;
          goodSet.add(c.id);
        }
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
        const pool = isTiebreak
          ? eligibleContestants.filter((c) => tiedSet.has(c.id))
          : eligibleContestants;
        const maxW = Math.max(0, ...pool.map((c) => nextWins[c.id] ?? 0));
        const winners = pool.filter((c) => (nextWins[c.id] ?? 0) === maxW);
        if (winners.length === 1 && maxW > 0) {
          championName = winners[0].name;
          recipientIds = [winners[0].id];
        } else {
          nextTied = (winners.length > 0 ? winners : eligibleContestants).map((w) => w.id);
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
        const completedPacks = Array.isArray(match.completedPackIds)
          ? match.completedPackIds
          : [];
        const selectedPacks = Array.isArray(match.selectedPackIds)
          ? match.selectedPackIds
          : [];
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

    const isFunOnly = Boolean(state.funOnly);
    const hasPack = Boolean(state.activePack && !state.activePack.completed);
    const nightAwardIdSet = new Set(pendingNightAward ? pendingNightAward.ids : []);
    const nightAwardPts = pendingNightAward ? pendingNightAward.pts : 0;

    const nextContestants =
      goodSet.size > 0 || nightAwardIdSet.size > 0
        ? state.contestants.map((c) => {
            const gotGood = goodSet.has(c.id);
            const gotNight = nightAwardIdSet.has(c.id) && nightAwardPts > 0;
            if (!gotGood && !gotNight) return c;
            return {
              ...c,
              score: gotGood ? c.score + 1 : c.score,
              packScore:
                gotGood && !isFunOnly && hasPack
                  ? (c.packScore ?? 0) + 1
                  : c.packScore ?? 0,
              nightTotal: gotNight ? (c.nightTotal ?? 0) + nightAwardPts : c.nightTotal,
            };
          })
        : state.contestants;

    const prevCompletedGames = Array.isArray(state.gameData?.completedGames)
      ? state.gameData.completedGames
      : [];
    const nextCompletedGames =
      pendingNightAward && !prevCompletedGames.includes('charades')
        ? [...prevCompletedGames, 'charades']
        : prevCompletedGames;

    return {
      nextContestants,
      nextMatch,
      nextCompletedGames,
      hasNightAward: Boolean(pendingNightAward),
    };
  };

  const handleAwardGoodPoints = () => {
    if (data.roundScored) return;
    const scored = computeScoredUpdate();

    updateState({
      contestants: scored.nextContestants,
      gameData: {
        ...(state.gameData || {}),
        ...(scored.hasNightAward ? { completedGames: scored.nextCompletedGames } : {}),
        charades: {
          ...data,
          wordRevealed: true,
          timerEndAt: null,
          timerPausedLeft: secondsLeft,
          timerRemainingAtSync: null,
          timerSyncId: null,
          roundScored: true,
        },
        universalMatch: {
          ...(state.gameData?.universalMatch || {}),
          charades: scored.nextMatch,
        },
      },
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const canSeeSecret = !state.mirrorMode || data.wordRevealed || actorPeek;

  const charadesMatch = state.gameData?.universalMatch?.charades;
  const isTeamTurnActive =
    charadesMatch?.playerMode === 'teams' && Boolean(data.teamTurnMode);
  const isRotateActive =
    charadesMatch?.playerMode === 'teams' && data.rotateTeamPlayers !== false;
  const activeTeamTurn = data.activeTeamTurn === 'team2' ? 'team2' : 'team1';
  const activeTeamName =
    activeTeamTurn === 'team2'
      ? charadesMatch?.team2Name || 'Team Two'
      : charadesMatch?.team1Name || 'Team One';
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

  return (
    <div className="flex flex-col gap-5 text-white">
      {isTeamTurnActive && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 ${
            activeTeamTurn === 'team2'
              ? 'border-emerald-400/50 bg-emerald-500/15'
              : 'border-rose-400/50 bg-rose-500/15'
          }`}
        >
          <div className="flex items-center gap-2 text-sm font-black text-white">
            <span>🎭 Acting &amp; Guessing Now:</span>
            <span className="rounded-lg bg-[#0B1026]/80 px-2.5 py-1 text-[#FFE28A]">
              {activeTeamName}
              {activeActorName ? ` · Actor: ${activeActorName}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {isRotateActive && activeTeamIds.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  patchData(
                    activeTeamTurn === 'team2'
                      ? { team2TurnIndex: (data.team2TurnIndex ?? 0) + 1 }
                      : { team1TurnIndex: (data.team1TurnIndex ?? 0) + 1 }
                  );
                  playSfx('pop');
                }}
                className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
              >
                Next Actor
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                patchData({
                  activeTeamTurn: activeTeamTurn === 'team1' ? 'team2' : 'team1',
                });
                playSfx('pop');
              }}
              className="rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              Switch Team
            </button>
          </div>
        </div>
      )}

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
              data.timerEndAt && secondsLeft > 0
                ? 'bg-amber-500 text-[#0B1026] hover:bg-amber-400'
                : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
            }`}
          >
            {data.timerEndAt && secondsLeft > 0 ? (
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
              <Eye className="h-5 w-5" /> REVEAL WORD &amp; JUDGE GUESSES
            </>
          )}
        </button>
      </div>

      {/* Phone Guesses & Good Voting */}
      <div className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
              <Trophy className="h-4 w-4" /> Phone Guesses &amp; Good Voting
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Vote together as a room — tap 👍 Good for every player whose guess counts (+1 pt each).
            </p>
          </div>
          <button
            type="button"
            onClick={handleAwardGoodPoints}
            disabled={data.roundScored}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white transition hover:bg-[#25A168] disabled:opacity-45"
          >
            <Check className="h-3.5 w-3.5" />
            {data.roundScored ? 'Round Points Awarded' : 'Award Good Points & Finish Round'}
          </button>
        </div>

        {submittedEntries.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#070A1A]/60 px-4 py-4 text-center text-xs text-slate-400">
            Waiting for players to submit guesses from their phones...
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {submittedEntries.map(([cid, guess]) => {
              const name = contestantById.get(cid)?.name ?? 'Player';
              const isGood = Boolean(data.goodIds?.[cid]);
              return (
                <div
                  key={cid}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 transition ${
                    isGood
                      ? 'border-emerald-400 bg-emerald-500/20 text-white'
                      : 'border-white/10 bg-[#070A1A]/75 text-slate-200'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-bold text-slate-400">{name}</div>
                    <div className="truncate text-sm font-extrabold">{guess}</div>
                  </div>
                  <button
                    type="button"
                    disabled={data.roundScored}
                    onClick={() => toggleGood(cid)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-black transition disabled:opacity-60 ${
                      isGood
                        ? 'bg-emerald-500 text-[#0B1026]'
                        : 'border border-white/15 bg-white/10 text-slate-200 hover:border-emerald-400/60 hover:text-emerald-200'
                    }`}
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {isGood ? 'Good (+1)' : 'Good'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default CharadesHost;
