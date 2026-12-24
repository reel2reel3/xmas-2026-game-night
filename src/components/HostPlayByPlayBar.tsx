import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Compass } from 'lucide-react';
import type { GameId } from '../types/game';

const HOST_PLAY_BY_PLAY: Partial<Record<GameId, string[]>> = {
  'who-said-it': [
    'Pick Timer (No Timer / 30s / 60s / Custom)',
    'Click Reveal Quote to TV & Phones (or Start Timer)',
    'Wait for phone answers, then click Reveal Players’ Answers for voting',
    'Click Reveal Quote Answer; players tap 👍 Good & Lock In',
    'Click Go to Next Round & Award Points',
  ],
  scattergories: [
    'Pick Category List & Spin Random Letter',
    'Set Timer (30s / 60s / Custom) & click Start Timer & Reveal Board',
    'Click Reveal Answer #1–#6 (or Reveal All) so players vote Good/Bad',
    'Players tap 👍 Good & Lock In on their phones',
    'Click Go to Next Round & Award Points',
  ],
  'two-truths': [
    'Click Reveal Statements to TV & Phones',
    'Wait for players to pick #1, #2, or #3 on phones',
    'Click Reveal the Lie & Score!',
    'Click Next for the next round',
  ],
  'quick-fire': [
    'Wait for players to pick A, B, C, or D on phones',
    'Optionally use 50/50 Lifeline',
    'Click Reveal Answer & Score!',
    'Click Next Question',
  ],
  'price-year': [
    'Wait for players to submit price/year guesses on phones',
    'Click Reveal Answer & Award Closest',
    'Click Next Item',
  ],
  'emoji-rebus': [
    'Wait for a player to buzz in on their phone',
    'Click Correct! (+1 Pt) in top bar (or Wrong 0 Pts)',
    'Click Reveal Answer & Next',
  ],
  'music-trivia': [
    'Play the Tune or show Finish the Lyric',
    'Wait for a player to buzz in on their phone',
    'Click Correct! (+1 Pt) in top bar & Reveal Answer',
    'Click Next',
  ],
  'five-second': [
    'Read the prompt aloud & click Start 5s Timer',
    'Award +1 Pt in top bar if they beat the buzzer',
    'Click Next Prompt',
  ],
  charades: [
    'Pick actor & reveal secret prompt (or Start 60s Timer)',
    'Players guess on phones or aloud',
    'Award +1 Pt in top bar & click Next',
  ],
  'word-scramble': [
    'Click Reveal Scramble',
    'First buzzer gets 5s to unscramble',
    'Click Correct (+1) or Wrong (Penalty)',
    'Click Next Scramble',
  ],
  'mystery-scene': [
    'Active player/team picks a tile on phone (or Host clicks tile)',
    'First buzzer guesses the hidden scene',
    'Click Correct (+pts) or Wrong (Lockout)',
    'Click Next Scene',
  ],
  'family-feud': [
    'Face-Off: 2 players buzz in — pick Play or Pass',
    'Reveal survey answers or add Strikes (XXX)',
    'On 3 Strikes, other team gets 1 Steal guess',
    'Click Award Bank to Winner',
  ],
  jeopardy: [
    'Click a $ clue square on the board',
    'Read the clue & click Arm Buzzers',
    'Grade Correct (+$) or Wrong (-$ & Rebound)',
    'Finish with Final Jeopardy',
  ],
  wheel: [
    'Active team/player spins the wheel',
    'Call a consonant (or Buy a Vowel for $250)',
    'Click Solve Puzzle to bank round cash',
    'Click Next Puzzle',
  ],
  'kids-corner': [
    'Pick a kid-friendly mode (Peek-a-Boo, I Spy, Riddles, Teen)',
    'Play together & award fun points toward the Prize Goal',
  ],
};

export const HostPlayByPlayBar: React.FC<{ gameId: GameId }> = ({ gameId }) => {
  const steps = HOST_PLAY_BY_PLAY[gameId];
  const [collapsed, setCollapsed] = useState(false);

  if (!steps || steps.length === 0) return null;

  return (
    <div className="mb-3 rounded-2xl border border-[#F5C542]/25 bg-[#0B1026]/85 px-3.5 py-2 text-xs text-slate-200">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 font-black tracking-wider text-[#F5C542] uppercase">
          <Compass className="h-3.5 w-3.5" />
          <span className="text-[11px]">Host Play-by-Play</span>
        </div>
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-slate-400 hover:bg-white/10 hover:text-white"
        >
          {collapsed ? (
            <>
              Show <ChevronDown className="h-3 w-3" />
            </>
          ) : (
            <>
              Hide <ChevronUp className="h-3 w-3" />
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
          {steps.map((step, i) => (
            <span key={i} className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
              <span className="font-mono-score inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#F5C542]/20 text-[10px] font-black text-[#FFE28A]">
                {i + 1}
              </span>
              <span className="text-slate-200">{step}</span>
              {i < steps.length - 1 && (
                <span className="text-slate-500">→</span>
              )}
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default HostPlayByPlayBar;
