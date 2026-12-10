import React, { useMemo } from 'react';
import {
  Check,
  Crown,
  Eye,
  Minus,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { JEOPARDY_BOARDS, type JeopardyBoard } from '../data/jeopardy';
import {
  clueKey,
  getJeopardyData,
  type GameViewProps,
  type JeopardyGameData,
} from './JeopardyTV';

export const JeopardyHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const jeopardy = useMemo(() => getJeopardyData(state.gameData), [state.gameData]);

  const board: JeopardyBoard = useMemo(
    () => JEOPARDY_BOARDS.find((b) => b.id === jeopardy.boardId) ?? JEOPARDY_BOARDS[0],
    [jeopardy.boardId]
  );

  const patchJeopardy = (patch: Partial<JeopardyGameData>) => {
    updateGameData({ jeopardy: { ...jeopardy, ...patch } });
  };

  const activeCategory =
    jeopardy.activeClue !== null ? board.categories[jeopardy.activeClue.catIndex] : null;
  const activeClueObj =
    jeopardy.activeClue !== null && activeCategory
      ? activeCategory.clues[jeopardy.activeClue.clueIndex]
      : null;

  const activePointValue =
    activeClueObj?.isDailyDouble &&
    jeopardy.activeClue !== null &&
    jeopardy.activeClue.dailyDoubleWager !== null
      ? jeopardy.activeClue.dailyDoubleWager
      : activeClueObj?.value ?? 0;

  const handleSelectBoard = (boardId: string) => {
    patchJeopardy({
      boardId,
      answeredKeys: [],
      activeClue: null,
      finalJeopardy: { active: false, stage: 'category', wager: 500 },
    });
  };

  const handleResetBoard = () => {
    patchJeopardy({
      answeredKeys: [],
      activeClue: null,
      finalJeopardy: { active: false, stage: 'category', wager: 500 },
    });
  };

  const handleSelectSquare = (catIndex: number, clueIndex: number) => {
    const clue = board.categories[catIndex]?.clues[clueIndex];
    if (!clue) return;
    const key = clueKey(catIndex, clueIndex);
    const nextAnswered = jeopardy.answeredKeys.includes(key)
      ? jeopardy.answeredKeys
      : [...jeopardy.answeredKeys, key];

    patchJeopardy({
      answeredKeys: nextAnswered,
      activeClue: {
        catIndex,
        clueIndex,
        revealed: false,
        dailyDoubleWager: clue.isDailyDouble ? clue.value : null,
        dailyDoubleRevealed: !clue.isDailyDouble,
      },
      finalJeopardy: { ...jeopardy.finalJeopardy, active: false },
    });

    playSfx(clue.isDailyDouble ? 'fanfare' : 'reveal');
  };

  const handleRevealDailyDoubleClue = () => {
    if (!jeopardy.activeClue) return;
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        dailyDoubleRevealed: true,
      },
    });
    playSfx('reveal');
  };

  const handleRevealAnswer = () => {
    if (!jeopardy.activeClue) return;
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        revealed: true,
        dailyDoubleRevealed: true,
      },
    });
    playSfx('reveal');
  };

  const handleCloseClue = () => {
    patchJeopardy({ activeClue: null });
  };

  const handleAwardClue = (contestantId: string, sign: 1 | -1) => {
    if (!activePointValue) return;
    awardPoints(contestantId, sign * activePointValue);
    playSfx(sign === 1 ? 'ding' : 'wrong');
  };

  // Final Jeopardy controls
  const handleStartFinalJeopardy = () => {
    patchJeopardy({
      activeClue: null,
      finalJeopardy: {
        active: true,
        stage: 'category',
        wager: jeopardy.finalJeopardy.wager || 500,
      },
    });
    playSfx('drumroll');
  };

  const handleFinalStage = (stage: 'category' | 'clue' | 'answer') => {
    patchJeopardy({
      finalJeopardy: {
        ...jeopardy.finalJeopardy,
        active: true,
        stage,
      },
    });
    playSfx(stage === 'answer' ? 'fanfare' : 'reveal');
    if (stage === 'answer') {
      triggerConfetti();
    }
  };

  const handleExitFinalJeopardy = () => {
    patchJeopardy({
      finalJeopardy: {
        ...jeopardy.finalJeopardy,
        active: false,
      },
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Board Selector */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-gold-gradient">
            Jeopardy! Host Control
          </h2>
          <p className="text-xs text-slate-300">
            Click any dollar square to launch the clue on TV.{' '}
            {state.mirrorMode && 'Mirror Mode ON — Secret answers masked until revealed.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {JEOPARDY_BOARDS.map((b, i) => (
            <button
              key={b.id}
              onClick={() => handleSelectBoard(b.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                jeopardy.boardId === b.id
                  ? 'bg-[#F5C542] text-[#0B1026] shadow'
                  : 'border border-white/15 bg-[#0B1026] text-slate-300 hover:text-white'
              }`}
            >
              Board {i + 1}: {b.title}
            </button>
          ))}
          <button
            onClick={handleResetBoard}
            className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
          <button
            onClick={handleStartFinalJeopardy}
            className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#C81D25] to-[#E62E38] px-4 py-2 text-xs font-black text-white shadow-lg shadow-[#C81D25]/40 hover:brightness-110"
          >
            <Crown className="h-4 w-4 text-[#FFE28A]" />
            Final Jeopardy
          </button>
        </div>
      </div>

      {/* === ACTIVE CLUE CONTROL PANEL === */}
      {jeopardy.activeClue && activeCategory && activeClueObj && (
        <div className="glass-panel rounded-2xl border-2 border-[#F5C542]/70 p-5 shadow-[0_0_35px_rgba(245,197,66,0.2)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-lg bg-[#15349C] px-3 py-1 text-xs font-black uppercase text-white">
                {activeCategory.title}
              </span>
              <span className="rounded-lg bg-[#F5C542] px-3 py-1 font-mono-score text-sm font-black text-[#0B1026]">
                ${activeClueObj.value}
              </span>
              {activeClueObj.isDailyDouble && (
                <span className="flex items-center gap-1 rounded-lg bg-[#C81D25] px-3 py-1 text-xs font-black uppercase text-[#FFE28A]">
                  <Star className="h-3.5 w-3.5 fill-current" /> Daily Double
                </span>
              )}
            </div>

            <button
              onClick={handleCloseClue}
              className="flex items-center gap-1 rounded-xl border border-white/20 bg-[#0B1026] px-3.5 py-2 text-xs font-bold text-slate-200 hover:bg-slate-800"
            >
              <X className="h-4 w-4" /> Close Clue
            </button>
          </div>

          {/* Daily Double Wager Input */}
          {activeClueObj.isDailyDouble && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5C542]/50 bg-[#070A1A]/90 p-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#F5C542]" />
                <span className="text-xs font-extrabold uppercase text-[#FFE28A]">
                  Daily Double Wager:
                </span>
                <input
                  type="number"
                  step={100}
                  min={0}
                  value={jeopardy.activeClue.dailyDoubleWager ?? activeClueObj.value}
                  onChange={(e) =>
                    patchJeopardy({
                      activeClue: {
                        ...jeopardy.activeClue!,
                        dailyDoubleWager: Math.max(0, parseInt(e.target.value, 10) || 0),
                      },
                    })
                  }
                  className="w-28 rounded-lg border border-[#F5C542]/50 bg-[#0B1026] px-3 py-1.5 font-mono-score text-sm font-black text-[#F5C542]"
                />
              </div>

              {!jeopardy.activeClue.dailyDoubleRevealed && (
                <button
                  onClick={handleRevealDailyDoubleClue}
                  className="rounded-xl bg-[#F5C542] px-4 py-2 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
                >
                  Show Clue on TV →
                </button>
              )}
            </div>
          )}

          {/* Clue Text */}
          <p className="mb-4 rounded-xl bg-[#0B1026]/80 p-4 text-base font-bold text-white border border-white/10">
            {activeClueObj.clue}
          </p>

          {/* Secret Answer Box */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#25A168]/50 bg-[#1B7A4E]/15 p-4">
            <div>
              <p className="text-[11px] font-extrabold tracking-widest text-[#25A168] uppercase">
                Secret Answer
              </p>
              {state.mirrorMode && !jeopardy.activeClue.revealed ? (
                <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold italic text-slate-400">
                  <ShieldAlert className="h-4 w-4 text-[#F5C542]" />
                  Hidden in Mirror Mode until you press Reveal Answer
                </p>
              ) : (
                <p className="mt-1 text-lg font-black text-white">{activeClueObj.answer}</p>
              )}
            </div>

            <button
              onClick={handleRevealAnswer}
              disabled={jeopardy.activeClue.revealed}
              className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-5 py-3 text-sm font-black text-[#0B1026] shadow-lg transition hover:brightness-110 disabled:opacity-50"
            >
              {jeopardy.activeClue.revealed ? (
                <>
                  <Check className="h-5 w-5" /> ANSWER REVEALED
                </>
              ) : (
                <>
                  <Eye className="h-5 w-5" /> REVEAL ANSWER
                </>
              )}
            </button>
          </div>

          {/* Quick +Value / -Value Award Buttons for Each Contestant */}
          <div>
            <p className="mb-2 text-xs font-bold tracking-wider text-slate-400 uppercase">
              Award / Deduct ${activePointValue}
            </p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {state.contestants.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1026] p-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      {c.avatar} {c.name}
                    </p>
                    <p className="font-mono-score text-xs text-[#F5C542]">${c.score}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleAwardClue(c.id, 1)}
                      className="flex items-center gap-1 rounded-lg bg-[#1B7A4E] px-3 py-1.5 font-mono-score text-xs font-black text-white hover:bg-[#25A168]"
                    >
                      <Plus className="h-3.5 w-3.5" />${activePointValue}
                    </button>
                    <button
                      onClick={() => handleAwardClue(c.id, -1)}
                      className="flex items-center gap-1 rounded-lg bg-[#C81D25] px-2.5 py-1.5 font-mono-score text-xs font-black text-white hover:bg-[#E62E38]"
                    >
                      <Minus className="h-3.5 w-3.5" />${activePointValue}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* === FINAL JEOPARDY HOST PANEL === */}
      {jeopardy.finalJeopardy.active && (
        <div className="glass-panel rounded-2xl border-2 border-[#FFE28A] p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-[#F5C542]" />
              <h3 className="text-lg font-black text-[#FFE28A]">
                Final Jeopardy — {board.finalJeopardy.category}
              </h3>
            </div>
            <button
              onClick={handleExitFinalJeopardy}
              className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
            >
              Exit Final Jeopardy
            </button>
          </div>

          <div className="mb-4 flex flex-wrap gap-2">
            <button
              onClick={() => handleFinalStage('category')}
              className={`rounded-xl px-4 py-2 text-xs font-black uppercase ${
                jeopardy.finalJeopardy.stage === 'category'
                  ? 'bg-[#F5C542] text-[#0B1026]'
                  : 'bg-[#0B1026] text-slate-300 border border-white/15'
              }`}
            >
              1. Show Category
            </button>
            <button
              onClick={() => handleFinalStage('clue')}
              className={`rounded-xl px-4 py-2 text-xs font-black uppercase ${
                jeopardy.finalJeopardy.stage === 'clue'
                  ? 'bg-[#F5C542] text-[#0B1026]'
                  : 'bg-[#0B1026] text-slate-300 border border-white/15'
              }`}
            >
              2. Show Clue
            </button>
            <button
              onClick={() => handleFinalStage('answer')}
              className={`rounded-xl px-4 py-2 text-xs font-black uppercase ${
                jeopardy.finalJeopardy.stage === 'answer'
                  ? 'bg-[#1B7A4E] text-white'
                  : 'bg-[#0B1026] text-slate-300 border border-white/15'
              }`}
            >
              3. Reveal Final Answer
            </button>
          </div>

          <div className="mb-4 rounded-xl bg-[#0B1026]/80 p-4 border border-white/10">
            <p className="text-sm font-bold text-white">{board.finalJeopardy.clue}</p>
            <p className="mt-2 text-sm font-black text-[#25A168]">
              Answer:{' '}
              {state.mirrorMode && jeopardy.finalJeopardy.stage !== 'answer'
                ? 'Hidden (Mirror Mode)'
                : board.finalJeopardy.answer}
            </p>
          </div>

          <div className="mb-3 flex items-center gap-2">
            <span className="text-xs font-bold uppercase text-slate-400">Wager Amount:</span>
            <input
              type="number"
              step={100}
              min={0}
              value={jeopardy.finalJeopardy.wager}
              onChange={(e) =>
                patchJeopardy({
                  finalJeopardy: {
                    ...jeopardy.finalJeopardy,
                    wager: Math.max(0, parseInt(e.target.value, 10) || 0),
                  },
                })
              }
              className="w-28 rounded-lg border border-[#F5C542]/50 bg-[#0B1026] px-3 py-1.5 font-mono-score text-sm font-black text-[#F5C542]"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {state.contestants.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1026] p-2.5"
              >
                <span className="truncate text-sm font-bold text-white">
                  {c.avatar} {c.name}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      awardPoints(c.id, jeopardy.finalJeopardy.wager);
                      playSfx('fanfare');
                      triggerConfetti();
                    }}
                    className="rounded-lg bg-[#1B7A4E] px-2.5 py-1 font-mono-score text-xs font-black text-white"
                  >
                    +${jeopardy.finalJeopardy.wager}
                  </button>
                  <button
                    onClick={() => {
                      awardPoints(c.id, -jeopardy.finalJeopardy.wager);
                      playSfx('wrong');
                    }}
                    className="rounded-lg bg-[#C81D25] px-2.5 py-1 font-mono-score text-xs font-black text-white"
                  >
                    -${jeopardy.finalJeopardy.wager}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* === CLICKABLE 6×5 HOST CLUE GRID === */}
      <div className="glass-card overflow-x-auto rounded-2xl p-4">
        <div className="grid min-w-[640px] grid-cols-6 gap-2">
          {board.categories.map((cat, catIdx) => (
            <div
              key={`hcat-${catIdx}`}
              className="flex min-h-[54px] items-center justify-center rounded-lg border border-[#F5C542]/40 bg-[#10256E] px-2 py-1.5 text-center text-xs font-extrabold uppercase text-white"
            >
              {cat.title}
            </div>
          ))}

          {[0, 1, 2, 3, 4].map((rowIdx) =>
            board.categories.map((cat, catIdx) => {
              const clue = cat.clues[rowIdx];
              const key = clueKey(catIdx, rowIdx);
              const isAnswered = jeopardy.answeredKeys.includes(key);
              const isSelected =
                jeopardy.activeClue?.catIndex === catIdx &&
                jeopardy.activeClue?.clueIndex === rowIdx;

              return (
                <button
                  key={key}
                  onClick={() => handleSelectSquare(catIdx, rowIdx)}
                  className={`relative flex h-14 items-center justify-center rounded-lg border font-mono-score text-lg font-black transition ${
                    isSelected
                      ? 'border-[#FFE28A] bg-[#F5C542] text-[#0B1026] shadow-lg'
                      : isAnswered
                      ? 'border-white/10 bg-[#070A1A]/70 text-slate-600 line-through hover:text-slate-300'
                      : 'border-[#3B82F6]/40 bg-[#14308E] text-[#F5C542] hover:border-[#F5C542] hover:brightness-125'
                  }`}
                >
                  ${clue?.value}
                  {clue?.isDailyDouble && !isAnswered && !state.mirrorMode && (
                    <span
                      className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#FFE28A]"
                      title="Daily Double"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
