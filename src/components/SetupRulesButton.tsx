import React, { useEffect, useState } from 'react';
import { BookOpen, Monitor, RotateCcw } from 'lucide-react';
import type { GameId } from '../types/game';
import { GAME_RULES } from '../data/gameRules';

interface SetupRulesButtonProps {
  gameId: GameId;
  showRulesOnTV?: boolean;
}

export const QUICK_RULES: Partial<Record<GameId, string>> = {
  'family-feud':
    'Two teams face off to name the top survey answers before 3 strikes (XXX). First team to 300 points wins!',
  jeopardy:
    'Buzz in to answer clues for $100–$500—wrong answers open a steal. Highest score after Final Jeopardy wins!',
  wheel:
    'Spin the wheel, call consonants to build your bank, and solve the phrase. Highest team total wins the Night Points!',
  'mystery-scene':
    'Uncover tiles to reveal a hidden scene and buzz in as soon as you know it. Best of 3 scenes (or quick single solve) wins!',
  'word-scramble':
    'Wait for the scramble, then buzz in first and unscramble the word before the 5-second clock runs out. Most wins takes the Night Points!',
  'emoji-rebus':
    'Decode the emoji clues into a movie, song, or phrase and buzz in first to answer. Highest score wins (ties go to Sudden Death)!',
  'music-trivia':
    'Listen to the tune or read the lyrics, then buzz in first to name the song or finish the line. Highest score wins (ties go to Sudden Death)!',
  'price-year':
    'Type your closest price or release year guess on your phone—closest to the real number scores! Highest score wins (ties go to Sudden Death)!',
  'quick-fire':
    'Everyone picks A, B, C, or D on their phones at the same time—1 point per right answer, no negative points. Highest score wins!',
  'five-second':
    'Type 3 things that fit the prompt on your phone before the timer runs out, then vote on answers together! Highest score wins (ties go to Sudden Death)!',
  charades:
    'Act out the secret prompt without talking while your team guesses before time runs out. Highest score wins (ties go to Sudden Death)!',
  'who-said-it':
    'Type who said the quote on your phone! Everyone votes on the revealed answers—tap 👍 if your answer was good for 1 point. Highest score wins (5 questions per pack)!',
  scattergories:
    'Type an answer starting with the spun letter for all 6 categories on your phone. At the end of each round, all players vote on whether each answer is "good" or "bad"—every good unique answer earns 1 point!',
  'two-truths':
    'Tap 1, 2, or 3 on your phone to spot the 1 lie—1 point per right guess, no negative points. Highest score wins (ties go to Sudden Death)!',
  'kids-corner':
    'Pick a kid-friendly challenge—Peek-a-Boo, I Spy, Riddles, or Teen Trivia—and earn points to unlock a prize!',
};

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
  const quickRule = QUICK_RULES[gameId] ?? GAME_RULES[gameId]?.tagline;
  const [quickOnTV, setQuickOnTV] = useState(true);

  useEffect(() => {
    const onSync = (e: Event) => {
      const val = (e as CustomEvent<{ show: boolean }>).detail?.show;
      if (typeof val === 'boolean') setQuickOnTV(val);
    };
    window.addEventListener('xmas-quick-rules-tv-changed', onSync);
    window.dispatchEvent(new CustomEvent('xmas-query-quick-rules-tv'));
    return () => window.removeEventListener('xmas-quick-rules-tv-changed', onSync);
  }, []);

  const handleToggleQuickOnTV = () => {
    window.dispatchEvent(new CustomEvent('xmas-toggle-quick-rules-tv'));
  };

  return (
    <div className="w-full space-y-2">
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

      {quickRule && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F5C542]/25 bg-[#070A1A]/75 px-3.5 py-2 text-xs font-medium leading-relaxed text-slate-200">
          <div className="min-w-0 flex-1">
            <span className="mr-1.5 font-black tracking-wider text-[#F5C542] uppercase">
              Quick Rules:
            </span>
            {quickRule}
          </div>
          <button
            type="button"
            onClick={handleToggleQuickOnTV}
            title="Show or hide these Quick Rules on the TV screen"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-black transition active:scale-95 ${
              quickOnTV
                ? 'border-[#F5C542] bg-[#F5C542] text-[#0B1026]'
                : 'border-white/15 bg-white/5 text-slate-200 hover:border-[#F5C542]/60 hover:text-[#FFE28A]'
            }`}
          >
            <Monitor className="h-3.5 w-3.5" />
            {quickOnTV ? 'Showing on TV' : 'Show on TV'}
          </button>
        </div>
      )}
    </div>
  );
};
