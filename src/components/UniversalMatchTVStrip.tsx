import React from 'react';
import { Bell, Lock, Trophy } from 'lucide-react';
import { GameState } from '../types/game';
import { readUniversalMatch } from './UniversalMatchHostBar';

interface UniversalMatchTVStripProps {
  state: GameState;
}

export const UniversalMatchTVStrip: React.FC<UniversalMatchTVStripProps> = ({ state }) => {
  const match = readUniversalMatch(
    state.gameData,
    state.activeGame,
    state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1
  );
  const activeContestants = state.contestants.filter((c) => c.active !== false);
  const pool = activeContestants.length > 0 ? activeContestants : state.contestants;

  return (
    <div className="mb-2 flex w-full flex-col gap-1.5">
      {/* Ultra-compact single-line broadcast strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F5C542]/30 bg-[#0B1026]/85 px-3.5 py-1.5 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="font-mono-score rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-0.5 text-[11px] font-black tracking-wider text-[#F5C542] uppercase">
            GAMES {match.roundsCompleted} / {match.packSize} •{' '}
            {state.funOnly ? 'FUN ONLY' : `+${match.nightRewardPoints} NIGHT PTS`}
          </span>
        </div>

        {/* Team / Player Win & Lockout Badges */}
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {match.playerMode === 'teams' ? (
            [
              { key: 'team1', name: match.team1Name, ids: match.team1Ids, color: '#C81D25' },
              { key: 'team2', name: match.team2Name, ids: match.team2Ids, color: '#1B7A4E' },
            ].map((t) => {
              const isOut = match.lockedOutIds.includes(t.key);
              const isBuzzed = Boolean(
                state.activeBuzzer && t.ids.includes(state.activeBuzzer.contestantId)
              );
              return (
                <div
                  key={t.key}
                  style={{ borderColor: isBuzzed ? '#F5C542' : undefined }}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                    isBuzzed
                      ? 'animate-pulse bg-[#F5C542]/20 text-[#F5C542]'
                      : isOut
                      ? 'border-rose-500/40 bg-rose-950/50 text-rose-300 opacity-75'
                      : 'border-white/15 bg-white/5 text-white'
                  }`}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: t.color }}
                  />
                  <span className={isOut ? 'line-through' : ''}>{t.name}</span>
                  <span className="font-mono-score text-[#F5C542]">
                    {match.wins[t.key] ?? 0}W
                  </span>
                  {isBuzzed ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-[#F5C542]">
                      <Bell className="h-3 w-3" />
                      BUZZED IN!
                    </span>
                  ) : isOut ? (
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-rose-400">
                      <Lock className="h-2.5 w-2.5" />
                      OUT
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold text-emerald-400">READY</span>
                  )}
                </div>
              );
            })
          ) : (
            pool.slice(0, 6).map((c) => {
              const isOut = match.lockedOutIds.includes(c.id);
              const isBuzzed = state.activeBuzzer?.contestantId === c.id;
              return (
                <div
                  key={c.id}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    isBuzzed
                      ? 'animate-pulse border-[#F5C542] bg-[#F5C542]/20 text-[#F5C542]'
                      : isOut
                      ? 'border-rose-500/40 bg-rose-950/50 text-rose-300 opacity-75'
                      : 'border-white/10 bg-white/5 text-slate-100'
                  }`}
                >
                  <span>{c.avatar}</span>
                  <span className={`max-w-[85px] truncate ${isOut ? 'line-through' : ''}`}>
                    {c.name}
                  </span>
                  <span className="font-mono-score text-[#F5C542]">
                    {match.wins[c.id] ?? 0}W
                  </span>
                  {isBuzzed ? (
                    <span className="text-[10px] font-black text-[#F5C542]">🔔</span>
                  ) : isOut ? (
                    <span className="text-[10px] font-black text-rose-400">OUT</span>
                  ) : (
                    <span className="text-[9px] font-bold text-emerald-400">READY</span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Crisp Pack Champion Celebration Banner */}
      {match.nightPointsAwarded && match.championName && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[#F5C542] bg-gradient-to-r from-[#F5C542]/20 via-[#C81D25]/25 to-[#1B7A4E]/20 px-4 py-1.5 text-center text-xs font-black tracking-wide text-white shadow-lg sm:text-sm">
          <Trophy className="h-4 w-4 shrink-0 text-[#F5C542]" />
          <span>
            🏆 {match.championName} WINS!{' '}
            {state.funOnly
              ? '(Fun Only Mode — No Night Points Added)'
              : `+${match.nightRewardPoints} pts added to Game Night Total!`}
          </span>
        </div>
      )}
    </div>
  );
};

export default UniversalMatchTVStrip;
