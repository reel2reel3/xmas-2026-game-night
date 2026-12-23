import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BellRing,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  Lightbulb,
  Lock,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Unlock,
  User,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { SetupRulesButton } from '../components/SetupRulesButton';
import { HostPlayToggle } from '../components/HostPlayToggle';
import { MYSTERY_SCENES, type MysterySceneItem } from '../data/mysteryScenes';
import {
  computeMysteryScenePoints,
  computeNextMysteryTurn,
  DEFAULT_MYSTERY_SCENE_DATA,
  getActiveMysteryPicker,
  type GameViewProps,
  type MysterySceneData,
  type MysteryScenePlayerMode,
  type MysterySceneScoringMode,
} from './MysterySceneTV';

const ALL_TILES = Array.from({ length: 16 }, (_, idx) => idx + 1);
const MAX_TEAM_SIZE = 6;

function renderWinPips(wins: number, total = 3): string {
  const filled = Math.min(total, Math.max(0, wins));
  return `${'★'.repeat(filled)}${'☆'.repeat(total - filled)}`;
}

export const MysterySceneHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: MysterySceneData = {
    ...DEFAULT_MYSTERY_SCENE_DATA,
    ...(state.gameData?.mysteryScene || {}),
  };

  const categoryFilter = data.categoryFilter ?? 'all';
  const isTeamMode = data.playerMode === 'teams';
  const isMatch3 = data.scoringMode !== 'quick-single';
  const gameStarted = Boolean(state.gameData?.gameStarted);
  const [hostReveal, setHostReveal] = useState(false);

  const participatingIds = data.participatingIds ?? [];
  const participatingPlayers = useMemo(() => {
    if (participatingIds.length === 0) return state.contestants;
    if (participatingIds.includes('__NONE__')) return [];
    const filtered = state.contestants.filter((c) => participatingIds.includes(c.id));
    return filtered.length > 0 ? filtered : state.contestants;
  }, [state.contestants, participatingIds]);

  const toggleParticipant = (playerId: string) => {
    const allIds = state.contestants.map((c) => c.id);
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
    patchData({
      participatingIds:
        next.length === 0
          ? ['__NONE__']
          : next.length === allIds.length
          ? []
          : next,
      soloPickIdx: 0,
    });
  };

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    state.contestants[0]?.id ?? ''
  );
  const [showTeamSetup, setShowTeamSetup] = useState<boolean>(
    isTeamMode && data.team1Ids.length === 0 && data.team2Ids.length === 0
  );

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  useEffect(() => {
    if (!state.contestants.some((c) => c.id === selectedPlayerId)) {
      setSelectedPlayerId(state.contestants[0]?.id ?? '');
    }
  }, [state.contestants, selectedPlayerId]);

  const patchData = (patch: Partial<MysterySceneData>) => {
    updateGameData({
      mysteryScene: {
        ...data,
        ...patch,
      },
    });
  };

  // === IMPORT TEAMS FROM FAMILY FEUD / JEOPARDY / WHEEL ===
  const importSource = useMemo(() => {
    const f = state.gameData?.feud;
    const fT1 = Array.isArray(f?.team1PlayerIds)
      ? f.team1PlayerIds
      : Array.isArray(f?.team1Ids)
      ? f.team1Ids
      : [];
    const fT2 = Array.isArray(f?.team2PlayerIds)
      ? f.team2PlayerIds
      : Array.isArray(f?.team2Ids)
      ? f.team2Ids
      : [];
    if (fT1.length > 0 || fT2.length > 0) {
      return {
        label: 'Family Feud',
        t1Name: f.team1Name || 'Team One',
        t2Name: f.team2Name || 'Team Two',
        t1Ids: fT1.slice(0, MAX_TEAM_SIZE) as string[],
        t2Ids: fT2.slice(0, MAX_TEAM_SIZE) as string[],
      };
    }

    const j = state.gameData?.jeopardy;
    const jT1 = Array.isArray(j?.team1Ids) ? j.team1Ids : [];
    const jT2 = Array.isArray(j?.team2Ids) ? j.team2Ids : [];
    if (jT1.length > 0 || jT2.length > 0) {
      return {
        label: 'Jeopardy',
        t1Name: j.team1Name || 'Team One',
        t2Name: j.team2Name || 'Team Two',
        t1Ids: jT1.slice(0, MAX_TEAM_SIZE) as string[],
        t2Ids: jT2.slice(0, MAX_TEAM_SIZE) as string[],
      };
    }

    const w = state.gameData?.wheel;
    const wT1 = Array.isArray(w?.team1Ids) ? w.team1Ids : [];
    const wT2 = Array.isArray(w?.team2Ids) ? w.team2Ids : [];
    if (wT1.length > 0 || wT2.length > 0) {
      return {
        label: 'Wheel',
        t1Name: w.team1Name || 'Team One',
        t2Name: w.team2Name || 'Team Two',
        t1Ids: wT1.slice(0, MAX_TEAM_SIZE) as string[],
        t2Ids: wT2.slice(0, MAX_TEAM_SIZE) as string[],
      };
    }

    return null;
  }, [state.gameData]);

  const handleImportTeams = () => {
    if (!importSource) return;
    patchData({
      team1Name: importSource.t1Name,
      team2Name: importSource.t2Name,
      team1Ids: importSource.t1Ids,
      team2Ids: importSource.t2Ids,
    });
    playSfx('ding');
  };

  const handleAddToTeam = (team: 1 | 2) => {
    if (!selectedPlayerId) return;
    const target = team === 1 ? data.team1Ids : data.team2Ids;
    if (!target.includes(selectedPlayerId) && target.length >= MAX_TEAM_SIZE) return;
    const nextT1 = data.team1Ids.filter((id) => id !== selectedPlayerId);
    const nextT2 = data.team2Ids.filter((id) => id !== selectedPlayerId);
    if (team === 1) nextT1.push(selectedPlayerId);
    else nextT2.push(selectedPlayerId);
    patchData({ team1Ids: nextT1, team2Ids: nextT2 });
  };

  const handleRemoveFromTeam = (team: 1 | 2, playerId: string) => {
    if (team === 1) {
      patchData({ team1Ids: data.team1Ids.filter((id) => id !== playerId) });
    } else {
      patchData({ team2Ids: data.team2Ids.filter((id) => id !== playerId) });
    }
  };

  const handlePlayerModeChange = (mode: MysteryScenePlayerMode) => {
    if (mode === data.playerMode) return;
    if (mode === 'teams' && data.team1Ids.length === 0 && data.team2Ids.length === 0) {
      setShowTeamSetup(true);
    }
    patchData({
      playerMode: mode,
      lockedOutTeamIds: [],
      winnerTeamId: null,
      awardedPoints: null,
      scenesCompleted: 0,
      sceneWins: {},
      speedPoints: {},
      matchWinnerKey: null,
      nightPointsAwarded: false,
      lastNightAwardLabel: null,
    });
  };

  const handleScoringModeChange = (scoringMode: MysterySceneScoringMode) => {
    if (scoringMode === data.scoringMode) return;
    patchData({
      scoringMode,
      scenesCompleted: 0,
      sceneWins: {},
      speedPoints: {},
      matchWinnerKey: null,
      nightPointsAwarded: false,
      lastNightAwardLabel: null,
    });
  };

  const categories = useMemo(() => {
    return Array.from(new Set(MYSTERY_SCENES.map((s) => s.category)));
  }, []);

  const filteredScenes = useMemo(() => {
    return MYSTERY_SCENES.filter((scene) => {
      const themeOk = data.themeFilter === 'all' || scene.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || scene.difficulty === data.difficultyFilter;
      const catOk = categoryFilter === 'all' || scene.category === categoryFilter;
      return themeOk && diffOk && catOk;
    });
  }, [data.themeFilter, data.difficultyFilter, categoryFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredScenes.findIndex((s) => s.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredScenes, data.currentId]);

  const currentScene: MysterySceneItem | undefined =
    filteredScenes[currentIndex] ?? MYSTERY_SCENES[0];

  // Keep currentId valid when filters change
  useEffect(() => {
    if (filteredScenes.length > 0 && !filteredScenes.some((s) => s.id === data.currentId)) {
      patchData({
        currentId: filteredScenes[0].id,
        revealedTiles: [],
        revealedWordIndices: [],
        fullRevealed: false,
        showHint: false,
        lockedOutTeamIds: [],
        winnerTeamId: null,
        awardedPoints: null,
        ...(isMatch3 ? {} : { nightPointsAwarded: false, lastNightAwardLabel: null }),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredScenes]);

  const revealedSet = useMemo(
    () => new Set<number>(data.revealedTiles ?? []),
    [data.revealedTiles]
  );
  const lockedSet = useMemo(
    () => new Set<string>(data.lockedOutTeamIds ?? []),
    [data.lockedOutTeamIds]
  );

  const remainingTiles = useMemo(
    () => ALL_TILES.filter((t) => !revealedSet.has(t)),
    [revealedSet]
  );

  // === SMART PHONE BUZZER AUTO-LOCKOUT SYNC ===
  const { desiredAllowedIds, desiredRestrictionLabel } = useMemo(() => {
    if (!gameStarted) {
      return {
        desiredAllowedIds: ['__WAIT_GAME_START__'],
        desiredRestrictionLabel: 'Get Ready! Waiting for Host to Start Game...',
      };
    }
    if (data.fullRevealed || Boolean(data.winnerTeamId)) {
      return {
        desiredAllowedIds: ['__SCENE_DONE__'],
        desiredRestrictionLabel: 'Scene solved! Waiting for next scene...',
      };
    }

    if (isTeamMode) {
      const t1Out = lockedSet.has('team1');
      const t2Out = lockedSet.has('team2');
      const t1Name = data.team1Name || 'Team One';
      const t2Name = data.team2Name || 'Team Two';

      if (t1Out && t2Out) {
        return {
          desiredAllowedIds: ['__ALL_OUT__'],
          desiredRestrictionLabel: 'All teams used their 1 guess!',
        };
      }
      if (t1Out && !t2Out) {
        return {
          desiredAllowedIds: data.team2Ids.length > 0 ? data.team2Ids : ['__ALL_OUT__'],
          desiredRestrictionLabel: `${t2Name} remaining — 1 guess left!`,
        };
      }
      if (!t1Out && t2Out) {
        return {
          desiredAllowedIds: data.team1Ids.length > 0 ? data.team1Ids : ['__ALL_OUT__'],
          desiredRestrictionLabel: `${t1Name} remaining — 1 guess left!`,
        };
      }
      const combined = [...data.team1Ids, ...data.team2Ids];
      if (combined.length > 0) {
        return {
          desiredAllowedIds: combined,
          desiredRestrictionLabel: `${t1Name} & ${t2Name} — 1 guess per team!`,
        };
      }
      return { desiredAllowedIds: [] as string[], desiredRestrictionLabel: '' };
    }

    // Individual mode (only participating players)
    const eligible = participatingPlayers
      .filter((c) => !lockedSet.has(c.id))
      .map((c) => c.id);

    if (participatingPlayers.length > 0 && eligible.length === 0) {
      return {
        desiredAllowedIds: ['__ALL_OUT__'],
        desiredRestrictionLabel: 'Everyone used their 1 guess!',
      };
    }
    if ((data.lockedOutTeamIds?.length ?? 0) > 0) {
      return {
        desiredAllowedIds: eligible,
        desiredRestrictionLabel: 'Already guessed? Wait for next scene!',
      };
    }
    return { desiredAllowedIds: [] as string[], desiredRestrictionLabel: '' };
  }, [
    data.fullRevealed,
    data.winnerTeamId,
    data.team1Ids,
    data.team2Ids,
    data.team1Name,
    data.team2Name,
    data.lockedOutTeamIds,
    isTeamMode,
    lockedSet,
    gameStarted,
    participatingPlayers,
  ]);

  const lastSyncedBuzzerKey = useRef<string>('');

  useEffect(() => {
    const key = `${desiredAllowedIds.join(',')}|${desiredRestrictionLabel}`;
    if (lastSyncedBuzzerKey.current === key) return;
    lastSyncedBuzzerKey.current = key;
    updateState({
      allowedBuzzerIds: desiredAllowedIds,
      buzzerRestrictionLabel: desiredRestrictionLabel,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desiredAllowedIds, desiredRestrictionLabel]);

  // Always clear buzzer restrictions on unmount
  useEffect(() => {
    return () => {
      updateState({ allowedBuzzerIds: [], buzzerRestrictionLabel: '' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const clearRoomBuzzer = () => {
    updateState({ activeBuzzer: null, buzzerLocked: false, buzzerQueue: [] });
  };

  // Resolve currently buzzed-in player/team for inline judging bar
  const activeBuzzInfo = useMemo(() => {
    const active = state.activeBuzzer;
    if (!active) return null;
    const player = contestantById.get(active.contestantId);
    const playerLabel = player ? player.name : active.contestantName;

    if (isTeamMode) {
      const inT1 = data.team1Ids.includes(active.contestantId);
      const inT2 = data.team2Ids.includes(active.contestantId);
      const entityKey = inT1 ? 'team1' : inT2 ? 'team2' : null;
      const teamLabel = inT1
        ? data.team1Name || 'Team One'
        : inT2
        ? data.team2Name || 'Team Two'
        : 'Unassigned';
      return { playerLabel, teamLabel, entityKey };
    }

    return {
      playerLabel,
      teamLabel: null as string | null,
      entityKey: active.contestantId,
    };
  }, [
    state.activeBuzzer,
    contestantById,
    isTeamMode,
    data.team1Ids,
    data.team2Ids,
    data.team1Name,
    data.team2Name,
  ]);

  const currentPoints = computeMysteryScenePoints(revealedSet.size);

  const getEntityName = (key: string | null): string => {
    if (!key) return '';
    if (key === 'team1') return data.team1Name || 'Team One';
    if (key === 'team2') return data.team2Name || 'Team Two';
    if (key === 'tie') return 'Tie Game';
    const found = contestantById.get(key);
    return found ? found.name : key;
  };

  const getRecipientPlayerIds = (entityKey: string): string[] => {
    if (isTeamMode) {
      if (entityKey === 'team1') return data.team1Ids;
      if (entityKey === 'team2') return data.team2Ids;
      return [];
    }
    return contestantById.has(entityKey) ? [entityKey] : [];
  };

  const determineMatchLeader = (
    winsMap: Record<string, number>,
    speedMap: Record<string, number>
  ): string | null => {
    const keys = isTeamMode
      ? ['team1', 'team2']
      : Array.from(new Set([...state.contestants.map((c) => c.id), ...Object.keys(winsMap)]));

    const ranked = keys
      .map((key) => ({
        key,
        wins: winsMap[key] ?? 0,
        speed: speedMap[key] ?? 0,
      }))
      .filter((entry) => entry.wins > 0)
      .sort((a, b) => {
        if (b.wins !== a.wins) return b.wins - a.wins;
        return b.speed - a.speed;
      });

    if (ranked.length === 0) return null;
    if (
      ranked.length >= 2 &&
      ranked[0].wins === ranked[1].wins &&
      ranked[0].speed === ranked[1].speed
    ) {
      return 'tie';
    }
    return ranked[0].key;
  };

  const awardNightBonus = (entityKey: string, delta: number): string => {
    if (state.funOnly) {
      return 'Fun Only Mode — Night Total unchanged';
    }
    if (entityKey === 'tie') {
      return 'Exact Tie — No Night Pts awarded';
    }
    const recipients = getRecipientPlayerIds(entityKey);
    if (recipients.length === 0) {
      return isTeamMode
        ? 'No players assigned to winning team'
        : 'No matching player found';
    }
    recipients.forEach((pid) => awardPoints(pid, delta));
    return `+${delta} pts added to Game Night Total!`;
  };

  const loadScene = (scene: MysterySceneItem) => {
    clearRoomBuzzer();
    patchData({
      currentId: scene.id,
      revealedTiles: [],
      revealedWordIndices: [],
      fullRevealed: false,
      showHint: false,
      lockedOutTeamIds: [],
      winnerTeamId: null,
      awardedPoints: null,
      ...(isMatch3 ? {} : { nightPointsAwarded: false, lastNightAwardLabel: null }),
    });
  };

  const handlePrev = () => {
    if (filteredScenes.length === 0) return;
    const prevIdx = (currentIndex - 1 + filteredScenes.length) % filteredScenes.length;
    loadScene(filteredScenes[prevIdx]);
  };

  const handleNext = () => {
    if (filteredScenes.length === 0) return;
    const nextIdx = (currentIndex + 1) % filteredScenes.length;
    loadScene(filteredScenes[nextIdx]);
  };

  const handleRandomScene = () => {
    if (filteredScenes.length <= 1) return;
    const others = filteredScenes.filter((s) => s.id !== currentScene?.id);
    const pick = others[Math.floor(Math.random() * others.length)];
    if (pick) loadScene(pick);
  };

  const handleRevealRandomTile = () => {
    if (data.fullRevealed || remainingTiles.length === 0) return;
    const picked = remainingTiles[Math.floor(Math.random() * remainingTiles.length)];
    const nextRevealed = [...(data.revealedTiles ?? []), picked];
    const nextTurn =
      data.phonePickEnabled !== false
        ? computeNextMysteryTurn(data, state.contestants)
        : {};
    playSfx('pop');
    patchData({
      ...nextTurn,
      revealedTiles: nextRevealed,
      fullRevealed: nextRevealed.length >= 16,
      lastPickedBy: `Host revealed #${picked}`,
    });
  };

  const handleToggleTile = (tileNum: number) => {
    if (data.fullRevealed) return;
    if (revealedSet.has(tileNum)) {
      patchData({
        revealedTiles: (data.revealedTiles ?? []).filter((t) => t !== tileNum),
      });
    } else {
      const nextRevealed = [...(data.revealedTiles ?? []), tileNum];
      const nextTurn =
        data.phonePickEnabled !== false
          ? computeNextMysteryTurn(data, state.contestants)
          : {};
      playSfx('pop');
      patchData({
        ...nextTurn,
        revealedTiles: nextRevealed,
        fullRevealed: nextRevealed.length >= 16,
        lastPickedBy: `Host revealed #${tileNum}`,
      });
    }
  };

  const activePicker = useMemo(
    () => getActiveMysteryPicker(data, state.contestants),
    [data, state.contestants]
  );

  const handlePickRandomStarter = () => {
    if (isTeamMode) {
      const has1 = data.team1Ids.length > 0;
      const has2 = data.team2Ids.length > 0;
      const chosen: 'team1' | 'team2' =
        has1 && has2
          ? Math.random() < 0.5
            ? 'team1'
            : 'team2'
          : has2
            ? 'team2'
            : 'team1';
      const label = chosen === 'team1' ? data.team1Name || 'Team One' : data.team2Name || 'Team Two';
      playSfx('jingle');
      patchData({
        phonePickEnabled: true,
        activePickerTeam: chosen,
        team1PickIdx: 0,
        team2PickIdx: 0,
        lastPickedBy: `🎲 ${label} goes first!`,
      });
    } else {
      const activeList = participatingPlayers.filter((c) => c.active !== false);
      const pool = activeList.length > 0 ? activeList : participatingPlayers;
      if (pool.length === 0) return;
      const randIdx = Math.floor(Math.random() * pool.length);
      const chosen = pool[randIdx];
      playSfx('jingle');
      patchData({
        phonePickEnabled: true,
        soloPickIdx: randIdx,
        lastPickedBy: `🎲 ${chosen.name} goes first!`,
      });
    }
  };

  const handleAdvancePickerTurn = () => {
    patchData(computeNextMysteryTurn(data, state.contestants));
  };

  const handleRevealFullScene = () => {
    playSfx('reveal');
    patchData({
      revealedTiles: ALL_TILES,
      fullRevealed: true,
    });
  };

  const handleToggleRevealWord = (wordIdx: number) => {
    const current = new Set<number>(data.revealedWordIndices ?? []);
    if (current.has(wordIdx)) {
      current.delete(wordIdx);
    } else {
      current.add(wordIdx);
      playSfx('ding');
    }
    patchData({ revealedWordIndices: Array.from(current) });
  };

  const handleResetRound = () => {
    clearRoomBuzzer();
    patchData({
      revealedTiles: [],
      revealedWordIndices: [],
      fullRevealed: false,
      showHint: false,
      lockedOutTeamIds: [],
      winnerTeamId: null,
      awardedPoints: null,
      ...(isMatch3 ? {} : { nightPointsAwarded: false, lastNightAwardLabel: null }),
    });
  };

  const handleNewMatch = () => {
    clearRoomBuzzer();
    const nextIdx =
      filteredScenes.length > 1 ? (currentIndex + 1) % filteredScenes.length : currentIndex;
    const nextScene = filteredScenes[nextIdx] ?? currentScene;
    patchData({
      currentId: nextScene?.id ?? data.currentId,
      revealedTiles: [],
      revealedWordIndices: [],
      fullRevealed: false,
      showHint: false,
      lockedOutTeamIds: [],
      winnerTeamId: null,
      awardedPoints: null,
      scenesCompleted: 0,
      sceneWins: {},
      speedPoints: {},
      matchWinnerKey: null,
      nightPointsAwarded: false,
      lastNightAwardLabel: null,
    });
    playSfx('ding');
  };

  const handleFinishMatchEarly = () => {
    if (!isMatch3 || data.nightPointsAwarded || data.scenesCompleted === 0) return;
    const leader = determineMatchLeader(data.sceneWins ?? {}, data.speedPoints ?? {});
    if (!leader) return;
    const awardLabel = awardNightBonus(leader, 5);
    playSfx('fanfare');
    triggerConfetti();
    patchData({
      revealedTiles: ALL_TILES,
      fullRevealed: true,
      matchWinnerKey: leader,
      nightPointsAwarded: true,
      lastNightAwardLabel: awardLabel,
    });
  };

  const handleToggleHint = () => {
    const nextShow = !data.showHint;
    if (nextShow) playSfx('reveal');
    patchData({ showHint: nextShow });
  };

  const handleCorrectGuess = (entityKey: string) => {
    if (data.winnerTeamId) return;
    const speedPts = data.awardedPoints ?? currentPoints;
    clearRoomBuzzer();
    playSfx('fanfare');
    triggerConfetti();

    if (!isMatch3) {
      // Quick Single Scene (+2 Night Pts)
      let awardLabel = data.lastNightAwardLabel;
      if (!data.nightPointsAwarded) {
        awardLabel = awardNightBonus(entityKey, 2);
      }
      patchData({
        revealedTiles: ALL_TILES,
        fullRevealed: true,
        winnerTeamId: entityKey,
        awardedPoints: speedPts,
        nightPointsAwarded: true,
        lastNightAwardLabel: awardLabel,
      });
      return;
    }

    // 3-Scene Match (+5 Night Pts)
    const nextWins: Record<string, number> = {
      ...(data.sceneWins ?? {}),
      [entityKey]: ((data.sceneWins ?? {})[entityKey] ?? 0) + 1,
    };
    const nextSpeed: Record<string, number> = {
      ...(data.speedPoints ?? {}),
      [entityKey]: ((data.speedPoints ?? {})[entityKey] ?? 0) + speedPts,
    };
    const nextCompleted = (data.scenesCompleted ?? 0) + 1;

    const clinchedBestOf3 = nextWins[entityKey] >= 2;
    const finishedAll3 = nextCompleted >= 3;
    const matchFinished = clinchedBestOf3 || finishedAll3;

    let nextMatchWinner = data.matchWinnerKey;
    let nextNightAwarded = data.nightPointsAwarded;
    let nextAwardLabel = data.lastNightAwardLabel;

    if (matchFinished && !data.nightPointsAwarded) {
      const champ = clinchedBestOf3
        ? entityKey
        : determineMatchLeader(nextWins, nextSpeed);
      if (champ) {
        nextMatchWinner = champ;
        nextAwardLabel = awardNightBonus(champ, 5);
        nextNightAwarded = true;
      }
    }

    patchData({
      revealedTiles: ALL_TILES,
      fullRevealed: true,
      winnerTeamId: entityKey,
      awardedPoints: speedPts,
      scenesCompleted: nextCompleted,
      sceneWins: nextWins,
      speedPoints: nextSpeed,
      matchWinnerKey: nextMatchWinner,
      nightPointsAwarded: nextNightAwarded,
      lastNightAwardLabel: nextAwardLabel,
    });
  };

  const handleWrongGuess = (entityKey: string) => {
    if (lockedSet.has(entityKey)) {
      patchData({
        lockedOutTeamIds: (data.lockedOutTeamIds ?? []).filter((id) => id !== entityKey),
      });
      return;
    }
    playSfx('wrong');
    patchData({
      lockedOutTeamIds: [...(data.lockedOutTeamIds ?? []), entityKey],
    });
  };

  const handleResetLockouts = () => {
    clearRoomBuzzer();
    patchData({ lockedOutTeamIds: [] });
  };

  const handleBuzzWrongAndRearm = (entityKey: string) => {
    const nextLocked = lockedSet.has(entityKey)
      ? data.lockedOutTeamIds ?? []
      : [...(data.lockedOutTeamIds ?? []), entityKey];
    playSfx('strike');
    patchData({ lockedOutTeamIds: nextLocked });
    clearRoomBuzzer();
  };

  if (!currentScene) return null;

  const currentSceneNumber = Math.min(
    3,
    data.scenesCompleted + (data.winnerTeamId ? 0 : 1)
  );

  const handleStartMysteryGame = () => {
    updateState({
      gameData: { ...(state.gameData || {}), gameStarted: true },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
    });
    playSfx('reveal');
  };

  const handleReturnToMysterySetup = () => {
    updateState({
      gameData: { ...(state.gameData || {}), gameStarted: false },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: ['__WAIT_GAME_START__'],
      buzzerRestrictionLabel: 'Get Ready! Waiting for Host to Start Game...',
    });
  };

  if (!gameStarted) {
    return (
      <div className="glass-panel relative mx-auto w-full max-w-6xl space-y-4 rounded-3xl border border-[#F5C542]/35 p-5 shadow-2xl text-white">
        <SetupRulesButton gameId="mystery-scene" showRulesOnTV={Boolean(state.showRules)} />
        <div className="text-center">
          <div className="text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
            Mystery Scene Reveal Setup
          </div>
          <h2 className="font-display mt-0.5 text-2xl font-black text-white">
            Ready to Play?
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            TV stays on &ldquo;Get Ready&rdquo; standby until you hit Start Game.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* LEFT COLUMN: Format, Theme, Topic, Difficulty & Scene */}
          <div className="flex flex-col gap-3">
            {/* Players Mode */}
            <div className="rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              <div className="mb-2 text-xs font-black tracking-widest text-[#F5C542] uppercase">
                Players Mode
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#070A1A] p-1">
                <button
                  type="button"
                  onClick={() => handlePlayerModeChange('individual')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition ${
                    !isTeamMode
                      ? 'bg-[#F5C542] text-[#0B1026]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <User className="h-3.5 w-3.5" />
                  Individual
                </button>
                <button
                  type="button"
                  onClick={() => handlePlayerModeChange('teams')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition ${
                    isTeamMode
                      ? 'bg-[#F5C542] text-[#0B1026]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  2-Team Mode
                </button>
              </div>
            </div>

            {/* Scoring / Match Format */}
            <div className="rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              <div className="mb-2 text-xs font-black tracking-widest text-[#F5C542] uppercase">
                Match Format
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#070A1A] p-1">
                <button
                  type="button"
                  onClick={() => handleScoringModeChange('match-3')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-black transition ${
                    isMatch3
                      ? 'bg-[#1B7A4E] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5" />
                  3-Scene Match (+5 Pts)
                </button>
                <button
                  type="button"
                  onClick={() => handleScoringModeChange('quick-single')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-black transition ${
                    !isMatch3
                      ? 'bg-[#1B7A4E] text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Quick Single (+2 Pts)
                </button>
              </div>
            </div>

            {/* Themes, Topics, Difficulty & Starting Scene */}
            <div className="flex-1 space-y-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                  Themes &amp; Scenes ({filteredScenes.length} matching)
                </span>
                <button
                  type="button"
                  onClick={handleRandomScene}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-1 text-xs font-bold text-[#FFE28A] hover:bg-[#F5C542]/25"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Random Scene
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                <select
                  value={data.themeFilter}
                  onChange={(e) => {
                    const nextTheme = e.target.value as ThemeFilter;
                    const matches = MYSTERY_SCENES.filter(
                      (s) =>
                        (nextTheme === 'all' || s.theme === nextTheme) &&
                        (categoryFilter === 'all' || s.category === categoryFilter) &&
                        (data.difficultyFilter === 'all' || s.difficulty === data.difficultyFilter)
                    );
                    patchData({
                      themeFilter: nextTheme,
                      ...(matches.length === 0 ? { categoryFilter: 'all', difficultyFilter: 'all' } : {}),
                    });
                  }}
                  className="rounded-xl border border-white/15 bg-[#070A1A] px-2.5 py-2 text-xs font-bold text-white"
                >
                  <option value="all">All Themes</option>
                  <option value="christmas">🎄 Christmas</option>
                  <option value="general">✨ General / Retro</option>
                </select>

                <select
                  value={categoryFilter}
                  onChange={(e) => {
                    const nextCat = e.target.value;
                    const matches = MYSTERY_SCENES.filter(
                      (s) =>
                        (data.themeFilter === 'all' || s.theme === data.themeFilter) &&
                        (nextCat === 'all' || s.category === nextCat) &&
                        (data.difficultyFilter === 'all' || s.difficulty === data.difficultyFilter)
                    );
                    patchData({
                      categoryFilter: nextCat,
                      ...(matches.length === 0 ? { themeFilter: 'all', difficultyFilter: 'all' } : {}),
                    });
                  }}
                  className="rounded-xl border border-white/15 bg-[#070A1A] px-2.5 py-2 text-xs font-bold text-white"
                >
                  <option value="all">All Topics ({MYSTERY_SCENES.length})</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>

                <select
                  value={data.difficultyFilter}
                  onChange={(e) => {
                    const nextDiff = e.target.value as Difficulty;
                    const matches = MYSTERY_SCENES.filter(
                      (s) =>
                        (data.themeFilter === 'all' || s.theme === data.themeFilter) &&
                        (categoryFilter === 'all' || s.category === categoryFilter) &&
                        (nextDiff === 'all' || s.difficulty === nextDiff)
                    );
                    patchData({
                      difficultyFilter: nextDiff,
                      ...(matches.length === 0 ? { categoryFilter: 'all', themeFilter: 'all' } : {}),
                    });
                  }}
                  className="rounded-xl border border-white/15 bg-[#070A1A] px-2.5 py-2 text-xs font-bold text-white"
                >
                  <option value="all">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[10px] font-black tracking-wider text-slate-400 uppercase">
                  Starting Scene
                </label>
                <select
                  value={currentScene?.id ?? ''}
                  onChange={(e) => {
                    const picked = MYSTERY_SCENES.find((s) => s.id === e.target.value);
                    if (picked) loadScene(picked);
                  }}
                  className="w-full rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-3 py-2 text-xs font-bold text-white"
                >
                  {filteredScenes.map((s, idx) => (
                    <option key={s.id} value={s.id}>
                      #{idx + 1} [{s.category} • {s.difficulty}]
                      {!state.mirrorMode ? ` — ${s.title}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Participating Players / Teams + Random Starter */}
          <div className="flex flex-col gap-3">
            {!isTeamMode ? (
              <div className="flex-1 space-y-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    Participating Players ({participatingPlayers.length}/{state.contestants.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      patchData({
                        participatingIds:
                          participatingIds.length === 0 ? ['__NONE__'] : [],
                        soloPickIdx: 0,
                      })
                    }
                    className={`rounded-lg border px-2.5 py-1 text-xs font-black transition ${
                      participatingIds.length === 0
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200 hover:bg-rose-500/20 hover:border-rose-400/50 hover:text-rose-200'
                        : 'border-white/15 bg-[#070A1A] text-slate-300 hover:text-white'
                    }`}
                  >
                    {participatingIds.length === 0 ? '✓ All Players Selected' : 'Select All Players'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {state.contestants.map((c) => {
                    const isPlaying =
                      participatingIds.length === 0 || participatingIds.includes(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleParticipant(c.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                          isPlaying
                            ? 'border-emerald-400/60 bg-emerald-500/20 text-white'
                            : 'border-white/10 bg-[#070A1A]/60 text-slate-500 line-through'
                        }`}
                      >
                        {isPlaying && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                        {c.name}
                      </button>
                    );
                  })}
                </div>

                <div className="border-t border-white/10 pt-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                        Starting Turn
                      </div>
                      <div className="mt-0.5 text-xs text-slate-300">
                        First Picker:{' '}
                        <strong className="text-[#FFE28A]">
                          {activePicker.playerName || 'None'}
                        </strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handlePickRandomStarter}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-3 py-2 text-xs font-black text-[#0B1026] shadow hover:brightness-110 active:scale-95"
                    >
                      🎲 Random Starter
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 space-y-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    2-Team Roster ({data.team1Ids.length}v{data.team2Ids.length})
                  </span>
                  <div className="flex items-center gap-2">
                    {importSource && (
                      <button
                        type="button"
                        onClick={handleImportTeams}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#F5C542] px-2.5 py-1 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
                      >
                        <Download className="h-3.5 w-3.5" /> Import ({importSource.label})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handlePickRandomStarter}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-2.5 py-1 text-xs font-black text-[#0B1026] hover:brightness-110"
                    >
                      🎲 Random Starter
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedPlayerId}
                    onChange={(e) => setSelectedPlayerId(e.target.value)}
                    className="min-w-[150px] flex-1 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    {state.contestants.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!selectedPlayerId || data.team1Ids.length >= MAX_TEAM_SIZE}
                    onClick={() => handleAddToTeam(1)}
                    className="rounded-lg bg-[#C81D25] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#E62E38] disabled:opacity-40"
                  >
                    + {data.team1Name || 'Team One'}
                  </button>
                  <button
                    type="button"
                    disabled={!selectedPlayerId || data.team2Ids.length >= MAX_TEAM_SIZE}
                    onClick={() => handleAddToTeam(2)}
                    className="rounded-lg bg-[#1B7A4E] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#25A168] disabled:opacity-40"
                  >
                    + {data.team2Name || 'Team Two'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {([1, 2] as const).map((tNum) => {
                    const name = tNum === 1 ? data.team1Name : data.team2Name;
                    const ids = tNum === 1 ? data.team1Ids : data.team2Ids;
                    return (
                      <div
                        key={tNum}
                        className={`rounded-xl border p-2 ${
                          tNum === 1
                            ? 'border-[#C81D25]/45 bg-[#C81D25]/10'
                            : 'border-[#1B7A4E]/45 bg-[#1B7A4E]/10'
                        }`}
                      >
                        <input
                          type="text"
                          value={name}
                          onChange={(e) =>
                            patchData(
                              tNum === 1
                                ? { team1Name: e.target.value }
                                : { team2Name: e.target.value }
                            )
                          }
                          className="mb-1.5 w-full rounded border border-white/15 bg-[#070A1A] px-2 py-1 text-xs font-bold text-white"
                        />
                        <div className="flex flex-wrap gap-1">
                          {ids.map((pid) => {
                            const c = contestantById.get(pid);
                            if (!c) return null;
                            return (
                              <span
                                key={pid}
                                className="inline-flex items-center gap-1 rounded-full border border-white/20 bg-[#070A1A] px-2 py-0.5 text-[11px] font-semibold"
                              >
                                {c.name}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFromTeam(tNum, pid)}
                                  className="text-slate-400 hover:text-rose-300"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Phone Tile Picks Toggle */}
            <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B1026]/80 px-4 py-2.5">
              <span className="text-xs font-bold text-slate-200">
                📱 Allow Players to Pick Tiles on Phones
              </span>
              <button
                type="button"
                onClick={() =>
                  patchData({ phonePickEnabled: data.phonePickEnabled === false })
                }
                className={`rounded-xl border px-3 py-1 text-xs font-black transition ${
                  data.phonePickEnabled !== false
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/15 bg-[#070A1A] text-slate-400'
                }`}
              >
                {data.phonePickEnabled !== false ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartMysteryGame}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3.5 text-lg font-black text-[#0B1026] shadow-xl shadow-[#F5C542]/25 hover:brightness-105 active:scale-[0.99]"
        >
          <Play className="h-5 w-5 fill-current" /> Start Mystery Scene
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 text-white">
      {/* Inline Live Buzz-In Judging Bar */}
      {activeBuzzInfo && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#F5C542] bg-gradient-to-r from-[#F5C542]/25 via-amber-500/20 to-[#F5C542]/25 px-4 py-3 shadow-[0_0_28px_rgba(245,197,66,0.35)]">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5C542] text-[#0B1026] shadow animate-bounce">
              <BellRing className="h-5 w-5" />
            </span>
            <div>
              <div className="text-sm font-black tracking-wide text-[#FFE28A] uppercase">
                🔔 {activeBuzzInfo.playerLabel}
                {activeBuzzInfo.teamLabel ? ` (${activeBuzzInfo.teamLabel})` : ''} BUZZED IN!
              </div>
              <div className="text-xs text-amber-100/90">
                Judge their guess below — wrong guesses auto-lock them out &amp; re-arm remaining phones!
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={
                !activeBuzzInfo.entityKey ||
                Boolean(data.winnerTeamId) ||
                (isMatch3 && Boolean(data.matchWinnerKey))
              }
              onClick={() =>
                activeBuzzInfo.entityKey && handleCorrectGuess(activeBuzzInfo.entityKey)
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-3.5 py-2 text-xs font-extrabold text-white shadow hover:bg-[#25A168] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CheckCircle2 className="h-4 w-4" />
              ✓ Correct!
            </button>
            <button
              type="button"
              disabled={!activeBuzzInfo.entityKey || Boolean(data.winnerTeamId)}
              onClick={() =>
                activeBuzzInfo.entityKey &&
                handleBuzzWrongAndRearm(activeBuzzInfo.entityKey)
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#C81D25] px-3.5 py-2 text-xs font-extrabold text-white shadow hover:bg-[#E62E38] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <XCircle className="h-4 w-4" />
              ✗ Wrong — Lock Out &amp; Re-Arm Others
            </button>
            <button
              type="button"
              onClick={clearRoomBuzzer}
              className="inline-flex items-center gap-1 rounded-xl border border-white/25 bg-[#0B1026]/70 px-3 py-2 text-xs font-bold text-slate-200 hover:bg-white/15"
            >
              Dismiss / Re-Arm
            </button>
          </div>
        </div>
      )}

      {/* Top Bar: Back to Setup & Scene Navigation (compact & uncluttered) */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReturnToMysterySetup}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:border-[#F5C542]/50 hover:text-white"
          >
            ← Setup
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-3 py-1 text-xs font-bold text-[#FFE28A]">
            <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
            {currentScene.category} ({currentIndex + 1}/{filteredScenes.length})
          </span>
        </div>

        {/* Scene Switcher */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/15"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <button
            type="button"
            onClick={handleRandomScene}
            className="inline-flex items-center gap-1 rounded-lg border border-[#F5C542]/40 bg-[#F5C542]/15 px-2.5 py-1.5 text-xs font-semibold text-[#FFE28A] hover:bg-[#F5C542]/25"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/15"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main 2-Column Host Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Interactive 4x4 Tile Thumbnail + Big Reveal Controls */}
        <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                  Secret Scene Answer
                </span>
                <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
                {!(state.mirrorMode && !data.fullRevealed) && (hostReveal || data.fullRevealed) && (
                  <span className="font-normal text-slate-400/80 text-[11px]">
                    (click a word to reveal on TV)
                  </span>
                )}
              </div>
              {state.mirrorMode && !data.fullRevealed ? (
                <div className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
                  <EyeOff className="h-4 w-4" />
                  Hidden (Mirror Mode Active)
                </div>
              ) : !hostReveal && !data.fullRevealed ? (
                <div className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
                  <EyeOff className="h-3.5 w-3.5 text-emerald-400" />
                  Answer hidden — Host Play is ON (switch to Host Reveal to peek)
                </div>
              ) : (
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  {currentScene.title
                    .trim()
                    .split(/\s+/)
                    .map((word, wIdx) => {
                      const isWordRevealed =
                        data.fullRevealed ||
                        (data.revealedWordIndices ?? []).includes(wIdx);
                      return (
                        <button
                          key={wIdx}
                          type="button"
                          onClick={() => handleToggleRevealWord(wIdx)}
                          title={
                            isWordRevealed
                              ? 'Click to hide word on TV'
                              : 'Click to reveal word on TV'
                          }
                          className={`font-display rounded-lg border px-2.5 py-1 text-base font-bold transition active:scale-95 ${
                            isWordRevealed
                              ? 'border-emerald-400 bg-emerald-500/25 text-emerald-100 shadow-sm'
                              : 'border-[#F5C542]/40 bg-[#0B1026] text-[#FFE28A] hover:border-[#F5C542] hover:bg-[#F5C542]/20'
                          }`}
                        >
                          {isWordRevealed ? `✓ ${word}` : word}
                        </button>
                      );
                    })}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono-score text-xs font-bold text-slate-200">
                {data.fullRevealed ? 16 : revealedSet.size}/16 Tiles
              </span>
              <span className="rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-1 font-mono-score text-xs font-extrabold text-[#FFE28A]">
                {isMatch3 ? `Speed +${currentPoints}` : '+2 Night Pts'}
              </span>
            </div>
          </div>

          {/* Phone Tile Picker & Turn Rotation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F5C542]/30 bg-[#0B1026]/80 px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handlePickRandomStarter}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 px-2.5 py-1.5 text-xs font-extrabold text-[#0B1026] shadow transition hover:brightness-110 active:scale-95"
              >
                🎲 {isTeamMode ? 'Pick Random Team' : 'Pick Random Starter'}
              </button>

              {data.phonePickEnabled !== false && activePicker.playerId && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-1 text-xs font-bold text-[#FFE28A]">
                  🎯 Up to Pick: <strong className="text-white">{activePicker.playerName}</strong>
                  {activePicker.teamLabel && (
                    <span className="text-[10px] text-amber-200/80">
                      ({activePicker.teamLabel})
                    </span>
                  )}
                </span>
              )}

              {data.lastPickedBy && (
                <span className="text-[11px] font-semibold text-slate-400">
                  {data.lastPickedBy}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleAdvancePickerTurn}
                disabled={data.phonePickEnabled === false}
                title="Rotate to the next player's turn"
                className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-bold text-slate-200 transition hover:bg-white/15 disabled:opacity-40"
              >
                Next Turn →
              </button>
              <button
                type="button"
                onClick={() =>
                  patchData({ phonePickEnabled: data.phonePickEnabled === false })
                }
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-extrabold transition ${
                  data.phonePickEnabled !== false
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                    : 'border-white/15 bg-white/5 text-slate-400'
                }`}
              >
                📱 Phone Picks: {data.phonePickEnabled !== false ? 'ON' : 'OFF'}
              </button>
            </div>
          </div>

          {/* Interactive 16:9 Thumbnail Grid */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#F5C542]/35 bg-[#090E22]">
            <img
              src={currentScene.imageUrl}
              alt={
                state.mirrorMode && !data.fullRevealed
                  ? 'Hidden scene'
                  : currentScene.title
              }
              className="h-full w-full object-cover select-none opacity-95"
              draggable={false}
            />

            <div className="absolute inset-0 grid grid-cols-4 grid-rows-4">
              {ALL_TILES.map((tileNum) => {
                const isRevealed = data.fullRevealed || revealedSet.has(tileNum);
                const maskTile = state.mirrorMode && !isRevealed;

                return (
                  <button
                    key={tileNum}
                    type="button"
                    disabled={data.fullRevealed}
                    onClick={() => handleToggleTile(tileNum)}
                    title={
                      isRevealed
                        ? `Tile #${tileNum} revealed (click to re-hide)`
                        : `Click to reveal Tile #${tileNum}`
                    }
                    className={`group relative flex items-center justify-center border border-[#F5C542]/35 font-mono-score text-base font-extrabold transition-all ${
                      isRevealed
                        ? 'bg-transparent text-white/0 hover:bg-black/35 hover:text-white/90'
                        : maskTile
                        ? 'bg-[#101836] text-[#FFE28A] hover:bg-[#1B2A5A]'
                        : 'bg-[#0B1026]/65 text-[#FFE28A] hover:bg-[#0B1026]/35'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                        isRevealed
                          ? 'border-white/30 bg-black/50 text-xs opacity-0 group-hover:opacity-100'
                          : 'border-[#F5C542]/70 bg-[#0B1026]/85 shadow'
                      }`}
                    >
                      {tileNum}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hint Preview */}
          <div className="rounded-xl border border-white/10 bg-[#0B1026]/70 px-3 py-2 text-xs text-slate-300">
            <span className="font-bold text-[#FFE28A]">Hint: </span>
            {state.mirrorMode && !data.showHint && !data.fullRevealed
              ? 'Hidden while Mirror Mode is on (click Show Hint to display)'
              : currentScene.hint}
          </div>

          {/* Primary Action Buttons */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={data.fullRevealed || remainingTiles.length === 0}
              onClick={handleRevealRandomTile}
              className="col-span-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-4 py-3 text-sm font-black tracking-wide text-[#0B1026] shadow-[0_6px_24px_rgba(245,197,66,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:col-span-2"
            >
              <Sparkles className="h-4 w-4" />
              REVEAL NEXT TILE (RANDOM) — {remainingTiles.length} LEFT
            </button>

            <button
              type="button"
              onClick={handleToggleHint}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                data.showHint
                  ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Lightbulb className="h-4 w-4" />
              {data.showHint ? 'Hide Hint on TV' : 'Show Hint on TV'}
            </button>

            <button
              type="button"
              disabled={data.fullRevealed}
              onClick={handleRevealFullScene}
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-[#1B7A4E]/35 px-3 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-[#1B7A4E]/55 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Eye className="h-4 w-4" />
              REVEAL FULL SCENE
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetRound}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Current Scene Tiles &amp; Lockouts
          </button>
        </div>

        {/* Right: Scoring, Match Tracker & 1-Guess Lockout Controls */}
        <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 lg:col-span-5">
          {/* Match Status Header */}
          {isMatch3 ? (
            <div className="rounded-xl border border-[#F5C542]/35 bg-[#0B1026]/80 p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide text-[#FFE28A] uppercase">
                    <Trophy className="h-4 w-4 text-[#F5C542]" />
                    3-Scene Match — Scene {currentSceneNumber} of 3
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-300">
                    {state.funOnly
                      ? 'Fun Only Mode ON — Night Total points skipped'
                      : 'Best-of-3 Champion auto-earns +5 Game Night Total pts!'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleNewMatch}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-1.5 text-[11px] font-bold text-[#FFE28A] hover:bg-[#F5C542]/25"
                >
                  <RotateCcw className="h-3 w-3" />
                  New 3-Scene Match
                </button>
              </div>

              {data.matchWinnerKey ? (
                <div className="mt-2.5 rounded-lg border border-[#F5C542] bg-[#1B7A4E]/35 px-3 py-2 text-xs font-bold text-[#FFE28A]">
                  🏆 Champion: {getEntityName(data.matchWinnerKey)} —{' '}
                  {data.lastNightAwardLabel ?? '+5 pts added to Game Night Total!'}
                </div>
              ) : (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono-score text-[11px] text-slate-400">
                    Solved so far: {data.scenesCompleted}/3
                  </span>
                  <button
                    type="button"
                    disabled={data.scenesCompleted === 0 || data.nightPointsAwarded}
                    onClick={handleFinishMatchEarly}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1B7A4E] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#25A168] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <Award className="h-3.5 w-3.5" />
                    Finish Match &amp; Award +5
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-400/35 bg-[#1B7A4E]/15 p-3 text-xs text-emerald-100">
              <div className="font-extrabold text-[#FFE28A]">
                Quick Single Scene (+2 Night Pts)
              </div>
              <div className="mt-0.5 text-[11px] text-slate-300">
                {state.funOnly
                  ? 'Fun Only Mode ON — Night Total awards are skipped.'
                  : 'Solving a scene immediately awards +2 pts to the winner (or winning team).'}
              </div>
              {data.lastNightAwardLabel && (
                <div className="mt-1.5 font-bold text-emerald-300">
                  ✓ {data.lastNightAwardLabel}
                </div>
              )}
            </div>
          )}

          {/* Lockout Section Header */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold tracking-wide text-[#FFE28A] uppercase">
                <Lock className="h-4 w-4 text-[#F5C542]" />
                {isTeamMode ? '1 Guess Per Team' : '1 Guess Per Player'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {isMatch3
                  ? `Speed tiebreaker this scene: +${currentPoints} pts`
                  : 'Awards +2 Night Pts & reveals full scene.'}
              </p>
            </div>

            <button
              type="button"
              disabled={(data.lockedOutTeamIds?.length ?? 0) === 0}
              onClick={handleResetLockouts}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Unlock className="h-3.5 w-3.5" />
              Reset Lockouts
            </button>
          </div>

          {/* 2-Team Mode vs Individual Mode Guess Buttons */}
          {isTeamMode ? (
            <div className="flex flex-col gap-2.5">
              {(
                [
                  {
                    key: 'team1',
                    name: data.team1Name || 'Team One',
                    ids: data.team1Ids,
                    emoji: '🔴',
                  },
                  {
                    key: 'team2',
                    name: data.team2Name || 'Team Two',
                    ids: data.team2Ids,
                    emoji: '🟢',
                  },
                ] as const
              ).map((team) => {
                const isOut = lockedSet.has(team.key);
                const isWinner = data.winnerTeamId === team.key;
                const wins = data.sceneWins?.[team.key] ?? 0;
                const speed = data.speedPoints?.[team.key] ?? 0;
                const memberNames = team.ids
                  .map((id) => contestantById.get(id)?.name)
                  .filter(Boolean)
                  .join(', ');

                return (
                  <div
                    key={team.key}
                    className={`rounded-xl border p-3 transition ${
                      isWinner
                        ? 'border-[#F5C542] bg-[#F5C542]/15'
                        : isOut
                        ? 'border-[#C81D25]/50 bg-[#C81D25]/15'
                        : 'border-white/15 bg-[#0B1026]/60'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span>{team.emoji}</span>
                          <span
                            className={`truncate text-sm font-bold ${
                              isOut ? 'text-rose-200/75 line-through' : 'text-white'
                            }`}
                          >
                            {team.name}
                          </span>
                          {isMatch3 && (
                            <span className="font-mono-score text-xs text-[#F5C542]">
                              {renderWinPips(wins)}
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-slate-400">
                          {memberNames || 'No players assigned (open Teams above)'}
                          {isMatch3 && speed > 0 ? ` • Speed: ${speed}` : ''}
                        </div>
                      </div>

                      {isWinner ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F5C542] px-2 py-0.5 text-[10px] font-black text-[#0B1026]">
                          <Trophy className="h-3 w-3" />
                          WON
                        </span>
                      ) : isOut ? (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#C81D25] px-2 py-0.5 text-[10px] font-black text-white">
                          <XCircle className="h-3 w-3" />
                          LOCKED OUT
                        </span>
                      ) : (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-black text-[#071A10]">
                          <CheckCircle2 className="h-3 w-3" />
                          READY
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={
                          isOut ||
                          Boolean(data.winnerTeamId) ||
                          (isMatch3 && Boolean(data.matchWinnerKey))
                        }
                        onClick={() => handleCorrectGuess(team.key)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1B7A4E] px-2.5 py-2 text-xs font-bold text-white transition hover:bg-[#25A168] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        ✓ {team.name} Correct
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(data.winnerTeamId)}
                        onClick={() => handleWrongGuess(team.key)}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          isOut
                            ? 'border border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'
                            : 'bg-[#C81D25] text-white hover:bg-[#E62E38]'
                        }`}
                      >
                        {isOut ? (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            Unlock Team
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3.5 w-3.5" />
                            ✗ Wrong (Lock Out)
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {participatingPlayers.map((team) => {
                const isOut = lockedSet.has(team.id);
                const isWinner = data.winnerTeamId === team.id;
                const wins = data.sceneWins?.[team.id] ?? 0;
                const speed = data.speedPoints?.[team.id] ?? 0;

                return (
                  <div
                    key={team.id}
                    className={`rounded-xl border p-3 transition ${
                      isWinner
                        ? 'border-[#F5C542] bg-[#F5C542]/15'
                        : isOut
                        ? 'border-[#C81D25]/50 bg-[#C81D25]/15'
                        : 'border-white/15 bg-[#0B1026]/60'
                    }`}
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-sm font-bold ${
                                isOut ? 'text-rose-200/75 line-through' : 'text-white'
                              }`}
                            >
                              {team.name}
                            </span>
                            {isMatch3 && wins > 0 && (
                              <span className="font-mono-score text-xs text-[#F5C542]">
                                {renderWinPips(wins)}
                              </span>
                            )}
                          </div>
                          <div className="font-mono-score text-[11px] text-slate-400">
                            Night Total: {(team.nightTotal ?? team.score).toLocaleString()}
                            {isMatch3 && speed > 0 ? ` • Speed: ${speed}` : ''}
                          </div>
                        </div>
                      </div>

                      {isWinner ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C542] px-2 py-0.5 text-[10px] font-black text-[#0B1026]">
                          <Trophy className="h-3 w-3" />
                          WINNER
                        </span>
                      ) : isOut ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25] px-2 py-0.5 text-[10px] font-black text-white">
                          <XCircle className="h-3 w-3" />
                          LOCKED OUT
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-black text-[#071A10]">
                          <CheckCircle2 className="h-3 w-3" />
                          READY
                        </span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        disabled={
                          isOut ||
                          Boolean(data.winnerTeamId) ||
                          (isMatch3 && Boolean(data.matchWinnerKey))
                        }
                        onClick={() => handleCorrectGuess(team.id)}
                        className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1B7A4E] px-2.5 py-2 text-xs font-bold text-white transition hover:bg-[#25A168] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isMatch3 ? '✓ Correct (+1 Win)' : '✓ Correct (+2 Night)'}
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(data.winnerTeamId)}
                        onClick={() => handleWrongGuess(team.id)}
                        className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                          isOut
                            ? 'border border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'
                            : 'bg-[#C81D25] text-white hover:bg-[#E62E38]'
                        }`}
                      >
                        {isOut ? (
                          <>
                            <Unlock className="h-3.5 w-3.5" />
                            Unlock Player
                          </>
                        ) : (
                          <>
                            <XCircle className="h-3.5 w-3.5" />
                            ✗ Wrong (Lock Out)
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Quick Scene Jump List */}
          <div className="mt-1 border-t border-white/10 pt-3">
            <div className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Jump to Scene ({filteredScenes.length})
            </div>
            <div className="grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
              {filteredScenes.map((scene, idx) => {
                const active = scene.id === currentScene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => loadScene(scene)}
                    className={`truncate rounded-lg border px-2 py-1.5 text-left text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {idx + 1}.{' '}
                    {state.mirrorMode && !active ? `Scene #${idx + 1}` : scene.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
