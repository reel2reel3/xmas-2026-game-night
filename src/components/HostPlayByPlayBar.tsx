import React from 'react';
import { ArrowRightCircle } from 'lucide-react';
import type { GameState } from '../types/game';

function resolveNextHostStep(state: GameState): { badge: string; text: string } | null {
  const gd = state.gameData || {};
  const gameId = state.activeGame;

  switch (gameId) {
    case 'who-said-it': {
      const w = gd.whoSaidIt || {};
      const submittedCount = Object.values(w.guesses || {}).filter(
        (g) => typeof g === 'string' && g.trim().length > 0
      ).length;
      if (!w.quoteRevealed) {
        return {
          badge: 'Step 1',
          text: 'Set your Timer (No Timer / 30s / 60s / Custom) and click Reveal Quote to TV & Phones.',
        };
      }
      if (!w.answersRevealed && !w.revealed) {
        return submittedCount === 0
          ? {
              badge: 'Step 2',
              text: 'Wait for players to type and submit their answers on their phones.',
            }
          : {
              badge: 'Step 3',
              text: `${submittedCount} submitted — click Reveal Players' Answers so everyone can vote Good/Bad.`,
            };
      }
      if (!w.revealed) {
        return {
          badge: 'Step 4',
          text: 'Click REVEAL QUOTE ANSWER, then let players tap 👍 Good & Lock In on their phones.',
        };
      }
      if (!w.roundScored) {
        return {
          badge: 'Step 5',
          text: 'Once players finish tapping 👍 & Lock In, click Go to Next Round & Award Points.',
        };
      }
      return { badge: 'Done', text: 'Round scored!' };
    }

    case 'scattergories': {
      const s = gd.scattergories || {};
      const submittedCount = Object.values(s.submissions || {}).filter(
        (arr) => Array.isArray(arr) && arr.some((a) => String(a).trim().length > 0)
      ).length;
      const isRunning = Boolean(s.timerEndAt && s.timerEndAt > Date.now());
      const revealedCount = Array.isArray(s.revealedCategoryIndices)
        ? s.revealedCategoryIndices.length
        : 0;
      if (!s.boardRevealed) {
        return {
          badge: 'Step 1',
          text: 'Pick a Category List, Spin Random Letter, set Timer, then click Start Timer & Reveal Board.',
        };
      }
      if (isRunning) {
        return {
          badge: 'Step 2',
          text: `Timer running (${submittedCount} submitted) — wait for players to finish typing.`,
        };
      }
      if (!s.revealAnswersOnTV && revealedCount < 6 && submittedCount > 0) {
        return {
          badge: 'Step 3',
          text: `Click Reveal Answer #${revealedCount + 1} (or Reveal All) so players can vote Good/Bad.`,
        };
      }
      if (!s.roundScored && submittedCount > 0) {
        return {
          badge: 'Step 4',
          text: 'Players tap 👍 Good & Lock In on phones — then click Go to Next Round & Award Points.',
        };
      }
      return {
        badge: 'Next',
        text: 'Click Go to Next Round & Award Points (or Spin Random Letter for a new round).',
      };
    }

    case 'two-truths': {
      const t = gd.twoTruths || {};
      const locked = Object.keys(t.selections || {}).length;
      if (!t.statementsRevealed) {
        return {
          badge: 'Step 1',
          text: 'Click REVEAL STATEMENTS TO TV & PHONES when everyone is ready.',
        };
      }
      if (!t.revealed) {
        return {
          badge: 'Step 2',
          text: `${locked} locked in — wait for players to pick #1, #2, or #3, then click REVEAL THE LIE & SCORE!`,
        };
      }
      return {
        badge: 'Step 3',
        text: 'Click Next above to move to the next round.',
      };
    }

    case 'quick-fire': {
      const q = gd.quickFire || {};
      const locked = Object.keys(q.selections || {}).length;
      if (!q.answerRevealed) {
        return {
          badge: 'Step 1',
          text: `${locked} picked — wait for players to choose A/B/C/D on phones, then click Reveal Answer & Score!`,
        };
      }
      return {
        badge: 'Step 2',
        text: 'Click Next Question above to continue.',
      };
    }

    case 'price-year': {
      const p = gd.priceYear || {};
      const guesses = Object.keys(p.guesses || {}).length;
      if (!p.revealed) {
        return {
          badge: 'Step 1',
          text: `${guesses} guessed — wait for phone guesses, then click Reveal Answer & Award Closest.`,
        };
      }
      return {
        badge: 'Step 2',
        text: 'Click Next Item above to continue.',
      };
    }

    case 'emoji-rebus':
    case 'music-trivia':
    case 'five-second':
    case 'charades': {
      if (state.activeBuzzer) {
        return {
          badge: 'Judge',
          text: `${state.activeBuzzer.contestantName} buzzed in — click Correct! (+1 Pt) or Wrong (0 Pts) in the top bar.`,
        };
      }
      return {
        badge: 'Live',
        text: 'Wait for a player to buzz in (or reveal answer & click Next to advance).',
      };
    }

    case 'word-scramble': {
      const w = gd.wordPuzzle || {};
      if (w.scrambleStage === 'ready') {
        return { badge: 'Step 1', text: 'Click Reveal Scramble to show the word and arm buzzers.' };
      }
      if (state.activeBuzzer) {
        return {
          badge: 'Step 2',
          text: `${state.activeBuzzer.contestantName} buzzed in — click Correct (+1) or Wrong (Penalty).`,
        };
      }
      if (w.scrambleStage !== 'solved') {
        return { badge: 'Step 2', text: 'Wait for a player to buzz in and unscramble the word.' };
      }
      return { badge: 'Step 3', text: 'Click Next Scramble to continue.' };
    }

    case 'mystery-scene': {
      const m = gd.mysteryScene || {};
      if (state.activeBuzzer) {
        return {
          badge: 'Judge',
          text: `${state.activeBuzzer.contestantName} buzzed in — click Correct (+pts) or Wrong (Lockout).`,
        };
      }
      if (!m.fullRevealed) {
        return {
          badge: 'Live',
          text: 'Active player/team picks a tile on their phone (or Host clicks a tile) until someone buzzes in.',
        };
      }
      return { badge: 'Next', text: 'Click Next Scene to continue.' };
    }

    case 'family-feud': {
      const f = gd.feud || {};
      if (f.phase === 'faceoff') {
        return { badge: 'Face-Off', text: 'Wait for buzz-in, reveal answer, then choose Play or Pass.' };
      }
      if (f.phase === 'steal') {
        return { badge: 'Steal', text: 'Other team gets 1 guess — click Steal Successful or Steal Failed.' };
      }
      if (f.phase === 'round-end') {
        return { badge: 'Next', text: 'Click Next Round to continue.' };
      }
      return { badge: 'Main Play', text: 'Reveal guessed answers or add Strikes (XXX).' };
    }

    case 'jeopardy': {
      const j = gd.jeopardy || {};
      if (j.finalJeopardy?.active) {
        return {
          badge: 'Final Jeopardy',
          text: 'Advance Category → Clue → Answer and grade each player/team wager.',
        };
      }
      if (j.activeClue) {
        return {
          badge: 'Live Clue',
          text: 'Click Arm Buzzers after reading the clue, then grade Correct (+$) or Wrong (-$ & Rebound).',
        };
      }
      return { badge: 'Board', text: 'Click any $ clue square to open it (or start Final Jeopardy).' };
    }

    case 'wheel': {
      const wh = gd.wheel || {};
      if (wh.solved) {
        return { badge: 'Solved', text: 'Click Next Puzzle (or Finish & Award).' };
      }
      return {
        badge: 'Live Turn',
        text: 'Active player/team Spins the Wheel, calls a letter, or solves the phrase.',
      };
    }

    case 'kids-corner':
      return {
        badge: 'Play',
        text: 'Pick a kid-friendly mode and award fun points toward the Prize Goal!',
      };

    default:
      return null;
  }
}

export const HostPlayByPlayBar: React.FC<{ state: GameState }> = ({ state }) => {
  const step = resolveNextHostStep(state);
  if (!step) return null;

  return (
    <div className="mt-4 flex items-center gap-2.5 rounded-full border border-[#F5C542]/35 bg-[#0B1026]/90 px-4 py-2 text-xs shadow-lg">
      <ArrowRightCircle className="h-4 w-4 shrink-0 text-[#F5C542]" />
      <span className="shrink-0 rounded-full bg-[#F5C542] px-2 py-0.5 text-[10px] font-black tracking-wider text-[#0B1026] uppercase">
        {step.badge}
      </span>
      <span className="font-semibold text-slate-100">{step.text}</span>
    </div>
  );
};

export default HostPlayByPlayBar;
