import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Shuffle,
  Users,
  XCircle,
  Zap,
} from 'lucide-react';
import { FIVE_SECOND_PROMPTS } from '../data/partyExtras';
import { getSelectedPackItemIds } from '../data/gamePacks';
import { readUniversalMatch } from '../components/UniversalMatchHostBar';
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
  awardPoints,
  awardNightPoints,
}) => {
  const data: FiveSecondData = {
    ...DEFAULT_FIVE_SECOND_DATA,
    ...(state.gameData?.fiveSecond || {}),
  };
  const playMode = data.playMode === 'hot-seat' ? 'hot-seat' : 'buzzer-race';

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

  const turnIdx =
    eligibleContestants.length > 0
      ? (data.turnIndex ?? 0) % eligibleContestants.length
      : 0;
  const activeTurnPlayer = eligibleContestants[turnIdx] ?? null;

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
        lockedOutIds: [],
        stealOpen: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPrompts]);

  // Helper to arm phones for everyone except lockedOutIds
  const armPhonesExcept = (lockedIds: string[], label: string) => {
    const allowed = eligibleContestants
      .filter((c) => !lockedIds.includes(c.id))
      .map((c) => c.id);
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: allowed.length > 0 ? allowed : ['__NO_BUZZERS__'],
      buzzerRestrictionLabel: label,
    });
  };

  // Auto-start 5s clock when a player buzzes in while armed (Buzzer Race or Hot-Seat Steal)
  useEffect(() => {
    if (data.status === 'armed' && state.activeBuzzer) {
      const total = data.timerTotal || 5;
      lastWholeSecRef.current = total;
      buzzedFiredRef.current = false;
      playSfx(total > 10 ? 'tick' : 'tick-fast');
      patchData({
        timerTotal: total,
        timerEndAt: Date.now() + total * 1000,
        status: 'running',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.status, state.activeBuzzer]);

  // Countdown tick SFX & buzzer at 0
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
        handleFailOrSteal();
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
  const activeTeamTurn = data.activeTeamTurn === 'team2' ? 'team2' : 'team1';
  const activeTeamName =
    activeTeamTurn === 'team2' ? match.team2Name : match.team1Name;

  const loadPrompt = (id: string) => {
    const nextTeamTurn: 'team1' | 'team2' = isTeamTurnActive
      ? activeTeamTurn === 'team2'
        ? 'team1'
        : 'team2'
      : activeTeamTurn;
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
    });
    patchData({
      currentId: id,
      activeTeamTurn: nextTeamTurn,
      timerTotal: data.timerTotal || 5,
      timerEndAt: null,
      status: 'idle',
      showSamples: false,
      lockedOutIds: [],
      stealOpen: false,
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

  const handleArmBuzzerRace = () => {
    armPhonesExcept([], 'Buzz in fast to answer 3 things in 5s!');
    patchData({
      timerEndAt: null,
      status: 'armed',
      lockedOutIds: [],
      stealOpen: false,
    });
    playSfx('reveal');
  };

  const handleStartTimer = () => {
    const total = data.timerTotal || 5;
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
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
    });
    patchData({
      timerTotal: data.timerTotal || 5,
      timerEndAt: null,
      status: 'idle',
      lockedOutIds: [],
      stealOpen: false,
    });
  };

  const [customSeconds, setCustomSeconds] = useState<string>(() =>
    String(data.timerTotal || 5)
  );

  useEffect(() => {
    setCustomSeconds(String(data.timerTotal || 5));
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

  const handlePassed = () => {
    const teamFallbackId = isTeamTurnActive
      ? activeTeamTurn === 'team2'
        ? match.team2Ids[0]
        : match.team1Ids[0]
      : undefined;
    const winnerId =
      state.activeBuzzer?.contestantId ??
      teamFallbackId ??
      (playMode === 'hot-seat' ? activeTurnPlayer?.id : undefined);

    if (winnerId) {
      awardPoints(winnerId, 1);

      // Also record +1 win in UniversalMatchHostBar
      let winnerKey = winnerId;
      if (match.playerMode === 'teams') {
        if (match.team1Ids.includes(winnerId)) winnerKey = 'team1';
        else if (match.team2Ids.includes(winnerId)) winnerKey = 'team2';
      }
      const nextWins = {
        ...match.wins,
        [winnerKey]: (match.wins[winnerKey] ?? 0) + 1,
      };
      const nextRounds = match.roundsCompleted + 1;
      let championName = match.championName;
      let nightPointsAwarded = match.nightPointsAwarded;
      let completedPacks = Array.isArray(match.completedPackIds) ? match.completedPackIds : [];

      if (nextRounds >= match.packSize && !match.nightPointsAwarded) {
        let recipientIds: string[] = [];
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
            championName = `${match.team1Name} & ${match.team2Name} (Tie!)`;
            recipientIds = [...match.team1Ids, ...match.team2Ids];
          }
        } else {
          const maxW = Math.max(0, ...eligibleContestants.map((c) => nextWins[c.id] ?? 0));
          const winners =
            maxW > 0 ? eligibleContestants.filter((c) => (nextWins[c.id] ?? 0) === maxW) : [];
          if (winners.length > 0) {
            championName = winners.map((w) => w.name).join(' & ');
            recipientIds = winners.map((w) => w.id);
          } else {
            championName = 'Pack Complete';
          }
        }
        const pts = Math.max(0, match.nightRewardPoints);
        if (!state.funOnly && pts > 0 && recipientIds.length > 0) {
          awardNightPoints?.(recipientIds, pts);
        }
        nightPointsAwarded = true;
        const selectedPacks = Array.isArray(match.selectedPackIds) ? match.selectedPackIds : [];
        if (selectedPacks.length > 0) {
          completedPacks = Array.from(new Set([...completedPacks, ...selectedPacks]));
        }
      }

      updateState({
        activeBuzzer: null,
        buzzerLocked: false,
        buzzerQueue: [],
        allowedBuzzerIds: [],
        buzzerRestrictionLabel: '',
        gameData: {
          ...(state.gameData || {}),
          fiveSecond: {
            ...data,
            timerEndAt: null,
            status: 'passed',
            stealOpen: false,
            turnIndex: playMode === 'hot-seat' ? (data.turnIndex ?? 0) + 1 : data.turnIndex,
          },
          universalMatch: {
            ...(state.gameData?.universalMatch || {}),
            'five-second': {
              ...match,
              wins: nextWins,
              roundsCompleted: nextRounds,
              championName,
              nightPointsAwarded,
              completedPackIds: completedPacks,
            },
          },
        },
      });
    } else {
      patchData({
        timerEndAt: null,
        status: 'passed',
        stealOpen: false,
      });
    }

    playSfx('fanfare');
    triggerConfetti();
  };

  const handleFailOrSteal = () => {
    const failedId =
      state.activeBuzzer?.contestantId ??
      (playMode === 'hot-seat' && !data.stealOpen ? activeTurnPlayer?.id : undefined);
    const nextLocked = failedId
      ? Array.from(new Set([...(data.lockedOutIds || []), failedId]))
      : data.lockedOutIds || [];
    const remaining = eligibleContestants.filter((c) => !nextLocked.includes(c.id));

    if (remaining.length > 0) {
      armPhonesExcept(nextLocked, 'STEAL! Buzz in to name 3 things in 5s!');
      patchData({
        timerEndAt: null,
        status: 'armed',
        lockedOutIds: nextLocked,
        stealOpen: true,
      });
    } else {
      updateState({
        activeBuzzer: null,
        buzzerLocked: false,
        buzzerQueue: [],
        allowedBuzzerIds: [],
        buzzerRestrictionLabel: '',
      });
      patchData({
        timerEndAt: null,
        status: 'buzzed',
        lockedOutIds: nextLocked,
        stealOpen: false,
        turnIndex: playMode === 'hot-seat' ? (data.turnIndex ?? 0) + 1 : data.turnIndex,
      });
    }
  };

  const handleBuzzedOut = () => {
    playSfx('wrong');
    handleFailOrSteal();
  };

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
            </span>
          </div>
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
            {state.mirrorMode && (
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
            {state.mirrorMode && data.status === 'idle' ? (
              <div className="rounded-xl border border-amber-400/30 bg-[#070A1A]/75 p-4 text-center text-sm font-semibold text-slate-300">
                🔒 Question hidden in Mirror Mode until you click <span className="font-black text-[#FFE28A]">START {data.timerTotal}s TIMER</span>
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

      {/* Main Game Controls */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        {/* Active Mode & Hot-Seat Turn Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070A1A]/75 px-3.5 py-2.5">
          {playMode === 'buzzer-race' ? (
            <div className="flex items-center gap-2 text-xs font-extrabold text-[#FFE28A]">
              <Zap className="h-4 w-4 text-[#F5C542]" />
              <span>
                Phone Buzzer Race:{' '}
                <span className="font-semibold text-slate-300">
                  {data.status === 'armed'
                    ? 'Phones armed — waiting for first buzz!'
                    : state.activeBuzzer
                    ? `${state.activeBuzzer.contestantName} buzzed in!`
                    : 'Click Show Prompt & Arm Phones to start.'}
                </span>
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FFE28A]">
                <Users className="h-4 w-4 text-[#F5C542]" />
                {data.stealOpen ? '🚨 STEAL OPEN!' : 'Hot-Seat Turn:'}
              </span>
              {activeTurnPlayer && !data.stealOpen && (
                <span className="rounded-lg border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-0.5 text-xs font-black text-white">
                  {activeTurnPlayer.name}
                </span>
              )}
              {eligibleContestants.length > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      patchData({
                        turnIndex:
                          (turnIdx - 1 + eligibleContestants.length) %
                          eligibleContestants.length,
                      })
                    }
                    className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-xs font-bold text-slate-300 hover:bg-white/15"
                  >
                    Prev Player
                  </button>
                  <button
                    type="button"
                    onClick={() => patchData({ turnIndex: turnIdx + 1 })}
                    className="rounded-md border border-white/15 bg-white/5 px-2 py-0.5 text-xs font-bold text-slate-300 hover:bg-white/15"
                  >
                    Skip Player
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070A1A]/60 px-3.5 py-2">
          <span className="text-xs font-bold tracking-widest text-slate-300 uppercase">
            Clock Duration
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {([5, 10] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleSelectDuration(sec)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-black tracking-wider uppercase transition ${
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
          {playMode === 'buzzer-race' ? (
            <button
              onClick={handleArmBuzzerRace}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-5 py-4 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_24px_rgba(245,197,66,0.35)] transition hover:brightness-110 active:scale-[0.99]"
            >
              <Bell className="h-5 w-5" />
              {data.status === 'armed'
                ? 'RE-ARM PHONES & SHOW PROMPT'
                : 'SHOW PROMPT & ARM PHONES'}
            </button>
          ) : (
            <button
              onClick={handleStartTimer}
              className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-5 py-4 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_24px_rgba(245,197,66,0.35)] transition hover:brightness-110 active:scale-[0.99]"
            >
              <Play className="h-5 w-5" />
              {data.status === 'running'
                ? `RESTART ${data.timerTotal}s TIMER (${secondsLeft.toFixed(1)}s)`
                : `START ${data.timerTotal}s TIMER`}
            </button>
          )}

          <button
            onClick={handleResetTimer}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" /> Reset Clock ({data.timerTotal}.0s)
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={handlePassed}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#1B7A4E] px-5 py-4 text-base font-black tracking-wide text-white shadow-[0_0_24px_rgba(27,122,78,0.4)] transition hover:bg-[#25A168] active:scale-[0.99]"
          >
            <CheckCircle2 className="h-5 w-5 text-[#FFE28A]" />
            PASSED! (+1 Pt &amp; Confetti)
          </button>

          <button
            onClick={handleBuzzedOut}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#C81D25] px-5 py-4 text-base font-black tracking-wide text-white shadow-[0_0_24px_rgba(200,29,37,0.4)] transition hover:bg-[#E62E38] active:scale-[0.99]"
          >
            <XCircle className="h-5 w-5" />
            BUZZED OUT! (Open Steal)
          </button>
        </div>
      </div>
    </div>
  );
};

export default FiveSecondHost;
