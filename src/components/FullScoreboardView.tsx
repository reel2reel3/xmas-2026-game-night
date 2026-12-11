import React from 'react';
import {
  Award,
  Crown,
  Flame,
  History,
  Layers,
  Shield,
  Sparkles,
  Star,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ChampionshipSort,
  CompletedPackRecord,
  Contestant,
  GameId,
  GameScoreRecord,
  MiniSessionPack,
  ScoreboardTab,
  TEAM_HOUSES,
  TeamGroup,
} from '../types/game';

interface FullScoreboardViewProps {
  contestants: Contestant[];
  gameHistory: GameScoreRecord[];
  activePack?: MiniSessionPack | null;
  completedPacks?: CompletedPackRecord[];
  customTeams?: TeamGroup[];
  activeTab?: ScoreboardTab;
  championshipSort?: ChampionshipSort;
  onSelectTab?: (tab: ScoreboardTab) => void;
  onSelectSort?: (sort: ChampionshipSort) => void;
  onLaunchGame?: (gameId: GameId) => void;
  compact?: boolean;
  interactive?: boolean;
}

const MEDALS = ['🥇', '🥈', '🥉'];

const TAB_ITEMS: { id: ScoreboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'single', label: 'Single Game', icon: Zap },
  { id: 'pack', label: 'Mini-Session', icon: Layers },
  { id: 'championship', label: 'Championship', icon: Trophy },
  { id: 'teams', label: 'Teams', icon: Shield },
  { id: 'history', label: 'History', icon: History },
  { id: 'awards', label: 'Awards', icon: Award },
];

const SORT_ITEMS: { id: ChampionshipSort; label: string }[] = [
  { id: 'points', label: 'Total Points' },
  { id: 'trophies', label: 'Trophies Won' },
  { id: 'average', label: 'Avg / Game' },
];

const GAME_SHORT_LABELS: Partial<Record<GameId, string>> = {
  'mystery-scene': 'Hidden Scene',
  'family-feud': 'Family Feud',
  jeopardy: 'Jeopardy!',
  wheel: 'Wheel',
  'word-scramble': 'Word Scramble',
  'emoji-rebus': 'Emoji Rebus',
  'music-trivia': 'Music Trivia',
  'price-year': 'Price / Year',
  'quick-fire': 'Quick-Fire',
  'five-second': '5-Sec Rule',
  charades: 'Charades',
  'who-said-it': 'Who Said It?',
  scattergories: 'Scattergories',
  'two-truths': 'Two Truths',
  'kids-corner': 'Kids Corner',
};

function getAvgPerGame(c: Contestant): number {
  const gp = c.gamesPlayed ?? 0;
  if (gp <= 0) return c.nightTotal ?? 0;
  return Math.round((c.nightTotal ?? 0) / gp);
}

function getTotalTrophies(c: Contestant): number {
  return (c.packsWon ?? 0) * 3 + (c.gamesWon ?? 0);
}

export const FullScoreboardView: React.FC<FullScoreboardViewProps> = ({
  contestants,
  gameHistory,
  activePack = null,
  completedPacks = [],
  customTeams = [],
  activeTab = 'championship',
  championshipSort = 'points',
  onSelectTab,
  onSelectSort,
  onLaunchGame,
  compact = false,
  interactive = false,
}) => {
  const activePlayers = contestants.filter((c) => c.active !== false);
  const displayActivePlayers = activePlayers.length > 0 ? activePlayers : contestants;

  // --- Rankings per tab ---
  const singleRanked = [...displayActivePlayers].sort((a, b) => b.score - a.score);

  const packRanked = [...displayActivePlayers].sort(
    (a, b) => (b.packScore ?? 0) - (a.packScore ?? 0) || b.score - a.score
  );

  const championshipRanked = [...contestants].sort((a, b) => {
    if (championshipSort === 'trophies') {
      return (
        getTotalTrophies(b) - getTotalTrophies(a) ||
        (b.packsWon ?? 0) - (a.packsWon ?? 0) ||
        (b.nightTotal ?? 0) - (a.nightTotal ?? 0)
      );
    }
    if (championshipSort === 'average') {
      return getAvgPerGame(b) - getAvgPerGame(a) || (b.nightTotal ?? 0) - (a.nightTotal ?? 0);
    }
    return (b.nightTotal ?? 0) - (a.nightTotal ?? 0) || b.score - a.score;
  });

  // --- Teams / Houses aggregation ---
  const teamMap = new Map<
    string,
    {
      name: string;
      emoji: string;
      color: string;
      members: Contestant[];
      nightTotal: number;
      packScore: number;
      currentScore: number;
      gamesWon: number;
      packsWon: number;
    }
  >();

  for (const c of contestants) {
    const teamKey = c.teamName?.trim() || 'Unassigned';
    const customMatch = customTeams.find((t) => t.name === teamKey);
    const house = TEAM_HOUSES.find((h) => h.name === teamKey);
    const existing = teamMap.get(teamKey) || {
      name: teamKey,
      emoji: customMatch?.emoji || house?.emoji || '🎄',
      color: customMatch?.color || house?.color || c.color || '#F5C542',
      members: [],
      nightTotal: 0,
      packScore: 0,
      currentScore: 0,
      gamesWon: 0,
      packsWon: 0,
    };
    existing.members.push(c);
    existing.nightTotal += c.nightTotal ?? 0;
    existing.packScore += c.packScore ?? 0;
    existing.currentScore += c.score;
    existing.gamesWon += c.gamesWon ?? 0;
    existing.packsWon += c.packsWon ?? 0;
    teamMap.set(teamKey, existing);
  }

  const teamsRanked = Array.from(teamMap.values()).sort(
    (a, b) => b.nightTotal - a.nightTotal || b.currentScore - a.currentScore
  );

  const recentGames = gameHistory.slice(-6);
  const startIndex = Math.max(0, gameHistory.length - recentGames.length);

  // --- Fun Awards ---
  const nightChamp = [...contestants].sort((a, b) => (b.nightTotal ?? 0) - (a.nightTotal ?? 0))[0];
  const mostWins = [...contestants].sort((a, b) => getTotalTrophies(b) - getTotalTrophies(a))[0];
  const efficiencyMvp = [...contestants].sort((a, b) => getAvgPerGame(b) - getAvgPerGame(a))[0];
  const hotStreak = [...contestants].sort((a, b) => (b.streak ?? 0) - (a.streak ?? 0))[0];
  const ironElf = [...contestants].sort((a, b) => (b.gamesPlayed ?? 0) - (a.gamesPlayed ?? 0))[0];
  const latestPack = completedPacks[completedPacks.length - 1];

  return (
    <div
      className={`glass-panel gold-border-glow mx-auto flex w-full max-w-5xl flex-col rounded-3xl shadow-2xl ${
        compact ? 'p-3.5' : 'p-4 sm:p-6'
      }`}
    >
      {/* Header + 6 Scoreboard View Pills */}
      <div className="shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/15 px-3 py-0.5 text-[10px] font-black tracking-[0.2em] text-[#F5C542] uppercase">
              <Sparkles className="h-3 w-3" />
              Christmas Eve 2026 Studio
            </div>
            <h2
              className={`font-display text-gold-gradient mt-0.5 flex items-center gap-2 font-black tracking-tight uppercase ${
                compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
              }`}
            >
              <Trophy className="h-6 w-6 text-[#F5C542] sm:h-7 sm:w-7" />
              {TAB_ITEMS.find((t) => t.id === activeTab)?.label || 'Full Scoreboard'}
            </h2>
          </div>

          {/* Live Pack Status Chip if active */}
          {activePack && (
            <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-1.5 text-xs">
              <Layers className="h-4 w-4 text-emerald-300" />
              <div>
                <div className="font-black text-emerald-200">{activePack.name}</div>
                <div className="text-[10px] font-bold text-emerald-300/80 uppercase">
                  {activePack.completed
                    ? 'Pack Complete! 🏆'
                    : activePack.targetGames > 0
                    ? `Game ${Math.min(activePack.gamesCompleted + 1, activePack.targetGames)} of ${activePack.targetGames}`
                    : `${activePack.gamesCompleted} Games Played`}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 6 Pill Tabs */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {TAB_ITEMS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                disabled={!interactive && !onSelectTab}
                onClick={() => onSelectTab?.(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-black tracking-wide transition ${
                  isSelected
                    ? 'border-[#F5C542] bg-[#F5C542] text-[#0B1026] shadow-md shadow-[#F5C542]/25'
                    : interactive || onSelectTab
                    ? 'border-white/15 bg-white/5 text-slate-300 hover:border-[#F5C542]/50 hover:text-white'
                    : 'border-white/10 bg-white/5 text-slate-400'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB BODY */}
      <div className="mt-3.5 min-h-0 flex-1">
        {/* 1. SINGLE GAME STANDINGS */}
        {activeTab === 'single' && (
          <div className="space-y-2">
            {singleRanked.map((c, idx) => {
              const isFirst = idx === 0 && c.score > 0;
              return (
                <div
                  key={c.id}
                  style={{
                    borderColor: isFirst ? 'rgba(245, 197, 66, 0.8)' : 'rgba(255, 255, 255, 0.12)',
                    boxShadow: isFirst ? '0 0 22px rgba(245, 197, 66, 0.22)' : undefined,
                  }}
                  className="flex items-center justify-between gap-3 rounded-2xl border bg-[#0B1026]/85 px-4 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5 text-xl font-black">
                      {MEDALS[idx] || `#${idx + 1}`}
                    </span>
                    <span className="h-7 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                    <span className="text-2xl">{c.avatar || '🎄'}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display truncate text-lg font-black text-white sm:text-2xl">
                          {c.name}
                        </span>
                        {isFirst && <Crown className="h-4 w-4 shrink-0 text-[#F5C542]" />}
                        {c.teamName && (
                          <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                            {c.teamName}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-400">
                        Night Total: {(c.nightTotal ?? 0).toLocaleString()} pts
                      </div>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="font-mono-score text-2xl font-black text-[#F5C542] sm:text-3xl">
                      {c.score.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-bold tracking-[0.18em] text-amber-200/70 uppercase">
                      This Game
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 2. MINI-SESSION PACK (3-PACK / 4-PACK / 5-PACK) */}
        {activeTab === 'pack' && (
          <div className="space-y-3">
            {!activePack ? (
              <div className="rounded-2xl border border-dashed border-[#F5C542]/35 bg-[#F5C542]/5 p-5 text-center">
                <Layers className="mx-auto h-8 w-8 text-[#F5C542]" />
                <h3 className="font-display mt-2 text-xl font-black text-white">
                  No Mini-Session Pack Active Yet
                </h3>
                <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                  Start a <strong>3-Pack</strong>, <strong>4-Pack</strong>, or <strong>5-Pack</strong> from the Host Console so guests can jump in and out between mini-sessions!
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5">
                  <div>
                    <div className="text-sm font-black text-white">{activePack.name}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {activePack.targetGames > 0 &&
                        Array.from({ length: activePack.targetGames }).map((_, i) => {
                          const done = i < activePack.gamesCompleted;
                          const curr = i === activePack.gamesCompleted && !activePack.completed;
                          const queuedGame = activePack.playlist[i];
                          return (
                            <button
                              key={i}
                              type="button"
                              disabled={!queuedGame || !onLaunchGame}
                              onClick={() => queuedGame && onLaunchGame?.(queuedGame)}
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase transition ${
                                done
                                  ? 'bg-emerald-500 text-[#0B1026]'
                                  : curr
                                  ? 'border border-[#F5C542] bg-[#F5C542]/20 text-[#F5C542]'
                                  : 'bg-white/10 text-slate-400'
                              }`}
                            >
                              {done ? '✓ ' : ''}G{i + 1}
                              {queuedGame ? `: ${GAME_SHORT_LABELS[queuedGame] || queuedGame}` : ''}
                            </button>
                          );
                        })}
                    </div>
                  </div>
                  {activePack.completed && (
                    <span className="rounded-xl bg-[#F5C542] px-3 py-1.5 text-xs font-black text-[#0B1026] uppercase shadow-lg">
                      🏆 Pack Champion Crowned!
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  {packRanked.map((c, idx) => {
                    const isWinner = activePack.completed
                      ? activePack.winnerIds.includes(c.id)
                      : idx === 0 && (c.packScore ?? 0) > 0;
                    return (
                      <div
                        key={c.id}
                        style={{
                          borderColor: isWinner ? 'rgba(245, 197, 66, 0.85)' : 'rgba(255, 255, 255, 0.12)',
                          boxShadow: isWinner ? '0 0 24px rgba(245, 197, 66, 0.25)' : undefined,
                        }}
                        className="flex items-center justify-between gap-3 rounded-2xl border bg-[#0B1026]/85 px-4 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5 text-xl font-black">
                            {MEDALS[idx] || `#${idx + 1}`}
                          </span>
                          <span className="h-7 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                          <span className="text-2xl">{c.avatar || '🎄'}</span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-display truncate text-lg font-black text-white sm:text-2xl">
                                {c.name}
                              </span>
                              {isWinner && <Crown className="h-4 w-4 shrink-0 text-[#F5C542]" />}
                            </div>
                            <div className="text-[11px] font-semibold text-slate-400">
                              Current Game: {c.score.toLocaleString()} pts • Night: {(c.nightTotal ?? 0).toLocaleString()}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-mono-score text-2xl font-black text-emerald-300 sm:text-3xl">
                            {(c.packScore ?? 0).toLocaleString()}
                          </div>
                          <div className="text-[10px] font-bold tracking-[0.18em] text-emerald-200/70 uppercase">
                            Pack Pts
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* 3. CHAMPIONSHIP STANDINGS (WITH SORT PILLS + LIVE MINI-PACK STANDINGS) */}
        {activeTab === 'championship' && (
          <div className="space-y-2.5">
            {/* Inline Mini-Session Pack Standings Strip when a pack is active */}
            {activePack && (
              <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 px-3.5 py-2.5">
                <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-black text-emerald-200">
                    <Layers className="h-3.5 w-3.5 text-emerald-300" />
                    <span>{activePack.name} — Mini-Pack Standings</span>
                  </div>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-black text-emerald-200 uppercase">
                    {activePack.completed
                      ? 'Pack Complete 🏆'
                      : activePack.targetGames > 0
                      ? `Game ${Math.min(activePack.gamesCompleted + 1, activePack.targetGames)} of ${activePack.targetGames}`
                      : `${activePack.gamesCompleted} Games Played`}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {packRanked.map((c, idx) => (
                    <div
                      key={c.id}
                      className="flex items-center gap-1.5 rounded-xl border border-emerald-400/25 bg-[#0B1026]/80 px-2.5 py-1 text-xs"
                    >
                      <span className="font-black">{MEDALS[idx] || `#${idx + 1}`}</span>
                      <span>{c.avatar || '🎄'}</span>
                      <span className="font-bold text-white">{c.name}</span>
                      <span className="font-mono-score font-black text-emerald-300">
                        {(c.packScore ?? 0).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Ranked by: <strong className="text-[#F5C542]">{SORT_ITEMS.find((s) => s.id === championshipSort)?.label}</strong>
              </span>
              <div className="flex items-center gap-1">
                {SORT_ITEMS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    disabled={!onSelectSort}
                    onClick={() => onSelectSort?.(s.id)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      championshipSort === s.id
                        ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#F5C542]'
                        : onSelectSort
                        ? 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                        : 'border-white/10 bg-white/5 text-slate-500'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              {championshipRanked.map((c, idx) => {
                const isFirst = idx === 0 && ((c.nightTotal ?? 0) > 0 || getTotalTrophies(c) > 0);
                const isSittingOut = c.active === false;
                return (
                  <div
                    key={c.id}
                    style={{
                      borderColor: isFirst ? 'rgba(245, 197, 66, 0.8)' : 'rgba(255, 255, 255, 0.12)',
                      boxShadow: isFirst ? '0 0 24px rgba(245, 197, 66, 0.22)' : undefined,
                    }}
                    className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-[#0B1026]/85 px-4 py-2.5 ${
                      isSittingOut ? 'opacity-70' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/5 text-xl font-black">
                        {MEDALS[idx] || `#${idx + 1}`}
                      </span>
                      <span className="h-7 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: c.color }} />
                      <span className="text-2xl">{c.avatar || '🎄'}</span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-display truncate text-lg font-black text-white sm:text-2xl">
                            {c.name}
                          </span>
                          {isFirst && <Crown className="h-4 w-4 shrink-0 text-[#F5C542]" />}
                          {isSittingOut && (
                            <span className="rounded-full border border-slate-500/40 bg-slate-700/40 px-2 py-0.5 text-[10px] font-bold text-slate-300 uppercase">
                              Sitting Out
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-slate-400">
                          <span>🏆 {c.packsWon ?? 0} Packs</span>
                          <span>🥇 {c.gamesWon ?? 0} Games</span>
                          <span>⚡ Avg {getAvgPerGame(c).toLocaleString()}/game</span>
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0 text-right">
                      <div className="font-mono-score text-2xl font-black text-[#F5C542] sm:text-3xl">
                        {championshipSort === 'average'
                          ? getAvgPerGame(c).toLocaleString()
                          : (c.nightTotal ?? 0).toLocaleString()}
                      </div>
                      <div className="text-[10px] font-bold tracking-[0.18em] text-amber-200/70 uppercase">
                        {championshipSort === 'average' ? 'Avg / Game' : 'Night Total'}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 4. TEAMS / HOUSES LEADERBOARD */}
        {activeTab === 'teams' && (
          <div className="space-y-2.5">
            {teamsRanked.map((team, idx) => {
              const isFirst = idx === 0 && team.nightTotal > 0;
              return (
                <div
                  key={team.name}
                  style={{
                    borderColor: isFirst ? 'rgba(245, 197, 66, 0.8)' : `${team.color}66`,
                    boxShadow: isFirst ? '0 0 24px rgba(245, 197, 66, 0.22)' : undefined,
                  }}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-[#0B1026]/85 px-4 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-2xl">
                      {MEDALS[idx] || `#${idx + 1}`}
                    </span>
                    <span className="h-8 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: team.color }} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{team.emoji}</span>
                        <span className="font-display text-xl font-black text-white sm:text-2xl">
                          {team.name}
                        </span>
                        {isFirst && <Crown className="h-5 w-5 text-[#F5C542]" />}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {team.members.map((m) => (
                          <span
                            key={m.id}
                            className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[11px] font-bold text-slate-200"
                          >
                            {m.avatar} {m.name} ({(m.nightTotal ?? 0).toLocaleString()})
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <div className="font-mono-score text-2xl font-black text-[#F5C542] sm:text-3xl">
                      {team.nightTotal.toLocaleString()}
                    </div>
                    <div className="text-[10px] font-bold tracking-[0.16em] text-amber-200/75 uppercase">
                      Night Total
                      {activePack ? ` • Pack: ${team.packScore.toLocaleString()}` : ''} • 🏆 {team.packsWon}P / 🥇 {team.gamesWon}G
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. MATCH HISTORY & PAST PACK CHAMPIONS */}
        {activeTab === 'history' && (
          <div className="space-y-3">
            {completedPacks.length > 0 && (
              <div className="rounded-2xl border border-[#F5C542]/30 bg-[#F5C542]/10 p-3">
                <div className="mb-1.5 text-[11px] font-black tracking-[0.2em] text-[#F5C542] uppercase">
                  Mini-Session Pack Hall of Fame
                </div>
                <div className="flex flex-wrap gap-2">
                  {completedPacks.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-[#F5C542]/35 bg-[#0B1026]/85 px-3 py-1.5 text-xs"
                    >
                      <span className="font-black text-white">{p.name}:</span>{' '}
                      <span className="font-bold text-[#F5C542]">
                        🏆 {p.winnerNames.join(' & ') || 'Tie'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {recentGames.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-white/5 p-6 text-center text-sm text-slate-400">
                No completed games logged yet — click <strong>Save Game &amp; Start Next</strong> after a round to record it here!
              </div>
            ) : (
              <div className="rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-white/10 text-[11px] uppercase text-slate-400">
                        <th className="py-1.5 pr-3 font-bold">Player / Team</th>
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
                      {championshipRanked.map((c) => (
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
        )}

        {/* 6. FUN AWARDS & SUPERLATIVES */}
        {activeTab === 'awards' && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'Night Champion',
                icon: Crown,
                accent: 'text-[#F5C542]',
                winner: nightChamp ? `${nightChamp.avatar} ${nightChamp.name}` : 'TBD',
                stat: nightChamp ? `${(nightChamp.nightTotal ?? 0).toLocaleString()} pts` : 'Play to claim!',
              },
              {
                title: 'Most Trophies',
                icon: Trophy,
                accent: 'text-amber-300',
                winner: mostWins ? `${mostWins.avatar} ${mostWins.name}` : 'TBD',
                stat: mostWins
                  ? `${mostWins.packsWon ?? 0} Packs • ${mostWins.gamesWon ?? 0} Games`
                  : '0 wins yet',
              },
              {
                title: 'Efficiency MVP',
                icon: Zap,
                accent: 'text-emerald-300',
                winner: efficiencyMvp ? `${efficiencyMvp.avatar} ${efficiencyMvp.name}` : 'TBD',
                stat: efficiencyMvp ? `${getAvgPerGame(efficiencyMvp).toLocaleString()} avg/game` : '—',
              },
              {
                title: 'Hot Streak',
                icon: Flame,
                accent: 'text-orange-400',
                winner: hotStreak && (hotStreak.streak ?? 0) > 0 ? `${hotStreak.avatar} ${hotStreak.name}` : 'Up for Grabs!',
                stat: hotStreak && (hotStreak.streak ?? 0) > 0 ? `${hotStreak.streak}x streak` : 'Answer right to build streak',
              },
              {
                title: 'Latest Pack Champ',
                icon: Star,
                accent: 'text-purple-300',
                winner: latestPack ? latestPack.winnerNames.join(' & ') : activePack ? activePack.name : 'No Pack Yet',
                stat: latestPack ? latestPack.name : activePack ? 'In Progress...' : 'Start a 3-Pack or 4-Pack!',
              },
              {
                title: 'Iron Elf',
                icon: Sparkles,
                accent: 'text-sky-300',
                winner: ironElf ? `${ironElf.avatar} ${ironElf.name}` : 'TBD',
                stat: ironElf ? `${ironElf.gamesPlayed ?? 0} games played` : '0 games',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-white/10 bg-[#0B1026]/85 p-3.5"
                >
                  <div className={`flex items-center gap-1.5 text-[11px] font-black tracking-widest uppercase ${card.accent}`}>
                    <Icon className="h-4 w-4" />
                    {card.title}
                  </div>
                  <div className="font-display mt-1.5 truncate text-xl font-black text-white">
                    {card.winner}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-slate-400">{card.stat}</div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default FullScoreboardView;
