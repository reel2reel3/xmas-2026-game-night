import React, { useEffect, useRef, useState } from 'react';
import { Crown, Sparkles, Trophy } from 'lucide-react';
import type { GameId, GameState } from '../types/game';
import { isUniversalMatchGame } from './UniversalMatchHostBar';

interface WinnerInfo {
  winnerName: string;
  gameLabel: string;
  nightPts: number;
  funOnly: boolean;
}

const GAME_LABELS: Partial<Record<GameId, string>> = {
  'family-feud': 'Family Feud',
  jeopardy: 'Holiday Jeopardy!',
  wheel: 'Wheel of Fortune',
  'word-scramble': 'Word Scramble',
  'mystery-scene': 'Mystery Scene',
  'emoji-rebus': 'Emoji Rebus',
  'music-trivia': 'Music Trivia',
  'price-year': 'Price / Year',
  'quick-fire': 'Quick-Fire',
  'five-second': '5-Second Rule',
  charades: 'Charades',
  'who-said-it': 'Who Said It?',
  scattergories: 'Scattergories',
  'two-truths': 'Two Truths & a Lie',
};

function resolveUniversalWinner(state: GameState): WinnerInfo | null {
  const gameId = state.activeGame;
  const gd = state.gameData || {};
  const funOnly = Boolean(state.funOnly);
  const gameLabel = GAME_LABELS[gameId] || 'Game Night';
  const contestantName = (id: string) =>
    state.contestants.find((c) => c.id === id)?.name || id;

  if (isUniversalMatchGame(gameId)) {
    const m = gd.universalMatch?.[gameId];
    if (m?.nightPointsAwarded && m?.championName) {
      return {
        winnerName: String(m.championName),
        gameLabel,
        nightPts: Math.max(0, Number(m.nightRewardPoints ?? 1) || 0),
        funOnly,
      };
    }
    return null;
  }

  if (gameId === 'word-scramble') {
    const wp = gd.wordPuzzle;
    if (wp?.nightPointsAwarded && wp?.packWinnerKey) {
      let winnerName = 'Champion';
      if (wp.packWinnerKey === 'team1') winnerName = wp.team1Name || 'Team One';
      else if (wp.packWinnerKey === 'team2') winnerName = wp.team2Name || 'Team Two';
      else if (wp.packWinnerKey === 'tie') winnerName = 'Tie Game!';
      else winnerName = contestantName(wp.packWinnerKey);
      return {
        winnerName,
        gameLabel,
        nightPts: Math.max(0, Number(wp.nightRewardPoints ?? state.defaultNightPoints ?? 1) || 0),
        funOnly,
      };
    }
    return null;
  }

  if (gameId === 'mystery-scene') {
    const ms = gd.mysteryScene;
    if (ms?.mode === 'match3' && ms?.nightPointsAwarded && ms?.matchWinnerKey) {
      const winnerName =
        ms.matchWinnerKey === 'team1'
          ? ms.team1Name || 'Team One'
          : ms.matchWinnerKey === 'team2'
          ? ms.team2Name || 'Team Two'
          : contestantName(ms.matchWinnerKey);
      return {
        winnerName,
        gameLabel,
        nightPts: 5,
        funOnly,
      };
    }
    return null;
  }

  if (gameId === 'family-feud') {
    const feud = gd.feud;
    if (feud?.nightTotalAwarded) {
      const t1 = Number(feud.team1Score ?? 0);
      const t2 = Number(feud.team2Score ?? 0);
      const winnerName =
        t1 > t2
          ? feud.team1Name || 'Team One'
          : t2 > t1
          ? feud.team2Name || 'Team Two'
          : `${feud.team1Name || 'Team One'} & ${feud.team2Name || 'Team Two'}`;
      return {
        winnerName,
        gameLabel,
        nightPts: Math.max(0, Number(feud.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0),
        funOnly,
      };
    }
    return null;
  }

  if (gameId === 'jeopardy') {
    const jeop = gd.jeopardy;
    if (jeop?.matchFinished) {
      let winnerName = 'Champion';
      if (jeop.mode === 'singles') {
        const ids: string[] = Array.isArray(jeop.singlePlayerIds) ? jeop.singlePlayerIds : [];
        if (ids.length > 0) {
          const scores: Record<string, number> = jeop.singleScores || {};
          const maxScore = Math.max(...ids.map((id) => scores[id] ?? 0));
          const winners = ids.filter((id) => (scores[id] ?? 0) === maxScore);
          winnerName = winners.map(contestantName).join(' & ');
        }
      } else {
        const t1 = Number(jeop.team1Score ?? 0);
        const t2 = Number(jeop.team2Score ?? 0);
        winnerName =
          t1 > t2
            ? jeop.team1Name || 'Team One'
            : t2 > t1
            ? jeop.team2Name || 'Team Two'
            : `${jeop.team1Name || 'Team One'} & ${jeop.team2Name || 'Team Two'}`;
      }
      return {
        winnerName,
        gameLabel,
        nightPts: Math.max(0, Number(jeop.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0),
        funOnly,
      };
    }
    return null;
  }

  if (gameId === 'wheel') {
    const wheel = gd.wheel;
    if (wheel?.matchFinished) {
      const t1 = Number(wheel.team1Total ?? 0);
      const t2 = Number(wheel.team2Total ?? 0);
      const winnerName =
        t1 > t2
          ? wheel.team1Name || 'Team One'
          : t2 > t1
          ? wheel.team2Name || 'Team Two'
          : `${wheel.team1Name || 'Team One'} & ${wheel.team2Name || 'Team Two'}`;
      return {
        winnerName,
        gameLabel,
        nightPts: Math.max(0, Number(wheel.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0),
        funOnly,
      };
    }
    return null;
  }

  return null;
}

export const WinnerTrophyOverlay: React.FC<{ state: GameState }> = ({ state }) => {
  const isHiddenContext =
    state.gameData?.gameStarted !== true ||
    Boolean(state.showNightLeaderboard) ||
    state.activeGame === 'scoreboard' ||
    state.activeGame === 'lobby';

  const info = isHiddenContext ? null : resolveUniversalWinner(state);
  const winnerKey = info
    ? `${state.activeGame}:${info.winnerName}:${info.nightPts}`
    : null;

  const [visible, setVisible] = useState(false);
  const lastShownKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!winnerKey) {
      lastShownKeyRef.current = null;
      setVisible(false);
      return;
    }
    if (lastShownKeyRef.current !== winnerKey) {
      lastShownKeyRef.current = winnerKey;
      setVisible(true);
      const id = window.setTimeout(() => {
        setVisible(false);
      }, 5000);
      return () => window.clearTimeout(id);
    }
  }, [winnerKey]);

  if (!info || !visible) return null;

  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-[#070A1A]/60 backdrop-blur-sm">
      <div className="animate-strike-pop relative flex max-w-lg flex-col items-center rounded-3xl border-2 border-[#FFE28A] bg-gradient-to-b from-[#1A244D] via-[#101736] to-[#0B1026] px-10 py-8 text-center shadow-[0_0_80px_rgba(245,197,66,0.45)]">
        {/* Radial Glow */}
        <div className="pointer-events-none absolute -top-12 h-36 w-36 rounded-full bg-[#F5C542]/25 blur-2xl" />

        {/* Trophy Graphic */}
        <div className="relative mb-4 flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#FFE28A] bg-gradient-to-br from-[#FFE28A] via-[#F5C542] to-[#C88410] text-[#0B1026] shadow-[0_0_45px_rgba(245,197,66,0.75)]">
          <Trophy className="h-14 w-14 stroke-[2.2]" />
          <Crown className="absolute -top-5 h-9 w-9 text-[#FFE28A] drop-shadow-[0_2px_10px_rgba(245,197,66,0.9)]" />
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-3.5 py-1 text-xs font-black tracking-[0.22em] text-[#FFE28A] uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          {info.gameLabel} Winner
          <Sparkles className="h-3.5 w-3.5" />
        </div>

        <h2 className="font-display text-gold-gradient mt-3 text-4xl font-black tracking-tight sm:text-5xl">
          {info.winnerName}
        </h2>

        <div className="mt-4 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-5 py-2 text-sm font-black text-emerald-200">
          {info.funOnly
            ? '🎉 Fun Only Mode — Bragging Rights Earned!'
            : `+${info.nightPts} Night ${info.nightPts === 1 ? 'Point' : 'Points'} Awarded!`}
        </div>
      </div>
    </div>
  );
};

export default WinnerTrophyOverlay;
