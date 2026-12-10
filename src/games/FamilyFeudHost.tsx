import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Timer,
  XOctagon,
  Zap,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import {
  FAMILY_FEUD_ROUNDS,
  FAST_MONEY_SETS,
  type FastMoneySet,
  type FeudRound,
} from '../data/familyFeud';
import {
  getFeudData,
  type FastMoneyEntry,
  type FeudGameData,
  type GameViewProps,
} from './FamilyFeudTV';

export const FamilyFeudHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const feud = useMemo(() => getFeudData(state.gameData), [state.gameData]);

  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty>('all');
  const [selectedAwardeeId, setSelectedAwardeeId] = useState<string>(
    state.contestants[0]?.id ?? ''
  );

  useEffect(() => {
    if (!state.contestants.some((c) => c.id === selectedAwardeeId)) {
      setSelectedAwardeeId(state.contestants[0]?.id ?? '');
    }
  }, [state.contestants, selectedAwardeeId]);

  const filteredRounds = useMemo(() => {
    return FAMILY_FEUD_ROUNDS.filter((r) => {
      if (themeFilter !== 'all' && r.theme !== themeFilter) return false;
      if (difficultyFilter !== 'all' && r.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [themeFilter, difficultyFilter]);

  const currentRound: FeudRound = useMemo(
    () => FAMILY_FEUD_ROUNDS.find((r) => r.id === feud.roundId) ?? FAMILY_FEUD_ROUNDS[0],
    [feud.roundId]
  );

  const currentFastMoneySet: FastMoneySet = useMemo(
    () => FAST_MONEY_SETS.find((s) => s.id === feud.fastMoneySetId) ?? FAST_MONEY_SETS[0],
    [feud.fastMoneySetId]
  );

  const patchFeud = (patch: Partial<FeudGameData>) => {
    updateGameData({ feud: { ...feud, ...patch } });
  };

  // Synced Fast Money timer display for Host
  const [displaySeconds, setDisplaySeconds] = useState<number>(feud.fastMoneyTimerSeconds);

  useEffect(() => {
    if (!feud.fastMoneyTimerRunning || !feud.fastMoneyTimerEndsAt) {
      setDisplaySeconds(feud.fastMoneyTimerSeconds);
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((feud.fastMoneyTimerEndsAt! - Date.now()) / 1000));
      setDisplaySeconds(remaining);
      if (remaining === 0) {
        patchFeud({
          fastMoneyTimerRunning: false,
          fastMoneyTimerSeconds: 0,
          fastMoneyTimerEndsAt: null,
        });
        playSfx('strike');
      }
    };
    tick();
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feud.fastMoneyTimerRunning, feud.fastMoneyTimerEndsAt]);

  const roundBank = useMemo(() => {
    const base = feud.revealedIndices.reduce((sum, idx) => {
      const ans = currentRound.answers[idx];
      return sum + (ans ? ans.points : 0);
    }, 0);
    return base * feud.multiplier;
  }, [feud.revealedIndices, feud.multiplier, currentRound]);

  const fastMoneyTotal = useMemo(
    () =>
      feud.fastMoneyEntries.reduce(
        (sum, entry) => sum + (entry.revealed ? Number(entry.points) || 0 : 0),
        0
      ),
    [feud.fastMoneyEntries]
  );

  const handleSelectRound = (roundId: string) => {
    patchFeud({
      mode: 'survey',
      roundId,
      revealedIndices: [],
      strikes: 0,
      stealMode: false,
      awardedToId: null,
    });
  };

  const handleToggleReveal = (idx: number) => {
    const isRevealed = feud.revealedIndices.includes(idx);
    const nextRevealed = isRevealed
      ? feud.revealedIndices.filter((i) => i !== idx)
      : [...feud.revealedIndices, idx];
    patchFeud({ revealedIndices: nextRevealed });
    if (!isRevealed) {
      playSfx('ding');
    }
  };

  const handleRevealAll = () => {
    const allIndices = currentRound.answers.map((_, idx) => idx);
    patchFeud({ revealedIndices: allIndices });
    playSfx('reveal');
  };

  const handleResetRound = () => {
    patchFeud({
      revealedIndices: [],
      strikes: 0,
      stealMode: false,
      awardedToId: null,
    });
  };

  const handleStrike = () => {
    const nextStrikes = Math.min(3, feud.strikes + 1);
    patchFeud({
      strikes: nextStrikes,
      strikeOverlayId: feud.strikeOverlayId + 1,
      strikeOverlayCount: nextStrikes,
    });
    playSfx('strike');
  };

  const handleResetStrikes = () => {
    patchFeud({ strikes: 0 });
  };

  const handleToggleSteal = () => {
    const nextSteal = !feud.stealMode;
    patchFeud({ stealMode: nextSteal });
    if (nextSteal) {
      playSfx('drumroll');
    }
  };

  const handleAwardBank = (contestantId: string) => {
    if (!contestantId || roundBank <= 0) return;
    awardPoints(contestantId, roundBank);
    patchFeud({ awardedToId: contestantId, stealMode: false });
    playSfx('fanfare');
    triggerConfetti();
  };

  // Fast Money helpers
  const updateFastMoneyEntry = (idx: number, patch: Partial<FastMoneyEntry>) => {
    const next = feud.fastMoneyEntries.map((entry, i) =>
      i === idx ? { ...entry, ...patch } : entry
    );
    patchFeud({ fastMoneyEntries: next });
  };

  const handleFastMoneyToggleReveal = (idx: number) => {
    const entry = feud.fastMoneyEntries[idx];
    const nextRevealed = !entry.revealed;
    updateFastMoneyEntry(idx, { revealed: nextRevealed });
    if (nextRevealed) {
      playSfx(entry.points > 0 ? 'ding' : 'wrong');
    }
  };

  const handleStartFastMoneyTimer = (seconds?: number) => {
    const baseSec = seconds ?? (displaySeconds > 0 ? displaySeconds : 20);
    patchFeud({
      fastMoneyTimerSeconds: baseSec,
      fastMoneyTimerRunning: true,
      fastMoneyTimerEndsAt: Date.now() + baseSec * 1000,
    });
    playSfx('tick');
  };

  const handlePauseFastMoneyTimer = () => {
    patchFeud({
      fastMoneyTimerSeconds: displaySeconds,
      fastMoneyTimerRunning: false,
      fastMoneyTimerEndsAt: null,
    });
  };

  const handleResetFastMoneyTimer = (seconds: number) => {
    patchFeud({
      fastMoneyTimerSeconds: seconds,
      fastMoneyTimerRunning: false,
      fastMoneyTimerEndsAt: null,
    });
  };

  const handleResetFastMoneyBoard = () => {
    patchFeud({
      fastMoneyEntries: Array.from({ length: 5 }, () => ({
        answerText: '',
        points: 0,
        revealed: false,
      })),
      fastMoneyTimerSeconds: 20,
      fastMoneyTimerRunning: false,
      fastMoneyTimerEndsAt: null,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Mode Switcher & Header */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-gold-gradient">
            Family Feud Control Deck
          </h2>
          <p className="text-xs text-slate-300">
            {state.mirrorMode
              ? 'Mirror Mode ON — Unrevealed answers are hidden to protect TV view.'
              : 'Host View — All survey answers visible to you.'}
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl bg-[#070A1A]/80 p-1 border border-white/10">
          <button
            onClick={() => patchFeud({ mode: 'survey' })}
            className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
              feud.mode === 'survey'
                ? 'bg-[#F5C542] text-[#0B1026] shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Classic Survey
          </button>
          <button
            onClick={() => patchFeud({ mode: 'fast-money' })}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-bold transition ${
              feud.mode === 'fast-money'
                ? 'bg-[#C81D25] text-white shadow'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            <Zap className="h-4 w-4" />
            Fast Money
          </button>
        </div>
      </div>

      {feud.mode === 'survey' ? (
        <>
          {/* Round Selector & Filters */}
          <div className="glass-card rounded-2xl p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                Select Survey Round ({filteredRounds.length})
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={themeFilter}
                  onChange={(e) => setThemeFilter(e.target.value as ThemeFilter)}
                  className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <option value="all">All Themes</option>
                  <option value="christmas">🎄 Christmas</option>
                  <option value="general">🎬 General / Retro</option>
                </select>
                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as Difficulty)}
                  className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <option value="all">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            <select
              value={feud.roundId}
              onChange={(e) => handleSelectRound(e.target.value)}
              className="w-full rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-4 py-3 text-sm font-bold text-white focus:border-[#F5C542] focus:outline-none"
            >
              {filteredRounds.map((round, i) => (
                <option key={round.id} value={round.id}>
                  #{i + 1} [{round.theme === 'christmas' ? '🎄' : '🎬'} {round.difficulty}] —{' '}
                  {round.question}
                </option>
              ))}
            </select>
          </div>

          {/* Primary Action Bar: Strikes, Steal, Multiplier, Reveal All */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Strikes & Steal Controls */}
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex items-center gap-2">
                <button
                  onClick={handleStrike}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#E62E38] to-[#B0161D] px-5 py-3 text-sm font-black text-white shadow-lg shadow-[#C81D25]/40 transition hover:brightness-110 active:scale-95"
                >
                  <XOctagon className="h-5 w-5" />
                  STRIKE (X) — {feud.strikes}/3
                </button>
                <button
                  onClick={handleResetStrikes}
                  className="rounded-xl border border-white/15 bg-[#0B1026] px-3.5 py-3 text-xs font-bold text-slate-300 hover:border-white/30 hover:text-white"
                  title="Reset Strikes"
                >
                  Reset X
                </button>
              </div>

              <button
                onClick={handleToggleSteal}
                className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-extrabold transition ${
                  feud.stealMode
                    ? 'border-[#FFE28A] bg-[#C81D25] text-white shadow-lg shadow-[#C81D25]/50'
                    : 'border-[#F5C542]/40 bg-[#0B1026] text-[#F5C542] hover:bg-[#F5C542]/10'
                }`}
              >
                <Flame className="h-4 w-4" />
                {feud.stealMode ? 'STEAL MODE: ON' : 'Steal Mode'}
              </button>
            </div>

            {/* Multiplier & Board Reveal Controls */}
            <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex items-center gap-1.5">
                <span className="mr-1 text-xs font-bold uppercase text-slate-400">Multiplier:</span>
                {([1, 2, 3] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => patchFeud({ multiplier: m })}
                    className={`rounded-lg px-3 py-1.5 font-mono-score text-sm font-black transition ${
                      feud.multiplier === m
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'bg-[#0B1026] text-slate-300 hover:text-white'
                    }`}
                  >
                    {m}×
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleRevealAll}
                  className="flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#25A168]"
                >
                  <Eye className="h-4 w-4" />
                  Reveal All
                </button>
                <button
                  onClick={handleResetRound}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1026] px-3.5 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  Reset
                </button>
              </div>
            </div>
          </div>

          {/* Survey Answers Board (Host Controls) */}
          <div className="glass-panel rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-lg font-bold text-white">“{currentRound.question}”</h3>
              <div className="flex items-center gap-2 rounded-xl bg-[#070A1A] px-4 py-1.5 border border-[#F5C542]/40">
                <span className="text-xs font-bold uppercase text-slate-400">Round Bank:</span>
                <span className="font-mono-score text-xl font-black text-[#F5C542]">
                  {roundBank}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {currentRound.answers.map((ans, idx) => {
                const isRevealed = feud.revealedIndices.includes(idx);
                const hideSecret = state.mirrorMode && !isRevealed;
                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3 transition ${
                      isRevealed
                        ? 'border-[#25A168]/70 bg-[#1B7A4E]/20'
                        : 'border-white/10 bg-[#0B1026]/80'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F5C542]/20 font-mono-score text-sm font-black text-[#F5C542]">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        {hideSecret ? (
                          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-400 italic">
                            <ShieldAlert className="h-4 w-4 text-[#F5C542]" />
                            Hidden (Mirror Mode)
                          </div>
                        ) : (
                          <p className="truncate text-base font-bold text-white">{ans.text}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-lg bg-[#070A1A] px-2.5 py-1 font-mono-score text-sm font-black text-[#FFE28A]">
                        {hideSecret ? '??' : ans.points}
                      </span>
                      <button
                        onClick={() => handleToggleReveal(idx)}
                        className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-black uppercase transition ${
                          isRevealed
                            ? 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                            : 'bg-[#F5C542] text-[#0B1026] hover:bg-[#FFE28A]'
                        }`}
                      >
                        {isRevealed ? (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> Hide
                          </>
                        ) : (
                          <>
                            <Eye className="h-3.5 w-3.5" /> Reveal
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Award Round Bank to Contestant */}
          <div className="glass-card rounded-2xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-[#F5C542]" />
                <span className="text-sm font-bold text-white">
                  Award Round Bank ({roundBank} pts) to Team / Contestant
                </span>
              </div>
              {feud.awardedToId && (
                <span className="flex items-center gap-1 text-xs font-bold text-[#25A168]">
                  <CheckCircle2 className="h-4 w-4" /> Awarded!
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {state.contestants.map((c) => (
                <button
                  key={c.id}
                  onClick={() => handleAwardBank(c.id)}
                  disabled={roundBank <= 0}
                  className="flex items-center gap-2 rounded-xl border border-[#F5C542]/40 bg-[#0B1026] px-4 py-2.5 text-sm font-bold text-white transition hover:border-[#F5C542] hover:bg-[#1B7A4E]/30 disabled:opacity-40"
                >
                  <span>{c.avatar}</span>
                  <span>{c.name}</span>
                  <span className="rounded bg-[#F5C542]/20 px-2 py-0.5 font-mono-score text-xs font-black text-[#F5C542]">
                    +{roundBank}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </>
      ) : (
        /* === FAST MONEY HOST CONTROLS === */
        <div className="flex flex-col gap-4">
          {/* Set Selector & Timer Controls */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase text-[#F5C542]">Fast Money Set:</span>
              <select
                value={feud.fastMoneySetId}
                onChange={(e) => {
                  patchFeud({
                    fastMoneySetId: e.target.value,
                    fastMoneyEntries: Array.from({ length: 5 }, () => ({
                      answerText: '',
                      points: 0,
                      revealed: false,
                    })),
                  });
                }}
                className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-sm font-bold text-white"
              >
                {FAST_MONEY_SETS.map((set) => (
                  <option key={set.id} value={set.id}>
                    {set.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl bg-[#070A1A] px-3.5 py-2 border border-[#F5C542]/40">
                <Timer className="h-4 w-4 text-[#F5C542]" />
                <span className="font-mono-score text-xl font-black text-[#F5C542]">
                  {displaySeconds}s
                </span>
              </div>
              {feud.fastMoneyTimerRunning ? (
                <button
                  onClick={handlePauseFastMoneyTimer}
                  className="flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-black text-[#0B1026]"
                >
                  <Pause className="h-4 w-4" /> Pause
                </button>
              ) : (
                <button
                  onClick={() => handleStartFastMoneyTimer()}
                  className="flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white hover:bg-[#25A168]"
                >
                  <Play className="h-4 w-4" /> Start
                </button>
              )}
              <button
                onClick={() => handleResetFastMoneyTimer(20)}
                className="rounded-xl border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
              >
                20s
              </button>
              <button
                onClick={() => handleResetFastMoneyTimer(25)}
                className="rounded-xl border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
              >
                25s
              </button>
              <button
                onClick={handleResetFastMoneyBoard}
                className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear Board
              </button>
            </div>
          </div>

          {/* 5 Fast Money Questions */}
          <div className="flex flex-col gap-3">
            {currentFastMoneySet.questions.map((q, idx) => {
              const entry = feud.fastMoneyEntries[idx];
              return (
                <div key={idx} className="glass-panel rounded-2xl p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#FFE28A]">
                      Q{idx + 1}: {q.question}
                    </p>
                    <button
                      onClick={() => handleFastMoneyToggleReveal(idx)}
                      className={`flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-black uppercase transition ${
                        entry.revealed
                          ? 'bg-slate-700 text-slate-200'
                          : 'bg-[#F5C542] text-[#0B1026] hover:bg-[#FFE28A]'
                      }`}
                    >
                      {entry.revealed ? 'Hide Row' : 'Reveal Row'}
                    </button>
                  </div>

                  {/* Quick-pick survey answers (masked if Mirror Mode is ON) */}
                  {!state.mirrorMode ? (
                    <div className="mb-3 flex flex-wrap gap-1.5">
                      {q.answers.map((a, aIdx) => (
                        <button
                          key={aIdx}
                          onClick={() =>
                            updateFastMoneyEntry(idx, {
                              answerText: a.text,
                              points: a.points,
                            })
                          }
                          className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-[#F5C542] hover:text-[#FFE28A]"
                        >
                          {a.text} ({a.points})
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mb-2 text-xs italic text-slate-400">
                      Survey key hidden (Mirror Mode active)
                    </p>
                  )}

                  {/* Custom Answer & Point Entry */}
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_110px]">
                    <input
                      type="text"
                      value={entry.answerText}
                      onChange={(e) =>
                        updateFastMoneyEntry(idx, { answerText: e.target.value })
                      }
                      placeholder="Contestant's answer..."
                      className="rounded-lg border border-white/15 bg-[#070A1A] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F5C542] focus:outline-none"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={entry.points}
                      onChange={(e) =>
                        updateFastMoneyEntry(idx, {
                          points: Math.max(0, parseInt(e.target.value, 10) || 0),
                        })
                      }
                      placeholder="Pts"
                      className="rounded-lg border border-white/15 bg-[#070A1A] px-3 py-2 font-mono-score text-sm font-bold text-[#F5C542] focus:border-[#F5C542] focus:outline-none"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Fast Money Award Bar */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#F5C542]" />
              <span className="text-sm font-bold text-white">
                Revealed Total:{' '}
                <span className="font-mono-score text-lg text-[#F5C542]">{fastMoneyTotal}</span> /{' '}
                {feud.fastMoneyGoal}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedAwardeeId}
                onChange={(e) => setSelectedAwardeeId(e.target.value)}
                className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-white"
              >
                {state.contestants.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.avatar} {c.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (!selectedAwardeeId || fastMoneyTotal <= 0) return;
                  awardPoints(selectedAwardeeId, fastMoneyTotal);
                  playSfx('fanfare');
                  triggerConfetti();
                }}
                disabled={fastMoneyTotal <= 0}
                className="rounded-xl bg-[#F5C542] px-4 py-2 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A] disabled:opacity-40"
              >
                Award {fastMoneyTotal} Pts
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
