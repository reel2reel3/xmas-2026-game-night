import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Headphones,
  Lightbulb,
  Play,
  Shuffle,
  Sparkles,
  Square,
  Trophy,
} from 'lucide-react';
import type {
  Difficulty,
  FinishLyricItem,
  NameThatTuneItem,
  ThemeFilter,
} from '../types/game';
import { FINISH_THE_LYRIC_ITEMS, NAME_THAT_TUNE_ITEMS } from '../data/musicTrivia';
import { getSelectedPackItemIds } from '../data/gamePacks';
import * as soundEngine from '../lib/soundEngine';
import { HostPlayToggle } from '../components/HostPlayToggle';
import type { GameViewProps, MusicTriviaData } from './MusicTriviaTV';

const DEFAULT_DATA: MusicTriviaData = {
  subMode: 'tune',
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: NAME_THAT_TUNE_ITEMS[0]?.id ?? 'ntt-1',
  playTrigger: 0,
  stopTrigger: 0,
  showHint: false,
  answerRevealed: false,
};

export const MusicTriviaHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: MusicTriviaData = {
    ...DEFAULT_DATA,
    ...(state.gameData?.musicTrivia || {}),
  };
  const [hostReveal, setHostReveal] = useState(false);

  const patchData = (patch: Partial<MusicTriviaData>) => {
    updateGameData({
      musicTrivia: {
        ...data,
        ...patch,
      },
    });
  };

  const selectedPackItemIds = getSelectedPackItemIds(state.gameData, 'music-trivia');

  const filteredItems = useMemo(() => {
    const source: (NameThatTuneItem | FinishLyricItem)[] =
      data.subMode === 'tune' ? NAME_THAT_TUNE_ITEMS : FINISH_THE_LYRIC_ITEMS;
    if (selectedPackItemIds) {
      const byId = new Map(source.map((i) => [i.id, i]));
      const packed = selectedPackItemIds
        .map((id) => byId.get(id))
        .filter((i): i is NameThatTuneItem | FinishLyricItem => Boolean(i));
      if (packed.length > 0) return packed;
    }
    return source.filter((item) => {
      const themeOk = data.themeFilter === 'all' || item.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || item.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [selectedPackItemIds, data.subMode, data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredItems.findIndex((i) => i.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredItems, data.currentId]);

  const currentItem = filteredItems[currentIndex];

  useEffect(() => {
    if (filteredItems.length > 0 && !filteredItems.some((i) => i.id === data.currentId)) {
      soundEngine.stopMelody();
      patchData({
        currentId: filteredItems[0].id,
        showHint: false,
        answerRevealed: false,
        stopTrigger: data.stopTrigger + 1,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredItems]);

  useEffect(() => {
    return () => {
      soundEngine.stopMelody();
    };
  }, []);

  const loadItem = (item: NameThatTuneItem | FinishLyricItem, autoPlay = false) => {
    soundEngine.stopMelody();
    patchData({
      currentId: item.id,
      showHint: false,
      answerRevealed: false,
      lyricRevealed: autoPlay,
      ...(autoPlay && data.subMode === 'tune'
        ? { playTrigger: data.playTrigger + 1 }
        : { stopTrigger: data.stopTrigger + 1 }),
    });
  };

  const handleStartLyricRound = () => {
    patchData({ lyricRevealed: true });
    playSfx('reveal');
  };

  const handleModeChange = (subMode: 'tune' | 'lyric') => {
    soundEngine.stopMelody();
    const source = subMode === 'tune' ? NAME_THAT_TUNE_ITEMS : FINISH_THE_LYRIC_ITEMS;
    const match =
      source.find(
        (i) =>
          (data.themeFilter === 'all' || i.theme === data.themeFilter) &&
          (data.difficultyFilter === 'all' || i.difficulty === data.difficultyFilter)
      ) ?? source[0];
    patchData({
      subMode,
      currentId: match.id,
      showHint: false,
      answerRevealed: false,
      lyricRevealed: false,
      stopTrigger: data.stopTrigger + 1,
    });
  };

  const handlePrev = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex - 1 + filteredItems.length) % filteredItems.length]);
  };

  const handleNext = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex + 1) % filteredItems.length], true);
  };

  const handleRandom = () => {
    if (filteredItems.length <= 1) return;
    const others = filteredItems.filter((i) => i.id !== currentItem?.id);
    loadItem(others[Math.floor(Math.random() * others.length)]);
  };

  const handlePlayOnTV = () => {
    patchData({ playTrigger: data.playTrigger + 1 });
  };

  const handlePlayMoreOnTV = () => {
    patchData({ playMoreTrigger: (data.playMoreTrigger ?? 0) + 1 });
  };

  const handleStopTV = () => {
    soundEngine.stopMelody();
    patchData({ stopTrigger: data.stopTrigger + 1 });
  };

  const handleLocalPreview = () => {
    if (currentItem && 'melody' in currentItem) {
      soundEngine.unlockAudio();
      soundEngine.playMelody(currentItem.melody);
    }
  };

  const handleToggleHint = () => {
    const next = !data.showHint;
    patchData({ showHint: next });
    if (next) playSfx('reveal');
  };

  const handleRevealAnswer = () => {
    soundEngine.stopMelody();
    patchData({
      answerRevealed: true,
      stopTrigger: data.stopTrigger + 1,
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const isTune = data.subMode === 'tune';
  const tuneItem = isTune ? (currentItem as NameThatTuneItem | undefined) : undefined;
  const lyricItem = !isTune ? (currentItem as FinishLyricItem | undefined) : undefined;

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Mode & Filters */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex rounded-xl border border-white/10 bg-[#070A1A]/80 p-1">
            <button
              onClick={() => handleModeChange('tune')}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                isTune
                  ? 'bg-[#F5C542] text-[#0B1026] shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              🎵 Name That Tune
            </button>
            <button
              onClick={() => handleModeChange('lyric')}
              className={`rounded-lg px-4 py-2 text-sm font-bold transition ${
                !isTune
                  ? 'bg-[#F5C542] text-[#0B1026] shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              🎤 Finish the Lyric
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {(['all', 'christmas', 'general'] as ThemeFilter[]).map((t) => (
              <button
                key={t}
                onClick={() => patchData({ themeFilter: t })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  data.themeFilter === t
                    ? 'bg-[#C81D25] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {t === 'all' ? 'All Themes' : t === 'christmas' ? '🎄 Xmas' : '🎸 General'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {(['all', 'easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => patchData({ difficultyFilter: d })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  data.difficultyFilter === d
                    ? 'bg-[#1B7A4E] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Song Navigator & Host Preview */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm font-semibold text-slate-300">
            Track{' '}
            <span className="font-mono-score font-bold text-[#F5C542]">
              {filteredItems.length > 0 ? currentIndex + 1 : 0}
            </span>{' '}
            of{' '}
            <span className="font-mono-score font-bold text-white">
              {filteredItems.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isTune && !data.lyricRevealed && (
              <button
                onClick={handleStartLyricRound}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#25A168] to-[#1B7A4E] px-4 py-2 text-sm font-black text-white shadow-lg transition hover:brightness-110 active:scale-95"
              >
                <Play className="h-4 w-4" /> Start Game
              </button>
            )}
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
              className="flex items-center gap-1 rounded-xl bg-[#F5C542] px-3.5 py-2 text-sm font-black text-[#0B1026] shadow transition hover:bg-[#FFE28A]"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {currentItem ? (
          <div className="grid gap-4 md:grid-cols-2">
            {/* Prompt Info */}
            <div className="rounded-xl border border-white/10 bg-[#070A1A]/70 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                  {isTune ? 'Melody Cue' : 'Lyric Prompt on TV'}
                </span>
                {!isTune && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                      data.lyricRevealed
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-200'
                    }`}
                  >
                    {data.lyricRevealed ? 'TV: Live' : 'TV: Get Ready to Play'}
                  </span>
                )}
              </div>
              {isTune && tuneItem ? (
                <div className="mt-2 space-y-1.5">
                  <div className="text-sm font-semibold text-slate-200">
                    {tuneItem.melody.length} synth notes •{' '}
                    <span className="capitalize text-[#F5C542]">{tuneItem.difficulty}</span>
                  </div>
                  <div className="text-sm text-slate-300">
                    <span className="font-semibold text-[#F5C542]">Hint:</span> {tuneItem.hint}
                  </div>
                </div>
              ) : lyricItem ? (
                <div className="mt-2 text-lg font-bold text-white">
                  “{lyricItem.lyricPrompt}”
                </div>
              ) : null}
            </div>

            {/* Host Secret Answer (hidden in Mirror Mode or Host Play) */}
            <div className="rounded-xl border border-[#F5C542]/30 bg-[#141C3A]/80 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                  Host Answer Key
                </span>
                <div className="flex items-center gap-2">
                  {state.mirrorMode && !data.answerRevealed && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/30 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                      <EyeOff className="h-3 w-3" /> Mirror Mode
                    </span>
                  )}
                  <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
                </div>
              </div>

              {state.mirrorMode && !data.answerRevealed ? (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-white/20 bg-black/30 px-4 py-3 text-sm font-semibold text-slate-400">
                  <EyeOff className="h-4 w-4" />
                  Answer hidden while Mirror Mode is ON
                </div>
              ) : !hostReveal && !data.answerRevealed ? (
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-dashed border-emerald-400/30 bg-black/30 px-4 py-3 text-sm font-semibold text-slate-400">
                  <EyeOff className="h-4 w-4 text-emerald-400" />
                  Answer hidden — Host Play is ON (switch to Host Reveal to peek)
                </div>
              ) : isTune && tuneItem ? (
                <div className="mt-2">
                  <div className="font-display text-2xl font-extrabold text-[#FFE28A]">
                    {tuneItem.title}
                  </div>
                  <div className="text-sm text-slate-300">
                    {tuneItem.artist} ({tuneItem.year})
                  </div>
                </div>
              ) : lyricItem ? (
                <div className="mt-2">
                  <div className="font-display text-xl font-extrabold text-[#FFE28A]">
                    “{lyricItem.missingLyric}”
                  </div>
                  <div className="mt-1 text-sm text-slate-300">
                    {lyricItem.songTitle} — {lyricItem.artist} ({lyricItem.year})
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No music items match the current filters.
          </div>
        )}
      </div>

      {/* Audio & Reveal Controls */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        {isTune && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={handlePlayOnTV}
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] px-5 py-3.5 text-base font-black tracking-wide text-white shadow-[0_0_24px_rgba(37,161,104,0.4)] transition hover:brightness-110 active:scale-[0.99]"
            >
              <Play className="h-5 w-5 fill-current" />
              PLAY MELODY ON TV
            </button>
            <button
              onClick={handlePlayMoreOnTV}
              className="flex items-center justify-center gap-2 rounded-xl border border-[#F5C542]/50 bg-[#F5C542]/20 px-4 py-3.5 text-sm font-black text-[#FFE28A] shadow transition hover:bg-[#F5C542]/30 active:scale-[0.99]"
            >
              <Play className="h-4 w-4 fill-current" />
              Play More (+30s)
            </button>
            <button
              onClick={handleStopTV}
              className="flex items-center justify-center gap-2 rounded-xl border border-rose-400/40 bg-[#C81D25]/25 px-4 py-3.5 text-sm font-bold text-rose-200 transition hover:bg-[#C81D25]/40"
            >
              <Square className="h-4 w-4 fill-current" />
              Stop
            </button>
            <button
              onClick={handleLocalPreview}
              className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-bold text-slate-200 transition hover:bg-white/15"
              title="Play melody locally on Host device only"
            >
              <Headphones className="h-4 w-4 text-[#F5C542]" />
              Preview Locally
            </button>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={handleToggleHint}
            className={`flex items-center justify-center gap-2 rounded-xl border px-5 py-3.5 text-sm font-bold transition ${
              data.showHint
                ? 'border-[#F5C542] bg-[#F5C542]/25 text-[#FFE28A]'
                : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
            }`}
          >
            <Lightbulb className="h-4 w-4" />
            {data.showHint ? 'Hide Artist/Year Hint' : 'Show Artist/Year Hint'}
          </button>

          <button
            onClick={handleRevealAnswer}
            disabled={data.answerRevealed}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-5 py-3.5 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.35)] transition hover:brightness-110 disabled:opacity-50"
          >
            {data.answerRevealed ? (
              <>
                <Sparkles className="h-5 w-5" /> ANSWER REVEALED
              </>
            ) : (
              <>
                <Eye className="h-5 w-5" /> REVEAL ANSWER
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default MusicTriviaHost;
