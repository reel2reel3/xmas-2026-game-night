import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Disc3, Mic2, Music, Sparkles, Trophy, Volume2, VolumeX } from 'lucide-react';
import type {
  Difficulty,
  FinishLyricItem,
  GameState,
  NameThatTuneItem,
  SoundEffect,
  ThemeFilter,
} from '../types/game';
import { EXTENDED_MELODIES, FINISH_THE_LYRIC_ITEMS, NAME_THAT_TUNE_ITEMS } from '../data/musicTrivia';
import { SUDDEN_DEATH_FINISH_LYRICS } from '../data/suddenDeath';
import * as soundEngine from '../lib/soundEngine';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface MusicTriviaData {
  subMode: 'tune' | 'lyric';
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  playTrigger: number;
  playMoreTrigger?: number;
  stopTrigger: number;
  showHint: boolean;
  answerRevealed: boolean;
  lyricRevealed?: boolean;
}

const DEFAULT_MUSIC_DATA: MusicTriviaData = {
  subMode: 'tune',
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: NAME_THAT_TUNE_ITEMS[0]?.id ?? 'ntt-1',
  playTrigger: 0,
  playMoreTrigger: 0,
  stopTrigger: 0,
  showHint: false,
  answerRevealed: false,
  lyricRevealed: false,
};

const BAR_HEIGHTS = [38, 65, 92, 54, 84, 100, 72, 95, 60, 88, 48, 76, 94, 58, 82, 44];

export const MusicTriviaTV: React.FC<GameViewProps> = ({ state }) => {
  const data: MusicTriviaData = {
    ...DEFAULT_MUSIC_DATA,
    ...(state.gameData?.musicTrivia || {}),
  };

  const [isPlaying, setIsPlaying] = useState(false);
  const [vizTick, setVizTick] = useState(0);
  const lastPlayTriggerRef = useRef<number>(data.playTrigger);
  const lastPlayMoreTriggerRef = useRef<number>(data.playMoreTrigger ?? 0);
  const lastStopTriggerRef = useRef<number>(data.stopTrigger);

  const currentItem: NameThatTuneItem | FinishLyricItem | undefined = useMemo(() => {
    if (data.subMode === 'tune') {
      return (
        NAME_THAT_TUNE_ITEMS.find((i) => i.id === data.currentId) ??
        NAME_THAT_TUNE_ITEMS[0]
      );
    }
    return (
      FINISH_THE_LYRIC_ITEMS.find((i) => i.id === data.currentId) ??
      SUDDEN_DEATH_FINISH_LYRICS.find((i) => i.id === data.currentId) ??
      FINISH_THE_LYRIC_ITEMS[0]
    );
  }, [data.subMode, data.currentId]);

  useEffect(() => {
    soundEngine.stopMelody();
    setIsPlaying(false);
    return () => {
      soundEngine.stopMelody();
    };
  }, [data.currentId, data.subMode]);

  // Play synth melody whenever playTrigger increments
  useEffect(() => {
    if (data.playTrigger > lastPlayTriggerRef.current) {
      lastPlayTriggerRef.current = data.playTrigger;
      if (data.subMode === 'tune' && currentItem && 'melody' in currentItem) {
        if (!state.soundMuted) {
          setIsPlaying(true);
          soundEngine.playMelody(currentItem.melody, {
            onComplete: () => setIsPlaying(false),
          });
        } else {
          // Even when muted, animate visualizer briefly so TV reflects trigger
          setIsPlaying(true);
          const totalSec = currentItem.melody.reduce((acc, n) => acc + n.duration, 0);
          const timer = window.setTimeout(
            () => setIsPlaying(false),
            Math.max(1500, totalSec * 1000)
          );
          return () => window.clearTimeout(timer);
        }
      }
    }
  }, [data.playTrigger, data.subMode, currentItem, state.soundMuted]);

  // Play synth melody for an additional 30 seconds whenever playMoreTrigger increments
  useEffect(() => {
    const triggerVal = data.playMoreTrigger ?? 0;
    if (triggerVal > lastPlayMoreTriggerRef.current) {
      lastPlayMoreTriggerRef.current = triggerVal;
      if (data.subMode === 'tune' && currentItem && 'melody' in currentItem && currentItem.melody.length > 0) {
        const continuation = EXTENDED_MELODIES[currentItem.id] ?? currentItem.melody;
        const fullLoop = [...continuation, ...currentItem.melody];
        const singleDuration = Math.max(
          0.5,
          fullLoop.reduce((acc, n) => acc + n.duration, 0)
        );
        const repeatCount = Math.max(1, Math.ceil(30 / singleDuration));
        const extendedMelody = Array.from({ length: repeatCount }, () => fullLoop).flat();
        // Trim to ~30 seconds
        const trimmedMelody: typeof extendedMelody = [];
        let accSec = 0;
        for (const note of extendedMelody) {
          if (accSec >= 30) break;
          trimmedMelody.push(note);
          accSec += note.duration;
        }
        if (!state.soundMuted) {
          setIsPlaying(true);
          soundEngine.playMelody(trimmedMelody, {
            onComplete: () => setIsPlaying(false),
          });
        } else {
          setIsPlaying(true);
          const timer = window.setTimeout(() => setIsPlaying(false), 30000);
          return () => window.clearTimeout(timer);
        }
      }
    }
  }, [data.playMoreTrigger, data.subMode, currentItem, state.soundMuted]);

  // Stop melody on stopTrigger, mute, song change, or unmount
  useEffect(() => {
    if (data.stopTrigger > lastStopTriggerRef.current) {
      lastStopTriggerRef.current = data.stopTrigger;
      soundEngine.stopMelody();
      setIsPlaying(false);
    }
  }, [data.stopTrigger]);

  useEffect(() => {
    if (state.soundMuted) {
      soundEngine.stopMelody();
    }
  }, [state.soundMuted]);

  // Animate equalizer bars while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => setVizTick((t) => t + 1), 130);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const participatingIds = useMemo<string[]>(() => {
    const raw = state.gameData?.universalMatch?.['music-trivia']?.participatingIds;
    return Array.isArray(raw) ? raw : [];
  }, [state.gameData?.universalMatch]);

  const visibleContestants = useMemo(() => {
    const active = state.contestants.filter((c) => c.active !== false);
    const base = active.length > 0 ? active : state.contestants;
    if (participatingIds.includes('__NONE__')) return [];
    if (participatingIds.length > 0) {
      return base.filter((c) => participatingIds.includes(c.id));
    }
    return base;
  }, [state.contestants, participatingIds]);

  if (!currentItem) return null;

  const isTune = data.subMode === 'tune';
  const tuneItem = isTune ? (currentItem as NameThatTuneItem) : null;
  const lyricItem = !isTune ? (currentItem as FinishLyricItem) : null;

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-3 px-4 py-2 text-white">
      {/* Top Stage Header */}
      <div className="flex w-full max-w-[1320px] items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-bold tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            {isTune ? (
              <Music className="h-3.5 w-3.5 text-[#F5C542]" />
            ) : (
              <Mic2 className="h-3.5 w-3.5 text-[#F5C542]" />
            )}
            {isTune ? 'Name That Tune' : 'Finish the Lyric'}
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3 py-1 text-xs font-semibold text-slate-200">
            {currentItem.theme === 'christmas' ? '🎄 Holiday Hits' : '🎸 Classic & Pop'}
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#FFE28A]">
            {currentItem.difficulty}
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#141C3A]/80 px-3.5 py-1 text-xs font-bold tracking-wider uppercase">
          {state.soundMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-rose-400" />
              <span className="text-rose-300">TV Muted</span>
            </>
          ) : (
            <>
              <Volume2
                className={`h-3.5 w-3.5 ${isPlaying ? 'text-emerald-400 animate-pulse' : 'text-[#F5C542]'}`}
              />
              <span className={isPlaying ? 'text-emerald-300' : 'text-slate-200'}>
                {isPlaying ? 'Playing Melody...' : 'Audio Ready'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Split Stage (Left: Musical Stage, Right: Contestants) */}
      <div className="grid w-full max-w-[1320px] grid-cols-12 gap-4">
      <div className="glass-panel gold-border-glow relative col-span-7 flex flex-col items-center justify-center overflow-hidden rounded-3xl px-6 py-5">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(245,197,66,0.16),transparent_65%)]" />

        {isTune && tuneItem ? (
          <div className="relative z-10 flex w-full flex-col items-center gap-4">
            {/* Retro Vinyl Record + Visualizer */}
            <div className="flex w-full flex-col items-center justify-center gap-4 lg:flex-row lg:gap-6">
              {/* Glowing Vinyl Disc */}
              <div className="relative flex shrink-0 items-center justify-center">
                <div
                  className={`absolute -inset-3 rounded-full blur-2xl transition-opacity duration-500 ${
                    isPlaying
                      ? 'bg-[#F5C542]/35 opacity-100'
                      : 'bg-[#F5C542]/15 opacity-50'
                  }`}
                />
                <div
                  className={`relative flex items-center justify-center rounded-full border-4 border-[#F5C542]/70 bg-[radial-gradient(circle_at_center,#1e293b_0%,#090d1f_35%,#141c3a_42%,#070a1a_68%,#182144_75%,#050814_100%)] shadow-[0_0_40px_rgba(0,0,0,0.75)] transition-all duration-300 ${
                    data.answerRevealed
                      ? 'h-24 w-24 lg:h-28 lg:w-28'
                      : 'h-28 w-28 lg:h-36 lg:w-36'
                  } ${isPlaying ? 'animate-spin' : ''}`}
                  style={{ animationDuration: '3.2s' }}
                >
                  <div
                    className={`flex items-center justify-center rounded-full border-2 border-[#FFE28A] bg-gradient-to-br from-[#C81D25] to-[#8C1118] shadow-inner ${
                      data.answerRevealed ? 'h-9 w-9 lg:h-11 lg:w-11' : 'h-11 w-11 lg:h-14 lg:w-14'
                    }`}
                  >
                    <Disc3 className="h-5 w-5 text-[#FFE28A]" />
                  </div>
                </div>
              </div>

              {/* Audio Visualizer Bars */}
              <div className="flex max-w-full flex-col items-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/35 bg-[#070A1A]/75 px-4 py-1 text-xs font-extrabold tracking-[0.22em] text-[#FFE28A] uppercase">
                  <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
                  {isPlaying ? 'Now Playing!' : 'Listen & Name That Tune'}
                </div>

                <div
                  className={`flex max-w-full items-end gap-1 rounded-2xl border border-white/10 bg-[#070A1A]/70 px-3.5 py-2.5 shadow-inner transition-all duration-300 lg:gap-1.5 lg:px-4 ${
                    data.answerRevealed ? 'h-20 lg:h-24' : 'h-24 lg:h-32'
                  }`}
                >
                  {BAR_HEIGHTS.map((base, idx) => {
                    const dynamicPct = isPlaying
                      ? Math.max(
                          18,
                          Math.min(
                            100,
                            Math.round(
                              base * (0.45 + 0.55 * Math.abs(Math.sin(vizTick * 0.7 + idx * 0.65)))
                            )
                          )
                        )
                      : 16 + (idx % 3) * 6;
                    const barColor =
                      idx % 3 === 0
                        ? 'from-[#D99B1E] to-[#FFE28A]'
                        : idx % 3 === 1
                        ? 'from-[#C81D25] to-[#FF6B72]'
                        : 'from-[#1B7A4E] to-[#4ADE80]';
                    return (
                      <div
                        key={idx}
                        className={`w-2 rounded-t-full bg-gradient-to-t transition-all duration-150 lg:w-2.5 ${barColor}`}
                        style={{ height: `${dynamicPct}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Artist / Year Hint */}
            {data.showHint && !data.answerRevealed && (
              <div className="flex flex-col items-center gap-1 rounded-2xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-6 py-2.5 text-center shadow-[0_0_24px_rgba(245,197,66,0.2)]">
                <div className="text-[11px] font-extrabold tracking-[0.25em] text-[#F5C542] uppercase">
                  Artist & Year Hint
                </div>
                <div className="text-xl font-bold text-[#FFF4CC] md:text-2xl">
                  {tuneItem.artist} • <span className="font-mono-score">{tuneItem.year}</span>
                </div>
                <div className="text-sm text-slate-200 md:text-base">{tuneItem.hint}</div>
              </div>
            )}

            {/* Answer Reveal Card */}
            {data.answerRevealed && (
              <div className="animate-strike-pop w-full max-w-4xl rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] p-1 shadow-[0_0_45px_rgba(245,197,66,0.5)]">
                <div className="flex flex-col items-center rounded-[20px] bg-gradient-to-b from-[#162044] to-[#0B1026] px-6 py-3.5 text-center">
                  <div className="mb-1 inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.28em] text-[#F5C542] uppercase">
                    <Trophy className="h-3.5 w-3.5" /> Song Revealed <Trophy className="h-3.5 w-3.5" />
                  </div>
                  <div className="font-display text-gold-gradient text-3xl font-black md:text-5xl">
                    {tuneItem.title}
                  </div>
                  <div className="mt-1 text-lg font-bold text-slate-200 md:text-xl">
                    {tuneItem.artist} ({tuneItem.year})
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : lyricItem ? (
          !data.lyricRevealed ? (
            <div className="relative z-10 flex w-full max-w-5xl flex-col items-center gap-3 py-10 text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/15 px-4 py-1 text-xs font-extrabold tracking-[0.22em] text-[#FFE28A] uppercase">
                <Mic2 className="h-3.5 w-3.5 text-[#F5C542]" />
                Finish the Lyric
              </div>
              <h2 className="font-display text-4xl font-black tracking-wide text-white md:text-6xl">
                Get Ready to Play
              </h2>
              <p className="text-sm text-slate-300">
                Waiting for the host to start the next lyric...
              </p>
            </div>
          ) : (
          <div className="relative z-10 flex w-full max-w-5xl flex-col items-center gap-4 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/15 px-4 py-1 text-xs font-extrabold tracking-[0.22em] text-[#FFE28A] uppercase">
              <Mic2 className="h-3.5 w-3.5 text-[#F5C542]" />
              Sing the Next Line!
            </div>

            {/* Karaoke Lyric Card */}
            <div className="w-full rounded-3xl border border-white/15 bg-[#070A1A]/75 px-6 py-6 shadow-[0_14px_40px_rgba(0,0,0,0.5)]">
              <p className="font-display text-2xl leading-snug font-bold text-white md:text-4xl">
                “{lyricItem.lyricPrompt}”
              </p>

              {/* Missing Blank OR Revealed Lyric */}
              <div className="mt-5 flex justify-center">
                {data.answerRevealed ? (
                  <div className="animate-strike-pop rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E]/40 via-[#F5C542]/25 to-[#1B7A4E]/40 px-6 py-3.5 shadow-[0_0_40px_rgba(245,197,66,0.4)]">
                    <div className="text-[11px] font-extrabold tracking-[0.26em] text-[#FFE28A] uppercase">
                      Completed Lyric
                    </div>
                    <div className="font-display text-gold-gradient mt-0.5 text-2xl font-black md:text-4xl">
                      “{lyricItem.missingLyric}”
                    </div>
                  </div>
                ) : (
                  <div className="flex max-w-4xl flex-wrap items-center justify-center gap-x-5 gap-y-2.5 rounded-2xl border-2 border-dashed border-[#F5C542]/60 bg-[#F5C542]/10 px-6 py-4">
                    {lyricItem.missingLyric
                      .trim()
                      .split(/\s+/)
                      .map((word, wIdx) => (
                        <span
                          key={wIdx}
                          className="inline-flex items-center gap-1 whitespace-nowrap"
                        >
                          {word.split('').map((ch, cIdx) => {
                            const isLetter = /[A-Za-z]/.test(ch);
                            const isVowel = /[AEIOUaeiou]/.test(ch);
                            if (!isLetter) {
                              return (
                                <span
                                  key={cIdx}
                                  className="font-mono-score text-2xl font-black text-[#FFE28A] md:text-3xl"
                                >
                                  {ch}
                                </span>
                              );
                            }
                            return (
                              <span
                                key={cIdx}
                                className={`font-mono-score inline-flex h-9 w-7 items-center justify-center border-b-2 text-xl font-black md:h-11 md:w-8 md:text-2xl ${
                                  isVowel
                                    ? 'border-[#FFE28A] text-[#FFE28A]'
                                    : 'border-[#F5C542]/70 text-transparent'
                                }`}
                              >
                                {isVowel ? ch.toUpperCase() : '_'}
                              </span>
                            );
                          })}
                        </span>
                      ))}
                  </div>
                )}
              </div>
            </div>

            {/* Artist / Song / Year Badge */}
            {(data.showHint || data.answerRevealed) && (
              <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#F5C542]/45 bg-[#141C3A]/90 px-5 py-2.5 shadow-[0_0_20px_rgba(245,197,66,0.2)]">
                <Music className="h-4 w-4 text-[#F5C542]" />
                <span className="text-lg font-bold text-[#FFE28A] md:text-xl">
                  “{lyricItem.songTitle}”
                </span>
                <span className="text-slate-400">—</span>
                <span className="text-lg font-semibold text-white md:text-xl">
                  {lyricItem.artist}
                </span>
                <span className="font-mono-score rounded-full bg-white/10 px-2.5 py-0.5 text-sm font-bold text-slate-200">
                  {lyricItem.year}
                </span>
              </div>
            )}
          </div>
          )
        ) : null}
      </div>

        {/* Right: Contestant Buzzer Status (matches PriceYearTV Contestant Bids) */}
        <div className="glass-panel col-span-5 flex flex-col justify-between rounded-3xl p-4">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-extrabold tracking-wider text-[#FFE28A] uppercase">
                <Trophy className="h-4 w-4 text-[#F5C542]" />
                Contestants
              </h3>
              {state.activeBuzzer && (
                <span className="rounded-full bg-[#F5C542]/20 px-2.5 py-0.5 text-xs font-bold text-[#FFE28A]">
                  🔔 {state.activeBuzzer.contestantName}
                </span>
              )}
            </div>

            <div
              className={`grid gap-2.5 ${
                visibleContestants.length > 4 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {visibleContestants.map((c) => {
                const isBuzzed = state.activeBuzzer?.contestantId === c.id;
                const qIdx = state.buzzerQueue.findIndex((b) => b.contestantId === c.id);

                return (
                  <div
                    key={c.id}
                    className={`relative flex items-center justify-between rounded-2xl border-2 px-3.5 py-2.5 transition-all duration-300 ${
                      isBuzzed
                        ? 'scale-[1.01] border-[#FFE28A] bg-gradient-to-r from-[#F5C542]/25 to-[#1B7A4E]/30 shadow-[0_0_20px_rgba(245,197,66,0.35)]'
                        : 'border-white/10 bg-[#070A1A]/65'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-8 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: c.color }}
                      />
                      <div className="min-w-0 truncate text-base font-extrabold text-white">
                        {c.name}
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      {isBuzzed ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C542] px-2.5 py-0.5 text-xs font-black text-[#0B1026]">
                          🔔 BUZZED!
                        </span>
                      ) : qIdx > 0 ? (
                        <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-xs font-bold text-slate-200">
                          #{qIdx + 1}
                        </span>
                      ) : state.buzzerLocked ? (
                        <span className="text-xs font-semibold italic text-slate-500">
                          Locked
                        </span>
                      ) : (
                        <span className="text-xs font-semibold italic text-slate-400">
                          Ready...
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MusicTriviaTV;
