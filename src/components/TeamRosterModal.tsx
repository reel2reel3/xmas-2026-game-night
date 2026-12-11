import React from 'react';
import { Crown, Layers, Shield, Sparkles, Users, X } from 'lucide-react';
import { Contestant, MiniSessionPack, TEAM_HOUSES, TeamGroup } from '../types/game';

interface TeamRosterModalProps {
  isOpen: boolean;
  contestants: Contestant[];
  customTeams?: TeamGroup[];
  activePack?: MiniSessionPack | null;
  onClose?: () => void;
  inline?: boolean;
}

export const TeamRosterModal: React.FC<TeamRosterModalProps> = ({
  isOpen,
  contestants,
  customTeams = [],
  activePack = null,
  onClose,
  inline = false,
}) => {
  if (!isOpen) return null;

  const activePlayers = contestants.filter((c) => c.active !== false);
  const sittingOut = contestants.filter((c) => c.active === false);

  // Build ordered team groups (custom teams + any assigned houses)
  const teamMap = new Map<
    string,
    {
      name: string;
      emoji: string;
      color: string;
      members: Contestant[];
      currentTotal: number;
      packTotal: number;
      nightTotal: number;
    }
  >();

  // Seed custom teams first so even newly created teams appear
  for (const ct of customTeams) {
    teamMap.set(ct.name, {
      name: ct.name,
      emoji: ct.emoji,
      color: ct.color,
      members: [],
      currentTotal: 0,
      packTotal: 0,
      nightTotal: 0,
    });
  }

  const soloActive: Contestant[] = [];

  for (const c of activePlayers) {
    const tName = c.teamName?.trim();
    if (!tName) {
      soloActive.push(c);
      continue;
    }
    const customMatch = customTeams.find((t) => t.name === tName);
    const houseMatch = TEAM_HOUSES.find((h) => h.name === tName);
    const existing = teamMap.get(tName) || {
      name: tName,
      emoji: customMatch?.emoji || houseMatch?.emoji || '🎄',
      color: customMatch?.color || houseMatch?.color || c.color || '#F5C542',
      members: [],
      currentTotal: 0,
      packTotal: 0,
      nightTotal: 0,
    };
    existing.members.push(c);
    existing.currentTotal += c.score;
    existing.packTotal += c.packScore ?? 0;
    existing.nightTotal += c.nightTotal ?? 0;
    teamMap.set(tName, existing);
  }

  const teamCards = Array.from(teamMap.values()).filter(
    (t) => t.members.length > 0 || customTeams.some((ct) => ct.name === t.name)
  );
  const maxTeamNight =
    teamCards.length > 0 ? Math.max(...teamCards.map((t) => t.nightTotal)) : 0;

  const content = (
    <div className="glass-panel gold-border-glow relative flex max-h-[90dvh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl p-5 shadow-2xl sm:p-6">
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Teams Roster"
          className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 text-slate-300 transition hover:bg-white/20 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      )}

      {/* Header */}
      <div className="shrink-0 text-center">
        <div className="mb-1 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-4 py-0.5 text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          Live Studio Lineup
          <Sparkles className="h-3.5 w-3.5" />
        </div>
        <h2 className="font-display text-gold-gradient flex items-center justify-center gap-2.5 text-3xl font-black tracking-tight uppercase sm:text-4xl">
          <Shield className="h-7 w-7 text-[#F5C542] sm:h-9 sm:w-9" />
          Tonight&apos;s Teams &amp; Couples
        </h2>
        <div className="mt-1.5 flex flex-wrap items-center justify-center gap-2 text-xs font-bold text-slate-300">
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-3 py-0.5 text-emerald-300">
            <Users className="h-3.5 w-3.5" />
            {activePlayers.length} Playing Now
          </span>
          {activePack && (
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-500/10 px-3 py-0.5 text-emerald-200">
              <Layers className="h-3.5 w-3.5" />
              {activePack.name}
              {activePack.targetGames > 0 && !activePack.completed
                ? ` • Game ${Math.min(activePack.gamesCompleted + 1, activePack.targetGames)}/${activePack.targetGames}`
                : ''}
            </span>
          )}
        </div>
      </div>

      {/* Team / Couple Cards */}
      <div className="mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto pr-1">
        {teamCards.length > 0 && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {teamCards.map((team) => {
              const isLeading = maxTeamNight > 0 && team.nightTotal === maxTeamNight;
              return (
                <div
                  key={team.name}
                  style={{
                    borderColor: isLeading ? 'rgba(245, 197, 66, 0.85)' : `${team.color}66`,
                    boxShadow: isLeading ? '0 0 24px rgba(245, 197, 66, 0.22)' : undefined,
                  }}
                  className="flex flex-col justify-between rounded-2xl border bg-[#0B1026]/88 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-7 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: team.color }}
                        />
                        <span className="text-2xl">{team.emoji}</span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-display truncate text-lg font-black text-white">
                              {team.name}
                            </h3>
                            {isLeading && <Crown className="h-4 w-4 shrink-0 text-[#F5C542]" />}
                          </div>
                          <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                            {team.members.length}{' '}
                            {team.members.length === 1 ? 'Player' : 'Players'}
                          </div>
                        </div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-mono-score text-xl font-black text-[#F5C542]">
                          {team.nightTotal.toLocaleString()}
                        </div>
                        <div className="text-[9px] font-bold tracking-widest text-amber-200/70 uppercase">
                          Night Pts
                        </div>
                      </div>
                    </div>

                    {/* Team Members */}
                    <div className="mt-3 space-y-1.5">
                      {team.members.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-white/10 bg-white/5 px-3 py-2 text-center text-xs text-slate-500">
                          No active players assigned
                        </div>
                      ) : (
                        team.members.map((m) => (
                          <div
                            key={m.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5"
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="text-lg">{m.avatar || '🎄'}</span>
                              <span className="truncate text-sm font-bold text-white">
                                {m.name}
                              </span>
                            </div>
                            <div className="shrink-0 text-right text-xs">
                              <span className="font-mono-score font-black text-[#F5C542]">
                                {m.score.toLocaleString()}
                              </span>
                              <span className="ml-1 text-[10px] text-slate-400">
                                (🏆 {(m.nightTotal ?? 0).toLocaleString()})
                              </span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Team Sub-totals */}
                  <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] font-bold text-slate-400">
                    <span>Game: {team.currentTotal.toLocaleString()}</span>
                    {activePack && (
                      <span className="text-emerald-300">
                        Pack: {team.packTotal.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Unassigned / Solo Active Players */}
        {soloActive.length > 0 && (
          <div className="rounded-2xl border border-white/15 bg-[#0B1026]/80 p-3.5">
            <div className="mb-2 text-[11px] font-black tracking-[0.2em] text-slate-300 uppercase">
              Solo / Unassigned Players ({soloActive.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {soloActive.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-sm"
                >
                  <span>{p.avatar || '🎄'}</span>
                  <span className="font-bold text-white">{p.name}</span>
                  <span className="font-mono-score text-xs font-black text-[#F5C542]">
                    {p.score.toLocaleString()} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sitting Out Tray */}
        {sittingOut.length > 0 && (
          <div className="flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-slate-700/50 bg-slate-900/50 px-4 py-2 text-xs text-slate-400">
            <span className="font-black tracking-wider text-slate-300 uppercase">
              Taking a Break (Sitting Out):
            </span>
            {sittingOut.map((p) => (
              <span
                key={p.id}
                className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 font-semibold text-slate-300"
              >
                {p.avatar} {p.name} (🏆 {(p.nightTotal ?? 0).toLocaleString()})
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (inline) {
    return content;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tonight's Teams and Couples"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A1A]/88 p-4 backdrop-blur-md sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgba(200, 29, 37, 0.28) 0%, rgba(27, 122, 78, 0.2) 45%, transparent 72%)',
        }}
      />
      {content}
    </div>
  );
};

export default TeamRosterModal;
