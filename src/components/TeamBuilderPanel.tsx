import React, { useState } from 'react';
import { Eye, Heart, Plus, Shield, Shuffle, Trash2, Trophy, Users } from 'lucide-react';
import {
  CONTESTANT_AVATARS,
  CONTESTANT_COLORS,
  Contestant,
  TEAM_HOUSES,
  TeamGroup,
} from '../types/game';

interface TeamBuilderPanelProps {
  contestants: Contestant[];
  customTeams: TeamGroup[];
  showTeamRoster?: boolean;
  onChangeContestants: (next: Contestant[]) => void;
  onChangeCustomTeams: (next: TeamGroup[]) => void;
  onAwardTeamBonus?: (teamName: string, delta: number) => void;
  onToggleTeamRoster?: () => void;
  onShowTeamsOnTV?: () => void;
}

export const TeamBuilderPanel: React.FC<TeamBuilderPanelProps> = ({
  contestants,
  customTeams,
  showTeamRoster = false,
  onChangeContestants,
  onChangeCustomTeams,
  onAwardTeamBonus,
  onToggleTeamRoster,
  onShowTeamsOnTV,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');

  const activePlayers = contestants.filter((c) => c.active !== false);
  const pool = activePlayers.length > 0 ? activePlayers : contestants;

  // All available teams: custom teams + default houses that have members (or all defaults if no custom teams)
  const allTeams: TeamGroup[] =
    customTeams.length > 0
      ? customTeams
      : TEAM_HOUSES.map((h, i) => ({
          id: `house-${i}`,
          name: h.name,
          emoji: h.emoji,
          color: h.color,
        }));

  const handleAddTeam = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTeamName.trim();
    if (!trimmed) return;
    const baseList = customTeams.length > 0 ? customTeams : [];
    const idx = baseList.length;
    const nextTeam: TeamGroup = {
      id: `grp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: trimmed,
      emoji: CONTESTANT_AVATARS[(idx + 4) % CONTESTANT_AVATARS.length],
      color: CONTESTANT_COLORS[idx % CONTESTANT_COLORS.length],
    };
    onChangeCustomTeams([...baseList, nextTeam]);
    setNewTeamName('');
  };

  const handleDeleteTeam = (team: TeamGroup) => {
    const nextGroups = customTeams.filter((t) => t.id !== team.id);
    onChangeCustomTeams(nextGroups);
    onChangeContestants(
      contestants.map((c) => (c.teamName === team.name ? { ...c, teamName: undefined } : c))
    );
  };

  const assignPlayerToTeam = (playerId: string, teamName: string | undefined) => {
    onChangeContestants(
      contestants.map((c) => (c.id === playerId ? { ...c, teamName } : c))
    );
  };

  const shuffleIntoPairs = () => {
    if (pool.length < 2) return;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const createdTeams: TeamGroup[] = [];
    const assignment = new Map<string, string>();

    for (let i = 0; i < shuffled.length; i += 2) {
      const p1 = shuffled[i];
      const p2 = shuffled[i + 1];
      const pairIdx = Math.floor(i / 2);
      const teamName = p2 ? `${p1.name} & ${p2.name}` : `${p1.name} (Solo)`;
      createdTeams.push({
        id: `pair-${Date.now()}-${pairIdx}`,
        name: teamName,
        emoji: p2 ? '❤️' : p1.avatar || '⭐',
        color: CONTESTANT_COLORS[pairIdx % CONTESTANT_COLORS.length],
      });
      assignment.set(p1.id, teamName);
      if (p2) assignment.set(p2.id, teamName);
    }

    onChangeCustomTeams(createdTeams);
    onChangeContestants(
      contestants.map((c) => (assignment.has(c.id) ? { ...c, teamName: assignment.get(c.id) } : c))
    );
    setExpanded(true);
  };

  const shuffleIntoNTeams = (count: number) => {
    if (pool.length === 0) return;
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const createdTeams: TeamGroup[] = Array.from({ length: count }).map((_, i) => ({
      id: `squad-${Date.now()}-${i}`,
      name: TEAM_HOUSES[i]?.name || `Squad ${i + 1}`,
      emoji: TEAM_HOUSES[i]?.emoji || '🎄',
      color: TEAM_HOUSES[i]?.color || CONTESTANT_COLORS[i % CONTESTANT_COLORS.length],
    }));

    const assignment = new Map<string, string>();
    shuffled.forEach((p, idx) => {
      assignment.set(p.id, createdTeams[idx % count].name);
    });

    onChangeCustomTeams(createdTeams);
    onChangeContestants(
      contestants.map((c) => (assignment.has(c.id) ? { ...c, teamName: assignment.get(c.id) } : c))
    );
    setExpanded(true);
  };

  const clearTeams = () => {
    onChangeCustomTeams([]);
    onChangeContestants(contestants.map((c) => ({ ...c, teamName: undefined })));
  };

  return (
    <section className="glass-card rounded-2xl p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-rose-400" />
          <h3 className="text-xs font-black tracking-[0.18em] text-slate-200 uppercase">
            Teams &amp; Couples Builder
          </h3>
        </div>
        <div className="flex items-center gap-1">
          {onShowTeamsOnTV && (
            <button
              type="button"
              onClick={onShowTeamsOnTV}
              title="Show Teams Leaderboard on TV"
              className="rounded-lg border border-[#F5C542]/40 bg-[#F5C542]/15 px-2 py-1 text-[10px] font-black text-[#F5C542] transition hover:bg-[#F5C542]/25"
            >
              TV
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-[10px] font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            {expanded ? 'Hide' : 'Build'}
          </button>
        </div>
      </div>

      {/* Quick 1-Click Auto-Group Presets */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={shuffleIntoPairs}
          disabled={pool.length < 2}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-400/35 bg-rose-500/15 px-2 py-1.5 text-[11px] font-black text-rose-200 transition hover:bg-rose-500/25 disabled:opacity-40"
        >
          <Heart className="h-3 w-3" />
          Shuffle Couples
        </button>
        <button
          type="button"
          onClick={() => shuffleIntoNTeams(2)}
          disabled={pool.length < 2}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-2 py-1.5 text-[11px] font-black text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-40"
        >
          <Shuffle className="h-3 w-3" />
          2 Random Teams
        </button>
        <button
          type="button"
          onClick={() => shuffleIntoNTeams(3)}
          disabled={pool.length < 3}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-400/35 bg-amber-500/15 px-2 py-1.5 text-[11px] font-black text-amber-200 transition hover:bg-amber-500/25 disabled:opacity-40"
        >
          <Users className="h-3 w-3" />
          3 Random Teams
        </button>
        <button
          type="button"
          onClick={clearTeams}
          className="rounded-xl border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] font-bold text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          Solo / Clear
        </button>
      </div>

      {/* Always-Visible Summary of Current Built Teams & Couples */}
      {(() => {
        const builtTeams = allTeams.filter(
          (t) =>
            contestants.some((c) => c.teamName === t.name) ||
            customTeams.some((ct) => ct.id === t.id)
        );
        if (builtTeams.length === 0) return null;
        return (
          <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2.5">
            <div className="flex items-center justify-between text-[10px] font-black tracking-wider text-slate-400 uppercase">
              <span>Current Built Teams ({builtTeams.length})</span>
              {!expanded && (
                <button
                  type="button"
                  onClick={() => setExpanded(true)}
                  className="text-[#F5C542] hover:underline"
                >
                  Edit / Assign
                </button>
              )}
            </div>
            {!expanded && (
              <div className="space-y-1.5">
                {builtTeams.map((team) => {
                  const members = contestants.filter((c) => c.teamName === team.name);
                  const teamScore = members.reduce((sum, m) => sum + (m.nightTotal ?? 0), 0);
                  return (
                    <div
                      key={team.id}
                      style={{ borderColor: `${team.color}44` }}
                      className="rounded-xl border bg-[#0B1026]/75 px-2.5 py-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="text-sm">{team.emoji}</span>
                          <span className="truncate text-xs font-black text-white">
                            {team.name}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <span className="font-mono-score text-[11px] font-black text-[#F5C542]">
                            {teamScore.toLocaleString()}
                          </span>
                          {onAwardTeamBonus && members.length > 0 && (
                            <button
                              type="button"
                              onClick={() => onAwardTeamBonus(team.name, 100)}
                              title="Award +100 pts to every active member"
                              className="rounded bg-[#F5C542]/15 px-1.5 py-0.5 text-[10px] font-black text-[#F5C542] hover:bg-[#F5C542]/30"
                            >
                              +100
                            </button>
                          )}
                        </div>
                      </div>
                      {members.length > 0 && (
                        <div className="mt-1 flex flex-wrap gap-1">
                          {members.map((m) => (
                            <span
                              key={m.id}
                              className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                                m.active === false
                                  ? 'bg-slate-800 text-slate-500 line-through'
                                  : 'bg-white/10 text-slate-200'
                              }`}
                            >
                              {m.avatar} {m.name}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Show Current Teams & Couples Overlay on TV */}
      {onToggleTeamRoster && (
        <button
          type="button"
          onClick={onToggleTeamRoster}
          className={`mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-black transition active:scale-95 ${
            showTeamRoster
              ? 'border-emerald-400 bg-emerald-400 text-[#0B1026] shadow-lg shadow-emerald-400/25'
              : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
          }`}
        >
          {showTeamRoster ? <Eye className="h-3.5 w-3.5" /> : <Shield className="h-3.5 w-3.5" />}
          {showTeamRoster ? 'Teams Roster: ON TV (Hide)' : 'Show Teams & Couples on TV'}
        </button>
      )}

      {/* Expanded Custom Team / Couple Creator & Player Assignment */}
      {expanded && (
        <div className="mt-3 space-y-2.5 border-t border-white/10 pt-3">
          <form onSubmit={handleAddTeam} className="flex gap-1.5">
            <input
              type="text"
              value={newTeamName}
              onChange={(e) => setNewTeamName(e.target.value)}
              placeholder="New team or couple (e.g. Mike & Sarah)"
              maxLength={28}
              className="min-w-0 flex-1 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-[#F5C542] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#F5C542] px-2.5 py-1.5 text-xs font-black text-[#0B1026]"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </form>

          {/* List of Teams with Tap-to-Assign Player Chips */}
          <div className="max-h-56 space-y-2 overflow-y-auto pr-0.5">
            {allTeams.map((team) => {
              const members = contestants.filter((c) => c.teamName === team.name);
              const isCustom = customTeams.some((t) => t.id === team.id);
              return (
                <div
                  key={team.id}
                  style={{ borderColor: `${team.color}55` }}
                  className="rounded-xl border bg-[#0B1026]/80 p-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span>{team.emoji}</span>
                      <span className="truncate text-xs font-black text-white">{team.name}</span>
                      <span className="text-[10px] font-bold text-slate-400">
                        ({members.length})
                      </span>
                    </div>
                    <div className="flex items-center gap-1">
                      {onAwardTeamBonus && members.length > 0 && (
                        <button
                          type="button"
                          onClick={() => onAwardTeamBonus(team.name, 100)}
                          title="Award +100 pts to every active member on this team"
                          className="rounded-md bg-[#F5C542]/15 px-1.5 py-0.5 text-[10px] font-black text-[#F5C542] hover:bg-[#F5C542]/30"
                        >
                          <Trophy className="mr-0.5 inline h-2.5 w-2.5" />
                          +100
                        </button>
                      )}
                      {isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteTeam(team)}
                          title="Delete team"
                          className="rounded p-0.5 text-slate-500 hover:text-rose-400"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Tap active players to toggle membership */}
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {pool.map((p) => {
                      const inTeam = p.teamName === team.name;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => assignPlayerToTeam(p.id, inTeam ? undefined : team.name)}
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold transition ${
                            inTeam
                              ? 'border-emerald-400 bg-emerald-500/25 text-emerald-200'
                              : 'border-white/10 bg-white/5 text-slate-400 hover:border-white/25 hover:text-white'
                          }`}
                        >
                          {p.avatar} {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
};

export default TeamBuilderPanel;
