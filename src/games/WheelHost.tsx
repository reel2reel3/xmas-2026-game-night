import React, { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Disc3,
  RotateCcw,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { WHEEL_OF_FORTUNE_PHRASES, type WheelPhrase } from '../data/wheelOfFortune';
import {
  getWheelData,
  VOWELS,
  WHEEL_WEDGES,
  type GameViewProps,
  type WheelGameData,
} from './WheelTV';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const SLICE_DEG = 360 / WHEEL_WEDGES.length;

export const WheelHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const wheel = useMemo(() => getWheelData(state.gameData), [state.gameData]);

  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty>('all');
  const [customBonus, setCustomBonus] = useState<number>(1000);
  const [spinningLock, setSpinningLock] = useState<boolean>(false);

  const filteredPhrases = useMemo(() => {
    return WHEEL_OF_FORTUNE_PHRASES.filter((p) => {
      if (themeFilter !== 'all' && p.theme !== themeFilter) return false;
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [themeFilter, difficultyFilter]);

  const currentPhrase: WheelPhrase = useMemo(
    () =>
      WHEEL_OF_FORTUNE_PHRASES.find((p) => p.id === wheel.phraseId) ??
      WHEEL_OF_FORTUNE_PHRASES[0],
    [wheel.phraseId]
  );

  const phraseUpper = currentPhrase.phrase.toUpperCase();
  const activeWedge =
    wheel.currentWedgeIndex !== null ? WHEEL_WEDGES[wheel.currentWedgeIndex] : null;

  const patchWheel = (patch: Partial<WheelGameData>) => {
    updateGameData({ wheel: { ...wheel, ...patch } });
  };

  const handleSelectPhrase = (phraseId: string) => {
    patchWheel({
      phraseId,
      guessedLetters: [],
      solved: false,
      roundPot: 0,
      lastGuessedLetter: null,
      lastGuessCount: null,
    });
  };

  const handleResetPuzzle = () => {
    patchWheel({
      guessedLetters: [],
      solved: false,
      roundPot: 0,
      lastGuessedLetter: null,
      lastGuessCount: null,
    });
  };

  const handleSpinWheel = () => {
    if (spinningLock) return;
    setSpinningLock(true);

    const targetIndex = Math.floor(Math.random() * WHEEL_WEDGES.length);
    const landedWedge = WHEEL_WEDGES[targetIndex];

    const currentMod = ((wheel.wheelRotation % 360) + 360) % 360;
    const targetCenter = (360 - targetIndex * SLICE_DEG) % 360;
    const jitter = (Math.random() - 0.5) * 10; // ±5 deg inside 22.5 deg wedge
    const desiredMod = (targetCenter + jitter + 360) % 360;
    const delta = ((desiredMod - currentMod) + 360) % 360;
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 2));
    const nextRotation = wheel.wheelRotation + extraSpins + delta;

    patchWheel({
      wheelRotation: nextRotation,
      currentWedgeIndex: targetIndex,
      spinId: wheel.spinId + 1,
      roundPot: landedWedge.type === 'bankrupt' ? 0 : wheel.roundPot,
    });

    playSfx('wheel-tick');

    // Unlock spin button and play landing cue after spin finishes
    window.setTimeout(() => {
      setSpinningLock(false);
      if (landedWedge.type === 'bankrupt' || landedWedge.type === 'lose-turn') {
        playSfx('wrong');
      } else if (landedWedge.value >= 1000) {
        playSfx('ding');
      }
    }, 4200);
  };

  const handleGuessLetter = (letter: string) => {
    if (wheel.guessedLetters.includes(letter)) return;
    const occurrences = phraseUpper.split('').filter((ch) => ch === letter).length;
    const nextGuessed = [...wheel.guessedLetters, letter];

    let nextPot = wheel.roundPot;
    if (occurrences > 0 && activeWedge) {
      if (activeWedge.type === 'cash' && !VOWELS.has(letter)) {
        nextPot += occurrences * activeWedge.value;
      } else if (activeWedge.type === 'free-play') {
        nextPot += occurrences * activeWedge.value;
      }
    }

    // Check if all letters are now revealed
    const allLettersRevealed = phraseUpper
      .split('')
      .filter((ch) => /[A-Z]/.test(ch))
      .every((ch) => nextGuessed.includes(ch));

    patchWheel({
      guessedLetters: nextGuessed,
      roundPot: nextPot,
      lastGuessedLetter: letter,
      lastGuessCount: occurrences,
      solved: allLettersRevealed ? true : wheel.solved,
    });

    if (allLettersRevealed) {
      playSfx('fanfare');
      triggerConfetti();
    } else {
      playSfx(occurrences > 0 ? 'ding' : 'wrong');
    }
  };

  const handleSolvePuzzle = () => {
    patchWheel({ solved: true });
    playSfx('fanfare');
    triggerConfetti();
  };

  const handleAwardPoints = (contestantId: string, amount: number) => {
    if (!contestantId || amount <= 0) return;
    awardPoints(contestantId, amount);
    playSfx('fanfare');
    triggerConfetti();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Phrase Selector */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-gold-gradient">
              Wheel of Fortune Control
            </h2>
            <p className="text-xs text-slate-300">
              Spin the wheel, call letters on the A–Z keyboard, and solve the puzzle!
            </p>
          </div>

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
          value={wheel.phraseId}
          onChange={(e) => handleSelectPhrase(e.target.value)}
          className="w-full rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-4 py-3 text-sm font-bold text-white focus:border-[#F5C542] focus:outline-none"
        >
          {filteredPhrases.map((p, i) => (
            <option key={p.id} value={p.id}>
              #{i + 1} [{p.theme === 'christmas' ? '🎄' : '🎬'} {p.difficulty}] {p.category}
              {!state.mirrorMode ? ` — ${p.phrase}` : ''}
            </option>
          ))}
        </select>

        {/* Secret Phrase Preview */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1026]/80 px-4 py-2.5">
          <div>
            <span className="text-[11px] font-bold tracking-widest text-[#F5C542] uppercase">
              Category: {currentPhrase.category}
            </span>
            {state.mirrorMode && !wheel.solved ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold italic text-slate-400">
                <ShieldAlert className="h-4 w-4 text-[#F5C542]" />
                Phrase hidden (Mirror Mode active)
              </p>
            ) : (
              <p className="mt-0.5 font-mono-score text-base font-black tracking-wider text-white">
                {phraseUpper}
              </p>
            )}
          </div>

          <button
            onClick={handleResetPuzzle}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#070A1A] px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Puzzle
          </button>
        </div>
      </div>

      {/* Primary Controls: Spin Wheel + Current Wedge + Solve */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Spin Wheel Box */}
        <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
          <button
            onClick={handleSpinWheel}
            disabled={spinningLock}
            className="flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#F5C542] via-[#FFE28A] to-[#D99B1E] px-6 py-4 text-base font-black text-[#0B1026] shadow-lg shadow-[#F5C542]/30 transition hover:brightness-110 active:scale-95 disabled:opacity-60"
          >
            <Disc3 className={`h-6 w-6 ${spinningLock ? 'animate-spin' : ''}`} />
            {spinningLock ? 'SPINNING...' : 'SPIN WHEEL'}
          </button>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[11px] font-bold uppercase text-slate-400">Landed Wedge</p>
              <p className="font-mono-score text-xl font-black text-white">
                {activeWedge ? activeWedge.label : 'Not Spun'}
              </p>
            </div>
            <div className="rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-3.5 py-2 text-right">
              <p className="text-[10px] font-bold uppercase text-slate-400">Round Pot</p>
              <p className="font-mono-score text-xl font-black text-[#F5C542]">
                ${wheel.roundPot}
              </p>
            </div>
          </div>
        </div>

        {/* Solve Puzzle Box */}
        <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div>
            <p className="text-xs font-bold uppercase text-slate-400">Last Letter Called</p>
            <p className="text-sm font-bold text-white">
              {wheel.lastGuessedLetter ? (
                <>
                  <span className="font-mono-score text-lg text-[#F5C542]">
                    {wheel.lastGuessedLetter}
                  </span>{' '}
                  — {wheel.lastGuessCount} {wheel.lastGuessCount === 1 ? 'match' : 'matches'}
                </>
              ) : (
                'None yet'
              )}
            </p>
          </div>

          <button
            onClick={handleSolvePuzzle}
            disabled={wheel.solved}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] px-5 py-3.5 text-sm font-black text-white shadow-lg shadow-[#1B7A4E]/40 transition hover:brightness-110 disabled:opacity-50"
          >
            {wheel.solved ? (
              <>
                <CheckCircle2 className="h-5 w-5" /> PUZZLE SOLVED
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" /> REVEAL / SOLVE PUZZLE
              </>
            )}
          </button>
        </div>
      </div>

      {/* Full A–Z Letter Grid (Vowels Highlighted) */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            Call a Letter (Gold = Vowel)
          </span>
          <span className="text-xs text-slate-400">
            Click to reveal all occurrences on TV
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2 sm:grid-cols-9 md:grid-cols-13">
          {ALPHABET.map((letter) => {
            const isGuessed = wheel.guessedLetters.includes(letter);
            const isVowel = VOWELS.has(letter);
            const isHit = phraseUpper.includes(letter);

            return (
              <button
                key={letter}
                onClick={() => handleGuessLetter(letter)}
                disabled={isGuessed}
                className={`flex h-12 items-center justify-center rounded-xl border font-mono-score text-lg font-black transition ${
                  isGuessed
                    ? isHit
                      ? 'border-[#25A168] bg-[#1B7A4E]/40 text-emerald-200 opacity-75'
                      : 'border-red-500/30 bg-[#C81D25]/20 text-red-400/60 line-through opacity-50'
                    : isVowel
                    ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] hover:bg-[#F5C542] hover:text-[#0B1026]'
                    : 'border-white/15 bg-[#0B1026] text-white hover:border-[#F5C542] hover:bg-[#141C3A]'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </div>

      {/* Award Round Points to Contestant */}
      <div className="glass-card rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-[#F5C542]" />
            <span className="text-sm font-bold text-white">
              Award Round Points to Contestant
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-400">Solve Bonus:</span>
            <input
              type="number"
              step={100}
              min={0}
              value={customBonus}
              onChange={(e) => setCustomBonus(Math.max(0, parseInt(e.target.value, 10) || 0))}
              className="w-24 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1 font-mono-score text-xs font-bold text-[#F5C542]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => {
            const awardPot = wheel.roundPot > 0 ? wheel.roundPot : customBonus;
            return (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1026] p-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-white">
                    {c.avatar} {c.name}
                  </p>
                  <p className="font-mono-score text-xs text-[#F5C542]">${c.score}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleAwardPoints(c.id, awardPot)}
                    className="rounded-lg bg-[#1B7A4E] px-3 py-1.5 font-mono-score text-xs font-black text-white hover:bg-[#25A168]"
                  >
                    +${awardPot}
                  </button>
                  {wheel.roundPot > 0 && (
                    <button
                      onClick={() => handleAwardPoints(c.id, customBonus)}
                      className="rounded-lg border border-[#F5C542]/40 bg-[#070A1A] px-2.5 py-1.5 font-mono-score text-xs font-bold text-[#FFE28A] hover:bg-[#F5C542]/20"
                      title="Award Solve Bonus"
                    >
                      +${customBonus}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
