import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { QUICK_FIRE_QUESTIONS } from '../data/quickFire';
import { SUDDEN_DEATH_QUICK_FIRE } from '../data/suddenDeath';
import { getSelectedPackItemIds } from '../data/gamePacks';
import { readUniversalMatch } from '../components/UniversalMatchHostBar';
import { getNextTeamTurnPatch, type TeamTurnData } from '../lib/teamTurnHelper';
import {
  DEFAULT_QUICK_FIRE_DATA,
  type GameViewProps,
  type QuickFireData,
} from './QuickFireTV';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const QuickFireHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardNightPoints,
}) => {
  const data: QuickFireData = {
    ...DEFAULT_QUICK_FIRE_DATA,
    ...(state.gameData?.quickFire || {}),
  };

  const patchData = (patch: Partial<QuickFireData>) => {
    updateGameData({
      quickFire: {
        ...data,
        ...patch,
      },
    });
  };

  const selectedPackItemIds = getSelectedPackItemIds(state.gameData, 'quick-fire');

  const filteredQuestions = useMemo(() => {
    if (selectedPackItemIds) {
      const byId = new Map(QUICK_FIRE_QUESTIONS.map((q) => [q.id, q]));
      return selectedPackItemIds
        .map((id) => byId.get(id))
        .filter((q): q is (typeof QUICK_FIRE_QUESTIONS)[number] => Boolean(q));
    }
    return QUICK_FIRE_QUESTIONS.filter((q) => {
      const themeOk = data.themeFilter === 'all' || q.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || q.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [selectedPackItemIds, data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredQuestions.findIndex((q) => q.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredQuestions, data.currentId]);

  const currentQuestion =
    QUICK_FIRE_QUESTIONS.find((q) => q.id === data.currentId) ??
    SUDDEN_DEATH_QUICK_FIRE.find((q) => q.id === data.currentId) ??
    filteredQuestions[currentIndex];

  useEffect(() => {
    if (
      !data.tiebreakerActive &&
      filteredQuestions.length > 0 &&
      !filteredQuestions.some((q) => q.id === data.currentId)
    ) {
      patchData({
        currentId: filteredQuestions[0].id,
        answerRevealed: false,
        selections: {},
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredQuestions]);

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
        if (left > 5) {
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

  const timerTotal = Math.max(5, data.timerTotal || 15);
  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null && data.timerPausedLeft !== undefined) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, timerTotal, now]);

  const [customSecondsInput, setCustomSecondsInput] = useState(String(timerTotal));
  useEffect(() => {
    setCustomSecondsInput(String(timerTotal));
  }, [timerTotal]);

  const handleSetTimerDuration = (seconds: number) => {
    const safe = Math.max(5, Math.min(300, Math.floor(seconds)));
    const isRunning = Boolean(data.timerEndAt && data.timerEndAt > Date.now());
    patchData({
      timerTotal: safe,
      timerEndAt: isRunning ? Date.now() + safe * 1000 : null,
      timerPausedLeft: null,
    });
  };

  const handleStartPauseTimer = () => {
    const isRunning = Boolean(data.timerEndAt && data.timerEndAt > Date.now());
    if (isRunning && data.timerEndAt) {
      const left = Math.max(0, (data.timerEndAt - Date.now()) / 1000);
      patchData({
        timerEndAt: null,
        timerPausedLeft: left,
      });
    } else {
      const dur =
        data.timerPausedLeft !== null &&
        data.timerPausedLeft !== undefined &&
        data.timerPausedLeft > 0
          ? data.timerPausedLeft
          : timerTotal;
      patchData({
        timerTotal,
        timerEndAt: Date.now() + dur * 1000,
        timerPausedLeft: null,
        boardRevealed: true,
      });
    }
  };

  const handleResetTimer = () => {
    patchData({
      timerTotal,
      timerEndAt: null,
      timerPausedLeft: null,
      boardRevealed: false,
    });
  };

  const loadQuestion = (id: string, extra: Partial<QuickFireData> = {}) => {
    const match = state.gameData?.universalMatch?.['quick-fire'];
    patchData({
      currentId: id,
      ...getNextTeamTurnPatch(match, data as TeamTurnData),
      answerRevealed: false,
      selections: {},
      timerEndAt: null,
      timerPausedLeft: null,
      boardRevealed: false,
      ...extra,
    });
  };

  const handlePrev = () => {
    if (filteredQuestions.length === 0) return;
    loadQuestion(
      filteredQuestions[(currentIndex - 1 + filteredQuestions.length) % filteredQuestions.length]
        .id
    );
  };

  const handleNext = () => {
    if (filteredQuestions.length === 0) return;
    loadQuestion(filteredQuestions[(currentIndex + 1) % filteredQuestions.length].id);
  };

  const handleRandom = () => {
    if (filteredQuestions.length <= 1) return;
    const others = filteredQuestions.filter((q) => q.id !== currentQuestion?.id);
    loadQuestion(others[Math.floor(Math.random() * others.length)].id);
  };

  const handleLoadBackupTiebreaker = () => {
    const used = new Set(data.usedQuestionIds || []);
    if (currentQuestion) used.add(currentQuestion.id);
    const matchingPool = QUICK_FIRE_QUESTIONS.filter((q) => {
      const themeOk = data.themeFilter === 'all' || q.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || q.difficulty === data.difficultyFilter;
      return themeOk && diffOk && !used.has(q.id);
    });
    const fallbackPool = QUICK_FIRE_QUESTIONS.filter((q) => !used.has(q.id));
    const pool =
      matchingPool.length > 0
        ? matchingPool
        : fallbackPool.length > 0
        ? fallbackPool
        : QUICK_FIRE_QUESTIONS;
    const nextQ = pool[Math.floor(Math.random() * pool.length)];
    if (!nextQ) return;
    loadQuestion(nextQ.id, {
      usedQuestionIds: Array.from(used),
      tiebreakerActive: true,
    });
    playSfx('reveal');
  };

  const handleRevealAnswer = () => {
    if (data.answerRevealed || !currentQuestion) return;

    const selections = data.selections || {};
    const systemGamesCount = Math.max(
      1,
      Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
    );
    const match = readUniversalMatch(state.gameData, 'quick-fire', systemGamesCount);

    const activeContestants = state.contestants.filter((c) => c.active !== false);
    const baseContestants =
      activeContestants.length > 0 ? activeContestants : state.contestants;
    const partIds = Array.isArray(match.participatingIds) ? match.participatingIds : [];
    const eligibleContestants = partIds.includes('__NONE__')
      ? []
      : partIds.length > 0
      ? baseContestants.filter((c) => partIds.includes(c.id))
      : baseContestants;

    const tiedSet = new Set(data.tiedKeys || []);
    const isTiebreak = Boolean(data.tiebreakerActive && tiedSet.size > 0);

    const nextWins: Record<string, number> = { ...(match.wins || {}) };
    const correctContestantIds = new Set<string>();

    if (match.playerMode === 'teams') {
      const t1Allowed = !isTiebreak || tiedSet.has('team1');
      const t2Allowed = !isTiebreak || tiedSet.has('team2');
      let t1Correct = 0;
      let t2Correct = 0;

      for (const c of eligibleContestants) {
        if (selections[c.id] === currentQuestion.correctIndex) {
          if (match.team1Ids.includes(c.id) && t1Allowed) {
            t1Correct += 1;
            correctContestantIds.add(c.id);
          } else if (match.team2Ids.includes(c.id) && t2Allowed) {
            t2Correct += 1;
            correctContestantIds.add(c.id);
          }
        }
      }
      if (t1Correct > 0) nextWins.team1 = (nextWins.team1 ?? 0) + t1Correct;
      if (t2Correct > 0) nextWins.team2 = (nextWins.team2 ?? 0) + t2Correct;
    } else {
      for (const c of eligibleContestants) {
        const allowed = !isTiebreak || tiedSet.has(c.id);
        if (allowed && selections[c.id] === currentQuestion.correctIndex) {
          nextWins[c.id] = (nextWins[c.id] ?? 0) + 1;
          correctContestantIds.add(c.id);
        }
      }
    }

    const nextRounds = isTiebreak ? match.roundsCompleted : match.roundsCompleted + 1;
    let nextTiebreakerActive = false;
    let nextTiedKeys: string[] = [];
    let championName = match.championName;
    let nightPointsAwarded = match.nightPointsAwarded;
    let completedPacks = Array.isArray(match.completedPackIds)
      ? match.completedPackIds
      : [];

    if (nextRounds >= match.packSize && !match.nightPointsAwarded) {
      let recipientIds: string[] = [];
      let isTie = false;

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
          isTie = true;
          nextTiebreakerActive = true;
          nextTiedKeys = ['team1', 'team2'];
        }
      } else {
        const candidates = isTiebreak
          ? eligibleContestants.filter((c) => tiedSet.has(c.id))
          : eligibleContestants;
        const maxW = Math.max(0, ...candidates.map((c) => nextWins[c.id] ?? 0));
        const winners = candidates.filter((c) => (nextWins[c.id] ?? 0) === maxW);
        if (winners.length === 1 && maxW > 0) {
          championName = winners[0].name;
          recipientIds = [winners[0].id];
        } else if (winners.length > 1 || (winners.length === 1 && maxW === 0)) {
          isTie = true;
          nextTiebreakerActive = true;
          nextTiedKeys = (winners.length > 0 ? winners : eligibleContestants).map(
            (c) => c.id
          );
        }
      }

      if (!isTie) {
        const pts = Math.max(0, match.nightRewardPoints);
        if (!state.funOnly && pts > 0 && recipientIds.length > 0) {
          awardNightPoints?.(recipientIds, pts);
        }
        nightPointsAwarded = true;
        const selectedPacks = Array.isArray(match.selectedPackIds)
          ? match.selectedPackIds
          : [];
        if (selectedPacks.length > 0) {
          completedPacks = Array.from(new Set([...completedPacks, ...selectedPacks]));
        }
      }
    }

    const isFunOnly = Boolean(state.funOnly);
    const hasPack = Boolean(state.activePack && !state.activePack.completed);
    const nextContestants =
      correctContestantIds.size > 0
        ? state.contestants.map((c) =>
            correctContestantIds.has(c.id)
              ? {
                  ...c,
                  score: c.score + 1,
                  packScore:
                    !isFunOnly && hasPack ? (c.packScore ?? 0) + 1 : c.packScore ?? 0,
                }
              : c
          )
        : state.contestants;

    const nextUsed = Array.from(
      new Set([...(data.usedQuestionIds || []), currentQuestion.id])
    );

    updateState({
      contestants: nextContestants,
      gameData: {
        ...(state.gameData || {}),
        quickFire: {
          ...data,
          answerRevealed: true,
          boardRevealed: true,
          timerEndAt: null,
          timerPausedLeft: null,
          usedQuestionIds: nextUsed,
          tiebreakerActive: nextTiebreakerActive,
          tiedKeys: nextTiedKeys,
        },
        universalMatch: {
          ...(state.gameData?.universalMatch || {}),
          'quick-fire': {
            ...match,
            wins: nextWins,
            roundsCompleted: nextRounds,
            championName,
            nightPointsAwarded,
            tiebreakerActive: nextTiebreakerActive,
            tiedIds: nextTiedKeys,
            suddenDeathRound: nextTiebreakerActive
              ? (match.suddenDeathRound ?? 0) + 1
              : 0,
            completedPackIds: completedPacks,
          },
        },
      },
    });

    playSfx('fanfare');
    triggerConfetti();
  };

  return (
    <div className="flex flex-col gap-5 text-white">

      {/* Question Navigator & Host Preview */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            {data.tiebreakerActive ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400 bg-amber-500/20 px-3 py-0.5 text-xs font-black tracking-wider text-[#FFE28A] uppercase">
                <Zap className="h-3.5 w-3.5" /> Tiebreaker · Backup Question
              </span>
            ) : (
              <span>
                Question{' '}
                <span className="font-mono-score font-bold text-[#F5C542]">
                  {filteredQuestions.length > 0 ? currentIndex + 1 : 0}
                </span>{' '}
                of{' '}
                <span className="font-mono-score font-bold text-white">
                  {filteredQuestions.length}
                </span>
              </span>
            )}
            {currentQuestion && (
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-slate-200">
                {currentQuestion.category}
              </span>
            )}
            {state.mirrorMode && !data.answerRevealed && (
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

        {currentQuestion ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-[#070A1A]/75 p-4 text-lg font-bold text-white">
              {currentQuestion.question}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              {currentQuestion.options.map((opt, idx) => {
                const isCorrect = idx === currentQuestion.correctIndex;
                const showSecretCorrect = isCorrect && (!state.mirrorMode || data.answerRevealed);

                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                      showSecretCorrect
                        ? 'border-emerald-400 bg-[#1B7A4E]/35 text-emerald-100'
                        : 'border-white/10 bg-white/5 text-slate-200'
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black ${
                        showSecretCorrect
                          ? 'bg-emerald-400 text-[#0B1026]'
                          : 'bg-white/10 text-[#F5C542]'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {showSecretCorrect && <Check className="h-4 w-4 text-emerald-300" />}
                  </div>
                );
              })}
            </div>

            {(!state.mirrorMode || data.answerRevealed) && (
              <div className="rounded-xl border border-[#F5C542]/25 bg-[#F5C542]/10 px-4 py-2.5 text-xs text-[#FFF4CC]">
                <span className="font-bold text-[#F5C542]">Explanation:</span>{' '}
                {currentQuestion.explanation}
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No trivia questions match the current filters.
          </div>
        )}
      </div>

      {/* Timer Controls */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070A1A]/70 px-3 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[10px] font-black tracking-wider text-slate-400 uppercase">
              <Clock className="h-3.5 w-3.5 text-[#F5C542]" /> Timer:
            </span>
            {[15, 30].map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleSetTimerDuration(sec)}
                className={`rounded-lg px-2.5 py-1 text-xs font-black transition ${
                  timerTotal === sec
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
                max={300}
                value={customSecondsInput}
                onChange={(e) => {
                  setCustomSecondsInput(e.target.value);
                  const val = parseInt(e.target.value, 10);
                  if (!Number.isNaN(val) && val >= 5 && val <= 300) {
                    handleSetTimerDuration(val);
                  }
                }}
                onBlur={() => {
                  const val = parseInt(customSecondsInput, 10);
                  if (Number.isNaN(val) || val < 5) {
                    setCustomSecondsInput(String(timerTotal));
                  }
                }}
                aria-label="Custom Quick-Fire timer seconds"
                className="font-mono-score w-12 bg-transparent text-center text-xs font-black text-[#FFE28A] focus:outline-none"
              />
              <span className="text-[10px] font-bold text-slate-400">s</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleStartPauseTimer}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-black transition ${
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
                  <Play className="h-3.5 w-3.5" />{' '}
                  {data.boardRevealed && data.timerPausedLeft
                    ? `Resume (${secondsLeft}s)`
                    : `Start ${timerTotal}s & Reveal`}
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleResetTimer}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/15"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>
      </div>

      {/* Reveal / Tiebreaker Controls */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        {data.tiebreakerActive && data.answerRevealed && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-3">
            <div className="text-sm font-extrabold text-[#FFE28A]">
              ⚡ Score is still TIED! Load a backup Final Answer question for the tied teams/players.
            </div>
            <button
              type="button"
              onClick={handleLoadBackupTiebreaker}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-4 py-2 text-xs font-black text-[#0B1026] shadow hover:brightness-110 active:scale-95"
            >
              <Zap className="h-4 w-4" /> Load Backup Tiebreaker Question
            </button>
          </div>
        )}

        <button
          onClick={handleRevealAnswer}
          disabled={data.answerRevealed}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-4 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.38)] transition hover:brightness-110 disabled:opacity-50"
        >
          {data.answerRevealed ? (
            <>
              <Sparkles className="h-5 w-5" /> CORRECT ANSWER REVEALED
            </>
          ) : (
            <>
              <Eye className="h-5 w-5" /> REVEAL CORRECT ANSWER
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default QuickFireHost;
