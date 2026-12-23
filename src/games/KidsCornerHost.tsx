import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Gift,
  Lightbulb,
  PartyPopper,
  RotateCcw,
  Shuffle,
  Sparkles,
  ThumbsUp,
  Timer,
  Trophy,
} from 'lucide-react';
import {
  JUNIOR_CHARADES,
  JUNIOR_ISPY,
  JUNIOR_RIDDLES,
  LITTLE_ODD_ONE_OUT,
  LITTLE_QUIZ,
  LITTLE_TRUE_FALSE,
  TEEN_EMOJI_DECODE,
  TEEN_FACT_OR_CAP,
  TEEN_FIVE_SECOND,
  TEEN_HIGHER_LOWER,
  TEEN_TRIVIA,
  TEEN_WOULD_YOU_RATHER,
} from '../data/kidsGames';
import { HostPlayToggle } from '../components/HostPlayToggle';
import {
  DEFAULT_KIDS_CORNER_DATA,
  LITTLE_MODE_LABELS,
  TEEN_MODE_LABELS,
  type AgeTier,
  type KidsCornerData,
  type KidsCornerProps,
  type LittleSubMode,
  type TeenSubMode,
} from './KidsCornerTV';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const LITTLE_MODES: LittleSubMode[] = [
  'quiz',
  'true-false',
  'odd-one-out',
  'ispy',
  'riddles',
  'charades',
];

const TEEN_MODES: TeenSubMode[] = [
  'higher-lower',
  'emoji-decode',
  'fact-or-cap',
  'trivia',
  'five-second',
  'wyr',
];

function safeIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

export const KidsCornerHost: React.FC<KidsCornerProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
}) => {
  const data: KidsCornerData = {
    ...DEFAULT_KIDS_CORNER_DATA,
    ...(state.gameData?.kidsCorner || {}),
  };

  const isTeen = data.ageTier === 'teen';
  const currentScore = isTeen ? data.teenScore : data.littleScore;
  const currentGoal = Math.max(100, isTeen ? data.teenGoal : data.littleGoal);
  const progressPct = Math.min(100, Math.round((currentScore / currentGoal) * 100));
  const prizeUnlocked = currentScore >= currentGoal;

  const patchData = (patch: Partial<KidsCornerData>) => {
    updateGameData({
      kidsCorner: {
        ...data,
        ...patch,
      },
    });
  };

  // Timer audio driver (for Charades 45s & Teen 5-Second Rule 5s)
  const [now, setNow] = useState(() => Date.now());
  const lastTickRef = useRef<number | null>(null);

  useEffect(() => {
    if (!data.timerEndAt) {
      lastTickRef.current = null;
      return;
    }
    setNow(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const left = Math.max(0, Math.ceil((data.timerEndAt! - t) / 1000));
      if (left !== lastTickRef.current) {
        lastTickRef.current = left;
        if (left > 10) {
          playSfx('tick');
        } else if (left > 0) {
          playSfx('tick-fast');
        } else {
          playSfx('timer-end');
        }
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [data.timerEndAt, playSfx]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  // Active list metadata for current tier + sub-mode
  const activeMeta = useMemo(() => {
    if (!isTeen) {
      switch (data.littleMode) {
        case 'quiz':
          return {
            key: 'quizIndex' as const,
            length: LITTLE_QUIZ.length,
            index: safeIndex(data.quizIndex, LITTLE_QUIZ.length),
            defaultTimer: 45,
          };
        case 'true-false':
          return {
            key: 'trueFalseIndex' as const,
            length: LITTLE_TRUE_FALSE.length,
            index: safeIndex(data.trueFalseIndex, LITTLE_TRUE_FALSE.length),
            defaultTimer: 45,
          };
        case 'odd-one-out':
          return {
            key: 'oddOneOutIndex' as const,
            length: LITTLE_ODD_ONE_OUT.length,
            index: safeIndex(data.oddOneOutIndex, LITTLE_ODD_ONE_OUT.length),
            defaultTimer: 45,
          };
        case 'ispy':
          return {
            key: 'ispyIndex' as const,
            length: JUNIOR_ISPY.length,
            index: safeIndex(data.ispyIndex, JUNIOR_ISPY.length),
            defaultTimer: 45,
          };
        case 'riddles':
          return {
            key: 'riddlesIndex' as const,
            length: JUNIOR_RIDDLES.length,
            index: safeIndex(data.riddlesIndex, JUNIOR_RIDDLES.length),
            defaultTimer: 45,
          };
        case 'charades':
          return {
            key: 'charadesIndex' as const,
            length: JUNIOR_CHARADES.length,
            index: safeIndex(data.charadesIndex, JUNIOR_CHARADES.length),
            defaultTimer: 45,
          };
      }
    }
    switch (data.teenMode) {
      case 'higher-lower':
        return {
          key: 'higherLowerIndex' as const,
          length: TEEN_HIGHER_LOWER.length,
          index: safeIndex(data.higherLowerIndex, TEEN_HIGHER_LOWER.length),
          defaultTimer: 15,
        };
      case 'emoji-decode':
        return {
          key: 'emojiDecodeIndex' as const,
          length: TEEN_EMOJI_DECODE.length,
          index: safeIndex(data.emojiDecodeIndex, TEEN_EMOJI_DECODE.length),
          defaultTimer: 15,
        };
      case 'fact-or-cap':
        return {
          key: 'factOrCapIndex' as const,
          length: TEEN_FACT_OR_CAP.length,
          index: safeIndex(data.factOrCapIndex, TEEN_FACT_OR_CAP.length),
          defaultTimer: 15,
        };
      case 'trivia':
        return {
          key: 'triviaIndex' as const,
          length: TEEN_TRIVIA.length,
          index: safeIndex(data.triviaIndex, TEEN_TRIVIA.length),
          defaultTimer: 15,
        };
      case 'wyr':
        return {
          key: 'wyrIndex' as const,
          length: TEEN_WOULD_YOU_RATHER.length,
          index: safeIndex(data.wyrIndex, TEEN_WOULD_YOU_RATHER.length),
          defaultTimer: 15,
        };
      case 'five-second':
        return {
          key: 'fiveSecondIndex' as const,
          length: TEEN_FIVE_SECOND.length,
          index: safeIndex(data.fiveSecondIndex, TEEN_FIVE_SECOND.length),
          defaultTimer: 5,
        };
    }
  }, [data, isTeen]);

  const resetRoundState = (timerSeconds: number): Partial<KidsCornerData> => ({
    revealed: false,
    hintVisible: false,
    wyrVotesA: 0,
    wyrVotesB: 0,
    timerTotal: timerSeconds,
    timerEndAt: null,
    timerPausedLeft: null,
  });

  const handleSelectTier = (tier: AgeTier) => {
    const defaultTimer =
      tier === 'teen' && data.teenMode === 'five-second' ? 5 : 45;
    patchData({
      ageTier: tier,
      ...resetRoundState(defaultTimer),
    });
    playSfx('pop');
  };

  const handleSelectLittleMode = (mode: LittleSubMode) => {
    patchData({
      littleMode: mode,
      ...resetRoundState(45),
    });
    playSfx('pop');
  };

  const handleSelectTeenMode = (mode: TeenSubMode) => {
    patchData({
      teenMode: mode,
      ...resetRoundState(mode === 'five-second' ? 5 : 15),
    });
    playSfx('pop');
  };

  const handleStep = (delta: number) => {
    const nextIdx = safeIndex(activeMeta.index + delta, activeMeta.length);
    patchData({
      [activeMeta.key]: nextIdx,
      ...resetRoundState(activeMeta.defaultTimer),
    });
  };

  const handleRandom = () => {
    if (activeMeta.length <= 1) return;
    let nextIdx = activeMeta.index;
    while (nextIdx === activeMeta.index) {
      nextIdx = Math.floor(Math.random() * activeMeta.length);
    }
    patchData({
      [activeMeta.key]: nextIdx,
      ...resetRoundState(activeMeta.defaultTimer),
    });
    playSfx('pop');
  };

  // Solo Prize Challenge score adjuster
  const adjustChallengeScore = (delta: number) => {
    const prev = currentScore;
    const next = Math.max(0, prev + delta);
    if (isTeen) {
      patchData({ teenScore: next });
    } else {
      patchData({ littleScore: next });
    }

    if (delta > 0 && prev < currentGoal && next >= currentGoal) {
      // Just unlocked the prize!
      playSfx('fanfare');
      triggerConfetti();
    } else if (delta > 0) {
      playSfx('ding');
    } else {
      playSfx('pop');
    }
  };

  const handleGoalChange = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed < 50) return;
    if (isTeen) {
      patchData({ teenGoal: parsed });
    } else {
      patchData({ littleGoal: parsed });
    }
  };

  const handleResetChallenge = () => {
    if (isTeen) {
      patchData({ teenScore: 0 });
    } else {
      patchData({ littleScore: 0 });
    }
    playSfx('pop');
  };

  const handleYayCelebrate = () => {
    playSfx('cheer');
    triggerConfetti();
    patchData({ cheerBurstId: Date.now() });
  };

  const handleStartPauseTimer = (durationSeconds: number) => {
    if (data.timerEndAt) {
      const left = Math.max(0, (data.timerEndAt - Date.now()) / 1000);
      patchData({ timerEndAt: null, timerPausedLeft: left });
    } else {
      const dur =
        data.timerPausedLeft !== null && data.timerPausedLeft > 0.1
          ? data.timerPausedLeft
          : durationSeconds;
      patchData({
        timerTotal: durationSeconds,
        timerEndAt: Date.now() + dur * 1000,
        timerPausedLeft: null,
      });
    }
  };

  const handleResetTimer = (durationSeconds: number) => {
    patchData({
      timerTotal: durationSeconds,
      timerEndAt: null,
      timerPausedLeft: null,
    });
  };

  const [hostReveal, setHostReveal] = useState(false);
  const hideSpoilers = (state.mirrorMode || !hostReveal) && !data.revealed;

  return (
    <div className="flex flex-col gap-4 text-white">
      {/* 1. Age Tier Switcher + YAY! Celebrate */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black tracking-widest text-[#F5C542] uppercase">
            <Sparkles className="h-4 w-4" />
            Kids Corner · Just For Fun Prize Challenges
            {state.mirrorMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/35 px-2.5 py-0.5 text-[11px] font-bold text-rose-200 normal-case">
                <EyeOff className="h-3 w-3" /> Mirror Mode
              </span>
            )}
          </div>

          <button
            onClick={handleYayCelebrate}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 via-[#F5C542] to-amber-400 px-4 py-2 text-xs font-black tracking-wide text-[#0B1026] shadow-[0_0_20px_rgba(245,197,66,0.45)] transition hover:brightness-110 active:scale-95"
          >
            <PartyPopper className="h-4 w-4" />
            🎉 CHEER &amp; CONFETTI!
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            onClick={() => handleSelectTier('little')}
            className={`flex flex-col items-start rounded-xl border-2 px-4 py-3 text-left transition ${
              !isTeen
                ? 'border-emerald-300 bg-gradient-to-r from-emerald-500/35 to-amber-400/20 shadow-[0_0_20px_rgba(52,211,153,0.3)]'
                : 'border-white/10 bg-white/5 hover:bg-white/10'
            }`}
          >
            <span className="text-base font-black text-white">⭐ Little Elves · Age 7</span>
            <span className="text-xs font-semibold text-emerald-200">
              6 Games · Dino/Hero Quiz, True/Silly, Odd One Out, I Spy, Riddles &amp; Charades
            </span>
          </button>

          <button
            onClick={() => handleSelectTier('teen')}
            className={`flex flex-col items-start rounded-xl border-2 px-4 py-3 text-left transition ${
              isTeen
                ? 'border-violet-300 bg-gradient-to-r from-violet-500/35 to-cyan-400/25 shadow-[0_0_20px_rgba(167,139,250,0.35)]'
                : 'border-white/10 bg-white/5 hover:bg-white/10'
            }`}
          >
            <span className="text-base font-black text-white">⚡ Teen Challenge · Age 14</span>
            <span className="text-xs font-semibold text-violet-200">
              6 Games · Higher/Lower, Emoji Decode, Fact or Cap, Trivia, 5-Sec &amp; WYR
            </span>
          </button>
        </div>
      </div>

      {/* 2. Solo Prize Challenge Controller */}
      <div
        className={`glass-panel rounded-2xl border p-4 transition ${
          prizeUnlocked ? 'border-[#F5C542] bg-[#F5C542]/10' : 'border-white/10'
        }`}
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gift className="h-4 w-4 text-[#F5C542]" />
            <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
              {isTeen ? 'Age 14 Prize Challenge' : 'Age 7 Prize Challenge'}
            </span>
            {prizeUnlocked && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C542] px-2.5 py-0.5 text-[10px] font-black text-[#0B1026] uppercase">
                <Trophy className="h-3 w-3" /> PRIZE UNLOCKED!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase">Prize Goal:</span>
            <input
              type="number"
              min={50}
              step={50}
              value={currentGoal}
              onChange={(e) => handleGoalChange(e.target.value)}
              className="font-mono-score w-20 rounded-lg border border-white/15 bg-[#070A1A] px-2 py-1 text-center text-xs font-bold text-[#FFE28A] focus:border-[#F5C542] focus:outline-none"
            />
            <span className="text-xs font-bold text-slate-400">pts</span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-3 flex items-center gap-3">
          <span className="font-mono-score text-lg font-black text-[#F5C542]">
            {currentScore.toLocaleString()} / {currentGoal.toLocaleString()}
          </span>
          <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-white/10">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                prizeUnlocked
                  ? 'bg-gradient-to-r from-[#F5C542] to-emerald-400'
                  : 'bg-gradient-to-r from-emerald-500 to-[#F5C542]'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-xs font-bold text-slate-300">{progressPct}%</span>
        </div>

        {/* Quick Point Award Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => adjustChallengeScore(100)}
            className="flex-1 rounded-xl bg-gradient-to-r from-[#25A168] to-[#1B7A4E] px-4 py-2.5 text-sm font-black text-white shadow transition hover:brightness-110 active:scale-95"
          >
            ✅ Got It! (+100 pts)
          </button>
          <button
            type="button"
            onClick={() => adjustChallengeScore(50)}
            className="rounded-xl bg-[#F5C542]/20 px-4 py-2.5 text-xs font-black text-[#FFE28A] transition hover:bg-[#F5C542]/35 active:scale-95"
          >
            ⭐ Bonus (+50)
          </button>
          <button
            type="button"
            onClick={() => adjustChallengeScore(-50)}
            className="rounded-xl bg-rose-500/20 px-3 py-2.5 text-xs font-black text-rose-300 transition hover:bg-rose-500/35"
          >
            -50
          </button>
          <button
            type="button"
            onClick={handleResetChallenge}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-xs font-bold text-slate-300 hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </div>
      </div>

      {/* 3. Sub-Game Selector + Card Controls */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {!isTeen
            ? LITTLE_MODES.map((m) => (
                <button
                  key={m}
                  onClick={() => handleSelectLittleMode(m)}
                  className={`rounded-xl border px-3 py-2 text-xs font-black transition ${
                    data.littleMode === m
                      ? 'border-emerald-300 bg-emerald-500/25 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {LITTLE_MODE_LABELS[m]}
                </button>
              ))
            : TEEN_MODES.map((m) => (
                <button
                  key={m}
                  onClick={() => handleSelectTeenMode(m)}
                  className={`rounded-xl border px-3 py-2 text-xs font-black transition ${
                    data.teenMode === m
                      ? 'border-violet-300 bg-violet-500/25 text-white'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {TEEN_MODE_LABELS[m]}
                </button>
              ))}
        </div>

        {/* Navigation Row */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-y border-white/10 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => handleStep(-1)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold hover:bg-white/15"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <span className="font-mono-score px-2 text-xs font-black text-[#F5C542]">
              Card {activeMeta.index + 1} / {activeMeta.length}
            </span>
            <button
              onClick={() => handleStep(1)}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold hover:bg-white/15"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
            <button
              onClick={handleRandom}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/15"
            >
              <Shuffle className="h-3.5 w-3.5" /> Random
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
            <button
              onClick={() => {
                patchData({ revealed: !data.revealed, timerEndAt: null });
                playSfx(data.revealed ? 'pop' : 'reveal');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-4 py-2 text-xs font-black text-[#0B1026] shadow transition hover:brightness-110 active:scale-95"
            >
              <Eye className="h-4 w-4" />
              {data.revealed ? 'Hide Answer' : 'Reveal Answer on TV'}
            </button>
          </div>
        </div>

        {/* ===== ACTIVE CARD HOST CHEAT SHEET ===== */}

        {/* LITTLE: QUIZ */}
        {!isTeen && data.littleMode === 'quiz' && (() => {
          const item = LITTLE_QUIZ[activeMeta.index];
          return (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-xs font-bold text-emerald-300 uppercase">{item.category}</div>
              <div className="text-base font-black text-white">{item.question}</div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {item.options.map((opt, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      !hideSpoilers && idx === item.correctIndex
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}: {opt}
                    {!hideSpoilers && idx === item.correctIndex && (
                      <Check className="ml-1 inline h-3.5 w-3.5 text-emerald-300" />
                    )}
                  </div>
                ))}
              </div>
              {!hideSpoilers && (
                <div className="pt-1 text-xs text-amber-200/90">⭐ {item.funFact}</div>
              )}
            </div>
          );
        })()}

        {/* LITTLE: TRUE OR SILLY */}
        {!isTeen && data.littleMode === 'true-false' && (() => {
          const item = LITTLE_TRUE_FALSE[activeMeta.index];
          return (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-xs font-bold text-amber-300 uppercase">{item.category}</div>
              <div className="text-base font-black text-white">“{item.statement}”</div>
              {!hideSpoilers && (
                <div className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-emerald-200">
                  Answer: {item.explanation}
                </div>
              )}
            </div>
          );
        })()}

        {/* LITTLE: ODD ONE OUT */}
        {!isTeen && data.littleMode === 'odd-one-out' && (() => {
          const item = LITTLE_ODD_ONE_OUT[activeMeta.index];
          return (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-base font-black text-white">{item.prompt}</div>
              <div className="flex flex-wrap gap-2">
                {item.items.map((opt, idx) => (
                  <span
                    key={idx}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      !hideSpoilers && idx === item.oddIndex
                        ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    {opt.emoji} {opt.label}
                  </span>
                ))}
              </div>
              {!hideSpoilers && (
                <div className="text-xs font-bold text-emerald-200">🎯 {item.reason}</div>
              )}
            </div>
          );
        })()}

        {/* LITTLE: I SPY */}
        {!isTeen && data.littleMode === 'ispy' && (() => {
          const item = JUNIOR_ISPY[activeMeta.index];
          return (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-base font-black text-white">
                {item.targetEmoji} {item.title}
              </div>
              {!hideSpoilers && (
                <div className="text-sm font-black text-[#FFE28A]">
                  Correct Count: {item.correctCount} {item.targetName}
                </div>
              )}
            </div>
          );
        })()}

        {/* LITTLE: RIDDLES */}
        {!isTeen && data.littleMode === 'riddles' && (() => {
          const item = JUNIOR_RIDDLES[activeMeta.index];
          return (
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-base font-black text-white">“{item.riddle}”</div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    patchData({ hintVisible: !data.hintVisible });
                    playSfx('pop');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {data.hintVisible ? 'Hide Hint on TV' : 'Show Hint on TV'}
                </button>
                {!hideSpoilers && (
                  <span className="text-xs font-bold text-emerald-300">
                    Answer: {item.emoji} {item.answer} (Hint: {item.hint})
                  </span>
                )}
              </div>
            </div>
          );
        })()}

        {/* LITTLE: CHARADES */}
        {!isTeen && data.littleMode === 'charades' && (() => {
          const item = JUNIOR_CHARADES[activeMeta.index];
          return (
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-xs font-bold text-amber-300 uppercase">
                Secret Prompt (Whisper to him to act out!)
              </div>
              <div className="text-lg font-black text-white">
                {hideSpoilers ? '🙈 Masked in Mirror Mode' : `${item.emoji} ${item.prompt}`}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleStartPauseTimer(45)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-[#0B1026]"
                >
                  <Timer className="h-4 w-4" />
                  {data.timerEndAt ? `Pause (${secondsLeft}s)` : `Start 45s (${secondsLeft}s)`}
                </button>
                <button
                  onClick={() => handleResetTimer(45)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              </div>
            </div>
          );
        })()}

        {/* TEEN: HIGHER OR LOWER */}
        {isTeen && data.teenMode === 'higher-lower' && (() => {
          const item = TEEN_HIGHER_LOWER[activeMeta.index];
          return (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-xs font-bold text-violet-300 uppercase">
                {item.category} • {item.prompt}
              </div>
              <div className="text-sm font-bold text-white">
                Benchmark: <span className="text-[#F5C542]">{item.anchorLabel}</span> ({item.anchorValue})
              </div>
              <div className="text-sm font-bold text-white">
                Challenger: <span className="text-cyan-300">{item.challengerLabel}</span>
              </div>
              {!hideSpoilers && (
                <div className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs font-black text-emerald-200">
                  Answer: {item.answer.toUpperCase()} ({item.challengerValue}) — {item.funFact}
                </div>
              )}
            </div>
          );
        })()}

        {/* TEEN: EMOJI DECODE */}
        {isTeen && data.teenMode === 'emoji-decode' && (() => {
          const item = TEEN_EMOJI_DECODE[activeMeta.index];
          return (
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-xs font-bold text-cyan-300 uppercase">{item.category}</div>
              <div className="text-3xl tracking-widest">{item.emojis}</div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    patchData({ hintVisible: !data.hintVisible });
                    playSfx('pop');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/40 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  {data.hintVisible ? 'Hide Hint' : 'Show Hint on TV'}
                </button>
                {!hideSpoilers && (
                  <span className="text-xs font-black text-emerald-300">
                    Answer: {item.answer} (Hint: {item.hint})
                  </span>
                )}
              </div>
            </div>
          );
        })()}

        {/* TEEN: FACT OR CAP */}
        {isTeen && data.teenMode === 'fact-or-cap' && (() => {
          const item = TEEN_FACT_OR_CAP[activeMeta.index];
          return (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-xs font-bold text-indigo-300 uppercase">{item.category}</div>
              <div className="text-base font-black text-white">“{item.statement}”</div>
              {!hideSpoilers && (
                <div className="rounded-lg bg-white/5 px-3 py-2 text-xs font-bold text-emerald-200">
                  {item.explanation}
                </div>
              )}
            </div>
          );
        })()}

        {/* TEEN: TRIVIA */}
        {isTeen && data.teenMode === 'trivia' && (() => {
          const item = TEEN_TRIVIA[activeMeta.index];
          return (
            <div className="space-y-2 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-xs font-bold text-violet-300 uppercase">{item.category}</div>
              <div className="text-base font-black text-white">{item.question}</div>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {item.options.map((opt, idx) => (
                  <div
                    key={idx}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-bold ${
                      !hideSpoilers && idx === item.correctIndex
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-300'
                    }`}
                  >
                    {OPTION_LETTERS[idx]}: {opt}
                    {!hideSpoilers && idx === item.correctIndex && (
                      <Check className="ml-1 inline h-3.5 w-3.5 text-emerald-300" />
                    )}
                  </div>
                ))}
              </div>
              {!hideSpoilers && (
                <div className="pt-1 text-xs text-amber-200/90">⚡ {item.funFact}</div>
              )}
            </div>
          );
        })()}

        {/* TEEN: 5-SECOND RULE */}
        {isTeen && data.teenMode === 'five-second' && (() => {
          const item = TEEN_FIVE_SECOND[activeMeta.index];
          return (
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="text-base font-black text-white">{item.prompt}</div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleStartPauseTimer(5)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-4 py-2 text-xs font-black text-white"
                >
                  <Timer className="h-4 w-4" />
                  {data.timerEndAt ? `Pause (${secondsLeft}s)` : `GO! 5s Timer (${secondsLeft}s)`}
                </button>
                <button
                  onClick={() => handleResetTimer(5)}
                  className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset 5s
                </button>
              </div>
            </div>
          );
        })()}

        {/* TEEN: WOULD YOU RATHER */}
        {isTeen && data.teenMode === 'wyr' && (() => {
          const item = TEEN_WOULD_YOU_RATHER[activeMeta.index];
          return (
            <div className="space-y-3 rounded-xl border border-white/10 bg-[#070A1A]/75 p-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <button
                  onClick={() => {
                    patchData({ wyrVotesA: data.wyrVotesA + 1 });
                    playSfx('pop');
                  }}
                  className="flex items-center justify-between rounded-xl border border-cyan-400/40 bg-cyan-500/15 px-3.5 py-2.5 text-left text-xs font-bold text-cyan-100 hover:bg-cyan-500/25"
                >
                  <span>
                    {item.emojiA} {item.optionA}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-score text-sm font-black">
                    <ThumbsUp className="h-3.5 w-3.5" /> {data.wyrVotesA}
                  </span>
                </button>
                <button
                  onClick={() => {
                    patchData({ wyrVotesB: data.wyrVotesB + 1 });
                    playSfx('pop');
                  }}
                  className="flex items-center justify-between rounded-xl border border-rose-400/40 bg-rose-500/15 px-3.5 py-2.5 text-left text-xs font-bold text-rose-100 hover:bg-rose-500/25"
                >
                  <span>
                    {item.emojiB} {item.optionB}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono-score text-sm font-black">
                    <ThumbsUp className="h-3.5 w-3.5" /> {data.wyrVotesB}
                  </span>
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};

export default KidsCornerHost;
