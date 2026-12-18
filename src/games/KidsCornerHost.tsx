import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  PartyPopper,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  ThumbsUp,
  Timer,
  Volume2,
} from 'lucide-react';
import {
  JUNIOR_CHARADES,
  JUNIOR_ISPY,
  JUNIOR_RIDDLES,
  TEEN_FIVE_SECOND,
  TEEN_TRIVIA,
  TEEN_WOULD_YOU_RATHER,
  TODDLER_COLORS,
  TODDLER_PEEKABOO,
} from '../data/kidsGames';
import {
  DEFAULT_KIDS_CORNER_DATA,
  type AgeTier,
  type JuniorSubMode,
  type KidsCornerData,
  type KidsCornerProps,
  type TeenSubMode,
  type ToddlerSubMode,
} from './KidsCornerTV';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function safeIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

export const KidsCornerHost: React.FC<KidsCornerProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: KidsCornerData = {
    ...DEFAULT_KIDS_CORNER_DATA,
    ...(state.gameData?.kidsCorner || {}),
  };

  const patchData = (patch: Partial<KidsCornerData>) => {
    updateGameData({
      kidsCorner: {
        ...data,
        ...patch,
      },
    });
  };

  // Timer audio driver (for Junior Charades 45s & Teen 5-Second Rule 5s)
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
          playSfx('buzzer');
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
    if (data.ageTier === 'toddler') {
      if (data.toddlerMode === 'peekaboo') {
        return {
          key: 'peekabooIndex' as const,
          length: TODDLER_PEEKABOO.length,
          index: safeIndex(data.peekabooIndex, TODDLER_PEEKABOO.length),
          defaultTimer: 45,
        };
      }
      return {
        key: 'colorsIndex' as const,
        length: TODDLER_COLORS.length,
        index: safeIndex(data.colorsIndex, TODDLER_COLORS.length),
        defaultTimer: 45,
      };
    }
    if (data.ageTier === 'junior') {
      if (data.juniorMode === 'ispy') {
        return {
          key: 'ispyIndex' as const,
          length: JUNIOR_ISPY.length,
          index: safeIndex(data.ispyIndex, JUNIOR_ISPY.length),
          defaultTimer: 45,
        };
      }
      if (data.juniorMode === 'charades') {
        return {
          key: 'charadesIndex' as const,
          length: JUNIOR_CHARADES.length,
          index: safeIndex(data.charadesIndex, JUNIOR_CHARADES.length),
          defaultTimer: 45,
        };
      }
      return {
        key: 'riddlesIndex' as const,
        length: JUNIOR_RIDDLES.length,
        index: safeIndex(data.riddlesIndex, JUNIOR_RIDDLES.length),
        defaultTimer: 45,
      };
    }
    if (data.teenMode === 'trivia') {
      return {
        key: 'triviaIndex' as const,
        length: TEEN_TRIVIA.length,
        index: safeIndex(data.triviaIndex, TEEN_TRIVIA.length),
        defaultTimer: 15,
      };
    }
    if (data.teenMode === 'wyr') {
      return {
        key: 'wyrIndex' as const,
        length: TEEN_WOULD_YOU_RATHER.length,
        index: safeIndex(data.wyrIndex, TEEN_WOULD_YOU_RATHER.length),
        defaultTimer: 15,
      };
    }
    return {
      key: 'fiveSecondIndex' as const,
      length: TEEN_FIVE_SECOND.length,
      index: safeIndex(data.fiveSecondIndex, TEEN_FIVE_SECOND.length),
      defaultTimer: 5,
    };
  }, [data]);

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

  const handleSelectToddlerMode = (mode: ToddlerSubMode) => {
    patchData({
      toddlerMode: mode,
      ...resetRoundState(45),
    });
    playSfx('pop');
  };

  const handleSelectJuniorMode = (mode: JuniorSubMode) => {
    patchData({
      juniorMode: mode,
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

  // Big "YAY! CHEER & CONFETTI!" button for celebrating Little Elves anytime
  const handleYayCelebrate = () => {
    playSfx('cheer');
    triggerConfetti();
    patchData({ cheerBurstId: Date.now() });
  };

  // Timer controls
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

  const hideSpoilers = state.mirrorMode && !data.revealed;

  return (
    <div className="flex flex-col gap-4 text-white">
      {/* 1. Age Tier Tabs + Always-Handy YAY! Cheer Button */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black tracking-widest text-[#F5C542] uppercase">
            <Sparkles className="h-4 w-4" />
            Choose Age Tier
            {state.mirrorMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/35 px-2.5 py-0.5 text-[11px] font-bold text-rose-200 normal-case">
                <EyeOff className="h-3 w-3" /> Mirror Mode
              </span>
            )}
          </div>

          <button
            onClick={handleYayCelebrate}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-amber-400 to-emerald-400 px-4 py-2 text-xs font-black tracking-wide text-[#0B1026] shadow-[0_0_20px_rgba(245,197,66,0.45)] transition hover:brightness-110 active:scale-95"
          >
            <PartyPopper className="h-4 w-4" />
            🎉 YAY! CHEER &amp; CONFETTI!
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
          <button
            onClick={() => handleSelectTier('toddler')}
            className={`flex flex-col items-start rounded-xl border-2 px-4 py-3 text-left transition ${
              data.ageTier === 'toddler'
                ? 'border-pink-300 bg-gradient-to-r from-pink-500/35 to-amber-400/25 shadow-[0_0_20px_rgba(244,114,182,0.3)]'
                : 'border-white/10 bg-white/5 hover:bg-white/10'
            }`}
          >
            <span className="text-base font-black text-white">🧸 Little Elves</span>
            <span className="text-xs font-semibold text-pink-200">Ages 2–3 · Peek-a-Boo &amp; Colors</span>
          </button>

          <button
            onClick={() => handleSelectTier('junior')}
            className={`flex flex-col items-start rounded-xl border-2 px-4 py-3 text-left transition ${
              data.ageTier === 'junior'
                ? 'border-emerald-300 bg-gradient-to-r from-emerald-500/35 to-teal-400/25 shadow-[0_0_20px_rgba(52,211,153,0.3)]'
                : 'border-white/10 bg-white/5 hover:bg-white/10'
            }`}
          >
            <span className="text-base font-black text-white">⭐ Junior Elves</span>
            <span className="text-xs font-semibold text-emerald-200">Ages 5–7 · I Spy, Charades &amp; Riddles</span>
          </button>

          <button
            onClick={() => handleSelectTier('teen')}
            className={`flex flex-col items-start rounded-xl border-2 px-4 py-3 text-left transition ${
              data.ageTier === 'teen'
                ? 'border-violet-300 bg-gradient-to-r from-violet-500/35 to-cyan-400/25 shadow-[0_0_20px_rgba(167,139,250,0.3)]'
                : 'border-white/10 bg-white/5 hover:bg-white/10'
            }`}
          >
            <span className="text-base font-black text-white">⚡ Teen Challenge</span>
            <span className="text-xs font-semibold text-violet-200">Ages 12–14 · Trivia, WYR &amp; 5-Sec Rule</span>
          </button>
        </div>

        {/* Sub-Mode Switcher */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          {data.ageTier === 'toddler' && (
            <>
              <button
                onClick={() => handleSelectToddlerMode('peekaboo')}
                className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                  data.toddlerMode === 'peekaboo'
                    ? 'bg-pink-500 text-white shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                🎁 Peek-a-Boo &amp; Sound Match
              </button>
              <button
                onClick={() => handleSelectToddlerMode('colors')}
                className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                  data.toddlerMode === 'colors'
                    ? 'bg-pink-500 text-white shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                🎨 Find the Color
              </button>
            </>
          )}

          {data.ageTier === 'junior' && (
            <>
              <button
                onClick={() => handleSelectJuniorMode('ispy')}
                className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                  data.juniorMode === 'ispy'
                    ? 'bg-emerald-500 text-[#0B1026] shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                🔍 I Spy &amp; Count
              </button>
              <button
                onClick={() => handleSelectJuniorMode('charades')}
                className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                  data.juniorMode === 'charades'
                    ? 'bg-emerald-500 text-[#0B1026] shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                🎭 Silly Kid Charades
              </button>
              <button
                onClick={() => handleSelectJuniorMode('riddles')}
                className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                  data.juniorMode === 'riddles'
                    ? 'bg-emerald-500 text-[#0B1026] shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                💡 Picture Riddles
              </button>
            </>
          )}

          {data.ageTier === 'teen' && (
            <>
              <button
                onClick={() => handleSelectTeenMode('trivia')}
                className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                  data.teenMode === 'trivia'
                    ? 'bg-violet-500 text-white shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                🎮 Pop Culture &amp; Gaming Trivia
              </button>
              <button
                onClick={() => handleSelectTeenMode('wyr')}
                className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                  data.teenMode === 'wyr'
                    ? 'bg-violet-500 text-white shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                🔥 Would You Rather
              </button>
              <button
                onClick={() => handleSelectTeenMode('five-second')}
                className={`rounded-lg px-3.5 py-2 text-xs font-extrabold transition ${
                  data.teenMode === 'five-second'
                    ? 'bg-violet-500 text-white shadow'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                ⏱️ 5-Second Rule
              </button>
            </>
          )}
        </div>
      </div>

      {/* 2. Active Card Preview + Navigation + Mode Controls */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        {/* Card Counter + Prev / Random / Next */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm font-semibold text-slate-300">
            Card{' '}
            <span className="font-mono-score font-bold text-[#F5C542]">
              {activeMeta.index + 1}
            </span>{' '}
            of{' '}
            <span className="font-mono-score font-bold text-white">
              {activeMeta.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleStep(-1)}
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
              onClick={() => handleStep(1)}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* --- TODDLER: PEEK-A-BOO --- */}
        {data.ageTier === 'toddler' && data.toddlerMode === 'peekaboo' && (() => {
          const item = TODDLER_PEEKABOO[activeMeta.index];
          return (
            <div className="space-y-4">
              <div className="rounded-xl border border-pink-400/30 bg-[#070A1A]/75 p-4">
                <div className="text-xs font-black tracking-wider text-pink-300 uppercase">
                  Prompt on TV
                </div>
                <div className="mt-1 text-xl font-black text-white">{item.prompt}</div>
                <div className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 px-3 py-0.5 text-sm font-bold text-[#FFE28A]">
                  <Volume2 className="h-3.5 w-3.5" /> Sound Clue: {item.soundClue}
                </div>

                {!hideSpoilers ? (
                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                    <span className="text-4xl">{item.bigEmoji}</span>
                    <div>
                      <div className="text-base font-black text-emerald-300">
                        Inside Box: {item.revealName}
                      </div>
                      <div className="text-xs text-slate-300">{item.celebration}</div>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200">
                    🔒 Mirror Mode active — surprise hidden until reveal!
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => {
                    patchData({ revealed: true });
                    playSfx('pop');
                    window.setTimeout(() => playSfx('cheer'), 180);
                    triggerConfetti();
                  }}
                  disabled={data.revealed}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-amber-400 to-pink-500 px-5 py-4 text-base font-black text-[#0B1026] shadow-[0_0_25px_rgba(244,114,182,0.45)] transition hover:brightness-110 disabled:opacity-50"
                >
                  <Sparkles className="h-5 w-5" />
                  {data.revealed ? 'PEEK-A-BOO REVEALED!' : '🎁 PEEK-A-BOO REVEAL!'}
                </button>

                <button
                  onClick={handleYayCelebrate}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 px-5 py-4 text-base font-black text-[#0B1026] shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  <PartyPopper className="h-5 w-5" />
                  🎉 YAY! CHEER &amp; CONFETTI!
                </button>
              </div>
            </div>
          );
        })()}

        {/* --- TODDLER: COLORS --- */}
        {data.ageTier === 'toddler' && data.toddlerMode === 'colors' && (() => {
          const item = TODDLER_COLORS[activeMeta.index];
          return (
            <div className="space-y-4">
              <div className="flex items-center gap-4 rounded-xl border border-white/15 bg-[#070A1A]/75 p-4">
                <div
                  className="h-14 w-14 shrink-0 rounded-2xl border-2 border-white/80 shadow-lg"
                  style={{ backgroundColor: item.colorHex }}
                />
                <div>
                  <div className="text-xl font-black text-white">{item.colorName}</div>
                  <div className="text-sm text-slate-300">{item.prompt}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {item.items.map((thing, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm font-bold"
                  >
                    <span className="text-2xl">{thing.emoji}</span>
                    <span>{thing.label}</span>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => {
                    patchData({ revealed: true });
                    playSfx('pop');
                    window.setTimeout(() => playSfx('cheer'), 180);
                    triggerConfetti();
                  }}
                  disabled={data.revealed}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-5 py-4 text-base font-black text-[#0B1026] shadow-lg transition hover:brightness-110 disabled:opacity-50"
                >
                  <Eye className="h-5 w-5" />
                  {data.revealed ? 'ITEMS SHOWN!' : '🎨 SHOW MATCHING ITEMS!'}
                </button>

                <button
                  onClick={handleYayCelebrate}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-pink-500 via-amber-400 to-emerald-400 px-5 py-4 text-base font-black text-[#0B1026] shadow-lg transition hover:brightness-110 active:scale-95"
                >
                  <PartyPopper className="h-5 w-5" />
                  🎉 YAY! CHEER &amp; CONFETTI!
                </button>
              </div>
            </div>
          );
        })()}

        {/* --- JUNIOR: I SPY --- */}
        {data.ageTier === 'junior' && data.juniorMode === 'ispy' && (() => {
          const item = JUNIOR_ISPY[activeMeta.index];
          const actualCount = item.grid.filter((e) => e === item.targetEmoji).length;
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/30 bg-[#070A1A]/75 p-4">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{item.targetEmoji}</span>
                  <div>
                    <div className="text-lg font-black text-white">{item.title}</div>
                    <div className="text-sm text-slate-300">
                      Target: {item.targetEmoji} {item.targetName} (24-emoji 6×4 grid)
                    </div>
                  </div>
                </div>

                {!hideSpoilers ? (
                  <div className="rounded-xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-2 text-center">
                    <div className="text-[11px] font-bold tracking-wider text-[#FFE28A] uppercase">
                      Exact Count
                    </div>
                    <div className="font-mono-score text-2xl font-black text-white">
                      {actualCount}
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200">
                    🔒 Count hidden (Mirror Mode)
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  patchData({ revealed: true });
                  playSfx('cheer');
                  triggerConfetti();
                }}
                disabled={data.revealed}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-4 text-base font-black text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.4)] transition hover:brightness-110 disabled:opacity-50"
              >
                <Sparkles className="h-5 w-5" />
                {data.revealed ? 'TARGETS HIGHLIGHTED!' : '✨ REVEAL & HIGHLIGHT TARGETS'}
              </button>
            </div>
          );
        })()}

        {/* --- JUNIOR: CHARADES --- */}
        {data.ageTier === 'junior' && data.juniorMode === 'charades' && (() => {
          const item = JUNIOR_CHARADES[activeMeta.index];
          return (
            <div className="space-y-4">
              <div className="rounded-xl border border-emerald-400/30 bg-[#070A1A]/75 p-4">
                {!hideSpoilers ? (
                  <div className="flex items-start gap-3">
                    <span className="text-5xl">{item.emoji}</span>
                    <div>
                      <div className="text-xs font-black tracking-wider text-emerald-300 uppercase">
                        Whisper This to the Actor
                      </div>
                      <div className="text-xl font-black text-white">{item.prompt}</div>
                      <div className="mt-1 text-sm text-amber-200">
                        💡 Acting Tip: {item.hint}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-2 text-center text-sm font-bold text-rose-200">
                    🔒 Mirror Mode active — Charades prompt hidden until revealed!
                  </div>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <button
                  onClick={() => handleStartPauseTimer(45)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black transition ${
                    data.timerEndAt
                      ? 'bg-amber-500 text-[#0B1026] hover:bg-amber-400'
                      : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
                  }`}
                >
                  {data.timerEndAt ? (
                    <>
                      <Pause className="h-4 w-4" /> Pause ({secondsLeft}s)
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" /> Start 45s ({secondsLeft}s)
                    </>
                  )}
                </button>

                <button
                  onClick={() => handleResetTimer(45)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-bold text-slate-200 hover:bg-white/15"
                >
                  <RotateCcw className="h-4 w-4" /> Reset 45s
                </button>

                <button
                  onClick={() => {
                    patchData({
                      revealed: true,
                      timerEndAt: null,
                      timerPausedLeft: secondsLeft,
                    });
                    playSfx('cheer');
                    triggerConfetti();
                  }}
                  disabled={data.revealed}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-4 py-3 text-sm font-black text-[#0B1026] hover:brightness-110 disabled:opacity-50"
                >
                  <Eye className="h-4 w-4" />
                  {data.revealed ? 'REVEALED!' : 'REVEAL ON TV'}
                </button>
              </div>
            </div>
          );
        })()}

        {/* --- JUNIOR: RIDDLES --- */}
        {data.ageTier === 'junior' && data.juniorMode === 'riddles' && (() => {
          const item = JUNIOR_RIDDLES[activeMeta.index];
          return (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-400/30 bg-[#070A1A]/75 p-4">
                <div className="text-lg font-bold text-white">&ldquo;{item.riddle}&rdquo;</div>
                <div className="mt-2 text-sm text-sky-200">
                  💡 Hint: {item.hint}
                </div>
                {!hideSpoilers ? (
                  <div className="mt-3 flex items-center gap-2.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 py-2">
                    <span className="text-2xl">{item.emoji}</span>
                    <span className="text-base font-black text-emerald-200">
                      Answer: {item.answer}
                    </span>
                  </div>
                ) : (
                  <div className="mt-3 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-200">
                    🔒 Answer hidden (Mirror Mode)
                  </div>
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  onClick={() => {
                    patchData({ hintVisible: !data.hintVisible });
                    playSfx('pop');
                  }}
                  className={`flex items-center justify-center gap-2 rounded-xl border px-4 py-3.5 text-sm font-extrabold transition ${
                    data.hintVisible
                      ? 'border-sky-300 bg-sky-500/30 text-sky-100'
                      : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Lightbulb className="h-4 w-4" />
                  {data.hintVisible ? 'Hide Hint on TV' : 'Show Hint on TV'}
                </button>

                <button
                  onClick={() => {
                    patchData({ revealed: true });
                    playSfx('cheer');
                    triggerConfetti();
                  }}
                  disabled={data.revealed}
                  className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-5 py-3.5 text-sm font-black text-[#0B1026] hover:brightness-110 disabled:opacity-50"
                >
                  <Eye className="h-4 w-4" />
                  {data.revealed ? 'ANSWER REVEALED!' : 'REVEAL ANSWER'}
                </button>
              </div>
            </div>
          );
        })()}

        {/* --- TEEN: TRIVIA --- */}
        {data.ageTier === 'teen' && data.teenMode === 'trivia' && (() => {
          const item = TEEN_TRIVIA[activeMeta.index];
          return (
            <div className="space-y-4">
              <div className="rounded-xl border border-violet-400/30 bg-[#070A1A]/75 p-4">
                <span className="rounded-md bg-violet-500/25 px-2.5 py-0.5 text-xs font-bold text-violet-200">
                  {item.category}
                </span>
                <div className="mt-2 text-lg font-bold text-white">{item.question}</div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {item.options.map((opt, idx) => {
                    const isCorrect = idx === item.correctIndex;
                    const showSecret = isCorrect && !hideSpoilers;
                    return (
                      <div
                        key={idx}
                        className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold ${
                          showSecret
                            ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100'
                            : 'border-white/10 bg-white/5 text-slate-200'
                        }`}
                      >
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-xs font-black ${
                            showSecret
                              ? 'bg-emerald-400 text-[#0B1026]'
                              : 'bg-white/10 text-[#F5C542]'
                          }`}
                        >
                          {OPTION_LETTERS[idx]}
                        </span>
                        <span className="flex-1">{opt}</span>
                        {showSecret && <Check className="h-4 w-4 text-emerald-300" />}
                      </div>
                    );
                  })}
                </div>

                {!hideSpoilers && (
                  <div className="mt-3 rounded-lg border border-cyan-400/25 bg-cyan-500/10 px-3 py-2 text-xs text-cyan-100">
                    <span className="font-bold text-[#FFE28A]">Fun Fact:</span> {item.funFact}
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  patchData({ revealed: true });
                  playSfx('ding');
                  triggerConfetti();
                }}
                disabled={data.revealed}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 px-6 py-4 text-base font-black text-[#0B1026] shadow-lg transition hover:brightness-110 disabled:opacity-50"
              >
                <Eye className="h-5 w-5" />
                {data.revealed ? 'ANSWER & FUN FACT REVEALED!' : 'REVEAL ANSWER & FUN FACT'}
              </button>
            </div>
          );
        })()}

        {/* --- TEEN: WOULD YOU RATHER --- */}
        {data.ageTier === 'teen' && data.teenMode === 'wyr' && (() => {
          const item = TEEN_WOULD_YOU_RATHER[activeMeta.index];
          return (
            <div className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-cyan-400/40 bg-cyan-950/35 p-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-cyan-400 px-2 py-0.5 text-xs font-black text-[#0B1026]">
                      OPTION A
                    </span>
                    <span className="font-mono-score text-lg font-black text-cyan-200">
                      {data.wyrVotesA} votes
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <span className="text-3xl">{item.emojiA}</span>
                    <span className="text-sm font-bold text-white">{item.optionA}</span>
                  </div>
                  <button
                    onClick={() => {
                      patchData({ wyrVotesA: data.wyrVotesA + 1 });
                      playSfx('pop');
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-black text-[#0B1026] hover:bg-cyan-400 active:scale-95"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> +1 Vote for A
                  </button>
                </div>

                <div className="rounded-xl border border-fuchsia-400/40 bg-fuchsia-950/35 p-4">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-fuchsia-400 px-2 py-0.5 text-xs font-black text-[#0B1026]">
                      OPTION B
                    </span>
                    <span className="font-mono-score text-lg font-black text-fuchsia-200">
                      {data.wyrVotesB} votes
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2.5">
                    <span className="text-3xl">{item.emojiB}</span>
                    <span className="text-sm font-bold text-white">{item.optionB}</span>
                  </div>
                  <button
                    onClick={() => {
                      patchData({ wyrVotesB: data.wyrVotesB + 1 });
                      playSfx('pop');
                    }}
                    className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-fuchsia-500 px-3 py-2 text-xs font-black text-[#0B1026] hover:bg-fuchsia-400 active:scale-95"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" /> +1 Vote for B
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  onClick={() => patchData({ wyrVotesA: 0, wyrVotesB: 0 })}
                  className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-300 hover:bg-white/15"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset Votes
                </button>
              </div>
            </div>
          );
        })()}

        {/* --- TEEN: 5-SECOND RULE --- */}
        {data.ageTier === 'teen' && data.teenMode === 'five-second' && (() => {
          const item = TEEN_FIVE_SECOND[activeMeta.index];
          return (
            <div className="space-y-4">
              <div className="rounded-xl border border-violet-400/35 bg-[#070A1A]/75 p-4">
                <span className="rounded-md bg-amber-400/20 px-2.5 py-0.5 text-xs font-bold text-[#FFE28A]">
                  {item.category}
                </span>
                <div className="mt-2 text-xl font-black text-white">{item.prompt}</div>
                {!hideSpoilers && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-300">
                    <span className="font-bold text-emerald-300">Examples:</span>
                    {item.sampleAnswers.map((ans, idx) => (
                      <span
                        key={idx}
                        className="rounded-full bg-white/10 px-2.5 py-0.5 text-slate-100"
                      >
                        {ans}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid gap-2.5 sm:grid-cols-3">
                <button
                  onClick={() => handleStartPauseTimer(5)}
                  className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-black transition ${
                    data.timerEndAt
                      ? 'bg-amber-500 text-[#0B1026] hover:bg-amber-400'
                      : 'bg-gradient-to-r from-rose-500 to-amber-500 text-white hover:brightness-110'
                  }`}
                >
                  <Timer className="h-4 w-4" />
                  {data.timerEndAt ? `Pause (${secondsLeft}s)` : `GO! 5s Timer (${secondsLeft}s)`}
                </button>

                <button
                  onClick={() => handleResetTimer(5)}
                  className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-bold text-slate-200 hover:bg-white/15"
                >
                  <RotateCcw className="h-4 w-4" /> Reset 5s
                </button>

                <button
                  onClick={() => {
                    patchData({
                      revealed: !data.revealed,
                      timerEndAt: null,
                    });
                    playSfx('pop');
                  }}
                  className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-3.5 text-sm font-extrabold text-emerald-200 hover:bg-emerald-500/30"
                >
                  <Eye className="h-4 w-4" />
                  {data.revealed ? 'Hide Examples' : 'Show Examples'}
                </button>
              </div>
            </div>
          );
        })()}
      </div>

      {/* 3. Quick Award +100 pts (Available Across All 3 Age Tiers) */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-black tracking-widest text-[#F5C542] uppercase">
            <Award className="h-4 w-4" /> Quick Award +100 pts
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#070A1A]/75 px-3.5 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="text-2xl">{c.avatar}</span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-white">{c.name}</div>
                  <div className="font-mono-score text-xs text-slate-400">
                    {c.score.toLocaleString()} pts
                  </div>
                </div>
              </div>

              <button
                onClick={() => {
                  awardPoints(c.id, 100);
                  playSfx('ding');
                }}
                className="shrink-0 rounded-lg bg-[#1B7A4E] px-3 py-2 text-xs font-black text-white shadow transition hover:bg-[#25A168] active:scale-95"
              >
                +100 pts
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default KidsCornerHost;
