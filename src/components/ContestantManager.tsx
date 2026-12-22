import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Eye,
  Flag,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import {
  BuzzerEvent,
  CONTESTANT_AVATARS,
  CONTESTANT_COLORS,
  Contestant,
  SoundEffect,
  TEAM_HOUSES,
  TeamGroup,
} from '../types/game';

interface ContestantManagerProps {
  contestants: Contestant[];
  onChange: (next: Contestant[]) => void;
  onAwardPoints?: (contestantId: string, delta: number) => void;
  playSfx?: (sfx: SoundEffect) => void;
  activeBuzzer?: BuzzerEvent | null;
  gameHistoryCount?: number;
  showNightLeaderboard?: boolean;
  showTeamRoster?: boolean;
  scoreDisplayMode?: 'both' | 'game' | 'pack' | 'night';
  hasActivePack?: boolean;
  funOnly?: boolean;
  customTeams?: TeamGroup[];
  onSaveGameAndNext?: () => void;
  onToggleNightLeaderboard?: () => void;
  onToggleTeamRoster?: () => void;
  onCycleScoreDisplayMode?: () => void;
  onResetCurrentGame?: () => void;
  onResetEntireNight?: () => void;
}

const SCORE_MODE_LABELS: Record<'both' | 'game' | 'pack' | 'night', string> = {
  both: 'TV Strip: Both',
  game: 'TV Strip: Game',
  pack: 'TV Strip: Pack',
  night: 'TV Strip: Night',
};

export const ContestantManager: React.FC<ContestantManagerProps> = ({
  contestants,
  onChange,
  onAwardPoints,
  playSfx,
  activeBuzzer = null,
  gameHistoryCount = 0,
  showNightLeaderboard = false,
  showTeamRoster = false,
  scoreDisplayMode = 'both',
  hasActivePack = false,
  funOnly = false,
  customTeams = [],
  onSaveGameAndNext,
  onToggleNightLeaderboard,
  onToggleTeamRoster,
  onCycleScoreDisplayMode,
  onResetCurrentGame,
  onResetEntireNight,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [customDeltas, setCustomDeltas] = useState<Record<string, string>>({});
  const [confirmGameReset, setConfirmGameReset] = useState(false);
  const [confirmNightReset, setConfirmNightReset] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  const maxNightScore =
    contestants.length > 0 ? Math.max(...contestants.map((c) => c.nightTotal ?? 0)) : 0;
  const leader =
    maxNightScore > 0
      ? contestants.find((c) => (c.nightTotal ?? 0) === maxNightScore) ?? null
      : null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    const idx = contestants.length;
    const nextContestant: Contestant = {
      id: `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      score: 0,
      packScore: 0,
      nightTotal: 0,
      color: CONTESTANT_COLORS[idx % CONTESTANT_COLORS.length],
      avatar: CONTESTANT_AVATARS[idx % CONTESTANT_AVATARS.length],
      streak: 0,
      active: true,
      teamName: TEAM_HOUSES[idx % TEAM_HOUSES.length].name,
      gamesWon: 0,
      packsWon: 0,
      gamesPlayed: 0,
    };

    onChange([...contestants, nextContestant]);
    setNewName('');
  };

  const handleSeedDefaults = () => {
    onChange([
      {
        id: 'team-santa',
        name: 'Team Santa',
        score: 0,
        nightTotal: 0,
        color: '#C81D25',
        avatar: '🎅',
        streak: 0,
      },
      {
        id: 'team-grinch',
        name: 'Team Grinch',
        score: 0,
        nightTotal: 0,
        color: '#1B7A4E',
        avatar: '🎄',
        streak: 0,
      },
    ]);
  };

  const adjustScore = (id: string, delta: number) => {
    if (!delta) return;
    if (onAwardPoints) {
      onAwardPoints(id, delta);
    } else {
      onChange(
        contestants.map((c) =>
          c.id === id
            ? {
                ...c,
                score: c.score + delta,
                nightTotal: funOnly ? c.nightTotal ?? 0 : (c.nightTotal ?? 0) + delta,
              }
            : c
        )
      );
    }
    if (playSfx) {
      playSfx(delta > 0 ? 'ding' : 'wrong');
    }
  };

  const handleCustomDelta = (id: string, sign: 1 | -1) => {
    const raw = parseInt(customDeltas[id] || '', 10);
    if (Number.isNaN(raw) || raw === 0) return;
    adjustScore(id, Math.abs(raw) * sign);
    setCustomDeltas((prev) => ({ ...prev, [id]: '' }));
  };

  const startEdit = (c: Contestant) => {
    setEditingId(c.id);
    setEditValue(c.name);
  };

  const saveEdit = () => {
    if (!editingId) return;
    const trimmed = editValue.trim();
    if (trimmed) {
      onChange(
        contestants.map((c) => (c.id === editingId ? { ...c, name: trimmed } : c))
      );
    }
    setEditingId(null);
    setEditValue('');
  };

  const handleDelete = (id: string) => {
    onChange(contestants.filter((c) => c.id !== id));
  };

  const handleSaveGameClick = () => {
    if (!onSaveGameAndNext) return;
    onSaveGameAndNext();
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 1800);
  };

  const handleResetGameClick = () => {
    if (!confirmGameReset) {
      setConfirmGameReset(true);
      setConfirmNightReset(false);
      window.setTimeout(() => setConfirmGameReset(false), 3000);
      return;
    }
    if (onResetCurrentGame) {
      onResetCurrentGame();
    } else {
      onChange(contestants.map((c) => ({ ...c, score: 0, streak: 0 })));
    }
    setConfirmGameReset(false);
  };

  const handleResetNightClick = () => {
    if (!confirmNightReset) {
      setConfirmNightReset(true);
      setConfirmGameReset(false);
      window.setTimeout(() => setConfirmNightReset(false), 3500);
      return;
    }
    if (onResetEntireNight) {
      onResetEntireNight();
    } else {
      onChange(contestants.map((c) => ({ ...c, score: 0, nightTotal: 0, streak: 0 })));
    }
    setConfirmNightReset(false);
  };

  return (
    <section className="glass-card rounded-2xl p-3">
      {/* Collapsible Header */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setIsExpanded((v) => !v)}
          aria-expanded={isExpanded}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-lg py-1 text-left transition hover:opacity-90"
        >
          <Users className="h-4 w-4 shrink-0 text-[#F5C542]" />
          <h3 className="truncate text-xs font-black tracking-[0.16em] text-slate-200 uppercase">
            Teams &amp; Scores ({contestants.length})
          </h3>
          {!isExpanded && leader && (
            <span className="hidden truncate rounded-md bg-[#F5C542]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#F5C542] sm:inline-flex items-center gap-1">
              <Crown className="h-2.5 w-2.5" />
              {leader.name}: {leader.nightTotal ?? 0}
            </span>
          )}
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-300">
            {isExpanded ? (
              <>
                Hide <ChevronUp className="h-3 w-3" />
              </>
            ) : (
              <>
                Manage <ChevronDown className="h-3 w-3" />
              </>
            )}
          </span>
        </button>
      </div>

      {/* Fun Only Mode Banner */}
      {funOnly && (
        <div className="mt-2 flex items-center justify-center gap-1.5 rounded-xl border border-amber-300/45 bg-gradient-to-r from-emerald-500/20 to-amber-500/20 px-3 py-1 text-center text-[10px] font-black tracking-wide text-amber-200">
          <span>🎉 Fun Only Mode — Night Totals Frozen</span>
        </div>
      )}

      {/* Compact Quick Action Bar (always visible for fast TV / round actions) */}
      {contestants.length > 0 && !isExpanded && (
        <div className="mt-2.5 grid grid-cols-3 gap-1.5">
          {onSaveGameAndNext && (
            <button
              type="button"
              onClick={handleSaveGameClick}
              title={funOnly ? 'Clear current round' : `Save game & start next (${gameHistoryCount} saved)`}
              className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-black transition active:scale-95 ${
                funOnly
                  ? 'bg-gradient-to-r from-amber-500 to-emerald-500 text-[#0B1026]'
                  : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
              }`}
            >
              <Flag className="h-3 w-3 shrink-0" />
              <span className="truncate">{savedFlash ? 'Saved!' : funOnly ? 'Next Round' : 'Save & Next'}</span>
            </button>
          )}
          {onToggleNightLeaderboard && (
            <button
              type="button"
              onClick={onToggleNightLeaderboard}
              title="Toggle Night Leaderboard on TV"
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-black transition active:scale-95 ${
                showNightLeaderboard
                  ? 'border-[#F5C542] bg-[#F5C542] text-[#0B1026]'
                  : 'border-[#F5C542]/40 bg-[#F5C542]/10 text-[#F5C542] hover:bg-[#F5C542]/20'
              }`}
            >
              {showNightLeaderboard ? (
                <Eye className="h-3 w-3 shrink-0" />
              ) : (
                <Trophy className="h-3 w-3 shrink-0" />
              )}
              <span className="truncate">{showNightLeaderboard ? 'Hide Board' : 'Leaderboard'}</span>
            </button>
          )}
          {onToggleTeamRoster && (
            <button
              type="button"
              onClick={onToggleTeamRoster}
              title="Toggle Teams & Roster on TV"
              className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-black transition active:scale-95 ${
                showTeamRoster
                  ? 'border-emerald-400 bg-emerald-400 text-[#0B1026]'
                  : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
              }`}
            >
              {showTeamRoster ? (
                <Eye className="h-3 w-3 shrink-0" />
              ) : (
                <Users className="h-3 w-3 shrink-0" />
              )}
              <span className="truncate">{showTeamRoster ? 'Hide Teams' : 'Roster TV'}</span>
            </button>
          )}
        </div>
      )}

      {/* Collapsible Body */}
      {isExpanded && (
        <div className="mt-3 space-y-3 border-t border-white/10 pt-3">
          {/* Top Utility Row: Add Form + TV Strip Toggle */}
          <div className="space-y-2">
            <form onSubmit={handleAdd} className="flex gap-2">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Add team or player..."
                maxLength={24}
                className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B1026]/80 px-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-[#F5C542] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-3 py-1.5 text-xs font-black text-[#0B1026] transition hover:brightness-110 active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>

            {onCycleScoreDisplayMode && (
              <div className="flex items-center justify-between rounded-lg bg-[#0B1026]/60 px-2.5 py-1.5">
                <span className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                  TV Scoreboard Strip
                </span>
                <button
                  type="button"
                  onClick={onCycleScoreDisplayMode}
                  title="Cycle TV Scoreboard display mode"
                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-200 transition hover:border-[#F5C542]/40 hover:text-[#F5C542]"
                >
                  <Layers className="h-3 w-3" />
                  {SCORE_MODE_LABELS[scoreDisplayMode]}
                </button>
              </div>
            )}
          </div>

          {/* Empty State */}
          {contestants.length === 0 ? (
            <div className="rounded-xl border border-dashed border-white/15 p-4 text-center">
              <p className="text-xs text-slate-400">No contestants yet.</p>
              <button
                type="button"
                onClick={handleSeedDefaults}
                className="mt-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-[#F5C542] transition hover:bg-white/15"
              >
                Seed Team Santa &amp; Team Grinch
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {contestants.map((c) => {
                const isLeader = maxNightScore > 0 && (c.nightTotal ?? 0) === maxNightScore;
                const isBuzzed = activeBuzzer?.contestantId === c.id;
                const isEditing = editingId === c.id;

                return (
                  <div
                    key={c.id}
                    style={{
                      borderColor: isBuzzed
                        ? c.color
                        : isLeader
                        ? 'rgba(245, 197, 66, 0.45)'
                        : 'rgba(255, 255, 255, 0.08)',
                    }}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-[#0B1026]/75 px-2.5 py-1.5 transition"
                  >
                    {/* Name + Score */}
                    <div className="flex min-w-0 flex-1 items-center gap-1.5">
                      {isEditing ? (
                        <div className="flex min-w-0 items-center gap-1">
                          <input
                            type="text"
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveEdit();
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            autoFocus
                            maxLength={24}
                            className="w-28 rounded border border-[#F5C542] bg-[#0B1026] px-1.5 py-0.5 text-xs text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={saveEdit}
                            className="rounded p-0.5 text-emerald-400 hover:bg-white/10"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded p-0.5 text-slate-400 hover:bg-white/10"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <>
                          {isLeader && (
                            <Crown className="h-3 w-3 shrink-0 text-[#F5C542]" />
                          )}
                          <span className="truncate text-xs font-bold text-white">
                            {c.name}
                          </span>
                          <span className="font-mono-score shrink-0 rounded bg-[#F5C542]/12 px-1.5 py-0.5 text-[11px] font-black text-[#F5C542]">
                            {(c.nightTotal ?? 0).toLocaleString()}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Inline Points + Edit/Delete */}
                    <div className="flex shrink-0 items-center gap-1">
                      <input
                        type="number"
                        inputMode="numeric"
                        value={customDeltas[c.id] || ''}
                        onChange={(e) =>
                          setCustomDeltas((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleCustomDelta(c.id, 1);
                        }}
                        placeholder="Pts"
                        className="font-mono-score w-12 rounded-md border border-white/10 bg-[#070A1A] px-1.5 py-0.5 text-center text-[11px] text-white placeholder:text-slate-600 focus:border-[#F5C542] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleCustomDelta(c.id, 1)}
                        title="Add custom points"
                        className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[11px] font-black text-emerald-300 hover:bg-emerald-500/35"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCustomDelta(c.id, -1)}
                        title="Subtract custom points"
                        className="rounded-md bg-rose-500/20 px-1.5 py-0.5 text-[11px] font-black text-rose-300 hover:bg-rose-500/35"
                      >
                        -
                      </button>
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => startEdit(c)}
                          title="Rename"
                          className="rounded p-1 text-slate-500 transition hover:bg-white/10 hover:text-slate-200"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(c.id)}
                        title="Remove player"
                        className="rounded p-1 text-slate-500 transition hover:bg-rose-500/20 hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Game, TV & Reset Controls */}
          {contestants.length > 0 && (
            <div className="space-y-2 border-t border-white/10 pt-2.5">
              <div className="grid grid-cols-1 gap-1.5">
                {onSaveGameAndNext && (
                  <button
                    type="button"
                    onClick={handleSaveGameClick}
                    className={`flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-black shadow-md transition hover:brightness-110 active:scale-95 ${
                      funOnly
                        ? 'bg-gradient-to-r from-amber-500 to-emerald-500 text-[#0B1026]'
                        : 'bg-gradient-to-r from-[#25A168] to-[#1B7A4E] text-white'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    {funOnly
                      ? savedFlash
                        ? 'Cleared! Ready for Next Fun Round'
                        : 'Next Fun Round (Clear Current)'
                      : savedFlash
                      ? 'Game Saved! Ready for Next'
                      : `Save Game & Start Next (${gameHistoryCount} saved)`}
                  </button>
                )}

                <div className="grid grid-cols-2 gap-1.5">
                  {onToggleNightLeaderboard && (
                    <button
                      type="button"
                      onClick={onToggleNightLeaderboard}
                      className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-black transition active:scale-95 ${
                        showNightLeaderboard
                          ? 'border-[#F5C542] bg-[#F5C542] text-[#0B1026] shadow-lg shadow-[#F5C542]/25'
                          : 'border-[#F5C542]/40 bg-[#F5C542]/15 text-[#F5C542] hover:bg-[#F5C542]/25'
                      }`}
                    >
                      {showNightLeaderboard ? (
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Trophy className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">{showNightLeaderboard ? 'Hide Board' : 'Leaderboard TV'}</span>
                    </button>
                  )}

                  {onToggleTeamRoster && (
                    <button
                      type="button"
                      onClick={onToggleTeamRoster}
                      className={`flex items-center justify-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-black transition active:scale-95 ${
                        showTeamRoster
                          ? 'border-emerald-400 bg-emerald-400 text-[#0B1026] shadow-lg shadow-emerald-400/25'
                          : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                      }`}
                    >
                      {showTeamRoster ? (
                        <Eye className="h-3.5 w-3.5 shrink-0" />
                      ) : (
                        <Users className="h-3.5 w-3.5 shrink-0" />
                      )}
                      <span className="truncate">{showTeamRoster ? 'Hide Teams' : 'Teams & Roster TV'}</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Granular Resets (2-step confirm) */}
              <div className="grid grid-cols-2 gap-1.5 border-t border-white/10 pt-2">
                <button
                  type="button"
                  onClick={handleResetGameClick}
                  title="Reset the current game board, scores, buzzers, and timer (keeps Night Points intact)"
                  className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    confirmGameReset
                      ? 'bg-amber-500 text-[#0B1026]'
                      : 'border border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <RotateCcw className="h-3 w-3" />
                  {confirmGameReset ? 'Confirm?' : 'Reset Game'}
                </button>

                <button
                  type="button"
                  onClick={handleResetNightClick}
                  title="Reset ALL scores, Night Totals, and Game History"
                  className={`inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-bold transition ${
                    confirmNightReset
                      ? 'bg-rose-600 text-white'
                      : 'border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                  }`}
                >
                  <Trash2 className="h-3 w-3" />
                  {confirmNightReset ? 'Confirm?' : 'Reset Night'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default ContestantManager;
