import React from 'react';
import { Crown, Sparkles, Trophy } from 'lucide-react';
import { Contestant, GameScoreRecord } from '../types/game';

interface FullScoreboardViewProps {
  contestants: Contestant[];
  gameHistory: GameScoreRecord[];
  compact?: boolean;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export const FullScoreboardView: React.FC<FullScoreboardViewProps> = ({
  contestants,
  gameHistory,
  compact = false,
}) => {
  const ranked = [...contestants].sort(
    (a, b) => (b.nightTotal ?? 0) - (a.nightTotal ?? 0) || b.score - a.score
  );
  const recentGames = gameHistory.slice(-6);
  const startIndex = Math.max(0, gameHistory.length - recentGames.length);

  return (
    <div
      className={`glass-panel gold-border-glow mx-auto flex w-full max-w-5xl flex-col rounded-3xl shadow-2xl ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      }`}
    >
      {/* Header */}
      <div className="shrink-0 text-center">
        <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-3.5 py-0.5 text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
          <Sparkles className="h-3 w-3" />
          Christmas Eve Championship Standings
          <Sparkles className="h-3 w-3" />
        </div>
        <h2
          className={`font-display text-gold-gradient flex items-center justify-center gap-2.5 font-black tracking-tight uppercase ${
            compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'
          }`}
        >
          <Trophy className="h-7 w-7 text-[#F5C542] sm:h-9 sm:w-9" />
          Full Night Scoreboard
        </h2>
        <p className="mt-0.5 text-xs font-semibold tracking-wider text-slate-400 uppercase">
          {gameHistory.length === 0
            ? 'Live Current Game & Entire Night Totals'
            : `${gameHistory.length} ${gameHistory.length === 1 ? 'Game' : 'Games'} Saved Tonight`}
        </p>
      </div>

      {/* Ranked Standings */}
      {ranked.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-white/15 bg-white/5 p-6 text-center text-sm text-slate-400">
          No teams added yet — add contestants in the Host Console to track scores!
        </div>
      ) : (
        <div className="mt-3.5 space-y-2">
          {ranked.map((c, idx) => {
            const isFirst = idx === 0 && ((c.nightTotal ?? 0) > 0 || c.score > 0);
            const medal = MEDALS[idx] || `#${idx + 1}`;
            return (
              <div
                key={c.id}
                style={{
                  borderColor: isFirst ? 'rgba(245, 197, 66, 0.8)' : 'rgba(255, 255, 255, 0.12)',
                  boxShadow: isFirst ? '0 0 24px rgba(245, 197, 66, 0.22)' : undefined,
                }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-[#0B1026]/85 px-4 py-2.5 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5 text-xl font-black">
                    {medal}
                  </span>
                  <span
                    className="h-7 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="text-2xl">{c.avatar || '🎄'}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display truncate text-lg font-black text-white sm:text-2xl">
                        {c.name}
                      </span>
                      {isFirst && <Crown className="h-4 w-4 shrink-0 text-[#F5C542]" />}
                    </div>
                    <div className="text-xs font-semibold text-slate-400">
                      Current Game:{' '}
                      <span className="font-mono-score text-slate-200">
                        {c.score.toLocaleString()} pts
                      </span>
                    </div>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div className="font-mono-score text-2xl font-black text-[#F5C542] sm:text-3xl">
                    {(c.nightTotal ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] font-bold tracking-[0.2em] text-amber-200/70 uppercase">
                    Night Total
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Game-by-Game Breakdown Table */}
      {recentGames.length > 0 && (
        <div className="mt-3.5 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3">
          <div className="mb-1.5 text-[11px] font-black tracking-[0.2em] text-[#F5C542] uppercase">
            Game-by-Game Breakdown
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                  <th className="py-1.5 pr-3 font-bold">Team</th>
                  {recentGames.map((g, i) => (
                    <th key={g.id} className="px-2 py-1.5 text-right font-bold">
                      <span className="text-[#F5C542]">G{startIndex + i + 1}:</span>{' '}
                      <span className="text-slate-300">{g.gameLabel}</span>
                    </th>
                  ))}
                  <th className="px-2 py-1.5 text-right font-bold text-slate-300">Current</th>
                  <th className="py-1.5 pl-3 text-right font-black text-[#F5C542]">
                    Night Total
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {ranked.map((c) => (
                  <tr key={c.id} className="text-slate-200">
                    <td className="py-1.5 pr-3 font-bold">
                      <span className="mr-1.5">{c.avatar}</span>
                      {c.name}
                    </td>
                    {recentGames.map((g) => (
                      <td
                        key={g.id}
                        className="font-mono-score px-2 py-1.5 text-right text-slate-300"
                      >
                        {(g.scores[c.id] ?? 0).toLocaleString()}
                      </td>
                    ))}
                    <td className="font-mono-score px-2 py-1.5 text-right text-slate-300">
                      {c.score.toLocaleString()}
                    </td>
                    <td className="font-mono-score py-1.5 pl-3 text-right font-black text-[#F5C542]">
                      {(c.nightTotal ?? 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default FullScoreboardView;
