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
import { FINISH_THE_LYRIC_ITEMS, NAME_THAT_TUNE_ITEMS } from '../data/musicTrivia';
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
  stopTrigger: number;
  showHint: boolean;
  answerRevealed: boolean;
}

const DEFAULT_MUSIC_DATA: MusicTriviaData = {
  subMode: 'tune',
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: NAME_THAT_TUNE_ITEMS[0]?.id ?? 'ntt-1',
  playTrigger: 0,
  stopTrigger: 0,
  showHint: false,
  answerRevealed: false,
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
      FINISH_THE_LYRIC_ITEMS[0]
    );
  }, [data.subMode, data.currentId]);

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

  useEffect(() => {
    soundEngine.stopMelody();
    setIsPlaying(false);
    return () => {
      soundEngine.stopMelody();
    };
  }, [data.currentId, data.subMode]);

  // Animate equalizer bars while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => setVizTick((t) => t + 1), 130);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  if (!currentItem) return null;

  const isTune = data.subMode === 'tune';
  const tuneItem = isTune ? (currentItem as NameThatTuneItem) : null;
  const lyricItem = !isTune ? (currentItem as FinishLyricItem) : null;

  return (
    <div className="relative flex h-full w-full flex-col items-center justify-between gap-6 px-6 py-5 text-white">
      {/* Top Stage Header */}
      <div className="flex w-full max-w-6xl items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-1.5 text-sm font-bold tracking-widest text-[#FFE28A] uppercase shadow-[0_0_20px_rgba(245,197,66,0.2)]">
            {isTune ? (
              <Music className="h-4 w-4 text-[#F5C542]" />
            ) : (
              <Mic2 className="h-4 w-4 text-[#F5C542]" />
            )}
            {isTune ? 'Name That Tune' : 'Finish the Lyric'}
          </span>
          <span className="rounded-full border border-white/10 bg-[#141C3A]/80 px-3.5 py-1.5 text-xs font-semibold text-slate-200">
            {currentItem.theme === 'christmas' ? '🎄 Holiday Hits' : '🎸 Classic & Pop'}
          </span>
          <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-[#FFE28A]">
            {currentItem.difficulty}
          </span>
        </div>

        <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#141C3A]/80 px-4 py-1.5 text-xs font-bold tracking-wider uppercase">
          {state.soundMuted ? (
            <>
              <VolumeX className="h-4 w-4 text-rose-400" />
              <span className="text-rose-300">TV Muted</span>
            </>
          ) : (
            <>
              <Volume2
                className={`h-4 w-4 ${isPlaying ? 'text-emerald-400 animate-pulse' : 'text-[#F5C542]'}`}
              />
              <span className={isPlaying ? 'text-emerald-300' : 'text-slate-200'}>
                {isPlaying ? 'Playing Melody...' : 'Audio Ready'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Musical Stage */}
      <div className="glass-panel gold-border-glow relative flex w-full max-w-6xl flex-1 flex-col items-center justify-center overflow-hidden rounded-3xl px-8 py-10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(245,197,66,0.16),transparent_65%)]" />

        {isTune && tuneItem ? (
          <div className="relative z-10 flex w-full flex-col items-center gap-8">
            {/* Retro Vinyl Record + Visualizer */}
            <div className="flex flex-col items-center gap-8 md:flex-row md:gap-14">
              {/* Glowing Vinyl Disc */}
              <div className="relative flex items-center justify-center">
                <div
                  className={`absolute -inset-4 rounded-full blur-2xl transition-opacity duration-500 ${
                    isPlaying
                      ? 'bg-[#F5C542]/35 opacity-100'
                      : 'bg-[#F5C542]/15 opacity-50'
                  }`}
                />
                <div
                  className={`relative flex h-44 w-44 items-center justify-center rounded-full border-4 border-[#F5C542]/70 bg-[radial-gradient(circle_at_center,#1e293b_0%,#090d1f_35%,#141c3a_42%,#070a1a_68%,#182144_75%,#050814_100%)] shadow-[0_0_50px_rgba(0,0,0,0.75)] md:h-56 md:w-56 ${
                    isPlaying ? 'animate-spin' : ''
                  }`}
                  style={{ animationDuration: '3.2s' }}
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-[#FFE28A] bg-gradient-to-br from-[#C81D25] to-[#8C1118] shadow-inner md:h-20 md:w-20">
                    <Disc3 className="h-7 w-7 text-[#FFE28A]" />
                  </div>
                </div>
              </div>

              {/* Audio Visualizer Bars */}
              <div className="flex flex-col items-center gap-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/35 bg-[#070A1A]/75 px-5 py-1.5 text-sm font-extrabold tracking-[0.25em] text-[#FFE28A] uppercase">
                  <Sparkles className="h-4 w-4 text-[#F5C542]" />
                  {isPlaying ? 'Now Playing!' : 'Listen & Name That Tune'}
                </div>

                <div className="flex h-36 items-end gap-2 rounded-2xl border border-white/10 bg-[#070A1A]/70 px-6 py-4 shadow-inner md:h-44 md:gap-2.5">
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
                        className={`w-3 rounded-t-full bg-gradient-to-t transition-all duration-150 md:w-4 ${barColor}`}
                        style={{ height: `${dynamicPct}%` }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Artist / Year Hint */}
            {data.showHint && !data.answerRevealed && (
              <div className="mt-2 flex flex-col items-center gap-2 rounded-2xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-8 py-4 text-center shadow-[0_0_28px_rgba(245,197,66,0.2)]">
                <div className="text-xs font-extrabold tracking-[0.25em] text-[#F5C542] uppercase">
                  Artist & Year Hint
                </div>
                <div className="text-2xl font-bold text-[#FFF4CC] md:text-3xl">
                  {tuneItem.artist} • <span className="font-mono-score">{tuneItem.year}</span>
                </div>
                <div className="text-base text-slate-200 md:text-lg">{tuneItem.hint}</div>
              </div>
            )}

            {/* Answer Reveal Card */}
            {data.answerRevealed && (
              <div className="animate-strike-pop mt-2 w-full max-w-4xl rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] p-1 shadow-[0_0_60px_rgba(245,197,66,0.55)]">
                <div className="flex flex-col items-center rounded-[20px] bg-gradient-to-b from-[#162044] to-[#0B1026] px-8 py-6 text-center">
                  <div className="mb-2 inline-flex items-center gap-2 text-xs font-extrabold tracking-[0.3em] text-[#F5C542] uppercase">
                    <Trophy className="h-4 w-4" /> Song Revealed <Trophy className="h-4 w-4" />
                  </div>
                  <div className="font-display text-gold-gradient text-4xl font-black md:text-6xl">
                    {tuneItem.title}
                  </div>
                  <div className="mt-2 text-xl font-bold text-slate-200 md:text-2xl">
                    {tuneItem.artist} ({tuneItem.year})
                  </div>
                </div>
              </div>
            )}
          </div>
        ) : lyricItem ? (
          <div className="relative z-10 flex w-full max-w-5xl flex-col items-center gap-7 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/15 px-5 py-1.5 text-sm font-extrabold tracking-[0.25em] text-[#FFE28A] uppercase">
              <Mic2 className="h-4 w-4 text-[#F5C542]" />
              Sing the Next Line!
            </div>

            {/* Karaoke Lyric Card */}
            <div className="w-full rounded-3xl border border-white/15 bg-[#070A1A]/75 px-8 py-10 shadow-[0_16px_50px_rgba(0,0,0,0.5)]">
              <p className="font-display text-3xl leading-snug font-bold text-white md:text-5xl">
                “{lyricItem.lyricPrompt}”
              </p>

              {/* Missing Blank OR Revealed Lyric */}
              <div className="mt-8 flex justify-center">
                {data.answerRevealed ? (
                  <div className="animate-strike-pop rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E]/40 via-[#F5C542]/25 to-[#1B7A4E]/40 px-8 py-5 shadow-[0_0_45px_rgba(245,197,66,0.4)]">
                    <div className="text-xs font-extrabold tracking-[0.28em] text-[#FFE28A] uppercase">
                      Completed Lyric
                    </div>
                    <div className="font-display text-gold-gradient mt-1 text-3xl font-black md:text-5xl">
                      “{lyricItem.missingLyric}”
                    </div>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-3 rounded-2xl border-2 border-dashed border-[#F5C542]/60 bg-[#F5C542]/10 px-10 py-5">
                    <span className="font-mono-score text-3xl font-black tracking-[0.25em] text-[#F5C542] md:text-5xl">
                      ____________
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Artist / Song / Year Badge */}
            {(data.showHint || data.answerRevealed) && (
              <div className="flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-[#F5C542]/45 bg-[#141C3A]/90 px-7 py-3.5 shadow-[0_0_24px_rgba(245,197,66,0.2)]">
                <Music className="h-5 w-5 text-[#F5C542]" />
                <span className="text-xl font-bold text-[#FFE28A] md:text-2xl">
                  “{lyricItem.songTitle}”
                </span>
                <span className="text-slate-400">—</span>
                <span className="text-xl font-semibold text-white md:text-2xl">
                  {lyricItem.artist}
                </span>
                <span className="font-mono-score rounded-full bg-white/10 px-3 py-0.5 text-base font-bold text-slate-200">
                  {lyricItem.year}
                </span>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};

export default MusicTriviaTV;
