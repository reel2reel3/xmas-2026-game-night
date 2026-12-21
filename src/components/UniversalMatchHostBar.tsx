import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Lock,
  Plus,
  RotateCcw,
  ShieldAlert,
  Trophy,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { GameId, GameState, SoundEffect } from '../types/game';

export const UNIVERSAL_MATCH_GAMES: readonly GameId[] = [
  'emoji-rebus',
  'music-trivia',
  'price-year',
  'quick-fire',
  'five-second',
  'charades',
  'who-said-it',
  'scattergories',
  'two-truths',
] as const;

export function isUniversalMatchGame(gameId: GameId): boolean {
  return (UNIVERSAL_MATCH_GAMES as readonly string[]).includes(gameId);
}

export interface UniversalMatchData {
  playerMode: 'individual' | 'teams';
  packSize: number;
  nightRewardPoints: number;
  roundsCompleted: number;
  wins: Record<string, number>;
  lockedOutIds: string[];
  team1Name: string;
  team2Name: string;
  team1Ids: string[];
  team2Ids: string[];
  championName: string | null;
  nightPointsAwarded: boolean;
}

export function getDefaultUniversalMatch(defaultGamesCount = 1): UniversalMatchData {
  const safeCount = Math.max(1, Math.floor(Number(defaultGamesCount) || 1));
  return {
    playerMode: 'individual',
    packSize: safeCount,
    nightRewardPoints: 3,
    roundsCompleted: 0,
    wins: {},
    lockedOutIds: [],
    team1Name: 'Team One',
    team2Name: 'Team Two',
    team1Ids: [],
    team2Ids: [],
    championName: null,
    nightPointsAwarded: false,
  };
}

export function readUniversalMatch(
  gameData: Record<string, any> | undefined,
  gameId: GameId,
  defaultGamesCount?: number
): UniversalMatchData {
  const systemDefault = Math.max(
    1,
    Math.floor(Number(defaultGamesCount ?? gameData?.defaultGamesCount ?? 1) || 1)
  );
  const bucket = gameData?.universalMatch?.[gameId];
  return {
    ...getDefaultUniversalMatch(systemDefault),
    ...(bucket || {}),
    packSize: systemDefault,
  };
}

interface UniversalMatchHostBarProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export const UniversalMatchHostBar: React.FC<UniversalMatchHostBarProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const gameId = state.activeGame;
  const systemGamesCount = Math.max(
    1,
    Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
  );
  const match = readUniversalMatch(state.gameData, gameId, systemGamesCount);

  const [teamDrawerOpen, setTeamDrawerOpen] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [customPackInput, setCustomPackInput] = useState(String(match.packSize));
  const [customPtsInput, setCustomPtsInput] = useState(String(match.nightRewardPoints));

  const updateStateRef = useRef(updateState);
  updateStateRef.current = updateState;
  const stateRefLocal = useRef(state);
  stateRefLocal.current = state;
  const gameStarted = state.gameData?.gameStarted === true;

  useEffect(() => {
    setCustomPackInput(String(match.packSize));
  }, [match.packSize]);

  useEffect(() => {
    setCustomPtsInput(String(match.nightRewardPoints));
  }, [match.nightRewardPoints]);

  const activeContestants = useMemo(() => {
    const active = state.contestants.filter((c) => c.active !== false);
    return active.length > 0 ? active : state.contestants;
  }, [state.contestants]);

  useEffect(() => {
    if (!selectedPlayerId && activeContestants.length > 0) {
      setSelectedPlayerId(activeContestants[0].id);
    }
  }, [selectedPlayerId, activeContestants]);

  const patchMatch = (partial: Partial<UniversalMatchData>) => {
    const currentAll = state.gameData?.universalMatch || {};
    const nextMatch: UniversalMatchData = {
      ...readUniversalMatch(state.gameData, gameId, systemGamesCount),
      ...partial,
    };
    updateGameData({
      universalMatch: {
        ...currentAll,
        [gameId]: nextMatch,
      },
    });
    return nextMatch;
  };

  // Sync allowedBuzzerIds & buzzerRestrictionLabel based on lockouts & team mode
  useEffect(() => {
    // While the TV is on the "Get Ready" standby curtain, the host switch handler owns the buzzer lock.
    if (!gameStarted) return;
    let nextAllowed: string[] = [];
    let nextLabel = '';

    if (match.playerMode === 'teams') {
      const hasRosters = match.team1Ids.length > 0 || match.team2Ids.length > 0;
      if (hasRosters) {
        const eligible: string[] = [];
        if (!match.lockedOutIds.includes('team1')) eligible.push(...match.team1Ids);
        if (!match.lockedOutIds.includes('team2')) eligible.push(...match.team2Ids);

        if (eligible.length === 0) {
          nextAllowed = ['__ALL_OUT__'];
          nextLabel = 'Everyone used their 1 guess! Click Clear Lockouts for next round.';
        } else if (match.lockedOutIds.length > 0) {
          nextAllowed = eligible;
          nextLabel = 'Locked-out team used their 1 guess — other team can buzz!';
        } else {
          nextAllowed = eligible;
          nextLabel = '';
        }
      }
    } else {
      if (match.lockedOutIds.length > 0) {
        const eligible = activeContestants
          .map((c) => c.id)
          .filter((id) => !match.lockedOutIds.includes(id));
        if (eligible.length === 0) {
          nextAllowed = ['__ALL_OUT__'];
          nextLabel = 'Everyone used their 1 guess! Click Clear Lockouts for next round.';
        } else {
          nextAllowed = eligible;
          nextLabel = 'You used your 1 guess — remaining players can buzz!';
        }
      }
    }

    const prevAllowed = state.allowedBuzzerIds || [];
    const prevLabel = state.buzzerRestrictionLabel || '';
    const sameAllowed =
      prevAllowed.length === nextAllowed.length &&
      prevAllowed.every((id, idx) => id === nextAllowed[idx]);

    if (!sameAllowed || prevLabel !== nextLabel) {
      updateState({
        allowedBuzzerIds: nextAllowed,
        buzzerRestrictionLabel: nextLabel,
      });
    }
  }, [
    gameId,
    gameStarted,
    match.playerMode,
    match.team1Ids,
    match.team2Ids,
    match.lockedOutIds,
    activeContestants,
    state.allowedBuzzerIds,
    state.buzzerRestrictionLabel,
    updateState,
  ]);

  // Clear buzzer restrictions cleanly on unmount / game switch
  useEffect(() => {
    return () => {
      const allowed = stateRefLocal.current.allowedBuzzerIds || [];
      if (allowed.includes('__WAIT_GAME_START__')) return;
      updateStateRef.current({
        allowedBuzzerIds: [],
        buzzerRestrictionLabel: '',
      });
    };
  }, [gameId]);

  const finishPackAndAward = (latest: UniversalMatchData) => {
    if (latest.nightPointsAwarded) return;

    let championName = 'Draw';
    let recipientIds: string[] = [];

    if (latest.playerMode === 'teams') {
      const t1 = latest.wins.team1 ?? 0;
      const t2 = latest.wins.team2 ?? 0;
      if (t1 > t2) {
        championName = latest.team1Name;
        recipientIds = latest.team1Ids;
      } else if (t2 > t1) {
        championName = latest.team2Name;
        recipientIds = latest.team2Ids;
      } else {
        championName = `${latest.team1Name} & ${latest.team2Name} (Tie!)`;
        recipientIds = [...latest.team1Ids, ...latest.team2Ids];
      }
    } else {
      const maxW = Math.max(0, ...activeContestants.map((c) => latest.wins[c.id] ?? 0));
      const winners =
        maxW > 0 ? activeContestants.filter((c) => (latest.wins[c.id] ?? 0) === maxW) : [];
      if (winners.length > 0) {
        championName = winners.map((w) => w.name).join(' & ');
        recipientIds = winners.map((w) => w.id);
      } else {
        championName = 'Pack Complete';
      }
    }

    const pts = Math.max(0, latest.nightRewardPoints);
    if (!state.funOnly && pts > 0 && recipientIds.length > 0) {
      if (recipientIds.length === 1) {
        awardPoints(recipientIds[0], pts);
      } else {
        const idSet = new Set(recipientIds);
        const hasPack = Boolean(state.activePack && !state.activePack.completed);
        const nextContestants = state.contestants.map((c) =>
          idSet.has(c.id)
            ? {
                ...c,
                score: c.score + pts,
                packScore: hasPack ? (c.packScore ?? 0) + pts : c.packScore ?? 0,
                nightTotal: (c.nightTotal ?? 0) + pts,
              }
            : c
        );
        updateState({ contestants: nextContestants });
      }
    }

    patchMatch({
      ...latest,
      championName,
      nightPointsAwarded: true,
      lockedOutIds: [],
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const recordWin = (winnerKey: string) => {
    const nextWins = {
      ...match.wins,
      [winnerKey]: (match.wins[winnerKey] ?? 0) + 1,
    };
    const nextRounds = match.roundsCompleted + 1;

    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
    });

    const updated = patchMatch({
      wins: nextWins,
      roundsCompleted: nextRounds,
      lockedOutIds: [],
    });

    if (nextRounds >= updated.packSize && !updated.nightPointsAwarded) {
      finishPackAndAward(updated);
    } else {
      playSfx('fanfare');
      triggerConfetti();
    }
  };

  const handleLockOutBuzzed = () => {
    const buzzed = state.activeBuzzer;
    if (!buzzed) return;

    let lockKey = buzzed.contestantId;
    if (match.playerMode === 'teams') {
      if (match.team1Ids.includes(buzzed.contestantId)) lockKey = 'team1';
      else if (match.team2Ids.includes(buzzed.contestantId)) lockKey = 'team2';
    }

    const nextLocked = match.lockedOutIds.includes(lockKey)
      ? match.lockedOutIds
      : [...match.lockedOutIds, lockKey];

    patchMatch({ lockedOutIds: nextLocked });
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
    });
    playSfx('strike');
  };

  const handleDismissBuzzer = () => {
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
    });
  };

  const handleClearLockouts = () => {
    patchMatch({ lockedOutIds: [] });
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
    });
    playSfx('pop');
  };

  const handleNewPack = () => {
    patchMatch({
      roundsCompleted: 0,
      wins: {},
      lockedOutIds: [],
      championName: null,
      nightPointsAwarded: false,
    });
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
    });
    playSfx('pop');
  };

  const handleImportTeams = () => {
    const gd = state.gameData || {};
    const candidates = [gd.feud, gd.jeopardy, gd.wheel, gd.mysteryScene, gd.wordPuzzle];
    for (const src of candidates) {
      if (src && (Array.isArray(src.team1Ids) || Array.isArray(src.team2Ids))) {
        const t1: string[] = Array.isArray(src.team1Ids) ? src.team1Ids.slice(0, 6) : [];
        const t2: string[] = Array.isArray(src.team2Ids) ? src.team2Ids.slice(0, 6) : [];
        if (t1.length > 0 || t2.length > 0) {
          patchMatch({
            team1Name: src.team1Name || 'Team One',
            team2Name: src.team2Name || 'Team Two',
            team1Ids: t1,
            team2Ids: t2,
          });
          playSfx('pop');
          return;
        }
      }
    }
  };

  const addToTeam = (team: 1 | 2) => {
    if (!selectedPlayerId) return;
    const t1 = match.team1Ids.filter((id) => id !== selectedPlayerId);
    const t2 = match.team2Ids.filter((id) => id !== selectedPlayerId);
    if (team === 1 && t1.length < 6) {
      patchMatch({ team1Ids: [...t1, selectedPlayerId], team2Ids: t2 });
    } else if (team === 2 && t2.length < 6) {
      patchMatch({ team1Ids: t1, team2Ids: [...t2, selectedPlayerId] });
    }
  };

  const removeFromTeam = (team: 1 | 2, id: string) => {
    if (team === 1) {
      patchMatch({ team1Ids: match.team1Ids.filter((x) => x !== id) });
    } else {
      patchMatch({ team2Ids: match.team2Ids.filter((x) => x !== id) });
    }
  };

  // Identify buzzed-in player's team label & winnerKey
  const buzzedInfo = useMemo(() => {
    const b = state.activeBuzzer;
    if (!b) return null;
    if (match.playerMode === 'teams') {
      if (match.team1Ids.includes(b.contestantId)) {
        return { teamLabel: match.team1Name, winnerKey: 'team1' };
      }
      if (match.team2Ids.includes(b.contestantId)) {
        return { teamLabel: match.team2Name, winnerKey: 'team2' };
      }
    }
    return { teamLabel: null, winnerKey: b.contestantId };
  }, [state.activeBuzzer, match.playerMode, match.team1Ids, match.team2Ids, match.team1Name, match.team2Name]);

  const hasImportableTeams = Boolean(
    state.gameData?.feud?.team1Ids?.length ||
      state.gameData?.jeopardy?.team1Ids?.length ||
      state.gameData?.wheel?.team1Ids?.length ||
      state.gameData?.mysteryScene?.team1Ids?.length ||
      state.gameData?.wordPuzzle?.team1Ids?.length
  );

  return (
    <div className="glass-panel mb-4 space-y-2.5 rounded-2xl border border-[#F5C542]/30 p-3">
      {/* Row 1: Mode + Pack Size + Night Reward Points */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Individual / 2-Team Toggle */}
        <div className="flex items-center gap-1 rounded-xl bg-[#0B1026]/85 p-1">
          <button
            type="button"
            onClick={() => patchMatch({ playerMode: 'individual', lockedOutIds: [] })}
            className={`rounded-lg px-2.5 py-1 text-xs font-black transition ${
              match.playerMode === 'individual'
                ? 'bg-[#F5C542] text-[#0B1026]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Individual
          </button>
          <button
            type="button"
            onClick={() => {
              patchMatch({ playerMode: 'teams', lockedOutIds: [] });
              if (match.team1Ids.length === 0 && match.team2Ids.length === 0) {
                setTeamDrawerOpen(true);
              }
            }}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black transition ${
              match.playerMode === 'teams'
                ? 'bg-[#F5C542] text-[#0B1026]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            2-Team Mode
          </button>
          {match.playerMode === 'teams' && (
            <button
              type="button"
              onClick={() => setTeamDrawerOpen((o) => !o)}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-amber-200 hover:bg-white/10"
            >
              Setup
              {teamDrawerOpen ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          )}
        </div>

        {/* How many Games (system-wide default) */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
            How many Games:
          </span>
          <input
            type="number"
            min={1}
            value={customPackInput}
            onChange={(e) => {
              setCustomPackInput(e.target.value);
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val >= 1) {
                updateState({ defaultGamesCount: val });
                const currentAll = state.gameData?.universalMatch || {};
                updateGameData({
                  defaultGamesCount: val,
                  universalMatch: {
                    ...currentAll,
                    [gameId]: { ...match, packSize: val },
                  },
                });
              }
            }}
            onBlur={() => {
              const val = parseInt(customPackInput, 10);
              if (Number.isNaN(val) || val < 1) {
                setCustomPackInput(String(systemGamesCount));
              }
            }}
            aria-label="How many Games"
            title="System default number of games for all games (default 1)"
            className="font-mono-score w-16 rounded-lg border border-white/15 bg-[#0B1026] px-2 py-1 text-center text-xs font-bold text-[#FFE28A] focus:border-[#F5C542] focus:outline-none"
          />
        </div>

        {/* NIGHT PTS: +2 +3 +5 +10 Custom */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
            NIGHT PTS:
          </span>
          {[2, 3, 5, 10].map((pts) => (
            <button
              key={pts}
              type="button"
              onClick={() => patchMatch({ nightRewardPoints: pts })}
              className={`font-mono-score rounded-lg border px-2 py-1 text-xs font-black transition ${
                match.nightRewardPoints === pts
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                  : 'border-white/10 bg-[#0B1026]/80 text-slate-300 hover:border-white/25'
              }`}
            >
              +{pts}
            </button>
          ))}
          <input
            type="number"
            min={0}
            max={100}
            value={customPtsInput}
            onChange={(e) => {
              setCustomPtsInput(e.target.value);
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val >= 0 && val <= 100) {
                patchMatch({ nightRewardPoints: val });
              }
            }}
            aria-label="Custom night reward points"
            className="font-mono-score w-12 rounded-lg border border-white/15 bg-[#0B1026] px-1.5 py-1 text-center text-xs font-bold text-emerald-300 focus:border-emerald-400 focus:outline-none"
          />
        </div>
      </div>

      {/* Collapsible 2-Team Setup Drawer */}
      {match.playerMode === 'teams' && teamDrawerOpen && (
        <div className="rounded-xl border border-white/10 bg-[#0B1026]/80 p-3 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="min-w-[140px] flex-1 rounded-lg border border-white/15 bg-[#141C3A] px-2.5 py-1.5 text-xs font-bold text-white focus:border-[#F5C542] focus:outline-none"
            >
              {activeContestants.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.avatar} {c.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => addToTeam(1)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C81D25] px-2.5 py-1.5 text-xs font-black text-white hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" />
              Team One
            </button>
            <button
              type="button"
              onClick={() => addToTeam(2)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1B7A4E] px-2.5 py-1.5 text-xs font-black text-white hover:brightness-110"
            >
              <Plus className="h-3.5 w-3.5" />
              Team Two
            </button>
            {hasImportableTeams && (
              <button
                type="button"
                onClick={handleImportTeams}
                className="inline-flex items-center gap-1 rounded-lg border border-[#F5C542]/40 bg-[#F5C542]/15 px-2.5 py-1.5 text-xs font-bold text-[#F5C542] hover:bg-[#F5C542]/25"
              >
                <Download className="h-3.5 w-3.5" />
                Import Teams
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {/* Team 1 */}
            <div className="rounded-lg border border-rose-500/30 bg-rose-950/20 p-2">
              <input
                type="text"
                value={match.team1Name}
                onChange={(e) => patchMatch({ team1Name: e.target.value })}
                className="mb-1.5 w-full rounded bg-transparent text-xs font-black text-rose-200 focus:bg-[#0B1026] focus:px-1.5 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1">
                {match.team1Ids.length === 0 ? (
                  <span className="text-[11px] text-slate-500">No players yet</span>
                ) : (
                  match.team1Ids.map((id) => {
                    const c = state.contestants.find((x) => x.id === id);
                    if (!c) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white"
                      >
                        {c.avatar} {c.name}
                        <button
                          type="button"
                          onClick={() => removeFromTeam(1, id)}
                          className="text-slate-400 hover:text-rose-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            {/* Team 2 */}
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-950/20 p-2">
              <input
                type="text"
                value={match.team2Name}
                onChange={(e) => patchMatch({ team2Name: e.target.value })}
                className="mb-1.5 w-full rounded bg-transparent text-xs font-black text-emerald-200 focus:bg-[#0B1026] focus:px-1.5 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1">
                {match.team2Ids.length === 0 ? (
                  <span className="text-[11px] text-slate-500">No players yet</span>
                ) : (
                  match.team2Ids.map((id) => {
                    const c = state.contestants.find((x) => x.id === id);
                    if (!c) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white"
                      >
                        {c.avatar} {c.name}
                        <button
                          type="button"
                          onClick={() => removeFromTeam(2, id)}
                          className="text-slate-400 hover:text-rose-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Glowing Live Buzz-In Judging Bar */}
      {state.activeBuzzer && buzzedInfo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#F5C542] bg-[#F5C542]/15 px-3 py-2 shadow-lg shadow-[#F5C542]/20">
          <div className="flex items-center gap-2 text-xs font-black text-white sm:text-sm">
            <Bell className="h-4 w-4 animate-bounce text-[#F5C542]" />
            <span>
              🔔 {state.activeBuzzer.contestantName}
              {buzzedInfo.teamLabel ? ` (${buzzedInfo.teamLabel})` : ''} BUZZED IN!
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => recordWin(buzzedInfo.winnerKey)}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-black text-white shadow hover:brightness-110 active:scale-95"
            >
              <Check className="h-3.5 w-3.5" />
              Correct! (+1 Win)
            </button>
            <button
              type="button"
              onClick={handleLockOutBuzzed}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C81D25] px-3 py-1.5 text-xs font-black text-white shadow hover:brightness-110 active:scale-95"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Wrong (Lock Out &amp; Re-Arm Others)
            </button>
            <button
              type="button"
              onClick={handleDismissBuzzer}
              className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/20"
            >
              Dismiss / Re-Arm
            </button>
          </div>
        </div>
      )}

      {/* Row 2: Pack Progress + Win Counters + Lockout/Finish/Reset Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-score rounded-lg border border-[#F5C542]/35 bg-[#F5C542]/10 px-2.5 py-1 text-xs font-black text-[#F5C542]">
            Pack Progress: {match.roundsCompleted} / {match.packSize}
          </span>

          {match.playerMode === 'teams' ? (
            <>
              <button
                type="button"
                onClick={() => recordWin('team1')}
                title="Award +1 round win to Team One"
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition hover:brightness-110 ${
                  match.lockedOutIds.includes('team1')
                    ? 'border-rose-500/40 bg-rose-950/40 text-rose-300 line-through'
                    : 'border-rose-400/35 bg-rose-500/15 text-rose-200'
                }`}
              >
                {match.lockedOutIds.includes('team1') && <Lock className="h-3 w-3" />}
                {match.team1Name}: {match.wins.team1 ?? 0} (+1)
              </button>
              <button
                type="button"
                onClick={() => recordWin('team2')}
                title="Award +1 round win to Team Two"
                className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-bold transition hover:brightness-110 ${
                  match.lockedOutIds.includes('team2')
                    ? 'border-rose-500/40 bg-rose-950/40 text-rose-300 line-through'
                    : 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200'
                }`}
              >
                {match.lockedOutIds.includes('team2') && <Lock className="h-3 w-3" />}
                {match.team2Name}: {match.wins.team2 ?? 0} (+1)
              </button>
            </>
          ) : (
            activeContestants.slice(0, 6).map((c) => {
              const isOut = match.lockedOutIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => recordWin(c.id)}
                  title={`Award +1 round win to ${c.name}`}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition hover:border-[#F5C542]/60 ${
                    isOut
                      ? 'border-rose-500/40 bg-rose-950/40 text-rose-300 line-through'
                      : 'border-white/10 bg-white/5 text-slate-200'
                  }`}
                >
                  {isOut && <Lock className="h-2.5 w-2.5" />}
                  <span>{c.avatar}</span>
                  <span className="max-w-[78px] truncate">{c.name}</span>
                  <span className="font-mono-score text-[#F5C542]">{match.wins[c.id] ?? 0}</span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleClearLockouts}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-200 transition hover:bg-white/15"
          >
            <Unlock className="h-3.5 w-3.5 text-emerald-300" />
            Clear Lockouts / Next Round
          </button>

          <button
            type="button"
            onClick={() => finishPackAndAward(match)}
            disabled={match.nightPointsAwarded}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-black transition ${
              match.nightPointsAwarded
                ? 'cursor-default border border-emerald-400/40 bg-emerald-500/20 text-emerald-300'
                : 'bg-gradient-to-r from-[#F5C542] to-[#D99B1E] text-[#0B1026] hover:brightness-110 active:scale-95'
            }`}
          >
            <Trophy className="h-3.5 w-3.5" />
            {match.nightPointsAwarded
              ? `Awarded: ${match.championName}`
              : state.funOnly
              ? 'Finish Pack (Fun Only)'
              : `Finish Pack & Award +${match.nightRewardPoints} Night Pts`}
          </button>

          <button
            type="button"
            onClick={handleNewPack}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-xs font-bold text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Pack
          </button>
        </div>
      </div>
    </div>
  );
};

export default UniversalMatchHostBar;
