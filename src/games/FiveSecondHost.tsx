import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Shuffle,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import { FIVE_SECOND_PROMPTS } from '../data/partyExtras';
import { getSelectedPackItemIds } from '../data/gamePacks';
import {
  readUniversalMatch,
  type UniversalMatchData,
} from '../components/UniversalMatchHostBar';
import {
  DEFAULT_FIVE_SECOND_DATA,
  type FiveSecondData,
  type GameViewProps,
} from './FiveSecondTV';

export const FiveSecondHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
}) => {
  const data: FiveSecondData = {
    ...DEFAULT_FIVE_SECOND_DATA,
    ...(state.gameData?.fiveSecond || {}),
  };

  const patchData = (patch: Partial<FiveSecondData>) => {
    updateGameData({
      fiveSecond: {
        ...data,
        ...patch,
      },
    });
  };

  const systemGamesCount = Math.max(
    1,
    Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
  );
  const match = readUniversalMatch(state.gameData, 'five-second', systemGamesCount);

  const eligibleContestants = useMemo(() => {
    const active = state.contestants.filter((c) => c.active !== false);
    const base = active.length > 0 ? active : state.contestants;
    const partIds = Array.isArray(match.participatingIds) ? match.participatingIds : [];
    if (partIds.includes('__NONE__')) return [];
    if (partIds.length > 0) return base.filter((c) => partIds.includes(c.id));
    return base;
  }, [state.contestants, match.participatingIds]);

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  const selectedPackItemIds = getSelectedPackItemIds(state.gameData, 'five-second');

  const filteredPrompts = useMemo(() => {
    if (selectedPackItemIds) {
      const byId = new Map(FIVE_SECOND_PROMPTS.map((p) => [p.id, p]));
      return selectedPackItemIds
        .map((id) => byId.get(id))
        .filter((p): p is (typeof FIVE_SECOND_PROMPTS)[number] => Boolean(p));
    }
    return FIVE_SECOND_PROMPTS.filter((p) => {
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

  const currentPrompt = filteredPrompts[currentIndex];

  useEffect(() => {
    if (
      filteredPrompts.length > 0 &&
      !filteredPrompts.some((p) => p.id === data.currentId)
    ) {
      patchData({
        currentId: filteredPrompts[0].id,
        timerEndAt: null,
        status: 'idle',
        showSamples: false,
        answers: {},
        goodIds: {},
        goodVotesLocked: {},
        answersRevealed: false,
        roundScored: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPrompts]);

  const [now, setNow] = useState(() => Date.now());
  const lastWholeSecRef = useRef<number | null>(null);
  const buzzedFiredRef = useRef(false);

  useEffect(() => {
    if (!data.timerEndAt || data.status !== 'running') {
      lastWholeSecRef.current = null;
      buzzedFiredRef.current = false;
      return;
    }

    setNow(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const remainingMs = Math.max(0, data.timerEndAt! - t);
      const wholeSec = Math.ceil(remainingMs / 1000);

      if (wholeSec !== lastWholeSecRef.current) {
        lastWholeSecRef.current = wholeSec;
        if (wholeSec > 10) {
          playSfx('tick');
        } else if (wholeSec > 0) {
          playSfx('tick-fast');
        }
      }

      if (remainingMs === 0 && !buzzedFiredRef.current) {
        buzzedFiredRef.current = true;
        playSfx('timer-end');
        patchData({
          timerEndAt: null,
          status: 'buzzed',
        });
      }
    }, 60);

    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.timerEndAt, data.status, playSfx]);

  const secondsLeft = useMemo(() => {
    if (data.status === 'passed' || data.status === 'buzzed') return 0;
    if (data.timerEndAt) {
      return Math.max(0, (data.timerEndAt - now) / 1000);
    }
    return data.timerTotal;
  }, [data.status, data.timerEndAt, data.timerTotal, now]);

  const isTeamTurnActive =
    match.playerMode === 'teams' && Boolean(data.teamTurnMode);
  const isRotateActive =
    match.playerMode === 'teams' && data.rotateTeamPlayers !== false;
  const activeTeamTurn = data.activeTeamTurn === 'team2' ? 'team2' : 'team1';
  const activeTeamName =
    activeTeamTurn === 'team2' ? match.team2Name : match.team1Name;
  const activeTeamIds =
    activeTeamTurn === 'team2' ? match.team2Ids : match.team1Ids;
  const activeTeamIdx =
    activeTeamTurn === 'team2' ? data.team2TurnIndex ?? 0 : data.team1TurnIndex ?? 0;
  const activeTeamPlayerId =
    isRotateActive && activeTeamIds.length > 0
      ? activeTeamIds[activeTeamIdx % activeTeamIds.length]
      : null;
  const activeTeamPlayerName = activeTeamPlayerId
    ? contestantById.get(activeTeamPlayerId)?.name ?? null
    : null;

  const computeScoredUpdate = () => {
    const tiedSet = new Set(match.tiedIds || []);
    const isTiebreak = Boolean(match.tiebreakerActive && tiedSet.size > 0);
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
      pendingNightAward && !prevCompletedGames.includes('five-second')
        ? [...prevCompletedGames, 'five-second']
        : prevCompletedGames;

    return {
      nextContestants,
      nextMatch,
      nextCompletedGames,
      hasNightAward: Boolean(pendingNightAward),
    };
  };

  const loadPrompt = (id: string) => {
    const nextTeamTurn: 'team1' | 'team2' = isTeamTurnActive
      ? activeTeamTurn === 'team2'
        ? 'team1'
        : 'team2'
      : activeTeamTurn;
    const nextTeam1Idx =
      isRotateActive && (!isTeamTurnActive || activeTeamTurn === 'team1')
        ? (data.team1TurnIndex ?? 0) + 1
        : data.team1TurnIndex ?? 0;
    const nextTeam2Idx =
      isRotateActive && (!isTeamTurnActive || activeTeamTurn === 'team2')
        ? (data.team2TurnIndex ?? 0) + 1
        : data.team2TurnIndex ?? 0;
    const hasUnscoredProgress =
      !data.roundScored &&
      (Boolean(data.answersRevealed) ||
        Object.values(data.goodIds || {}).some(Boolean));

    if (hasUnscoredProgress) {
      const scored = computeScoredUpdate();
      updateState({
        contestants: scored.nextContestants,
        gameData: {
          ...(state.gameData || {}),
          ...(scored.hasNightAward ? { completedGames: scored.nextCompletedGames } : {}),
          fiveSecond: {
            ...data,
            currentId: id,
            activeTeamTurn: nextTeamTurn,
            team1TurnIndex: nextTeam1Idx,
            team2TurnIndex: nextTeam2Idx,
            timerTotal: data.timerTotal || 15,
            timerEndAt: null,
            status: 'idle',
            showSamples: false,
            answers: {},
            goodIds: {},
            goodVotesLocked: {},
            answersRevealed: false,
            roundScored: false,
          },
          universalMatch: {
            ...(state.gameData?.universalMatch || {}),
            'five-second': scored.nextMatch,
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
      timerTotal: data.timerTotal || 15,
      timerEndAt: null,
      status: 'idle',
      showSamples: false,
      answers: {},
      goodIds: {},
      goodVotesLocked: {},
      answersRevealed: false,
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

  const handleStartTimer = () => {
    const total = data.timerTotal || 15;
    lastWholeSecRef.current = total;
    buzzedFiredRef.current = false;
    playSfx(total > 10 ? 'tick' : 'tick-fast');
    patchData({
      timerTotal: total,
      timerEndAt: Date.now() + total * 1000,
      status: 'running',
    });
  };

  const handleResetTimer = () => {
    patchData({
      timerTotal: data.timerTotal || 15,
      timerEndAt: null,
      status: 'idle',
    });
  };

  const [customSeconds, setCustomSeconds] = useState<string>(() =>
    String(data.timerTotal || 15)
  );

  useEffect(() => {
    setCustomSeconds(String(data.timerTotal || 15));
  }, [data.timerTotal]);

  const handleSelectDuration = (seconds: number) => {
    const clamped = Math.max(1, Math.min(300, Math.round(seconds)));
    setCustomSeconds(String(clamped));
    patchData({
      timerTotal: clamped,
      timerEndAt: null,
      status: 'idle',
    });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customSeconds);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    handleSelectDuration(parsed);
  };

  const toggleGood = (contestantId: string) => {
    if (data.roundScored) return;
    const next = { ...(data.goodIds || {}) };
    if (next[contestantId]) delete next[contestantId];
    else next[contestantId] = true;
    patchData({ goodIds: next });
    playSfx('pop');
  };

  const handleAwardGoodPoints = () => {
    if (data.roundScored) return;
    const scored = computeScoredUpdate();
    updateState({
      contestants: scored.nextContestants,
      gameData: {
        ...(state.gameData || {}),
        ...(scored.hasNightAward ? { completedGames: scored.nextCompletedGames } : {}),
        fiveSecond: {
          ...data,
          timerEndAt: null,
          status: 'passed',
          answersRevealed: true,
          roundScored: true,
        },
        universalMatch: {
          ...(state.gameData?.universalMatch || {}),
          'five-second': scored.nextMatch,
        },
      },
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const submittedEntries = useMemo(
    () =>
      Object.entries(data.answers || {}).filter(
        ([, ans]) => typeof ans === 'string' && ans.trim().length > 0
      ),
    [data.answers]
  );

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
            <span>🔥 Active Team Turn:</span>
            <span className="rounded-lg bg-[#0B1026]/80 px-2.5 py-1 text-[#FFE28A]">
              {activeTeamName}
              {activeTeamPlayerName ? ` · ${activeTeamPlayerName}` : ''}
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
                Next Player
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

      {/* Prompt Navigator & Sample Reference */}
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
            {data.status === 'idle' ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FFE28A]">
                🔒 Hidden on TV until timer starts
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                📺 Live on TV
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
            {state.mirrorMode && data.status === 'idle' ? (
              <div className="rounded-xl border border-amber-400/30 bg-[#070A1A]/75 p-4 text-center text-sm font-semibold text-slate-300">
                🔒 Question hidden in Mirror Mode until you click{' '}
                <span className="font-black text-[#FFE28A]">START {data.timerTotal}s TIMER</span>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#070A1A]/75 p-4 text-xl font-bold text-white">
                {currentPrompt.prompt}!
              </div>
            )}

            {/* Sample Answers Reference */}
            {!state.mirrorMode || data.showSamples ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F5C542]/25 bg-[#F5C542]/10 px-4 py-2.5 text-xs text-[#FFF4CC]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#F5C542]">Sample Answers:</span>
                  {currentPrompt.sampleAnswers.map((ans, idx) => (
                    <span
                      key={idx}
                      className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white"
                    >
                      {ans}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => patchData({ showSamples: !data.showSamples })}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#FFE28A] hover:bg-white/20"
                >
                  {data.showSamples ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  {data.showSamples ? 'Hide on TV' : 'Show on TV'}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs text-slate-400">
                <span>Sample answers hidden in Mirror Mode</span>
                <button
                  onClick={() => patchData({ showSamples: true })}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#FFE28A] hover:bg-white/20"
                >
                  <Eye className="h-3 w-3" /> Show Samples
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No prompts match the current filters.
          </div>
        )}
      </div>

      {/* Timer & Reveal Controls */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070A1A]/60 px-3.5 py-2">
          <span className="text-xs font-bold tracking-widest text-slate-300 uppercase">
            Clock Duration
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {([5, 10, 15, 30] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleSelectDuration(sec)}
                className={`rounded-lg px-3 py-1.5 text-xs font-black tracking-wider uppercase transition ${
                  data.timerTotal === sec
                    ? 'bg-[#F5C542] text-[#0B1026] shadow-[0_0_16px_rgba(245,197,66,0.4)]'
                    : 'bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
              >
                {sec}s
              </button>
            ))}
            <form onSubmit={handleCustomSubmit} className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={300}
                value={customSeconds}
                onChange={(e) => setCustomSeconds(e.target.value)}
                aria-label="Custom timer seconds"
                placeholder="sec"
                className="font-mono-score w-16 rounded-lg border border-white/15 bg-[#0B1026] px-2 py-1 text-center text-xs font-bold text-white outline-none focus:border-[#F5C542]"
              />
              <button
                type="submit"
                className="rounded-lg border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-1.5 text-xs font-black text-[#FFE28A] transition hover:bg-[#F5C542]/25"
              >
                Set
              </button>
            </form>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={handleStartTimer}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] px-5 py-4 text-base font-black tracking-wide text-white shadow-[0_0_24px_rgba(27,122,78,0.4)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <Play className="h-5 w-5" />
            {data.status === 'running'
              ? `RESTART ${data.timerTotal}s TIMER (${secondsLeft.toFixed(1)}s)`
              : `START ${data.timerTotal}s TIMER`}
          </button>

          <button
            onClick={handleResetTimer}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" /> Reset Clock ({data.timerTotal}.0s)
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !data.answersRevealed;
            patchData({
              answersRevealed: next,
              timerEndAt: null,
              status: next ? 'buzzed' : data.status,
            });
            if (next) playSfx('reveal');
          }}
          className={`flex w-full items-center justify-center gap-2 rounded-xl px-6 py-4 text-base font-black tracking-wide transition ${
            data.answersRevealed
              ? 'border-2 border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
              : 'bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.38)] hover:brightness-110'
          }`}
        >
          {data.answersRevealed ? (
            <>
              <EyeOff className="h-5 w-5" /> HIDE ANSWERS ON TV
            </>
          ) : (
            <>
              <Eye className="h-5 w-5" /> REVEAL PLAYERS&apos; ANSWERS FULL-SCREEN
            </>
          )}
        </button>
      </div>

      {/* Phone Answers & Good Voting */}
      <div className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
              <Trophy className="h-4 w-4" /> Phone Answers &amp; Good Voting
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Vote together as a room — tap 👍 Good for every player whose 3 answers count (+1 pt each).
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
            Waiting for players to type answers from their phones...
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {submittedEntries.map(([cid, answer]) => {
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
                    <div className="truncate text-sm font-extrabold">{answer}</div>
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

export default FiveSecondHost;
