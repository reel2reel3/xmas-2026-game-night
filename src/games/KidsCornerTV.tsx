import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Lightbulb,
  PartyPopper,
  Sparkles,
  Zap,
} from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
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

export interface KidsCornerProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export type AgeTier = 'toddler' | 'junior' | 'teen';
export type ToddlerSubMode = 'peekaboo' | 'colors';
export type JuniorSubMode = 'ispy' | 'charades' | 'riddles';
export type TeenSubMode = 'trivia' | 'wyr' | 'five-second';

export interface KidsCornerData {
  ageTier: AgeTier;
  toddlerMode: ToddlerSubMode;
  juniorMode: JuniorSubMode;
  teenMode: TeenSubMode;
  peekabooIndex: number;
  colorsIndex: number;
  ispyIndex: number;
  charadesIndex: number;
  riddlesIndex: number;
  triviaIndex: number;
  wyrIndex: number;
  fiveSecondIndex: number;
  revealed: boolean;
  hintVisible: boolean;
  wyrVotesA: number;
  wyrVotesB: number;
  timerTotal: number;
  timerEndAt: number | null;
  timerPausedLeft: number | null;
  cheerBurstId: number;
}

export const DEFAULT_KIDS_CORNER_DATA: KidsCornerData = {
  ageTier: 'toddler',
  toddlerMode: 'peekaboo',
  juniorMode: 'ispy',
  teenMode: 'trivia',
  peekabooIndex: 0,
  colorsIndex: 0,
  ispyIndex: 0,
  charadesIndex: 0,
  riddlesIndex: 0,
  triviaIndex: 0,
  wyrIndex: 0,
  fiveSecondIndex: 0,
  revealed: false,
  hintVisible: false,
  wyrVotesA: 0,
  wyrVotesB: 0,
  timerTotal: 45,
  timerEndAt: null,
  timerPausedLeft: null,
  cheerBurstId: 0,
};

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

const LIGHT_COLOR_NAMES = new Set(['WHITE', 'YELLOW', 'GOLD']);

function safeItem<T>(list: T[], index: number): T {
  const len = list.length;
  if (len === 0) {
    throw new Error('KidsCorner data list is empty');
  }
  const normalized = ((index % len) + len) % len;
  return list[normalized];
}

export const KidsCornerTV: React.FC<KidsCornerProps> = ({ state }) => {
  const data: KidsCornerData = {
    ...DEFAULT_KIDS_CORNER_DATA,
    ...(state.gameData?.kidsCorner || {}),
  };

  // High-resolution local clock for smooth countdowns (Charades 45s & Teen 5s)
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!data.timerEndAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 50);
    return () => window.clearInterval(id);
  }, [data.timerEndAt]);

  // Brief joyful celebration overlay whenever Host taps "YAY! CHEER & CONFETTI!"
  const [showCheerBanner, setShowCheerBanner] = useState(false);
  useEffect(() => {
    if (!data.cheerBurstId) return;
    setShowCheerBanner(true);
    const t = window.setTimeout(() => setShowCheerBanner(false), 2600);
    return () => window.clearTimeout(t);
  }, [data.cheerBurstId]);

  const exactSecondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, (data.timerEndAt - now) / 1000);
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, data.timerPausedLeft);
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const ceilSecondsLeft = Math.ceil(exactSecondsLeft);
  const timerPct = Math.max(
    0,
    Math.min(100, (exactSecondsLeft / Math.max(1, data.timerTotal)) * 100)
  );
  const isTimeUp = data.timerEndAt !== null && exactSecondsLeft <= 0.02;

  const tierMeta =
    data.ageTier === 'toddler'
      ? {
          badge: '🧸 Little Elves · Ages 2–3',
          pillClass:
            'border-pink-300/60 bg-gradient-to-r from-pink-500/30 via-amber-400/25 to-sky-400/30 text-pink-100 shadow-[0_0_20px_rgba(244,114,182,0.3)]',
          subLabel:
            data.toddlerMode === 'peekaboo'
              ? '🎁 Peek-a-Boo & Sound Match'
              : '🎨 Find the Color',
        }
      : data.ageTier === 'junior'
      ? {
          badge: '⭐ Junior Elves · Ages 5–7',
          pillClass:
            'border-emerald-300/60 bg-gradient-to-r from-emerald-500/30 via-teal-400/25 to-amber-400/25 text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.3)]',
          subLabel:
            data.juniorMode === 'ispy'
              ? '🔍 I Spy & Count'
              : data.juniorMode === 'charades'
              ? '🎭 Silly Kid Charades'
              : '💡 Picture Riddles',
        }
      : {
          badge: '⚡ Teen Challenge · Ages 12–14',
          pillClass:
            'border-violet-300/60 bg-gradient-to-r from-violet-500/35 via-indigo-500/30 to-cyan-400/25 text-violet-100 shadow-[0_0_20px_rgba(167,139,250,0.35)]',
          subLabel:
            data.teenMode === 'trivia'
              ? '🎮 Pop Culture & Gaming Trivia'
              : data.teenMode === 'wyr'
              ? '🔥 Would You Rather'
              : '⏱️ 5-Second Rule',
        };

  return (
    <div className="relative flex w-full max-w-6xl flex-col items-center justify-center gap-2.5 px-4 py-1 text-white">
      {/* Scoped playful keyframes for Kids Corner */}
      <style>{`
        @keyframes kidsWobble {
          0%, 100% { transform: rotate(-6deg) scale(1); }
          25% { transform: rotate(6deg) scale(1.06); }
          50% { transform: rotate(-5deg) scale(1.02); }
          75% { transform: rotate(5deg) scale(1.06); }
        }
        @keyframes kidsFloat {
          0%, 100% { transform: translateY(0px) scale(1); }
          50% { transform: translateY(-10px) scale(1.06); }
        }
        .kids-wobble {
          animation: kidsWobble 1.6s ease-in-out infinite;
        }
        .kids-float {
          animation: kidsFloat 1.8s ease-in-out infinite;
        }
      `}</style>

      {/* Joyful Cheer Overlay (for Little Elves YAY button) */}
      {showCheerBanner && (
        <div className="animate-strike-pop pointer-events-none fixed inset-x-0 top-16 z-40 flex justify-center">
          <div className="flex items-center gap-3 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-pink-500 via-amber-400 to-emerald-400 px-8 py-3 text-2xl font-black tracking-wide text-[#0B1026] shadow-[0_0_45px_rgba(245,197,66,0.85)]">
            <PartyPopper className="h-7 w-7" />
            YAY!! AMAZING JOB!! 🌟🎉
            <PartyPopper className="h-7 w-7" />
          </div>
        </div>
      )}

      {/* Top Age-Tier & Mode Header Bar */}
      <div className="flex w-full items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/55 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
            Kids Corner
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 text-xs font-black tracking-wide ${tierMeta.pillClass}`}
          >
            {tierMeta.badge}
          </span>
        </div>
        <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-extrabold text-white">
          {tierMeta.subLabel}
        </span>
      </div>

      {/* ================================================================= */}
      {/* TIER 1: LITTLE ELVES (AGES 2–3)                                   */}
      {/* ================================================================= */}
      {data.ageTier === 'toddler' && data.toddlerMode === 'peekaboo' && (() => {
        const item = safeItem(TODDLER_PEEKABOO, data.peekabooIndex);
        return (
          <div
            className="relative flex h-[430px] w-full flex-col items-center justify-center overflow-hidden rounded-3xl border-2 px-6 py-4 text-center transition-all duration-500"
            style={{
              borderColor: data.revealed ? '#FFE28A' : 'rgba(244, 114, 182, 0.55)',
              background: data.revealed
                ? `radial-gradient(circle at 50% 35%, ${item.bgColor}EE 0%, ${item.bgColor}88 55%, rgba(11,16,38,0.95) 100%)`
                : 'radial-gradient(circle at 50% 30%, rgba(236,72,153,0.28) 0%, rgba(56,189,248,0.18) 45%, rgba(11,16,38,0.92) 100%)',
              boxShadow: data.revealed
                ? `0 0 55px ${item.bgColor}88`
                : '0 0 40px rgba(236,72,153,0.25)',
            }}
          >
            {!data.revealed ? (
              <div className="flex flex-col items-center justify-center gap-3">
                <div className="rounded-full border border-amber-300/60 bg-amber-400/20 px-5 py-1.5 text-lg font-black tracking-wider text-[#FFE28A] shadow-lg">
                  🔊 {item.soundClue}
                </div>
                <div className="kids-wobble select-none text-[120px] leading-none drop-shadow-[0_14px_28px_rgba(0,0,0,0.5)]">
                  🎁
                </div>
                <h2 className="font-display text-4xl font-black text-white drop-shadow md:text-5xl">
                  {item.prompt}
                </h2>
                <p className="text-base font-extrabold tracking-widest text-pink-200 uppercase">
                  ✨ Peek-a-Boo... Who&apos;s Hiding Inside?! ✨
                </p>
              </div>
            ) : (
              <div
                key={item.id}
                className="animate-strike-pop flex flex-col items-center justify-center gap-2.5"
              >
                <div className="kids-float select-none text-[132px] leading-none drop-shadow-[0_16px_30px_rgba(0,0,0,0.45)]">
                  {item.bigEmoji}
                </div>
                <h2 className="font-display text-5xl font-black tracking-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.5)] md:text-6xl">
                  {item.revealName}
                </h2>
                <div className="rounded-full border-2 border-[#FFE28A]/80 bg-[#0B1026]/55 px-6 py-2 text-2xl font-black text-[#FFE28A] shadow-lg">
                  🎉 {item.celebration}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {data.ageTier === 'toddler' && data.toddlerMode === 'colors' && (() => {
        const item = safeItem(TODDLER_COLORS, data.colorsIndex);
        const isLightColor = LIGHT_COLOR_NAMES.has(item.colorName.toUpperCase());
        return (
          <div className="flex h-[430px] w-full flex-col items-center justify-between gap-3 rounded-3xl border-2 border-white/20 bg-[#0F1736]/90 p-5 shadow-2xl">
            {/* Giant Glowing Color Splash */}
            <div
              className={`relative flex w-full flex-col items-center justify-center rounded-2xl border-4 border-white/75 px-6 text-center transition-all duration-500 ${
                data.revealed ? 'py-4' : 'flex-1 py-8'
              }`}
              style={{
                backgroundColor: item.colorHex,
                boxShadow: `0 0 50px ${item.colorHex}AA, inset 0 0 30px rgba(255,255,255,0.28)`,
              }}
            >
              <div
                className={`font-display font-black tracking-wider drop-shadow-sm ${
                  data.revealed ? 'text-4xl md:text-5xl' : 'text-6xl md:text-8xl'
                } ${isLightColor ? 'text-[#0B1026]' : 'text-white'}`}
              >
                {item.colorName}!
              </div>
              <p
                className={`mt-1.5 font-extrabold ${
                  data.revealed ? 'text-lg md:text-xl' : 'text-2xl md:text-3xl'
                } ${isLightColor ? 'text-slate-800' : 'text-white/95'}`}
              >
                {item.prompt}
              </p>
            </div>

            {/* Revealed Matching Friendly Items */}
            {data.revealed ? (
              <div
                key={item.id}
                className="animate-strike-pop grid w-full flex-1 grid-cols-4 gap-3"
              >
                {item.items.map((thing, idx) => (
                  <div
                    key={idx}
                    className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-white/25 bg-white/10 p-3 text-center shadow-lg"
                    style={{
                      boxShadow: `0 0 22px ${item.colorHex}44`,
                    }}
                  >
                    <span className="kids-float select-none text-6xl leading-none md:text-7xl">
                      {thing.emoji}
                    </span>
                    <span className="text-lg font-black text-white md:text-xl">
                      {thing.label}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-full border border-white/20 bg-white/10 px-6 py-2 text-lg font-extrabold text-[#FFE28A]">
                👀 Look around the room and point to something {item.colorName}!
              </div>
            )}
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* TIER 2: JUNIOR ELVES (AGES 5–7)                                   */}
      {/* ================================================================= */}
      {data.ageTier === 'junior' && data.juniorMode === 'ispy' && (() => {
        const item = safeItem(JUNIOR_ISPY, data.ispyIndex);
        const actualCount = item.grid.filter((e) => e === item.targetEmoji).length;
        return (
          <div className="flex w-full flex-col items-center gap-2.5">
            {/* Banner */}
            <div className="flex w-full items-center justify-between gap-3 rounded-2xl border-2 border-emerald-300/45 bg-gradient-to-r from-emerald-600/35 via-[#141C3A]/95 to-amber-500/30 px-5 py-2.5 shadow-lg">
              <div className="flex items-center gap-3">
                <span className="text-4xl leading-none drop-shadow">{item.targetEmoji}</span>
                <div className="text-left">
                  <div className="text-xs font-extrabold tracking-widest text-emerald-200 uppercase">
                    {item.title}
                  </div>
                  <h2 className="font-display text-2xl font-black text-white md:text-3xl">
                    How many {item.targetEmoji} {item.targetName} can you find?
                  </h2>
                </div>
              </div>

              {data.revealed ? (
                <div className="animate-strike-pop flex items-center gap-2 rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#FFE28A] px-5 py-2 text-2xl font-black text-[#0B1026] shadow-[0_0_30px_rgba(245,197,66,0.75)]">
                  🎉 {actualCount} {item.targetName.toUpperCase()}!
                </div>
              ) : (
                <div className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-extrabold text-[#FFE28A]">
                  🔍 Count carefully!
                </div>
              )}
            </div>

            {/* 6x4 Colorful Emoji Grid (24 emojis) */}
            <div className="grid w-full grid-cols-6 gap-2 rounded-3xl border border-white/15 bg-[#0D1430]/90 p-3 shadow-2xl">
              {item.grid.map((emoji, idx) => {
                const isTarget = emoji === item.targetEmoji;
                const highlight = data.revealed && isTarget;
                const dim = data.revealed && !isTarget;
                return (
                  <div
                    key={`${item.id}-${idx}`}
                    className={`flex h-[74px] items-center justify-center rounded-2xl border-2 transition-all duration-500 ${
                      highlight
                        ? 'scale-105 animate-pulse border-[#FFE28A] bg-gradient-to-br from-[#F5C542]/40 to-amber-500/25 shadow-[0_0_26px_rgba(245,197,66,0.85)] ring-2 ring-[#FFE28A]'
                        : dim
                        ? 'scale-90 border-white/5 bg-white/5 opacity-25'
                        : 'border-white/15 bg-gradient-to-br from-indigo-500/20 via-sky-500/15 to-emerald-500/15'
                    }`}
                  >
                    <span
                      className={`select-none leading-none transition-transform duration-300 ${
                        highlight ? 'text-5xl drop-shadow-[0_0_12px_rgba(255,226,138,0.9)]' : 'text-4xl'
                      }`}
                    >
                      {emoji}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {data.ageTier === 'junior' && data.juniorMode === 'charades' && (() => {
        const item = safeItem(JUNIOR_CHARADES, data.charadesIndex);
        const isUrgent = data.timerEndAt !== null && ceilSecondsLeft <= 10 && ceilSecondsLeft > 0;
        return (
          <div className="flex h-[430px] w-full flex-col items-center justify-between gap-3 rounded-3xl border-2 border-emerald-400/45 bg-gradient-to-br from-emerald-950/80 via-[#141C3A]/95 to-sky-950/85 p-5 text-center shadow-2xl">
            {/* Timer Bar Header */}
            <div className="flex w-full items-center justify-between gap-4">
              <div className="flex items-center gap-2 rounded-full border border-emerald-300/40 bg-emerald-500/20 px-4 py-1 text-sm font-black tracking-wider text-emerald-200 uppercase">
                🎭 Silly Kid Charades
              </div>
              <div
                className={`flex items-center gap-2 rounded-2xl border px-4 py-1.5 ${
                  isUrgent || isTimeUp
                    ? 'animate-pulse border-rose-400 bg-rose-600/35 text-rose-100'
                    : 'border-[#F5C542]/50 bg-[#0B1026]/80 text-[#FFE28A]'
                }`}
              >
                <Clock className="h-5 w-5" />
                <span className="font-mono-score text-2xl font-black">
                  {isTimeUp ? "TIME'S UP!" : `${ceilSecondsLeft}s`}
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full transition-all duration-100 ${
                  isUrgent || isTimeUp
                    ? 'bg-gradient-to-r from-rose-600 to-rose-400'
                    : 'bg-gradient-to-r from-emerald-500 via-teal-400 to-[#F5C542]'
                }`}
                style={{ width: `${timerPct}%` }}
              />
            </div>

            {/* Main Stage */}
            {!data.revealed ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3">
                <div className="kids-wobble select-none text-8xl leading-none">🎭</div>
                <h2 className="font-display text-4xl font-black text-[#FFE28A] md:text-5xl">
                  ACT IT OUT!
                </h2>
                <p className="max-w-2xl text-xl font-bold text-slate-200">
                  No talking! Watch our Junior Elf act and shout out your guesses!
                </p>
              </div>
            ) : (
              <div
                key={item.id}
                className="animate-strike-pop flex flex-1 flex-col items-center justify-center gap-2.5"
              >
                <div className="kids-float select-none text-[112px] leading-none">
                  {item.emoji}
                </div>
                <div className="rounded-full bg-emerald-500/25 px-4 py-1 text-xs font-black tracking-widest text-emerald-200 uppercase">
                  🎉 It Was...
                </div>
                <h2 className="font-display text-4xl font-black text-white md:text-5xl">
                  {item.prompt}
                </h2>
              </div>
            )}
          </div>
        );
      })()}

      {data.ageTier === 'junior' && data.juniorMode === 'riddles' && (() => {
        const item = safeItem(JUNIOR_RIDDLES, data.riddlesIndex);
        return (
          <div className="flex h-[430px] w-full flex-col items-center justify-between gap-3 rounded-3xl border-2 border-amber-300/45 bg-gradient-to-br from-indigo-950/85 via-[#141C3A]/95 to-emerald-950/80 p-6 text-center shadow-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-amber-400/15 px-4 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase">
              ❓ Picture Riddle #{data.riddlesIndex + 1}
            </div>

            {/* Riddle Text */}
            <div className="flex flex-1 flex-col items-center justify-center gap-4">
              <h2 className="font-display max-w-4xl text-3xl leading-snug font-black text-white md:text-4xl">
                &ldquo;{item.riddle}&rdquo;
              </h2>

              {data.hintVisible && !data.revealed && (
                <div className="animate-strike-pop inline-flex items-center gap-2 rounded-2xl border border-sky-300/50 bg-sky-500/20 px-5 py-2.5 text-lg font-extrabold text-sky-100">
                  <Lightbulb className="h-5 w-5 text-[#FFE28A]" />
                  Hint: {item.hint}
                </div>
              )}

              {data.revealed && (
                <div
                  key={item.id}
                  className="animate-strike-pop flex items-center gap-4 rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-r from-emerald-600/50 via-[#1B7A4E]/60 to-amber-500/35 px-8 py-4 shadow-[0_0_38px_rgba(245,197,66,0.45)]"
                >
                  <span className="kids-float select-none text-7xl leading-none">
                    {item.emoji}
                  </span>
                  <div className="text-left">
                    <div className="text-xs font-black tracking-widest text-[#FFE28A] uppercase">
                      🎉 Answer
                    </div>
                    <div className="font-display text-3xl font-black text-white md:text-4xl">
                      {item.answer}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {!data.revealed && (
              <p className="text-sm font-bold tracking-wider text-slate-300 uppercase">
                🤔 Put on your thinking cap!
              </p>
            )}
          </div>
        );
      })()}

      {/* ================================================================= */}
      {/* TIER 3: TEEN CHALLENGE (AGES 12–14)                               */}
      {/* ================================================================= */}
      {data.ageTier === 'teen' && data.teenMode === 'trivia' && (() => {
        const item = safeItem(TEEN_TRIVIA, data.triviaIndex);
        return (
          <div className="flex w-full flex-col items-center gap-2.5">
            {/* Question Card */}
            <div className="relative flex w-full flex-col items-center gap-2 rounded-3xl border-2 border-violet-400/45 bg-gradient-to-br from-violet-950/80 via-[#141C3A]/95 to-indigo-950/85 px-6 py-4 text-center shadow-xl">
              <span className="rounded-full border border-cyan-300/45 bg-cyan-500/20 px-3.5 py-0.5 text-xs font-black tracking-widest text-cyan-200 uppercase">
                {item.category}
              </span>
              <h2 className="font-display text-2xl leading-tight font-black text-white md:text-3xl">
                {item.question}
              </h2>
            </div>

            {/* A/B/C/D Cards */}
            <div className="grid w-full grid-cols-2 gap-2.5">
              {item.options.map((opt, idx) => {
                const isCorrect = idx === item.correctIndex;
                const showGreen = data.revealed && isCorrect;
                const dimWrong = data.revealed && !isCorrect;
                return (
                  <div
                    key={`${item.id}-${idx}`}
                    className={`flex items-center gap-3.5 rounded-2xl border-2 px-4 py-3.5 transition-all duration-500 ${
                      showGreen
                        ? 'scale-[1.01] border-emerald-300 bg-gradient-to-r from-emerald-600/75 via-emerald-500/55 to-teal-400/35 shadow-[0_0_32px_rgba(52,211,153,0.6)]'
                        : dimWrong
                        ? 'border-white/10 bg-[#070A1A]/50 opacity-35'
                        : 'border-violet-400/35 bg-gradient-to-br from-[#18224A]/95 to-[#0D132E]/95'
                    }`}
                  >
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg font-black ${
                        showGreen
                          ? 'bg-emerald-300 text-[#0B1026]'
                          : 'border border-violet-300/40 bg-violet-500/25 text-violet-100'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </div>
                    <span className="flex-1 text-left text-lg font-extrabold text-white md:text-xl">
                      {opt}
                    </span>
                    {showGreen && (
                      <CheckCircle2 className="h-7 w-7 shrink-0 text-emerald-200" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Fun Fact Reveal Banner */}
            {data.revealed && (
              <div className="animate-strike-pop flex w-full items-center gap-3 rounded-2xl border border-emerald-300/55 bg-gradient-to-r from-emerald-600/35 via-[#141C3A]/95 to-cyan-500/25 px-5 py-2.5 shadow-lg">
                <Sparkles className="h-5 w-5 shrink-0 text-[#FFE28A]" />
                <p className="text-left text-sm font-bold text-emerald-50 md:text-base">
                  <span className="font-black text-[#FFE28A]">Fun Fact: </span>
                  {item.funFact}
                </p>
              </div>
            )}
          </div>
        );
      })()}

      {data.ageTier === 'teen' && data.teenMode === 'wyr' && (() => {
        const item = safeItem(TEEN_WOULD_YOU_RATHER, data.wyrIndex);
        const totalVotes = data.wyrVotesA + data.wyrVotesB;
        const pctA = totalVotes > 0 ? Math.round((data.wyrVotesA / totalVotes) * 100) : 50;
        const pctB = totalVotes > 0 ? 100 - pctA : 50;

        return (
          <div className="flex h-[430px] w-full flex-col items-center gap-2.5">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-amber-300/45 bg-amber-400/15 px-4 py-0.5 text-xs font-black tracking-widest text-[#FFE28A] uppercase">
                🔥 Would You Rather · {item.category}
              </span>
            </div>

            {/* Split A vs B Debate Stage */}
            <div className="relative grid w-full flex-1 grid-cols-2 gap-4">
              {/* Option A */}
              <div className="flex flex-col items-center justify-between rounded-3xl border-2 border-cyan-300/60 bg-gradient-to-br from-sky-600/45 via-blue-800/65 to-[#0D1433]/95 p-5 text-center shadow-[0_0_32px_rgba(56,189,248,0.3)]">
                <span className="rounded-full bg-cyan-400 px-4 py-0.5 text-xs font-black tracking-widest text-[#0B1026] uppercase">
                  OPTION A
                </span>
                <div className="kids-float select-none text-8xl leading-none drop-shadow">
                  {item.emojiA}
                </div>
                <p className="font-display text-2xl leading-snug font-black text-white md:text-3xl">
                  {item.optionA}
                </p>
                {totalVotes > 0 ? (
                  <div className="w-full space-y-1">
                    <div className="flex justify-between text-xs font-black text-cyan-100">
                      <span>{data.wyrVotesA} vote{data.wyrVotesA === 1 ? '' : 's'}</span>
                      <span>{pctA}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-sky-400 transition-all duration-500"
                        style={{ width: `${pctA}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-xs font-bold tracking-wider text-cyan-200/80 uppercase">
                    Raise your hand for A!
                  </div>
                )}
              </div>

              {/* Center VS Medallion */}
              <div className="pointer-events-none absolute top-1/2 left-1/2 z-10 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-4 border-[#FFE28A] bg-gradient-to-br from-amber-400 via-[#F5C542] to-orange-500 text-2xl font-black text-[#0B1026] shadow-[0_0_30px_rgba(245,197,66,0.8)]">
                VS
              </div>

              {/* Option B */}
              <div className="flex flex-col items-center justify-between rounded-3xl border-2 border-fuchsia-300/60 bg-gradient-to-br from-fuchsia-600/45 via-purple-800/65 to-[#160D33]/95 p-5 text-center shadow-[0_0_32px_rgba(232,121,249,0.3)]">
                <span className="rounded-full bg-fuchsia-400 px-4 py-0.5 text-xs font-black tracking-widest text-[#0B1026] uppercase">
                  OPTION B
                </span>
                <div className="kids-float select-none text-8xl leading-none drop-shadow">
                  {item.emojiB}
                </div>
                <p className="font-display text-2xl leading-snug font-black text-white md:text-3xl">
                  {item.optionB}
                </p>
                {totalVotes > 0 ? (
                  <div className="w-full space-y-1">
                    <div className="flex justify-between text-xs font-black text-fuchsia-100">
                      <span>{data.wyrVotesB} vote{data.wyrVotesB === 1 ? '' : 's'}</span>
                      <span>{pctB}%</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-black/40">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-fuchsia-300 to-pink-400 transition-all duration-500"
                        style={{ width: `${pctB}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="text-xs font-bold tracking-wider text-fuchsia-200/80 uppercase">
                    Raise your hand for B!
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {data.ageTier === 'teen' && data.teenMode === 'five-second' && (() => {
        const item = safeItem(TEEN_FIVE_SECOND, data.fiveSecondIndex);
        const isTeenPromptVisible = data.timerEndAt !== null || isTimeUp || data.revealed;
        const radius = 64;
        const circumference = 2 * Math.PI * radius;
        const ringOffset = circumference * (1 - timerPct / 100);
        const ringColor = isTimeUp
          ? '#F43F5E'
          : exactSecondsLeft <= 2
          ? '#F43F5E'
          : exactSecondsLeft <= 3.5
          ? '#F5C542'
          : '#34D399';

        return (
          <div className="flex h-[430px] w-full flex-col items-center justify-between gap-3 rounded-3xl border-2 border-violet-400/50 bg-gradient-to-br from-violet-950/85 via-[#141C3A]/95 to-rose-950/75 p-5 text-center shadow-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/50 bg-amber-400/15 px-4 py-1 text-xs font-black tracking-widest text-[#FFE28A] uppercase">
              <Zap className="h-3.5 w-3.5 text-[#F5C542]" />
              {isTeenPromptVisible ? `5-Second Rule · ${item.category}` : '5-Second Rule · Get Ready!'}
            </div>

            {/* Prompt + 5-Second Countdown Ring */}
            <div className="flex w-full flex-1 flex-col items-center justify-center gap-4 md:flex-row md:gap-10">
              <div className="max-w-xl text-center md:text-left">
                {isTeenPromptVisible ? (
                  <>
                    <div className="mb-1 text-xs font-extrabold tracking-widest text-violet-300 uppercase">
                      Shout 3 Answers in 5 Seconds!
                    </div>
                    <h2 className="font-display animate-strike-pop text-3xl leading-tight font-black text-white md:text-5xl">
                      {item.prompt}
                    </h2>
                  </>
                ) : (
                  <>
                    <div className="mb-1 text-xs font-extrabold tracking-widest text-[#F5C542] uppercase">
                      🔒 Question Hidden Until Clock Starts
                    </div>
                    <h2 className="font-display text-3xl leading-tight font-black text-white md:text-4xl">
                      Eyes on the Screen...
                    </h2>
                    <p className="mt-2 text-sm font-medium text-slate-300">
                      The prompt pops up the instant the host hits Start 5s Timer!
                    </p>
                  </>
                )}
              </div>

              {/* SVG Countdown Ring */}
              <div
                className={`relative flex h-44 w-44 shrink-0 items-center justify-center rounded-full ${
                  isTimeUp ? 'animate-pulse shadow-[0_0_45px_rgba(244,63,94,0.85)]' : ''
                }`}
              >
                <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160">
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="rgba(7, 10, 26, 0.7)"
                    stroke="rgba(255,255,255,0.12)"
                    strokeWidth="12"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 60ms linear, stroke 150ms ease' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    className="font-mono-score text-5xl font-black"
                    style={{ color: ringColor }}
                  >
                    {isTimeUp ? '0.0' : exactSecondsLeft.toFixed(1)}
                  </span>
                  <span className="text-xs font-black tracking-widest text-slate-300 uppercase">
                    {isTimeUp ? "TIME'S UP!" : 'SECONDS'}
                  </span>
                </div>
              </div>
            </div>

            {/* Optional Sample Answers */}
            {data.revealed ? (
              <div className="animate-strike-pop flex flex-wrap items-center justify-center gap-2">
                <span className="text-xs font-black tracking-wider text-[#FFE28A] uppercase">
                  Examples:
                </span>
                {item.sampleAnswers.map((ans, idx) => (
                  <span
                    key={idx}
                    className="rounded-full border border-emerald-300/50 bg-emerald-500/25 px-4 py-1 text-sm font-extrabold text-emerald-100"
                  >
                    ✓ {ans}
                  </span>
                ))}
              </div>
            ) : (
              <div className="text-xs font-bold tracking-widest text-slate-300 uppercase">
                ⚡ Ready... Set... GO!
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};

export default KidsCornerTV;
