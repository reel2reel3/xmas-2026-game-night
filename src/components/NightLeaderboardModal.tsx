import React from 'react';
import { Crown, Sparkles, Trophy, X } from 'lucide-react';
import { Contestant, GameScoreRecord } from '../types/game';

interface NightLeaderboardModalProps {
  isOpen: boolean;
  contestants: Contestant[];
  gameHistory: GameScoreRecord[];
  onClose?: () => void;
}

const MEDALS = ['🥇', '🥈', '🥉'];

export const NightLeaderboardModal: React.FC<NightLeaderboardModalProps> = ({
  isOpen,
  contestants,
  gameHistory,
  onClose,
}) => {
  if (!isOpen) return null;

  const ranked = [...contestants].sort(
    (a, b) => (b.nightTotal ?? 0) - (a.nightTotal ?? 0) || b.score - a.score
  );
  const recentGames = gameHistory.slice(-6);
  const startIndex = Math.max(0, gameHistory.length - recentGames.length);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Christmas Eve Grand Leaderboard"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A1A]/88 p-4 backdrop-blur-md sm:p-6"
    >
      {/* Ambient Gold Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgba(245, 197, 66, 0.35) 0%, rgba(200, 29, 37, 0.12) 45%, transparent 72%)',
        }}
      />

      <div className="glass-panel gold-border-glow relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl p-5 shadow-2xl sm:p-7">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Night Leaderboard"
            className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        {/* Header */}
        <div className="shrink-0 text-center">
          <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-4 py-1 text-xs font-black tracking-[0.24em] text-[#F5C542] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Multi-Game Championship Standings
            <Sparkles className="h-3.5 w-3.5" />
          </div>
          <h2 className="font-display text-gold-gradient flex items-center justify-center gap-3 text-3xl font-black tracking-tight uppercase sm:text-5xl">
            <Trophy className="h-8 w-8 text-[#F5C542] sm:h-10 sm:w-10" />
            Christmas Eve Grand Leaderboard
          </h2>
          <p className="mt-1 text-xs font-semibold tracking-wider text-slate-400 uppercase">
            {gameHistory.length === 0
              ? 'Live Entire Night Totals'
              : `${gameHistory.length} ${gameHistory.length === 1 ? 'Game' : 'Games'} Recorded Tonight`}
          </p>
        </div>

        {/* Ranked Standings */}
        <div className="mt-4 min-h-0 flex-1 space-y-2.5 overflow-y-auto pr-1">
          {ranked.map((c, idx) => {
            const isFirst = idx === 0 && (c.nightTotal ?? 0) > 0;
            const medal = MEDALS[idx] || `#${idx + 1}`;
            return (
              <div
                key={c.id}
                style={{
                  borderColor: isFirst ? 'rgba(245, 197, 66, 0.8)' : 'rgba(255, 255, 255, 0.12)',
                  boxShadow: isFirst ? '0 0 28px rgba(245, 197, 66, 0.25)' : undefined,
                }}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-[#0B1026]/85 px-4 py-3 sm:px-5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-2xl font-black">
                    {medal}
                  </span>
                  <span
                    className="h-8 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                  <span className="text-2xl sm:text-3xl">{c.avatar || '🎄'}</span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display truncate text-xl font-black text-white sm:text-2xl">
                        {c.name}
                      </span>
                      {isFirst && <Crown className="h-5 w-5 shrink-0 text-[#F5C542]" />}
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
                  <div className="font-mono-score text-3xl font-black text-[#F5C542] sm:text-4xl">
                    {(c.nightTotal ?? 0).toLocaleString()}
                  </div>
                  <div className="text-[10px] font-bold tracking-[0.2em] text-amber-200/70 uppercase">
                    Night Total
                  </div>
                </div>
              </div>
            );
          })}

          {/* Game-by-Game Breakdown Table */}
          {recentGames.length > 0 && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              <div className="mb-2 text-[11px] font-black tracking-[0.2em] text-[#F5C542] uppercase">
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
      </div>
    </div>
  );
};

export default NightLeaderboardModal;
