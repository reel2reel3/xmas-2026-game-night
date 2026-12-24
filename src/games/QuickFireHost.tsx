import React, { useEffect, useMemo } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Scissors,
  Shuffle,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import type { Contestant } from '../types/game';
import { QUICK_FIRE_QUESTIONS } from '../data/quickFire';
import { getSelectedPackItemIds } from '../data/gamePacks';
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
  awardPoints,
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

  const currentQuestion = filteredQuestions[currentIndex];

  useEffect(() => {
    if (
      filteredQuestions.length > 0 &&
      !filteredQuestions.some((q) => q.id === data.currentId)
    ) {
      patchData({
        currentId: filteredQuestions[0].id,
        eliminatedIndices: [],
        answerRevealed: false,
        selections: {},
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredQuestions]);

  const loadQuestion = (id: string) => {
    patchData({
      currentId: id,
      eliminatedIndices: [],
      answerRevealed: false,
      selections: {},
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

  const handle5050 = () => {
    if (!currentQuestion || data.eliminatedIndices.length > 0 || data.answerRevealed) return;
    const wrongIndices = [0, 1, 2, 3].filter((i) => i !== currentQuestion.correctIndex);
    // Shuffle and pick 2 wrong options
    for (let i = wrongIndices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [wrongIndices[i], wrongIndices[j]] = [wrongIndices[j], wrongIndices[i]];
    }
    patchData({ eliminatedIndices: wrongIndices.slice(0, 2) });
    playSfx('reveal');
  };

  const handleRevealAnswer = () => {
    if (data.answerRevealed) return;
    const selections = data.selections || {};
    if (currentQuestion) {
      const winners = state.contestants.filter(
        (c) => selections[c.id] === currentQuestion.correctIndex
      );
      if (winners.length > 0) {
        const winnerIds = new Set(winners.map((w) => w.id));
        const isFunOnly = Boolean(state.funOnly);
        const hasPack = Boolean(state.activePack && !state.activePack.completed);
        updateState({
          contestants: state.contestants.map((c) =>
            winnerIds.has(c.id)
              ? {
                  ...c,
                  score: c.score + 1,
                  packScore:
                    !isFunOnly && hasPack ? (c.packScore ?? 0) + 1 : c.packScore ?? 0,
                }
              : c
          ),
        });
      }
    }
    patchData({
      answerRevealed: true,
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const handleAwardOne = (contestant: Contestant) => {
    awardPoints(contestant.id, 1);
    playSfx('ding');
  };

  const handleDeductOne = (contestant: Contestant) => {
    awardPoints(contestant.id, -1);
    playSfx('wrong');
  };

  const selections = data.selections || {};

  return (
    <div className="flex flex-col gap-5 text-white">

      {/* Question Navigator & Host Preview */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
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
                const isEliminated = data.eliminatedIndices.includes(idx);
                const showSecretCorrect = isCorrect && (!state.mirrorMode || data.answerRevealed);

                return (
                  <div
                    key={idx}
                    className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition ${
                      showSecretCorrect
                        ? 'border-emerald-400 bg-[#1B7A4E]/35 text-emerald-100'
                        : isEliminated
                        ? 'border-white/5 bg-white/5 text-slate-500 line-through opacity-45'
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

      {/* Lifeline & Reveal Controls */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        <div className="grid gap-2.5 sm:grid-cols-2">
          <button
            onClick={handle5050}
            disabled={data.eliminatedIndices.length > 0 || data.answerRevealed}
            className="flex items-center justify-center gap-2 rounded-xl border border-sky-400/45 bg-sky-500/20 px-4 py-3.5 text-sm font-extrabold text-sky-200 transition hover:bg-sky-500/30 disabled:opacity-40"
          >
            <Scissors className="h-4 w-4" />
            {data.eliminatedIndices.length > 0 ? '50/50 Used' : '50/50 Lifeline'}
          </button>

          <button
            onClick={handleRevealAnswer}
            disabled={data.answerRevealed}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-3.5 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.38)] transition hover:brightness-110 disabled:opacity-50"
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

      {/* Per-Contestant 1-Point Scoring + Phone Picks */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            <Trophy className="h-4 w-4" /> Contestant Scoring (+1 Pt Per Correct Answer)
          </span>
          <span className="text-[11px] text-slate-400">
            Correct phone picks auto-award +1 pt when revealed
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => {
            const pickedIdx = selections[c.id];
            const hasPicked = typeof pickedIdx === 'number';
            const pickedLetter = hasPicked ? OPTION_LETTERS[pickedIdx] : null;
            const pickedCorrect =
              data.answerRevealed &&
              hasPicked &&
              currentQuestion &&
              pickedIdx === currentQuestion.correctIndex;
            const pickedWrong =
              data.answerRevealed &&
              hasPicked &&
              currentQuestion &&
              pickedIdx !== currentQuestion.correctIndex;

            return (
              <div
                key={c.id}
                className="flex flex-col gap-3 rounded-xl border border-white/15 bg-[#070A1A]/70 p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-white">{c.name}</div>
                    <div className="font-mono-score text-xs text-slate-400">
                      {c.score.toLocaleString()} {c.score === 1 ? 'pt' : 'pts'}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-extrabold ${
                      pickedCorrect
                        ? 'border-emerald-400/50 bg-emerald-500/25 text-emerald-200'
                        : pickedWrong
                        ? 'border-rose-400/40 bg-[#C81D25]/25 text-rose-200'
                        : hasPicked
                        ? 'border-[#F5C542]/45 bg-[#F5C542]/20 text-[#FFE28A]'
                        : 'border-white/10 bg-white/5 text-slate-400'
                    }`}
                  >
                    {hasPicked
                      ? data.answerRevealed
                        ? `Picked ${pickedLetter}`
                        : state.mirrorMode
                        ? 'Locked'
                        : `Picked ${pickedLetter}`
                      : 'Waiting'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleAwardOne(c)}
                    className="flex items-center justify-center gap-1 rounded-lg bg-[#1B7A4E] px-2.5 py-2 text-xs font-black text-white transition hover:bg-[#25A168] active:scale-95"
                  >
                    <Check className="h-3.5 w-3.5" /> +1 pt
                  </button>
                  <button
                    onClick={() => handleDeductOne(c)}
                    className="flex items-center justify-center gap-1 rounded-lg border border-rose-400/40 bg-[#C81D25]/25 px-2.5 py-2 text-xs font-bold text-rose-200 transition hover:bg-[#C81D25]/45 active:scale-95"
                  >
                    <X className="h-3.5 w-3.5" /> -1 pt
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default QuickFireHost;
