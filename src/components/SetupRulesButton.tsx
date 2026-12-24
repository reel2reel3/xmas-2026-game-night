import React from 'react';
import { BookOpen, RotateCcw } from 'lucide-react';
import type { GameId } from '../types/game';
import { GAME_RULES } from '../data/gameRules';

interface SetupRulesButtonProps {
  gameId: GameId;
  showRulesOnTV?: boolean;
}

export const SetupRulesButton: React.FC<SetupRulesButtonProps> = ({
  gameId,
  showRulesOnTV = false,
}) => {
  const handleClick = () => {
    window.dispatchEvent(new CustomEvent('xmas-open-rules', { detail: { gameId } }));
  };

  const handleResetActiveGames = () => {
    const confirmed = window.confirm(
      'Reset all active games in progress and clear their boards/round state?\n\nGame Night scores, pack totals, and leaderboard history will NOT be affected.'
    );
    if (!confirmed) return;
    window.dispatchEvent(new CustomEvent('xmas-reset-active-games'));
  };

  const gameTitle = GAME_RULES[gameId]?.title ?? gameId;

  return (
    <div className="flex w-full flex-wrap items-start justify-between gap-3">
      <div className="font-display text-2xl font-black tracking-tight text-[#FFE28A] drop-shadow-sm sm:text-3xl">
        {gameTitle}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleResetActiveGames}
          title="Clear all in-progress games without affecting Game Night scores"
          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-400/35 bg-[#0B1026]/85 px-3 py-1.5 text-xs font-bold text-rose-200 transition hover:border-rose-400/70 hover:bg-rose-500/20 hover:text-white active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset Active Games</span>
        </button>
        <button
          type="button"
          onClick={handleClick}
          title="Open Game Rules & How to Play"
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
            showRulesOnTV
              ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#F5C542]'
              : 'border-white/15 bg-[#0B1026]/80 text-slate-200 hover:border-[#F5C542]/55 hover:text-[#F5C542]'
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Rules</span>
          {showRulesOnTV && (
            <span
              title="Rules currently displayed on TV"
              className="h-2 w-2 animate-pulse rounded-full bg-emerald-400"
            />
          )}
        </button>
      </div>
    </div>
  );
};
