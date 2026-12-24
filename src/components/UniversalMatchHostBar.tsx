import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Plus,
  RotateCcw,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { GameId, GameState, SoundEffect, type Difficulty, type ThemeFilter } from '../types/game';
import { SetupRulesButton } from './SetupRulesButton';
import { DEFAULT_PRICE_YEAR_DATA, type PriceYearData } from '../games/PriceYearTV';
import { DEFAULT_QUICK_FIRE_DATA, type QuickFireData } from '../games/QuickFireTV';
import { DEFAULT_FIVE_SECOND_DATA } from '../games/FiveSecondTV';
import { DEFAULT_WHO_SAID_IT_DATA } from '../games/WhoSaidItTV';
import { DEFAULT_TWO_TRUTHS_DATA } from '../games/TwoTruthsTV';
import { getPacksForGame, getSelectedPackItemIds } from '../data/gamePacks';
import {
  SUDDEN_DEATH_CHARADES,
  SUDDEN_DEATH_EMOJI_PUZZLES,
  SUDDEN_DEATH_FINISH_LYRICS,
  SUDDEN_DEATH_FIVE_SECOND,
  SUDDEN_DEATH_PRICE_YEAR,
  SUDDEN_DEATH_QUICK_FIRE,
  SUDDEN_DEATH_SCATTERGORIES,
  SUDDEN_DEATH_TWO_TRUTHS,
  SUDDEN_DEATH_WHO_SAID_IT,
} from '../data/suddenDeath';

export function buildSuddenDeathGamePatch(
  gameId: GameId,
  sdRound: number,
  currentGameData: Record<string, any>
): Record<string, any> {
  const idx = Math.max(0, sdRound - 1) % 5;
  const gd = currentGameData || {};
  switch (gameId) {
    case 'emoji-rebus':
      return {
        emojiRebus: {
          ...(gd.emojiRebus || {}),
          currentId: SUDDEN_DEATH_EMOJI_PUZZLES[idx].id,
          revealed: false,
          showHint: false,
        },
      };
    case 'music-trivia':
      return {
        musicTrivia: {
          ...(gd.musicTrivia || {}),
          mode: 'lyric',
          currentId: SUDDEN_DEATH_FINISH_LYRICS[idx].id,
          revealed: false,
        },
      };
    case 'price-year':
      return {
        priceYear: {
          ...(gd.priceYear || {}),
          currentId: SUDDEN_DEATH_PRICE_YEAR[idx].id,
          revealed: false,
          guesses: {},
        },
      };
    case 'quick-fire':
      return {
        quickFire: {
          ...(gd.quickFire || {}),
          currentId: SUDDEN_DEATH_QUICK_FIRE[idx].id,
          answerRevealed: false,
          selections: {},
          fiftyFiftyHidden: [],
        },
      };
    case 'five-second':
      return {
        fiveSecond: {
          ...(gd.fiveSecond || {}),
          currentId: SUDDEN_DEATH_FIVE_SECOND[idx].id,
          revealed: false,
        },
      };
    case 'charades':
      return {
        charades: {
          ...(gd.charades || {}),
          currentId: SUDDEN_DEATH_CHARADES[idx].id,
          wordRevealed: false,
          guesses: {},
          goodIds: {},
          roundScored: false,
          timerEndAt: null,
          timerPausedLeft: null,
        },
      };
    case 'who-said-it':
      return {
        whoSaidIt: {
          ...(gd.whoSaidIt || {}),
          currentId: SUDDEN_DEATH_WHO_SAID_IT[idx].id,
          quoteRevealed: false,
          revealed: false,
          hintShown: false,
          guesses: {},
          answersRevealed: false,
          goodVotes: {},
          goodVotesLocked: {},
          roundScored: false,
        },
      };
    case 'scattergories':
      return {
        scattergories: {
          ...(gd.scattergories || {}),
          listId: SUDDEN_DEATH_SCATTERGORIES[idx].id,
          submissions: {},
          rejectedKeys: {},
          bonusKeys: {},
          revealAnswersOnTV: false,
          revealedCategoryIndices: [],
          focusedCategoryIndex: null,
          roundScored: false,
          boardRevealed: false,
          timerEndAt: null,
          timerPausedLeft: null,
        },
      };
    case 'two-truths':
      return {
        twoTruths: {
          ...(gd.twoTruths || {}),
          currentId: SUDDEN_DEATH_TWO_TRUTHS[idx].id,
          statementsRevealed: false,
          revealed: false,
          selections: {},
        },
      };
    default:
      return {};
  }
}
import { GAME_RULES } from '../data/gameRules';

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
  participatingIds?: string[];
  selectedPackIds?: string[];
  completedPackIds?: string[];
  team1Name: string;
  team2Name: string;
  team1Ids: string[];
  team2Ids: string[];
  championName: string | null;
  nightPointsAwarded: boolean;
  tiebreakerActive?: boolean;
  tiedIds?: string[];
  suddenDeathRound?: number;
}

export function getDefaultUniversalMatch(defaultGamesCount = 1): UniversalMatchData {
  const safeCount = Math.max(1, Math.floor(Number(defaultGamesCount) || 1));
  return {
    playerMode: 'individual',
    packSize: safeCount,
    nightRewardPoints: 1,
    roundsCompleted: 0,
    wins: {},
    lockedOutIds: [],
    participatingIds: [],
    selectedPackIds: [],
    completedPackIds: [],
    team1Name: 'Team One',
    team2Name: 'Team Two',
    team1Ids: [],
    team2Ids: [],
    championName: null,
    nightPointsAwarded: false,
    tiebreakerActive: false,
    tiedIds: [],
    suddenDeathRound: 0,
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
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export const UniversalMatchHostBar: React.FC<UniversalMatchHostBarProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardNightPoints,
}) => {
  const gameId = state.activeGame;
  const systemGamesCount = Math.max(
    1,
    Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
  );
  const match = readUniversalMatch(state.gameData, gameId, systemGamesCount);

  const [teamDrawerOpen, setTeamDrawerOpen] = useState(false);
  const [selectedPlayerId, setSelectedPlayerId] = useState('');
  const [customPtsInput, setCustomPtsInput] = useState(String(match.nightRewardPoints));
  const [editingWinKey, setEditingWinKey] = useState<string | null>(null);
  const [editingWinVal, setEditingWinVal] = useState<string>('');

  const updateStateRef = useRef(updateState);
  updateStateRef.current = updateState;
  const stateRefLocal = useRef(state);
  stateRefLocal.current = state;
  const gameStarted = state.gameData?.gameStarted === true;

  useEffect(() => {
    setCustomPtsInput(String(match.nightRewardPoints));
  }, [match.nightRewardPoints]);

  const allActiveContestants = useMemo(() => {
    const active = state.contestants.filter((c) => c.active !== false);
    return active.length > 0 ? active : state.contestants;
  }, [state.contestants]);

  const participatingIds = useMemo(
    () => match.participatingIds ?? [],
    [match.participatingIds]
  );
  const activeContestants = useMemo(() => {
    if (participatingIds.length === 0) return allActiveContestants;
    if (participatingIds.includes('__NONE__')) return [];
    const filtered = allActiveContestants.filter((c) => participatingIds.includes(c.id));
    return filtered.length > 0 ? filtered : allActiveContestants;
  }, [allActiveContestants, participatingIds]);

  const toggleParticipant = (playerId: string) => {
    const allIds = allActiveContestants.map((c) => c.id);
    const currentSet = new Set(
      participatingIds.length === 0
        ? allIds
        : participatingIds.filter((id) => id !== '__NONE__')
    );
    if (currentSet.has(playerId)) {
      currentSet.delete(playerId);
    } else {
      currentSet.add(playerId);
    }
    const next = Array.from(currentSet);
    patchMatch({
      participatingIds:
        next.length === 0
          ? ['__NONE__']
          : next.length === allIds.length
          ? []
          : next,
    });
  };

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
    const nextLabel = '';

    if (match.playerMode === 'teams') {
      const hasRosters = match.team1Ids.length > 0 || match.team2Ids.length > 0;
      if (hasRosters) {
        nextAllowed = [...match.team1Ids, ...match.team2Ids];
      }
    } else if (participatingIds.length > 0) {
      nextAllowed = activeContestants.map((c) => c.id);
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
    participatingIds.length,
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
      awardNightPoints?.(recipientIds, pts);
    }

    const completedPacks = Array.isArray(latest.completedPackIds) ? latest.completedPackIds : [];
    const selectedPacks = Array.isArray(latest.selectedPackIds) ? latest.selectedPackIds : [];
    const nextCompletedPacks =
      selectedPacks.length > 0
        ? Array.from(new Set([...completedPacks, ...selectedPacks]))
        : completedPacks;

    patchMatch({
      ...latest,
      championName,
      nightPointsAwarded: true,
      lockedOutIds: [],
      tiebreakerActive: false,
      tiedIds: [],
      completedPackIds: nextCompletedPacks,
    });
    updateState({
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const loadNextSuddenDeath = (
    nextSdRound: number,
    tiedKeys: string[],
    updatedMatch: UniversalMatchData
  ) => {
    const allowedIds =
      updatedMatch.playerMode === 'teams'
        ? [
            ...(tiedKeys.includes('team1') ? updatedMatch.team1Ids : []),
            ...(tiedKeys.includes('team2') ? updatedMatch.team2Ids : []),
          ]
        : tiedKeys;
    const sdPatch = buildSuddenDeathGamePatch(gameId, nextSdRound, state.gameData || {});
    const currentAll = state.gameData?.universalMatch || {};
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: allowedIds,
      buzzerRestrictionLabel: `⚡ SUDDEN DEATH TIEBREAKER (Round #${nextSdRound}) — Tied Players Only!`,
      gameData: {
        ...(state.gameData || {}),
        ...sdPatch,
        universalMatch: {
          ...currentAll,
          [gameId]: updatedMatch,
        },
      },
    });
    playSfx('drumroll');
  };

  const recordWin = (winnerKey: string) => {
    const nextWins = {
      ...match.wins,
      [winnerKey]: (match.wins[winnerKey] ?? 0) + 1,
    };
    const nextRounds = match.tiebreakerActive
      ? match.roundsCompleted
      : match.roundsCompleted + 1;

    const updated: UniversalMatchData = {
      ...match,
      wins: nextWins,
      roundsCompleted: nextRounds,
      lockedOutIds: [],
    };

    if ((nextRounds >= updated.packSize || match.tiebreakerActive) && !updated.nightPointsAwarded) {
      let tiedKeys: string[] = [];
      if (updated.playerMode === 'teams') {
        const t1 = nextWins.team1 ?? 0;
        const t2 = nextWins.team2 ?? 0;
        if (t1 === t2) tiedKeys = ['team1', 'team2'];
      } else {
        const pool =
          match.tiebreakerActive && (match.tiedIds?.length ?? 0) > 0
            ? activeContestants.filter((c) => match.tiedIds!.includes(c.id))
            : activeContestants;
        const maxW = Math.max(0, ...pool.map((c) => nextWins[c.id] ?? 0));
        const winners = maxW > 0 ? pool.filter((c) => (nextWins[c.id] ?? 0) === maxW) : [];
        if (winners.length > 1) {
          tiedKeys = winners.map((w) => w.id);
        }
      }

      if (tiedKeys.length > 1) {
        const nextSdRound = (match.suddenDeathRound ?? 0) + 1;
        loadNextSuddenDeath(nextSdRound, tiedKeys, {
          ...updated,
          tiebreakerActive: true,
          tiedIds: tiedKeys,
          suddenDeathRound: nextSdRound,
        });
        return;
      }

      finishPackAndAward(updated);
      return;
    }

    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
    });
    patchMatch({
      wins: nextWins,
      roundsCompleted: nextRounds,
      lockedOutIds: [],
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const handleSetCustomWin = (key: string, rawVal: string) => {
    const parsed = parseInt(rawVal, 10);
    if (!Number.isNaN(parsed)) {
      patchMatch({
        wins: {
          ...match.wins,
          [key]: parsed,
        },
      });
      playSfx('pop');
    }
    setEditingWinKey(null);
  };

  const handleWrongPenaltyBuzzed = () => {
    const buzzed = state.activeBuzzer;
    if (!buzzed) return;

    patchMatch({ lockedOutIds: [] });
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

  const handleNewPack = () => {
    patchMatch({
      roundsCompleted: 0,
      wins: {},
      lockedOutIds: [],
      championName: null,
      nightPointsAwarded: false,
      tiebreakerActive: false,
      tiedIds: [],
      suddenDeathRound: 0,
    });
    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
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

  const handleStartMatch = () => {
    updateState({
      gameData: {
        ...(state.gameData || {}),
        gameStarted: true,
        showTeamOptionRulesOnTV: false,
        showQuickRulesFullScreenOnTV: false,
      },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
    });
    playSfx('reveal');
  };

  const handleReturnToSetup = () => {
    updateState({
      gameData: { ...(state.gameData || {}), gameStarted: false },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: ['__WAIT_GAME_START__'],
      buzzerRestrictionLabel: 'Get Ready! Waiting for Host to Start Game...',
    });
  };

  // === PHASE 1: CLEAN LANDSCAPE SETUP SCREEN (before Start Game) ===
  if (!gameStarted) {
    return (
      <div className="glass-panel relative mx-auto mb-4 w-full max-w-6xl space-y-4 rounded-3xl border border-[#F5C542]/35 p-5 shadow-2xl">
        <SetupRulesButton gameId={gameId} showRulesOnTV={Boolean(state.showRules)} />
        <div className="text-center">
          <div className="text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
            {GAME_RULES[gameId]?.title ?? 'Game'} Setup
          </div>
          <h2 className="font-display mt-0.5 text-2xl font-black text-white">
            Ready to Play?
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            TV stays on &ldquo;Get Ready&rdquo; standby until you hit Start Game.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[0.85fr_1.15fr]">
          {/* LEFT COLUMN: Mode, Counts, Participating Players / Teams */}
          <div className="flex flex-col gap-3">
            {/* Mode Toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#0B1026]/85 p-1.5">
          <button
            type="button"
            onClick={() => patchMatch({ playerMode: 'individual', lockedOutIds: [] })}
            className={`rounded-xl py-2.5 text-sm font-black transition ${
              match.playerMode === 'individual'
                ? 'bg-[#F5C542] text-[#0B1026] shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Individual
          </button>
          <button
            type="button"
            onClick={() => {
              patchMatch({ playerMode: 'teams', lockedOutIds: [] });
              setTeamDrawerOpen(true);
            }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-black transition ${
              match.playerMode === 'teams'
                ? 'bg-[#F5C542] text-[#0B1026] shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="h-4 w-4" />
            2-Team Mode
          </button>
        </div>

        {/* Night Pts Worth */}
        <label className="block rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5 text-center">
          <span className="block text-xs font-black tracking-widest text-[#F5C542] uppercase">
            Night Pts Worth
          </span>
          <input
            type="number"
            min={0}
            value={customPtsInput}
            onChange={(e) => {
              setCustomPtsInput(e.target.value);
              const val = parseInt(e.target.value, 10);
              if (!Number.isNaN(val) && val >= 0) {
                patchMatch({ nightRewardPoints: val });
              }
            }}
            onBlur={() => {
              const val = parseInt(customPtsInput, 10);
              if (Number.isNaN(val) || val < 0) {
                setCustomPtsInput(String(match.nightRewardPoints));
              }
            }}
            aria-label="Night Points Worth"
            className="font-mono-score mt-2 w-28 rounded-xl border border-white/15 bg-[#070A1A] px-3 py-2 text-center text-lg font-black text-emerald-300 focus:border-emerald-400 focus:outline-none"
          />
        </label>

        {/* Participating Players (only shown in Individual Mode) */}
        {match.playerMode === 'individual' && (
          <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
            {/* Sudden Death Tiebreaker Banner */}
      {match.tiebreakerActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-rose-400 bg-gradient-to-r from-[#C81D25]/35 via-[#141C3A] to-[#F5C542]/20 px-3 py-2 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-black text-[#FFE28A]">
            <span className="animate-pulse rounded-md bg-[#C81D25] px-2 py-0.5 text-[10px] text-white uppercase">
              ⚡ Sudden Death #{match.suddenDeathRound ?? 1}
            </span>
            <span>
              Tied players keep playing until 1 winner remains!
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              loadNextSuddenDeath(
                (match.suddenDeathRound ?? 0) + 1,
                match.tiedIds ?? [],
                {
                  ...match,
                  suddenDeathRound: (match.suddenDeathRound ?? 0) + 1,
                }
              )
            }
            className="rounded-lg border border-[#F5C542]/60 bg-[#F5C542]/20 px-2.5 py-1 text-xs font-black text-[#FFE28A] hover:bg-[#F5C542]/30"
          >
            Next Sudden Death Question
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                Participating Players ({activeContestants.length}/{allActiveContestants.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  patchMatch({
                    participatingIds:
                      participatingIds.length === 0 ? ['__NONE__'] : [],
                  })
                }
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  participatingIds.length === 0
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 hover:bg-rose-500/20 hover:border-rose-400/50 hover:text-rose-200'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/15 hover:text-white'
                }`}
              >
                {participatingIds.length === 0 ? '✓ All Players Selected' : 'Select All'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allActiveContestants.map((c) => {
                const isIn =
                  participatingIds.length === 0 || participatingIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => toggleParticipant(c.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition ${
                      isIn
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-white'
                        : 'border-white/10 bg-[#070A1A]/80 text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    <span>{isIn ? '✓' : '+'}</span>
                    <span>{c.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2-Team Setup (only shown when 2-Team Mode selected) */}
        {match.playerMode === 'teams' && (
          <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedPlayerId}
                onChange={(e) => setSelectedPlayerId(e.target.value)}
                className="min-w-[140px] flex-1 rounded-lg border border-white/15 bg-[#141C3A] px-2.5 py-2 text-xs font-bold text-white focus:border-[#F5C542] focus:outline-none"
              >
                {activeContestants.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => addToTeam(1)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#C81D25] px-3 py-2 text-xs font-black text-white hover:brightness-110"
              >
                <Plus className="h-3.5 w-3.5" />
                Team One
              </button>
              <button
                type="button"
                onClick={() => addToTeam(2)}
                className="inline-flex items-center gap-1 rounded-lg bg-[#1B7A4E] px-3 py-2 text-xs font-black text-white hover:brightness-110"
              >
                <Plus className="h-3.5 w-3.5" />
                Team Two
              </button>
              {hasImportableTeams && (
                <button
                  type="button"
                  onClick={handleImportTeams}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#F5C542]/40 bg-[#F5C542]/15 px-3 py-2 text-xs font-bold text-[#F5C542] hover:bg-[#F5C542]/25"
                >
                  <Download className="h-3.5 w-3.5" />
                  Import
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-2.5">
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
                          {c.name}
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

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-2.5">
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
                          {c.name}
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

            {(() => {
              const TEAM_TURN_GAMES: Partial<
                Record<GameId, { dataKey: string; isCharades?: boolean }>
              > = {
                'five-second': { dataKey: 'fiveSecond' },
                charades: { dataKey: 'charades', isCharades: true },
                'who-said-it': { dataKey: 'whoSaidIt' },
                'price-year': { dataKey: 'priceYear' },
                'quick-fire': { dataKey: 'quickFire' },
                'two-truths': { dataKey: 'twoTruths' },
              };
              const NON_CLASSIC_GAMES = new Set<GameId>([
                'mystery-scene',
                'word-scramble',
                'emoji-rebus',
                'music-trivia',
                'price-year',
                'quick-fire',
                'five-second',
                'charades',
                'who-said-it',
                'scattergories',
                'two-truths',
              ]);
              if (!NON_CLASSIC_GAMES.has(gameId)) return null;

              const cfg = TEAM_TURN_GAMES[gameId];
              const gData = cfg
                ? (state.gameData?.[cfg.dataKey] as Record<string, any> | undefined) || {}
                : {};
              const teamTurnOn = Boolean(gData.teamTurnMode);
              const rotateOn = gData.rotateTeamPlayers !== false;

              return (
                <div className="space-y-2">
                  {cfg && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          updateState({
                            gameData: {
                              ...(state.gameData || {}),
                              [cfg.dataKey]: {
                                ...gData,
                                teamTurnMode: !teamTurnOn,
                                activeTeamTurn: gData.activeTeamTurn || 'team1',
                              },
                            },
                          });
                          playSfx('pop');
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                          teamTurnOn
                            ? 'border-[#F5C542] bg-[#F5C542]/15 text-white'
                            : 'border-white/10 bg-[#141C3A]/70 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black text-[#FFE28A]">
                            {cfg.isCharades
                              ? '🎭 Alternate Team Turns (Each Team Acts Own Charade)'
                              : '🔥 Alternate Team Turns (Each Team Gets Own Prompt)'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {cfg.isCharades
                              ? 'ON: Team 1 gets a charade, then Team 2 gets a different charade. OFF: Both teams guess the same charade.'
                              : 'ON: Team 1 gets a question/prompt, then Team 2 gets a different one. OFF: Both teams play the same one.'}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-black uppercase ${
                            teamTurnOn
                              ? 'bg-[#F5C542] text-[#0B1026]'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {teamTurnOn ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          updateState({
                            gameData: {
                              ...(state.gameData || {}),
                              [cfg.dataKey]: {
                                ...gData,
                                rotateTeamPlayers: !rotateOn,
                              },
                            },
                          });
                          playSfx('pop');
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                          rotateOn
                            ? 'border-emerald-400/70 bg-emerald-500/15 text-white'
                            : 'border-white/10 bg-[#141C3A]/70 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-black text-emerald-200">
                            {cfg.isCharades
                              ? '🔄 Rotate One Actor Per Team'
                              : '🔄 Rotate One Player Per Team'}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {cfg.isCharades
                              ? 'ON: One player per team is the Actor and teammates guess. OFF: Everyone on the team guesses.'
                              : 'ON: One player per team answers each round. OFF: Everyone on the team answers.'}
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-black uppercase ${
                            rotateOn
                              ? 'bg-emerald-500 text-[#0B1026]'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {rotateOn ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    </>
                  )}

                  <div className="flex justify-end pt-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        const showing = Boolean(state.gameData?.showTeamOptionRulesOnTV);
                        updateState({
                          gameData: {
                            ...(state.gameData || {}),
                            showTeamOptionRulesOnTV: !showing,
                          },
                        });
                        playSfx('pop');
                      }}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                        state.gameData?.showTeamOptionRulesOnTV
                          ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                          : 'border-white/15 bg-white/5 text-slate-300 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      📺{' '}
                      {state.gameData?.showTeamOptionRulesOnTV
                        ? 'Hide Team Option Rules on TV'
                        : 'View Team Option Rules on TV'}
                    </button>
                  </div>
                </div>
              );
            })()}
          </div>
        )}
          </div>

          {/* RIGHT COLUMN: Game-Specific Options & Question Packs */}
          <div className="flex flex-col gap-3">
            {/* Price / Year Options (only shown on Price/Year Setup) */}
        {gameId === 'price-year' && (() => {
          const pyData: PriceYearData = {
            ...DEFAULT_PRICE_YEAR_DATA,
            ...(state.gameData?.priceYear || {}),
          };
          const patchPy = (patch: Partial<PriceYearData>) =>
            updateGameData({
              priceYear: {
                ...pyData,
                ...patch,
              },
            });
          return (
            <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              {/* Sudden Death Tiebreaker Banner */}
      {match.tiebreakerActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-rose-400 bg-gradient-to-r from-[#C81D25]/35 via-[#141C3A] to-[#F5C542]/20 px-3 py-2 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-black text-[#FFE28A]">
            <span className="animate-pulse rounded-md bg-[#C81D25] px-2 py-0.5 text-[10px] text-white uppercase">
              ⚡ Sudden Death #{match.suddenDeathRound ?? 1}
            </span>
            <span>
              Tied players keep playing until 1 winner remains!
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              loadNextSuddenDeath(
                (match.suddenDeathRound ?? 0) + 1,
                match.tiedIds ?? [],
                {
                  ...match,
                  suddenDeathRound: (match.suddenDeathRound ?? 0) + 1,
                }
              )
            }
            className="rounded-lg border border-[#F5C542]/60 bg-[#F5C542]/20 px-2.5 py-1 text-xs font-black text-[#FFE28A] hover:bg-[#F5C542]/30"
          >
            Next Sudden Death Question
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                  Price / Year Options
                </span>
                <button
                  type="button"
                  onClick={() => patchPy({ noGoingOver: !pyData.noGoingOver })}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold uppercase tracking-wider transition ${
                    pyData.noGoingOver
                      ? 'border-[#F5C542]/60 bg-[#F5C542]/20 text-[#FFE28A]'
                      : 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                  }`}
                >
                  Rule: {pyData.noGoingOver ? 'Without Going Over' : 'Closest Overall'}
                </button>
              </div>
              {/* Sudden Death Tiebreaker Banner */}
      {match.tiebreakerActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-rose-400 bg-gradient-to-r from-[#C81D25]/35 via-[#141C3A] to-[#F5C542]/20 px-3 py-2 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-black text-[#FFE28A]">
            <span className="animate-pulse rounded-md bg-[#C81D25] px-2 py-0.5 text-[10px] text-white uppercase">
              ⚡ Sudden Death #{match.suddenDeathRound ?? 1}
            </span>
            <span>
              Tied players keep playing until 1 winner remains!
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              loadNextSuddenDeath(
                (match.suddenDeathRound ?? 0) + 1,
                match.tiedIds ?? [],
                {
                  ...match,
                  suddenDeathRound: (match.suddenDeathRound ?? 0) + 1,
                }
              )
            }
            className="rounded-lg border border-[#F5C542]/60 bg-[#F5C542]/20 px-2.5 py-1 text-xs font-black text-[#FFE28A] hover:bg-[#F5C542]/30"
          >
            Next Sudden Death Question
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap rounded-xl border border-white/10 bg-[#070A1A]/80 p-1">
                  {(
                    [
                      { id: 'all', label: 'All Modes' },
                      { id: 'year', label: '📅 Guess the Year' },
                      { id: 'price', label: '🏷️ Price Is Right' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => patchPy({ modeFilter: m.id })}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        pyData.modeFilter === m.id
                          ? 'bg-[#F5C542] text-[#0B1026] shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5">
                  {(['all', 'christmas', 'general'] as ThemeFilter[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => patchPy({ themeFilter: t })}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                        pyData.themeFilter === t
                          ? 'bg-[#C81D25] text-white'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {t === 'all' ? 'All Themes' : t === 'christmas' ? '🎄 Xmas' : '✨ General'}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* Theme & Difficulty Filter Options (Quick-Fire, 5-Second Rule, Who Said It?, Two Truths) */}
        {(gameId === 'quick-fire' ||
          gameId === 'five-second' ||
          gameId === 'who-said-it' ||
          gameId === 'two-truths') &&
          (() => {
            const filterConfig =
              gameId === 'quick-fire'
                ? { key: 'quickFire' as const, defaults: DEFAULT_QUICK_FIRE_DATA, label: 'Quick-Fire Options' }
                : gameId === 'five-second'
                ? { key: 'fiveSecond' as const, defaults: DEFAULT_FIVE_SECOND_DATA, label: '5-Second Rule Options' }
                : gameId === 'who-said-it'
                ? { key: 'whoSaidIt' as const, defaults: DEFAULT_WHO_SAID_IT_DATA, label: 'Who Said It? Options' }
                : { key: 'twoTruths' as const, defaults: DEFAULT_TWO_TRUTHS_DATA, label: 'Two Truths & a Lie Options' };

            const curData = {
              ...filterConfig.defaults,
              ...(state.gameData?.[filterConfig.key] || {}),
            };
            const patchFilter = (patch: Record<string, any>) =>
              updateGameData({
                [filterConfig.key]: {
                  ...curData,
                  ...patch,
                },
              });
            return (
              <div className="space-y-2.5 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
                <div className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                  {filterConfig.label}
                </div>
                {/* Sudden Death Tiebreaker Banner */}
      {match.tiebreakerActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-rose-400 bg-gradient-to-r from-[#C81D25]/35 via-[#141C3A] to-[#F5C542]/20 px-3 py-2 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-black text-[#FFE28A]">
            <span className="animate-pulse rounded-md bg-[#C81D25] px-2 py-0.5 text-[10px] text-white uppercase">
              ⚡ Sudden Death #{match.suddenDeathRound ?? 1}
            </span>
            <span>
              Tied players keep playing until 1 winner remains!
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              loadNextSuddenDeath(
                (match.suddenDeathRound ?? 0) + 1,
                match.tiedIds ?? [],
                {
                  ...match,
                  suddenDeathRound: (match.suddenDeathRound ?? 0) + 1,
                }
              )
            }
            className="rounded-lg border border-[#F5C542]/60 bg-[#F5C542]/20 px-2.5 py-1 text-xs font-black text-[#FFE28A] hover:bg-[#F5C542]/30"
          >
            Next Sudden Death Question
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {(['all', 'christmas', 'general'] as ThemeFilter[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => patchFilter({ themeFilter: t })}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                          curData.themeFilter === t
                            ? 'bg-[#C81D25] text-white'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {t === 'all' ? 'All Themes' : t === 'christmas' ? '🎄 Xmas' : '✨ General'}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(['all', 'easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => patchFilter({ difficultyFilter: d })}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                          curData.difficultyFilter === d
                            ? 'bg-[#1B7A4E] text-white'
                            : 'bg-white/5 text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* Pick Game Packs (Groups of 4, click 1 or more to combine) */}
        {(() => {
          const availablePacks = getPacksForGame(gameId, state.gameData);
          if (availablePacks.length === 0) return null;
          const selectedPacks = Array.isArray(match.selectedPackIds) ? match.selectedPackIds : [];
          const completedPacks = Array.isArray(match.completedPackIds) ? match.completedPackIds : [];

          const togglePack = (packId: string) => {
            let nextIds: string[];
            if (selectedPacks.includes(packId)) {
              nextIds = selectedPacks.filter((id) => id !== packId);
            } else {
              nextIds = [...selectedPacks, packId];
            }

            const totalItems = nextIds.reduce((sum, id) => {
              const p = availablePacks.find((x) => x.id === id);
              return sum + (p ? p.itemIds.length : 0);
            }, 0);

            const nextCount = totalItems > 0 ? totalItems : systemGamesCount;
            const currentAll = state.gameData?.universalMatch || {};
            const nextMatch: UniversalMatchData = {
              ...match,
              selectedPackIds: nextIds,
              packSize: nextCount,
              roundsCompleted: 0,
              wins: {},
              championName: null,
              nightPointsAwarded: false,
            };

            const nextGameData: Record<string, any> = {
              ...(state.gameData || {}),
              defaultGamesCount: nextCount,
              universalMatch: {
                ...currentAll,
                [gameId]: nextMatch,
              },
            };

            // Also point the game's currentId to the first item of the first selected pack
            if (nextIds.length > 0) {
              const firstPack = availablePacks.find((x) => x.id === nextIds[0]);
              const firstItemId = firstPack?.itemIds[0];
              if (firstItemId) {
                const GAME_DATA_KEYS: Partial<Record<GameId, string>> = {
                  'price-year': 'priceYear',
                  'emoji-rebus': 'emojiRebus',
                  'music-trivia': 'musicTrivia',
                  'quick-fire': 'quickFire',
                  'five-second': 'fiveSecond',
                  charades: 'charades',
                  'who-said-it': 'whoSaidIt',
                  scattergories: 'scattergories',
                  'two-truths': 'twoTruths',
                };
                const key = GAME_DATA_KEYS[gameId];
                if (key) {
                  nextGameData[key] = {
                    ...(nextGameData[key] || {}),
                    currentId: firstItemId,
                  };
                }
              }
            }

            updateState({
              defaultGamesCount: nextCount,
              gameData: nextGameData,
            });
          };

          const selectedTotal = getSelectedPackItemIds(state.gameData, gameId)?.length ?? 0;

          return (
            <div className="space-y-2 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              {/* Sudden Death Tiebreaker Banner */}
      {match.tiebreakerActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-rose-400 bg-gradient-to-r from-[#C81D25]/35 via-[#141C3A] to-[#F5C542]/20 px-3 py-2 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-black text-[#FFE28A]">
            <span className="animate-pulse rounded-md bg-[#C81D25] px-2 py-0.5 text-[10px] text-white uppercase">
              ⚡ Sudden Death #{match.suddenDeathRound ?? 1}
            </span>
            <span>
              Tied players keep playing until 1 winner remains!
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              loadNextSuddenDeath(
                (match.suddenDeathRound ?? 0) + 1,
                match.tiedIds ?? [],
                {
                  ...match,
                  suddenDeathRound: (match.suddenDeathRound ?? 0) + 1,
                }
              )
            }
            className="rounded-lg border border-[#F5C542]/60 bg-[#F5C542]/20 px-2.5 py-1 text-xs font-black text-[#FFE28A] hover:bg-[#F5C542]/30"
          >
            Next Sudden Death Question
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    Pick Question Packs
                  </span>
                  <p className="text-[11px] text-slate-400">
                    Click 1 pack or combine 2+ packs for the upcoming match.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-200">
                    {selectedPacks.length === 0
                      ? 'All Questions'
                      : `${selectedPacks.length} Selected · ${selectedTotal} Questions`}
                  </span>
                  {selectedPacks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => patchMatch({ selectedPackIds: [] })}
                      className="text-[10px] font-bold text-slate-300 underline hover:text-white"
                    >
                      All
                    </button>
                  )}
                  {completedPacks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => patchMatch({ completedPackIds: [] })}
                      className="text-[10px] font-bold text-slate-400 underline hover:text-white"
                    >
                      Clear Played ({completedPacks.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {availablePacks.map((p) => {
                  const selIdx = selectedPacks.indexOf(p.id);
                  const isSelected = selIdx >= 0;
                  const isPlayed = completedPacks.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => togglePack(p.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                        isPlayed
                          ? isSelected
                            ? 'border-[#FFE28A] bg-[#F5C542] text-[#0B1026] ring-2 ring-white/80 shadow'
                            : 'border-[#F5C542] bg-[#F5C542]/25 text-[#FFE28A]'
                          : isSelected
                          ? 'border-emerald-400 bg-emerald-500/20 text-white ring-1 ring-emerald-400/60 shadow'
                          : 'border-white/10 bg-[#070A1A]/85 text-slate-200 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-2 leading-snug">
                        {isSelected && (
                          <span
                            className={`inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-black ${
                              isPlayed
                                ? 'bg-[#0B1026] text-[#FFE28A]'
                                : 'bg-emerald-400 text-[#0B1026]'
                            }`}
                          >
                            #{selIdx + 1}
                          </span>
                        )}
                        <span>{p.title}</span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-300">
                          {p.itemIds.length} {p.itemIds.length === 1 ? 'Question' : 'Questions'}
                        </span>
                        {isPlayed && (
                          <span className="text-[10px] font-black uppercase">
                            ✓ Played
                          </span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}
          </div>
        </div>

        {/* ONE Big Start Game Button */}
        <button
          type="button"
          onClick={handleStartMatch}
          className="w-full rounded-2xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3.5 text-base font-black tracking-wide text-[#0B1026] shadow-xl shadow-[#F5C542]/25 transition hover:brightness-110 active:scale-[0.98]"
        >
          ▶ Start Game
        </button>
      </div>
    );
  }

  // === PHASE 2: SLIM LIVE PLAY BAR ===
  return (
    <div className="glass-panel mb-3 space-y-2 rounded-2xl border border-[#F5C542]/25 p-2.5">
      {/* Glowing Live Buzz-In Judging Bar (only visible when someone buzzes in) */}
      {state.activeBuzzer && buzzedInfo && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#F5C542] bg-[#F5C542]/15 px-3 py-2 shadow-lg shadow-[#F5C542]/20">
          <div className="flex items-center gap-2 text-xs font-black text-white sm:text-sm">
            <Bell className="h-4 w-4 animate-bounce text-[#F5C542]" />
            <span>
              {state.activeBuzzer.contestantName}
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
              Correct! (+1 Pt)
            </button>
            <button
              type="button"
              onClick={handleWrongPenaltyBuzzed}
              className="inline-flex items-center gap-1 rounded-lg bg-[#C81D25] px-3 py-1.5 text-xs font-black text-white shadow hover:brightness-110 active:scale-95"
            >
              <X className="h-3.5 w-3.5" />
              Wrong (0 Pts)
            </button>
            <button
              type="button"
              onClick={handleDismissBuzzer}
              className="rounded-lg border border-white/15 bg-white/10 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/20"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Sudden Death Tiebreaker Banner */}
      {match.tiebreakerActive && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-rose-400 bg-gradient-to-r from-[#C81D25]/35 via-[#141C3A] to-[#F5C542]/20 px-3 py-2 shadow-lg">
          <div className="flex items-center gap-2 text-xs font-black text-[#FFE28A]">
            <span className="animate-pulse rounded-md bg-[#C81D25] px-2 py-0.5 text-[10px] text-white uppercase">
              ⚡ Sudden Death #{match.suddenDeathRound ?? 1}
            </span>
            <span>
              Tied players keep playing until 1 winner remains!
            </span>
          </div>
          <button
            type="button"
            onClick={() =>
              loadNextSuddenDeath(
                (match.suddenDeathRound ?? 0) + 1,
                match.tiedIds ?? [],
                {
                  ...match,
                  suddenDeathRound: (match.suddenDeathRound ?? 0) + 1,
                }
              )
            }
            className="rounded-lg border border-[#F5C542]/60 bg-[#F5C542]/20 px-2.5 py-1 text-xs font-black text-[#FFE28A] hover:bg-[#F5C542]/30"
          >
            Next Sudden Death Question
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono-score rounded-lg border border-[#F5C542]/35 bg-[#F5C542]/10 px-2.5 py-1 text-xs font-black text-[#F5C542]">
            {match.roundsCompleted} / {match.packSize}
          </span>

          {match.playerMode === 'teams' ? (
            <>
              {(
                [
                  { key: 'team1', label: match.team1Name, cls: 'border-rose-400/35 bg-rose-500/15 text-rose-200' },
                  { key: 'team2', label: match.team2Name, cls: 'border-emerald-400/35 bg-emerald-500/15 text-emerald-200' },
                ] as const
              ).map(({ key, label, cls }) => (
                <div
                  key={key}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-bold ${cls}`}
                >
                  <button
                    type="button"
                    onClick={() => recordWin(key)}
                    title={`Award +1 point to ${label}`}
                    className="transition hover:brightness-125"
                  >
                    {label}
                  </button>
                  {editingWinKey === key ? (
                    <input
                      type="number"
                      autoFocus
                      value={editingWinVal}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setEditingWinVal(e.target.value)}
                      onBlur={() => handleSetCustomWin(key, editingWinVal)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSetCustomWin(key, editingWinVal);
                        if (e.key === 'Escape') setEditingWinKey(null);
                      }}
                      className="font-mono-score w-12 rounded border border-[#F5C542] bg-[#070A1A] px-1 py-0 text-center text-xs font-black text-[#FFE28A] focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWinKey(key);
                        setEditingWinVal(String(match.wins[key] ?? 0));
                      }}
                      title={`Click to set custom score for ${label}`}
                      className="font-mono-score rounded bg-[#070A1A]/60 px-1.5 py-0.5 text-[#FFE28A] hover:bg-[#F5C542] hover:text-[#0B1026]"
                    >
                      {match.wins[key] ?? 0}
                    </button>
                  )}
                </div>
              ))}
            </>
          ) : (
            activeContestants
              .filter(
                (c) =>
                  !match.tiebreakerActive ||
                  !match.tiedIds?.length ||
                  match.tiedIds.includes(c.id)
              )
              .map((c) => {
              const isEditing = editingWinKey === c.id;
              return (
                <div
                  key={c.id}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[11px] font-bold text-slate-200 transition hover:border-[#F5C542]/60"
                >
                  <button
                    type="button"
                    onClick={() => recordWin(c.id)}
                    title={`Award +1 point to ${c.name}`}
                    className="max-w-[78px] truncate hover:text-white"
                  >
                    {c.name}
                  </button>
                  {isEditing ? (
                    <input
                      type="number"
                      autoFocus
                      value={editingWinVal}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => setEditingWinVal(e.target.value)}
                      onBlur={() => handleSetCustomWin(c.id, editingWinVal)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSetCustomWin(c.id, editingWinVal);
                        if (e.key === 'Escape') setEditingWinKey(null);
                      }}
                      className="font-mono-score w-11 rounded border border-[#F5C542] bg-[#070A1A] px-1 py-0 text-center text-[11px] font-black text-[#F5C542] focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWinKey(c.id);
                        setEditingWinVal(String(match.wins[c.id] ?? 0));
                      }}
                      title={`Click to set custom score for ${c.name}`}
                      className="font-mono-score rounded px-1 text-[#F5C542] hover:bg-[#F5C542] hover:text-[#0B1026]"
                    >
                      {match.wins[c.id] ?? 0}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">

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
              ? 'Finish (Fun)'
              : `Finish & Award +${match.nightRewardPoints}`}
          </button>

          <button
            type="button"
            onClick={handleReturnToSetup}
            title="Return to Setup / Standby"
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-bold text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            ← Setup
          </button>

          <button
            type="button"
            onClick={handleNewPack}
            title="Start a new match"
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2 py-1 text-xs font-bold text-slate-300 transition hover:bg-white/15 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default UniversalMatchHostBar;
