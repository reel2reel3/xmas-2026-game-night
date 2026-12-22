import React from 'react';
import { BookOpen } from 'lucide-react';
import type { GameId } from '../types/game';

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

  return (
    <button
      type="button"
      onClick={handleClick}
      title="Open Game Rules & How to Play"
      className={`absolute top-4 right-4 inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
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
  );
};
