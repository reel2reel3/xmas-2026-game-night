import React, { useMemo } from 'react';
import { Crown, Sparkles, Star } from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
import { JEOPARDY_BOARDS, type JeopardyBoard } from '../data/jeopardy';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface ActiveJeopardyClue {
  catIndex: number;
  clueIndex: number;
  revealed: boolean;
  dailyDoubleWager: number | null;
  dailyDoubleRevealed: boolean;
}

export interface FinalJeopardyState {
  active: boolean;
  stage: 'category' | 'clue' | 'answer';
  wager: number;
}

export interface JeopardyGameData {
  boardId: string;
  answeredKeys: string[];
  activeClue: ActiveJeopardyClue | null;
  finalJeopardy: FinalJeopardyState;
}

export function createDefaultJeopardyData(): JeopardyGameData {
  return {
    boardId: JEOPARDY_BOARDS[0].id,
    answeredKeys: [],
    activeClue: null,
    finalJeopardy: {
      active: false,
      stage: 'category',
      wager: 500,
    },
  };
}

export function getJeopardyData(gameData: Record<string, any>): JeopardyGameData {
  const defaults = createDefaultJeopardyData();
  const raw = gameData?.jeopardy;
  if (!raw) return defaults;
  return {
    ...defaults,
    ...raw,
    answeredKeys: Array.isArray(raw.answeredKeys) ? raw.answeredKeys : [],
    finalJeopardy: {
      ...defaults.finalJeopardy,
      ...(raw.finalJeopardy ?? {}),
    },
  };
}

export function clueKey(catIndex: number, clueIndex: number): string {
  return `${catIndex}-${clueIndex}`;
}

export const JeopardyTV: React.FC<GameViewProps> = ({ state }) => {
  const jeopardy = useMemo(() => getJeopardyData(state.gameData), [state.gameData]);

  const board: JeopardyBoard = useMemo(
    () => JEOPARDY_BOARDS.find((b) => b.id === jeopardy.boardId) ?? JEOPARDY_BOARDS[0],
    [jeopardy.boardId]
  );

  const activeCategory =
    jeopardy.activeClue !== null ? board.categories[jeopardy.activeClue.catIndex] : null;
  const activeClueObj =
    jeopardy.activeClue !== null && activeCategory
      ? activeCategory.clues[jeopardy.activeClue.clueIndex]
      : null;

  const isDailyDoubleSplash =
    Boolean(activeClueObj?.isDailyDouble) && !jeopardy.activeClue?.dailyDoubleRevealed;

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-2 px-4 py-1.5 select-none">
      {/* Board Header */}
      <div className="flex w-full max-w-7xl items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#F5C542] to-[#C8941A] text-[#0B1026] shadow-lg shadow-[#F5C542]/30">
            <Crown className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[10px] font-extrabold tracking-[0.26em] text-[#F5C542] uppercase">
              Holiday TV Edition
            </p>
            <h1 className="font-display text-xl font-black tracking-wide text-gold-gradient xl:text-2xl">
              JEOPARDY! — {board.title}
            </h1>
          </div>
        </div>

        <div className="rounded-xl border border-[#F5C542]/35 bg-[#070A1A]/85 px-3.5 py-1.5 text-xs font-bold tracking-wider text-[#FFE28A] uppercase">
          {30 - jeopardy.answeredKeys.length} Clues Remaining
        </div>
      </div>

      {/* 6-Column × 5-Row Glowing Blue/Gold Clue Board */}
      <div className="grid w-full max-w-7xl grid-cols-6 gap-2 rounded-3xl border-4 border-[#F5C542]/80 bg-[#050816] p-2.5 shadow-[0_0_60px_rgba(37,99,235,0.28),0_0_25px_rgba(245,197,66,0.18)]">
        {/* Category Headers */}
        {board.categories.map((cat, catIdx) => (
          <div
            key={`cat-${catIdx}`}
            className="flex min-h-[54px] xl:min-h-[66px] items-center justify-center rounded-xl border-2 border-[#F5C542]/60 bg-gradient-to-b from-[#1A3594] via-[#10256E] to-[#0A184C] px-2 py-1.5 text-center shadow-[inset_0_2px_12px_rgba(255,255,255,0.16)]"
          >
            <span className="text-xs font-black leading-tight tracking-wide text-white uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] md:text-sm xl:text-base">
              {cat.title}
            </span>
          </div>
        ))}

        {/* 5 Clue Value Rows */}
        {[0, 1, 2, 3, 4].map((rowIdx) =>
          board.categories.map((cat, catIdx) => {
            const clue = cat.clues[rowIdx];
            const key = clueKey(catIdx, rowIdx);
            const isAnswered = jeopardy.answeredKeys.includes(key);

            return (
              <div
                key={key}
                className={`flex min-h-[58px] xl:min-h-[72px] items-center justify-center rounded-xl border-2 transition-all duration-300 ${
                  isAnswered
                    ? 'border-white/5 bg-[#070C20]/70 opacity-30'
                    : 'border-[#3B82F6]/45 bg-gradient-to-b from-[#15349C] via-[#0E2475] to-[#091752] shadow-[inset_0_2px_10px_rgba(147,197,253,0.18),0_4px_14px_rgba(0,0,0,0.5)]'
                }`}
              >
                {!isAnswered && clue && (
                  <span className="font-mono-score text-2xl font-black tracking-tight text-[#F5C542] drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)] md:text-3xl xl:text-4xl">
                    ${clue.value}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* === DRAMATIC FULL-SCREEN CLUE OVERLAY === */}
      {jeopardy.activeClue && activeCategory && activeClueObj && !jeopardy.finalJeopardy.active && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#05091C]/92 p-6 backdrop-blur-md">
          {isDailyDoubleSplash ? (
            /* Daily Double Golden Spotlight Animation */
            <div className="relative flex w-full max-w-4xl flex-col items-center justify-center overflow-hidden rounded-[2.5rem] border-4 border-[#FFE28A] bg-gradient-to-br from-[#1C2A6B] via-[#0B1026] to-[#3A1E08] px-10 py-16 text-center shadow-[0_0_120px_rgba(245,197,66,0.65)] animate-strike-pop">
              <div className="spotlight-beam spotlight-sweep absolute inset-0" />
              <div className="relative z-10 flex flex-col items-center gap-6">
                <div className="flex items-center gap-3 text-[#FFE28A]">
                  <Star className="h-10 w-10 fill-current animate-spin" style={{ animationDuration: '6s' }} />
                  <Sparkles className="h-12 w-12 animate-pulse" />
                  <Star className="h-10 w-10 fill-current animate-spin" style={{ animationDuration: '6s' }} />
                </div>
                <p className="text-lg font-extrabold tracking-[0.35em] text-[#FFE28A] uppercase">
                  {activeCategory.title}
                </p>
                <h2 className="font-display text-6xl font-black tracking-wider text-gold-gradient drop-shadow-[0_6px_24px_rgba(245,197,66,0.5)] md:text-8xl">
                  DAILY DOUBLE!
                </h2>
                <div className="mt-2 rounded-2xl border-2 border-[#F5C542]/70 bg-[#070A1A]/85 px-8 py-3">
                  <span className="text-sm font-bold tracking-[0.2em] text-slate-300 uppercase">
                    Wager:{' '}
                  </span>
                  <span className="font-mono-score text-3xl font-black text-[#F5C542]">
                    ${jeopardy.activeClue.dailyDoubleWager ?? activeClueObj.value}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Standard / Daily Double Clue Stage */
            <div
              className={`relative flex max-h-[90dvh] w-full max-w-5xl flex-col items-center justify-between overflow-y-auto rounded-[2.25rem] border-4 px-8 py-8 text-center shadow-[0_0_100px_rgba(29,78,216,0.55)] animate-strike-pop xl:px-10 xl:py-10 ${
                activeClueObj.isDailyDouble
                  ? 'border-[#FFE28A] bg-gradient-to-b from-[#1A2F7A] via-[#0F1E57] to-[#081036]'
                  : 'border-[#F5C542] bg-gradient-to-b from-[#1636A8] via-[#0D2375] to-[#08164F]'
              }`}
            >
              {/* Category & Dollar Value Pill */}
              <div className="mb-5 flex flex-wrap items-center justify-center gap-3">
                <span className="rounded-full border border-[#F5C542]/60 bg-[#070A1A]/75 px-5 py-1.5 text-sm font-extrabold tracking-[0.2em] text-[#FFE28A] uppercase md:text-base">
                  {activeCategory.title}
                </span>
                <span className="rounded-full bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-5 py-1.5 font-mono-score text-lg font-black text-[#0B1026] shadow-lg md:text-xl">
                  {activeClueObj.isDailyDouble
                    ? `DAILY DOUBLE • $${jeopardy.activeClue.dailyDoubleWager ?? activeClueObj.value}`
                    : `$${activeClueObj.value}`}
                </span>
              </div>

              {/* Giant Legible Clue Text */}
              <p className="my-4 max-w-4xl font-display text-2xl font-bold leading-snug text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] md:text-4xl xl:text-5xl">
                {activeClueObj.clue}
              </p>

              {/* Dramatic Answer Revealed Banner */}
              {jeopardy.activeClue.revealed ? (
                <div className="mt-5 w-full max-w-3xl rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E] via-[#25A168] to-[#1B7A4E] px-6 py-4 shadow-[0_0_45px_rgba(37,161,104,0.65)] animate-strike-pop">
                  <p className="text-xs font-extrabold tracking-[0.28em] text-[#FFE28A] uppercase">
                    CORRECT RESPONSE
                  </p>
                  <p className="mt-1 text-xl font-black text-white md:text-3xl">
                    {activeClueObj.answer}
                  </p>
                </div>
              ) : (
                <div className="mt-5 flex items-center gap-2 text-sm font-bold tracking-[0.25em] text-blue-200/70 uppercase">
                  <Sparkles className="h-4 w-4 text-[#F5C542]" />
                  Buzz in with your response!
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* === FINAL JEOPARDY FULL-SCREEN STAGE === */}
      {jeopardy.finalJeopardy.active && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040717]/95 p-6 backdrop-blur-lg">
          <div className="relative flex w-full max-w-5xl flex-col items-center justify-center overflow-hidden rounded-[2.5rem] border-4 border-[#FFE28A] bg-gradient-to-b from-[#162C85] via-[#0B1854] to-[#060C2E] px-10 py-14 text-center shadow-[0_0_120px_rgba(245,197,66,0.45)] animate-strike-pop">
            <div className="spotlight-beam spotlight-sweep absolute inset-0" />
            <div className="relative z-10 flex w-full flex-col items-center">
              <div className="mb-4 flex items-center gap-2 rounded-full border border-[#F5C542] bg-[#070A1A]/80 px-6 py-2">
                <Crown className="h-5 w-5 text-[#F5C542]" />
                <span className="text-sm font-black tracking-[0.3em] text-[#FFE28A] uppercase">
                  FINAL JEOPARDY!
                </span>
              </div>

              <h2 className="font-display text-4xl font-black tracking-wide text-gold-gradient md:text-6xl">
                {board.finalJeopardy.category}
              </h2>

              {jeopardy.finalJeopardy.stage === 'category' && (
                <p className="mt-8 text-xl font-semibold tracking-wider text-blue-100/80 uppercase md:text-2xl">
                  Lock in your wagers now!
                </p>
              )}

              {(jeopardy.finalJeopardy.stage === 'clue' ||
                jeopardy.finalJeopardy.stage === 'answer') && (
                <p className="mt-8 max-w-4xl font-display text-3xl font-bold leading-snug text-white drop-shadow md:text-5xl">
                  {board.finalJeopardy.clue}
                </p>
              )}

              {jeopardy.finalJeopardy.stage === 'answer' && (
                <div className="mt-8 w-full max-w-3xl rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E] via-[#25A168] to-[#1B7A4E] px-8 py-5 shadow-[0_0_45px_rgba(37,161,104,0.7)] animate-strike-pop">
                  <p className="text-xs font-extrabold tracking-[0.28em] text-[#FFE28A] uppercase">
                    FINAL JEOPARDY ANSWER
                  </p>
                  <p className="mt-1 text-2xl font-black text-white md:text-4xl">
                    {board.finalJeopardy.answer}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
