import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Dices,
  Eye,
  EyeOff,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import { SCATTERGORIES_LISTS } from '../data/partyExtras';
import { getSelectedPackItemIds } from '../data/gamePacks';
import { SUDDEN_DEATH_SCATTERGORIES } from '../data/suddenDeath';
import {
  DEFAULT_SCATTERGORIES_DATA,
  judgeScattergoriesAnswers,
  SCATTERGORIES_LETTERS,
  type GameViewProps,
  type ScattergoriesData,
} from './ScattergoriesTV';
import {
  readUniversalMatch,
  type UniversalMatchData,
} from '../components/UniversalMatchHostBar';

export const ScattergoriesHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
  awardNightPoints,
}) => {
  const data: ScattergoriesData = {
    ...DEFAULT_SCATTERGORIES_DATA,
    ...(state.gameData?.scattergories || {}),
  };

  const patchData = (patch: Partial<ScattergoriesData>) => {
    updateGameData({
      scattergories: {
        ...data,
        ...patch,
      },
    });
  };

  const selectedPackItemIds = getSelectedPackItemIds(state.gameData, 'scattergories');
  const visibleLists = useMemo(() => {
    if (selectedPackItemIds) {
      const byId = new Map(SCATTERGORIES_LISTS.map((l) => [l.id, l]));
      const picked = selectedPackItemIds
        .map((id) => byId.get(id))
        .filter((l): l is (typeof SCATTERGORIES_LISTS)[number] => Boolean(l));
      if (picked.length > 0) return picked;
    }
    return SCATTERGORIES_LISTS;
  }, [selectedPackItemIds]);

  const currentList = useMemo(() => {
    return (
      SCATTERGORIES_LISTS.find((l) => l.id === data.listId) ??
      SUDDEN_DEATH_SCATTERGORIES.find((l) => l.id === data.listId) ??
      visibleLists[0] ??
      SCATTERGORIES_LISTS[0]
    );
  }, [data.listId, visibleLists]);

  // Countdown tick & buzzer SFX
  const [now, setNow] = useState(() => Date.now());
  const lastTickSecRef = useRef<number | null>(null);
  const spinTimeoutsRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      spinTimeoutsRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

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

  const handleSpinLetter = () => {
    if (data.spinning) return;

    spinTimeoutsRef.current.forEach((t) => window.clearTimeout(t));
    spinTimeoutsRef.current = [];

    const others = SCATTERGORIES_LETTERS.filter((l) => l !== data.letter);
    const chosen = others[Math.floor(Math.random() * others.length)] ?? 'S';
    const nextNonce = (data.spinNonce ?? 0) + 1;

    patchData({
      spinning: true,
      spinNonce: nextNonce,
      timerEndAt: null,
      timerPausedLeft: null,
      submissions: {},
      goodVotes: {},
      rejectedKeys: {},
      bonusKeys: {},
      revealAnswersOnTV: false,
      revealedCategoryIndices: [],
      focusedCategoryIndex: null,
      roundScored: false,
      boardRevealed: false,
    });

    // Play rhythmic wheel-tick SFX during spin
    const tickDelays = [0, 120, 250, 400, 580, 780];
    tickDelays.forEach((delay) => {
      const id = window.setTimeout(() => {
        playSfx('wheel-tick');
      }, delay);
      spinTimeoutsRef.current.push(id);
    });

    const settleId = window.setTimeout(() => {
      updateGameData({
        scattergories: {
          ...data,
          letter: chosen,
          spinning: false,
          spinNonce: nextNonce,
          timerEndAt: null,
          timerPausedLeft: null,
          submissions: {},
          rejectedKeys: {},
          bonusKeys: {},
          revealAnswersOnTV: false,
          revealedCategoryIndices: [],
          focusedCategoryIndex: null,
          roundScored: false,
          boardRevealed: false,
        },
      });
      playSfx('ding');
    }, 1050);
    spinTimeoutsRef.current.push(settleId);
  };

  const [customSecondsInput, setCustomSecondsInput] = useState(
    String(data.timerTotal || 60)
  );
  useEffect(() => {
    setCustomSecondsInput(String(data.timerTotal || 60));
  }, [data.timerTotal]);

  const handleSetTimerDuration = (seconds: number) => {
    const safe = Math.max(5, Math.min(600, Math.floor(seconds)));
    const isActivelyRunning = Boolean(data.timerEndAt && data.timerEndAt > Date.now());
    const nowMs = Date.now();
    patchData({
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
      const nextEnd = nowMs + remaining + delta * 1000;
      patchData({
        timerTotal: Math.max(data.timerTotal, Math.ceil(nextRemainingSec)),
        timerEndAt: nextEnd,
        timerRemainingAtSync: nextRemainingSec,
        timerSyncId: nowMs,
      });
    } else if (data.timerPausedLeft !== null && data.timerPausedLeft > 0) {
      const nextLeft = Math.max(1, Math.ceil(data.timerPausedLeft) + delta);
      patchData({
        timerTotal: Math.max(data.timerTotal, nextLeft),
        timerPausedLeft: nextLeft,
      });
    } else {
      handleSetTimerDuration((data.timerTotal || 60) + delta);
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
      const baseTotal = Math.max(5, data.timerTotal || 60);
      const dur =
        data.timerPausedLeft !== null && data.timerPausedLeft > 0
          ? data.timerPausedLeft
          : baseTotal;
      const nowMs = Date.now();
      patchData({
        timerTotal: baseTotal,
        timerEndAt: nowMs + dur * 1000,
        timerPausedLeft: null,
        timerRemainingAtSync: dur,
        timerSyncId: nowMs,
        boardRevealed: true,
      });
    }
  };

  const handleResetTimer = () => {
    patchData({
      timerTotal: Math.max(5, data.timerTotal || 60),
      timerEndAt: null,
      timerPausedLeft: null,
      boardRevealed: false,
    });
  };

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  const submittedIds = useMemo(
    () =>
      Object.keys(data.submissions || {}).filter((id) =>
        (data.submissions[id] || []).some((a) => a.trim().length > 0)
      ),
    [data.submissions]
  );

  const judged = useMemo(
    () => judgeScattergoriesAnswers(data, submittedIds),
    [data, submittedIds]
  );

  const toggleReject = (contestantId: string, catIdx: number) => {
    const key = `${contestantId}:${catIdx}`;
    const next = { ...(data.rejectedKeys || {}) };
    if (next[key]) delete next[key];
    else next[key] = true;
    patchData({ rejectedKeys: next });
  };

  const toggleBonus = (contestantId: string, catIdx: number) => {
    const key = `${contestantId}:${catIdx}`;
    const next = { ...(data.bonusKeys || {}) };
    if (next[key]) delete next[key];
    else next[key] = true;
    patchData({ bonusKeys: next });
  };

  const handleAwardRoundPoints = () => {
    if (data.roundScored || submittedIds.length === 0) return;
    for (const cid of submittedIds) {
      const pts = judged.totals[cid] ?? 0;
      if (pts > 0) {
        awardPoints(cid, pts);
      }
    }

    // Advance Universal Match round & auto-award Night Points (or trigger Sudden Death on tie)
    const systemGamesCount = Math.max(1, Number(state.defaultGamesCount ?? 1) || 1);
    const match = readUniversalMatch(state.gameData, 'scattergories', systemGamesCount);
    const nextWins = { ...match.wins };
    const tiedSet = new Set(match.tiedIds || []);
    const isTiebreak = Boolean(match.tiebreakerActive && tiedSet.size > 0);

    if (match.playerMode === 'teams') {
      const t1Score = match.team1Ids.reduce((s, id) => s + (judged.totals[id] ?? 0), 0);
      const t2Score = match.team2Ids.reduce((s, id) => s + (judged.totals[id] ?? 0), 0);
      if (!isTiebreak || tiedSet.has('team1')) {
        nextWins.team1 = (nextWins.team1 ?? 0) + t1Score;
      }
      if (!isTiebreak || tiedSet.has('team2')) {
        nextWins.team2 = (nextWins.team2 ?? 0) + t2Score;
      }
    } else {
      const scoringIds = isTiebreak
        ? submittedIds.filter((id) => tiedSet.has(id))
        : submittedIds;
      for (const cid of scoringIds) {
        const pts = judged.totals[cid] ?? 0;
        if (pts > 0) {
          nextWins[cid] = (nextWins[cid] ?? 0) + pts;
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
        const active = state.contestants.filter((c) => c.active !== false);
        const basePool = active.length > 0 ? active : state.contestants;
        const pool = isTiebreak ? basePool.filter((c) => tiedSet.has(c.id)) : basePool;
        const maxW = Math.max(0, ...pool.map((c) => nextWins[c.id] ?? 0));
        const winners = pool.filter((c) => (nextWins[c.id] ?? 0) === maxW);
        if (winners.length === 1 && maxW > 0) {
          championName = winners[0].name;
          recipientIds = [winners[0].id];
        } else {
          nextTied = (winners.length > 0 ? winners : basePool).map((w) => w.id);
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
        const nightPts = Math.max(0, match.nightRewardPoints);
        if (!state.funOnly && nightPts > 0 && recipientIds.length > 0) {
          awardNightPoints?.(recipientIds, nightPts);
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

    const curIdx = visibleLists.findIndex((l) => l.id === data.listId);
    const nextList =
      visibleLists.length > 0
        ? visibleLists[(curIdx + 1) % visibleLists.length]
        : currentList;
    const otherLetters = SCATTERGORIES_LETTERS.filter((l) => l !== data.letter);
    const nextLetter =
      otherLetters[Math.floor(Math.random() * otherLetters.length)] ?? 'S';

    const isMatchDone = Boolean(nextMatch.nightPointsAwarded);
    const isEnteringSD = Boolean(nextMatch.tiebreakerActive);
    const sdList = isEnteringSD
      ? SUDDEN_DEATH_SCATTERGORIES[
          Math.max(0, (nextMatch.suddenDeathRound ?? 1) - 1) %
            SUDDEN_DEATH_SCATTERGORIES.length
        ]
      : null;

    const currentAll = state.gameData?.universalMatch || {};
    updateGameData({
      scattergories: isMatchDone
        ? {
            ...data,
            roundScored: true,
            revealAnswersOnTV: true,
          }
        : {
            ...data,
            listId: sdList ? sdList.id : nextList?.id ?? data.listId,
            letter: nextLetter,
            spinNonce: (data.spinNonce ?? 0) + 1,
            timerEndAt: null,
            timerPausedLeft: null,
            submissions: {},
            goodVotes: {},
            goodVotesLocked: {},
            rejectedKeys: {},
            bonusKeys: {},
            revealAnswersOnTV: false,
            revealedCategoryIndices: [],
            focusedCategoryIndex: null,
            roundScored: false,
            boardRevealed: false,
          },
      universalMatch: {
        ...currentAll,
        scattergories: nextMatch,
      },
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const handleClearSubmissions = () => {
    patchData({
      submissions: {},
      goodVotes: {},
      goodVotesLocked: {},
      rejectedKeys: {},
      bonusKeys: {},
      revealAnswersOnTV: false,
      revealedCategoryIndices: [],
      focusedCategoryIndex: null,
      roundScored: false,
    });
    playSfx('pop');
  };

  const revealedIndices = data.revealedCategoryIndices || [];
  const allCategoriesRevealed =
    data.revealAnswersOnTV || [0, 1, 2, 3, 4, 5].every((i) => revealedIndices.includes(i));
  const nextUnrevealedIdx = [0, 1, 2, 3, 4, 5].find(
    (i) => !data.revealAnswersOnTV && !revealedIndices.includes(i)
  );
  const activeFocusedIdx =
    typeof data.focusedCategoryIndex === 'number'
      ? data.focusedCategoryIndex
      : revealedIndices.length > 0
      ? revealedIndices[revealedIndices.length - 1]
      : null;

  const toggleRevealCategory = (catIdx: number) => {
    if (data.revealAnswersOnTV) {
      patchData({
        revealAnswersOnTV: false,
        revealedCategoryIndices: Array.from(new Set([...revealedIndices, catIdx])),
        focusedCategoryIndex: catIdx,
      });
      playSfx('reveal');
      return;
    }
    const isCurrentlyFocused = activeFocusedIdx === catIdx;
    if (isCurrentlyFocused) {
      const remaining = revealedIndices.filter((i) => i !== catIdx);
      patchData({
        revealedCategoryIndices: remaining,
        focusedCategoryIndex: remaining.length > 0 ? remaining[remaining.length - 1] : null,
      });
      return;
    }
    const nextRevealed = Array.from(new Set([...revealedIndices, catIdx]));
    patchData({
      revealedCategoryIndices: nextRevealed,
      focusedCategoryIndex: catIdx,
    });
    playSfx('reveal');
  };

  const handleRevealNextCategory = () => {
    if (nextUnrevealedIdx === undefined) return;
    const next = Array.from(new Set([...revealedIndices, nextUnrevealedIdx]));
    patchData({
      revealAnswersOnTV: false,
      revealedCategoryIndices: next,
      focusedCategoryIndex: nextUnrevealedIdx,
    });
    playSfx('reveal');
  };

  const handleToggleRevealAll = () => {
    if (allCategoriesRevealed) {
      patchData({
        revealAnswersOnTV: false,
        revealedCategoryIndices: [],
        focusedCategoryIndex: null,
      });
    } else {
      patchData({
        revealAnswersOnTV: true,
        revealedCategoryIndices: [0, 1, 2, 3, 4, 5],
        focusedCategoryIndex: null,
      });
      playSfx('reveal');
    }
  };

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Letter Spinner & Timer Controls */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] font-display text-4xl font-black text-[#0B1026] shadow-[0_0_24px_rgba(245,197,66,0.4)]">
              {data.spinning ? '?' : data.letter}
            </div>
            <div>
              <div className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                Current Letter
              </div>
              <div className="text-lg font-extrabold text-white">
                {currentList?.title}
              </div>
            </div>
          </div>

          <button
            onClick={handleSpinLetter}
            disabled={data.spinning}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-4 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.4)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            <Dices className="h-5 w-5" />
            {data.spinning ? 'SPINNING...' : 'SPIN RANDOM LETTER'}
          </button>
        </div>

        {/* Timer Duration Presets + Quick Add +30s / +60s + Custom */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070A1A]/70 px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-black tracking-wider text-slate-400 uppercase">
              Timer:
            </span>
            {[30, 60].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleSetTimerDuration(sec)}
                className={`rounded-lg px-2.5 py-1 text-xs font-black transition ${
                  data.timerTotal === sec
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
                value={customSecondsInput}
                onChange={(e) => {
                  setCustomSecondsInput(e.target.value);
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val) && val >= 5 && val <= 600) {
                    handleSetTimerDuration(val);
                  }
                }}
                onBlur={() => {
                  const val = parseInt(customSecondsInput, 10);
                  if (Number.isNaN(val) || val < 5) {
                    setCustomSecondsInput(String(data.timerTotal || 60));
                  }
                }}
                aria-label="Custom Scattergories timer seconds"
                className="font-mono-score w-12 bg-transparent text-center text-xs font-black text-[#FFE28A] focus:outline-none"
              />
              <span className="text-[10px] font-bold text-slate-400">s</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
              Quick Add:
            </span>
            <button
              type="button"
              onClick={() => handleAddTimerSeconds(30)}
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-black text-emerald-200 transition hover:bg-emerald-500/25"
            >
              +30s
            </button>
            <button
              type="button"
              onClick={() => handleAddTimerSeconds(60)}
              className="rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-black text-emerald-200 transition hover:bg-emerald-500/25"
            >
              +60s
            </button>
          </div>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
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
                <Play className="h-4 w-4" />{' '}
                {data.boardRevealed && data.timerPausedLeft !== null && data.timerPausedLeft > 0
                  ? `Resume Timer (${secondsLeft}s)`
                  : `Start ${data.timerTotal}s Timer & Reveal Board`}
              </>
            )}
          </button>

          <button
            onClick={handleResetTimer}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-bold text-slate-200 transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" /> Reset Timer ({data.timerTotal}s)
          </button>
        </div>
      </div>

      {/* Phone Submissions & Judging */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
              <Trophy className="h-4 w-4" /> Phone Submissions &amp; Judging
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Matching answers auto-cancel (0 pts). Tap ✕ to reject or ★ for +1 alliteration bonus.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {nextUnrevealedIdx !== undefined && (
              <button
                type="button"
                onClick={handleRevealNextCategory}
                disabled={submittedIds.length === 0}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C542]/60 bg-[#F5C542]/15 px-2.5 py-1.5 text-xs font-black text-[#FFE28A] transition hover:bg-[#F5C542]/25 disabled:opacity-40"
              >
                <Eye className="h-3.5 w-3.5" /> Reveal Answer #{nextUnrevealedIdx + 1}
              </button>
            )}
            <button
              type="button"
              onClick={handleToggleRevealAll}
              disabled={submittedIds.length === 0}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition disabled:opacity-40 ${
                allCategoriesRevealed
                  ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
              }`}
            >
              {allCategoriesRevealed ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" /> Hide All
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" /> Reveal All
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleAwardRoundPoints}
              disabled={data.roundScored || submittedIds.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B7A4E] px-3 py-1.5 text-xs font-black text-white transition hover:bg-[#25A168] disabled:opacity-45"
            >
              <Check className="h-3.5 w-3.5" />
              {data.roundScored ? 'Round Points Awarded' : 'Go to Next Round & Award Points'}
            </button>
            <button
              type="button"
              onClick={handleClearSubmissions}
              disabled={submittedIds.length === 0}
              title="Clear phone submissions"
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/15 disabled:opacity-40"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {submittedIds.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#070A1A]/60 px-4 py-4 text-center text-xs text-slate-400">
            Waiting for players to submit answers from their phones...
          </div>
        ) : (
          <div className="space-y-3">
            {/* Player Score Summary Pills */}
            <div className="flex flex-wrap gap-2">
              {submittedIds.map((cid) => {
                const name = contestantById.get(cid)?.name ?? 'Player';
                const pts = judged.totals[cid] ?? 0;
                const isLocked = Boolean(data.goodVotesLocked?.[cid]);
                return (
                  <div
                    key={cid}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold text-white ${
                      isLocked
                        ? 'border-emerald-400 bg-emerald-500/20'
                        : 'border-emerald-400/35 bg-emerald-500/10'
                    }`}
                  >
                    <span>{name}</span>
                    <span className="font-mono-score rounded-md bg-[#0B1026] px-1.5 py-0.5 text-[#FFE28A]">
                      +{pts} pts
                    </span>
                    {isLocked && (
                      <span className="text-[10px] font-black text-emerald-300">
                        ✓ Locked
                      </span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Category-by-Category Judging */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {currentList?.categories.map((cat, catIdx) => {
                const items = judged.byCategory[catIdx] ?? [];
                const isFocusedOnTV = !data.revealAnswersOnTV && activeFocusedIdx === catIdx;
                const isCatOnTV =
                  data.revealAnswersOnTV || isFocusedOnTV;
                const wasPreviouslyRevealed = revealedIndices.includes(catIdx);
                return (
                  <div
                    key={`${currentList.id}-judge-${catIdx}`}
                    className={`rounded-xl border bg-[#070A1A]/75 p-3 transition ${
                      isCatOnTV ? 'border-[#F5C542]/60' : 'border-white/10'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="text-xs font-black text-[#FFE28A]">
                        {catIdx + 1}. {cat}
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleRevealCategory(catIdx)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black transition ${
                          isFocusedOnTV
                            ? 'bg-[#F5C542] text-[#0B1026]'
                            : data.revealAnswersOnTV || wasPreviouslyRevealed
                            ? 'border border-[#F5C542]/45 bg-[#F5C542]/15 text-[#FFE28A] hover:bg-[#F5C542]/30'
                            : 'bg-white/10 text-slate-300 hover:bg-white/20'
                        }`}
                      >
                        {isFocusedOnTV ? (
                          <>
                            <Eye className="h-3 w-3" /> On TV
                          </>
                        ) : data.revealAnswersOnTV || wasPreviouslyRevealed ? (
                          <>
                            <Eye className="h-3 w-3" /> Show #{catIdx + 1}
                          </>
                        ) : (
                          <>
                            <Eye className="h-3 w-3" /> Reveal #{catIdx + 1}
                          </>
                        )}
                      </button>
                    </div>
                    {items.length === 0 ? (
                      <div className="text-[11px] text-slate-500">No answers</div>
                    ) : (
                      <div className="space-y-1.5">
                        {items.map((item) => {
                          const name =
                            contestantById.get(item.contestantId)?.name ?? 'Player';
                          return (
                            <div
                              key={item.contestantId}
                              className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0B1026] px-2.5 py-1.5 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <span className="mr-1.5 text-[10px] font-bold text-slate-400">
                                  {name}:
                                </span>
                                <span
                                  className={`font-bold ${
                                    item.isRejected || item.isDuplicate
                                      ? 'text-rose-300/70 line-through'
                                      : 'text-white'
                                  }`}
                                >
                                  {item.answer}
                                </span>
                                {item.isDuplicate && !item.isRejected && (
                                  <span className="ml-1.5 rounded bg-rose-500/20 px-1 py-0.5 text-[9px] font-black text-rose-300 uppercase">
                                    Dup
                                  </span>
                                )}
                                {item.offLetter && !item.isRejected && !item.isDuplicate && (
                                  <span className="ml-1.5 rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-black text-amber-300 uppercase">
                                    ≠{data.letter}
                                  </span>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-1">
                                <span className="font-mono-score mr-1 text-[11px] font-black text-[#FFE28A]">
                                  +{item.points}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleBonus(item.contestantId, catIdx)}
                                  disabled={item.isRejected || item.isDuplicate}
                                  title="Toggle +1 alliteration bonus"
                                  className={`rounded p-1 transition disabled:opacity-30 ${
                                    item.isBonus
                                      ? 'bg-[#F5C542] text-[#0B1026]'
                                      : 'bg-white/10 text-slate-300 hover:bg-white/20'
                                  }`}
                                >
                                  <Sparkles className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleReject(item.contestantId, catIdx)}
                                  title={item.isRejected ? 'Restore answer' : 'Reject answer'}
                                  className={`rounded p-1 transition ${
                                    item.isRejected
                                      ? 'bg-rose-500 text-white'
                                      : 'bg-white/10 text-slate-300 hover:bg-rose-500/30 hover:text-rose-200'
                                  }`}
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Themed List Selector */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
          <ListChecks className="h-4 w-4" /> Choose Category List ({visibleLists.length} Themed Lists)
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {visibleLists.map((list, idx) => {
            const isActive = list.id === data.listId;
            return (
              <button
                key={list.id}
                onClick={() => {
                  patchData({
                    listId: list.id,
                    timerEndAt: null,
                    timerPausedLeft: null,
                    submissions: {},
                    rejectedKeys: {},
                    bonusKeys: {},
                    revealAnswersOnTV: false,
                    revealedCategoryIndices: [],
                    focusedCategoryIndex: null,
                    roundScored: false,
                    boardRevealed: false,
                  });
                  playSfx('pop');
                }}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                  isActive
                    ? 'border-[#FFE28A] bg-[#F5C542]/20 text-white shadow-[0_0_20px_rgba(245,197,66,0.2)]'
                    : 'border-white/10 bg-[#070A1A]/70 text-slate-300 hover:border-white/25 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-score text-xs font-black ${
                      isActive
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <div className="text-sm font-bold">{list.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {list.theme === 'christmas' ? '🎄 Christmas' : '✨ General'} · 6 categories
                    </div>
                  </div>
                </div>
                {isActive && (
                  <span className="rounded-full bg-[#1B7A4E] px-2 py-0.5 text-[10px] font-black text-white uppercase">
                    Active
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ScattergoriesHost;
