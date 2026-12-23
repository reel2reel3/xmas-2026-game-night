import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crown,
  Download,
  Eye,
  Film,
  Flame,
  Music,
  Play,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Square,
  Star,
  Trophy,
  UserPlus,
  Users,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { JEOPARDY_BOARDS, type JeopardyBoard } from '../data/jeopardy';
import { SetupRulesButton } from '../components/SetupRulesButton';
import { HostPlayToggle } from '../components/HostPlayToggle';
import {
  clueKey,
  createDefaultJeopardyData,
  formatDollar,
  getJeopardyData,
  MAX_SINGLE_PLAYERS,
  type GameViewProps,
  type JeopardyGameData,
  type JeopardyPlayMode,
} from './JeopardyTV';

const MAX_TEAM_SIZE = 6;

export const JeopardyHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardNightPoints,
}) => {
  const jeopardy = useMemo(() => getJeopardyData(state.gameData), [state.gameData]);

  const isSingles = jeopardy.playMode === 'singles';

  const [showTeamSetup, setShowTeamSetup] = useState<boolean>(
    isSingles
      ? jeopardy.singlePlayerIds.length === 0
      : jeopardy.team1Ids.length === 0 && jeopardy.team2Ids.length === 0
  );
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(state.contestants[0]?.id ?? '');
  const [hostReveal, setHostReveal] = useState(false);
  const [audioStartingSoon, setAudioStartingSoon] = useState<boolean>(false);
  const autoStartedAudioKeyRef = useRef<string | null>(null);
  const jeopardyRef = useRef<JeopardyGameData>(jeopardy);
  jeopardyRef.current = jeopardy;

  const handleResumeAudioOnTV = () => {
    if (!jeopardy.activeClue) return;
    autoStartedAudioKeyRef.current = `${jeopardy.boardId}:${jeopardy.activeClue.catIndex}-${jeopardy.activeClue.clueIndex}`;
    setAudioStartingSoon(false);
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        audioPlaying: true,
        audioMode: 'resume',
        audioPlayId: Date.now(),
      },
    });
  };

  const handleStopAudioOnTV = () => {
    if (!jeopardy.activeClue) return;
    autoStartedAudioKeyRef.current = `${jeopardy.boardId}:${jeopardy.activeClue.catIndex}-${jeopardy.activeClue.clueIndex}`;
    setAudioStartingSoon(false);
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        audioPlaying: false,
        audioMode: 'pause',
      },
    });
  };

  const handleResumeVideoOnTV = () => {
    if (!jeopardy.activeClue) return;
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        videoPlaying: true,
        videoPlayId: Date.now(),
      },
    });
  };

  const handleStopVideoOnTV = () => {
    if (!jeopardy.activeClue) return;
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        videoPlaying: false,
      },
    });
  };

  const formatClipTime = (sec?: number) => {
    if (typeof sec !== 'number' || Number.isNaN(sec)) return '0:00';
    const whole = Math.max(0, Math.floor(sec));
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  useEffect(() => {
    if (!state.contestants.some((c) => c.id === selectedPlayerId)) {
      setSelectedPlayerId(state.contestants[0]?.id ?? '');
    }
  }, [state.contestants, selectedPlayerId]);

  const board: JeopardyBoard = useMemo(
    () => JEOPARDY_BOARDS.find((b) => b.id === jeopardy.boardId) ?? JEOPARDY_BOARDS[0],
    [jeopardy.boardId]
  );

  const visualBoards = useMemo(
    () => JEOPARDY_BOARDS.filter((b) => !b.id.includes('audio') && !b.id.includes('video')),
    []
  );
  const audioBoards = useMemo(
    () => JEOPARDY_BOARDS.filter((b) => b.id.includes('audio')),
    []
  );
  const videoBoards = useMemo(
    () => JEOPARDY_BOARDS.filter((b) => b.id.includes('video')),
    []
  );
  const isAudioBoardSelected = jeopardy.boardId.includes('audio');
  const isVideoBoardSelected = jeopardy.boardId.includes('video');
  const displayedSetupBoards = isVideoBoardSelected
    ? videoBoards
    : isAudioBoardSelected
    ? audioBoards
    : visualBoards;

  const visibleCols = board.categories.length;
  const visibleRows = board.categories[0]?.clues.length ?? 5;
  const visibleCategories = useMemo(
    () => board.categories.slice(0, visibleCols),
    [board.categories, visibleCols]
  );
  const visibleRowIndices = useMemo(
    () => Array.from({ length: visibleRows }, (_, i) => i),
    [visibleRows]
  );

  const patchJeopardy = (patch: Partial<JeopardyGameData>) => {
    updateGameData({ jeopardy: { ...jeopardy, ...patch } });
  };

  const clearRoomBuzzer = () => {
    updateState({ activeBuzzer: null, buzzerQueue: [], buzzerLocked: false });
  };

  const getPlayerLabel = (id: string | null, fallback: string) => {
    if (!id) return fallback;
    const c = contestantById.get(id);
    return c ? c.name : fallback;
  };

  const activeT1Id =
    jeopardy.team1Ids.length > 0
      ? jeopardy.team1Ids[jeopardy.team1TurnIdx % jeopardy.team1Ids.length]
      : null;
  const activeT2Id =
    jeopardy.team2Ids.length > 0
      ? jeopardy.team2Ids[jeopardy.team2TurnIdx % jeopardy.team2Ids.length]
      : null;

  const singlePlayers = useMemo(
    () =>
      jeopardy.singlePlayerIds
        .map((id) => contestantById.get(id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [jeopardy.singlePlayerIds, contestantById]
  );

  const activeControlPlayerId =
    jeopardy.boardControlPlayerId && jeopardy.singlePlayerIds.includes(jeopardy.boardControlPlayerId)
      ? jeopardy.boardControlPlayerId
      : jeopardy.singlePlayerIds[0] ?? null;

  const activeCategory =
    jeopardy.activeClue !== null ? board.categories[jeopardy.activeClue.catIndex] : null;
  const activeClueObj =
    jeopardy.activeClue !== null && activeCategory
      ? activeCategory.clues[jeopardy.activeClue.clueIndex]
      : null;

  const activePointValue =
    activeClueObj?.isDailyDouble &&
    jeopardy.activeClue !== null &&
    jeopardy.activeClue.dailyDoubleWager !== null
      ? jeopardy.activeClue.dailyDoubleWager
      : activeClueObj?.value ?? 0;

  // === AUTO-START AUDIO JEOPARDY SONG 3 SECONDS AFTER CLUE OPENS ===
  useEffect(() => {
    const ac = jeopardy.activeClue;
    if (!ac || !activeClueObj?.isAudioClue || !activeClueObj.audioQuery) {
      if (!ac) autoStartedAudioKeyRef.current = null;
      setAudioStartingSoon(false);
      return;
    }

    const clueInstanceKey = `${jeopardy.boardId}:${ac.catIndex}-${ac.clueIndex}`;
    const someoneBuzzed = Boolean(state.activeBuzzer || ac.buzzedTeam || ac.buzzedPlayerId);

    if (
      !ac.dailyDoubleRevealed ||
      ac.revealed ||
      ac.audioPlaying ||
      someoneBuzzed ||
      autoStartedAudioKeyRef.current === clueInstanceKey
    ) {
      setAudioStartingSoon(false);
      return;
    }

    setAudioStartingSoon(true);
    const timer = window.setTimeout(() => {
      const latest = jeopardyRef.current;
      const latestClue = latest.activeClue;
      if (!latestClue) return;
      const latestKey = `${latest.boardId}:${latestClue.catIndex}-${latestClue.clueIndex}`;
      if (latestKey !== clueInstanceKey || latestClue.revealed) return;
      autoStartedAudioKeyRef.current = clueInstanceKey;
      setAudioStartingSoon(false);
      updateGameData({
        jeopardy: {
          ...latest,
          activeClue: {
            ...latestClue,
            audioPlaying: true,
            audioMode: 'play',
            audioPlayId: Date.now(),
          },
        },
      });
    }, 3000);

    return () => {
      window.clearTimeout(timer);
      setAudioStartingSoon(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    jeopardy.boardId,
    jeopardy.activeClue?.catIndex,
    jeopardy.activeClue?.clueIndex,
    jeopardy.activeClue?.dailyDoubleRevealed,
    jeopardy.activeClue?.revealed,
    jeopardy.activeClue?.audioPlaying,
    jeopardy.activeClue?.buzzedTeam,
    jeopardy.activeClue?.buzzedPlayerId,
    state.activeBuzzer,
    activeClueObj?.isAudioClue,
    activeClueObj?.audioQuery,
  ]);

  // === BUZZER GATING SYNC (Single Players vs Strict Podium vs Open Team + Rebound) ===
  const isClueListeningForBuzz =
    jeopardy.activeClue !== null &&
    !jeopardy.activeClue.revealed &&
    (isSingles ? jeopardy.activeClue.buzzedPlayerId === null : jeopardy.activeClue.buzzedTeam === null) &&
    !activeClueObj?.isDailyDouble &&
    !jeopardy.finalJeopardy.active;

  const { desiredAllowedIds, desiredRestrictionLabel } = useMemo(() => {
    if (jeopardy.finalJeopardy.active) {
      return {
        desiredAllowedIds: [] as string[],
        desiredRestrictionLabel: 'Final Jeopardy — Lock in wagers & grade!',
      };
    }

    if (!jeopardy.activeClue) {
      const ctrlLabel = isSingles
        ? getPlayerLabel(activeControlPlayerId, 'Player')
        : jeopardy.boardControl === 1
        ? jeopardy.team1Name
        : jeopardy.team2Name;
      return {
        desiredAllowedIds: [] as string[],
        desiredRestrictionLabel: `${ctrlLabel} has Board Control — pick a clue!`,
      };
    }

    if (!isClueListeningForBuzz) {
      return { desiredAllowedIds: [] as string[], desiredRestrictionLabel: '' };
    }

    if (jeopardy.buzzerMode === 'strict-podium' && !jeopardy.activeClue.buzzersArmed) {
      return {
        desiredAllowedIds: ['__WAIT_ARM__'],
        desiredRestrictionLabel: 'Listen to the clue — Waiting for Host to Arm Buzzers...',
      };
    }

    if (isSingles) {
      const locked = jeopardy.activeClue.lockedOutPlayerIds;
      const eligibleIds = jeopardy.singlePlayerIds.filter((id) => !locked.includes(id));
      if (eligibleIds.length === 0) {
        return { desiredAllowedIds: [] as string[], desiredRestrictionLabel: '' };
      }
      const names = eligibleIds.map((id) => contestantById.get(id)?.name ?? id);
      const label =
        locked.length > 0
          ? `REBOUND: ${names.join(', ')}`
          : names.length === 1
          ? names[0]
          : `${names.length} Players Ready`;
      return { desiredAllowedIds: eligibleIds, desiredRestrictionLabel: label };
    }

    const locked = jeopardy.activeClue.lockedOutTeams;
    const t1Eligible = !locked.includes(1);
    const t2Eligible = !locked.includes(2);
    if (!t1Eligible && !t2Eligible) {
      return { desiredAllowedIds: [] as string[], desiredRestrictionLabel: '' };
    }

    if (jeopardy.buzzerMode === 'strict-podium') {
      const ids: string[] = [];
      if (t1Eligible && activeT1Id) ids.push(activeT1Id);
      if (t2Eligible && activeT2Id) ids.push(activeT2Id);

      const p1Name = contestantById.get(activeT1Id ?? '')?.name ?? jeopardy.team1Name;
      const p2Name = contestantById.get(activeT2Id ?? '')?.name ?? jeopardy.team2Name;
      const label =
        t1Eligible && t2Eligible
          ? `${p1Name} vs. ${p2Name}`
          : t1Eligible
          ? `REBOUND: ${p1Name} (${jeopardy.team1Name})`
          : `REBOUND: ${p2Name} (${jeopardy.team2Name})`;
      return { desiredAllowedIds: ids, desiredRestrictionLabel: ids.length > 0 ? label : '' };
    }

    // open-team mode
    const ids: string[] = [
      ...(t1Eligible ? jeopardy.team1Ids : []),
      ...(t2Eligible ? jeopardy.team2Ids : []),
    ];
    const label =
      t1Eligible && t2Eligible
        ? `${jeopardy.team1Name} vs. ${jeopardy.team2Name}`
        : t1Eligible
        ? `REBOUND: ${jeopardy.team1Name}`
        : `REBOUND: ${jeopardy.team2Name}`;
    return { desiredAllowedIds: ids, desiredRestrictionLabel: ids.length > 0 ? label : '' };
  }, [
    isClueListeningForBuzz,
    isSingles,
    jeopardy.activeClue,
    jeopardy.buzzerMode,
    jeopardy.singlePlayerIds,
    jeopardy.team1Ids,
    jeopardy.team2Ids,
    jeopardy.team1Name,
    jeopardy.team2Name,
    activeT1Id,
    activeT2Id,
    contestantById,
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

  // Clear buzzer restrictions on unmount
  useEffect(() => {
    return () => {
      updateState({ allowedBuzzerIds: [], buzzerRestrictionLabel: '' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // === AUTO-DETECT LIVE PHONE BUZZER ===
  const lastHandledBuzzerTs = useRef<number>(0);

  useEffect(() => {
    if (!isClueListeningForBuzz || !jeopardy.activeClue) return;
    if (jeopardy.buzzerMode === 'strict-podium' && !jeopardy.activeClue.buzzersArmed) return;

    const active = state.activeBuzzer;
    if (!active || active.timestamp === lastHandledBuzzerTs.current) return;

    // Always pause TV audio/video immediately when ANY buzz-in arrives
    const pauseMediaPatch = {
      audioPlaying: false,
      audioMode: (jeopardy.activeClue.audioPlaying
        ? 'pause'
        : jeopardy.activeClue.audioMode) as 'play' | 'resume' | 'pause' | 'stop' | undefined,
      videoPlaying: false,
    };

    if (isSingles) {
      const locked = jeopardy.activeClue.lockedOutPlayerIds;
      const isEligibleSingle =
        jeopardy.singlePlayerIds.length === 0 ||
        jeopardy.singlePlayerIds.includes(active.contestantId);
      if (isEligibleSingle && !locked.includes(active.contestantId)) {
        lastHandledBuzzerTs.current = active.timestamp;
        patchJeopardy({
          activeClue: {
            ...jeopardy.activeClue,
            buzzedTeam: null,
            buzzedPlayerId: active.contestantId,
            ...pauseMediaPatch,
          },
        });
      } else if (jeopardy.activeClue.audioPlaying || jeopardy.activeClue.videoPlaying) {
        patchJeopardy({
          activeClue: {
            ...jeopardy.activeClue,
            ...pauseMediaPatch,
          },
        });
      }
      return;
    }

    const locked = jeopardy.activeClue.lockedOutTeams;
    let buzzedTeam: 1 | 2 | null = null;
    if (!locked.includes(1) && jeopardy.team1Ids.includes(active.contestantId)) {
      buzzedTeam = 1;
    } else if (!locked.includes(2) && jeopardy.team2Ids.includes(active.contestantId)) {
      buzzedTeam = 2;
    }

    if (buzzedTeam) {
      lastHandledBuzzerTs.current = active.timestamp;
      patchJeopardy({
        activeClue: {
          ...jeopardy.activeClue,
          buzzedTeam,
          buzzedPlayerId: active.contestantId,
          ...pauseMediaPatch,
        },
      });
    } else if (jeopardy.activeClue.audioPlaying || jeopardy.activeClue.videoPlaying) {
      patchJeopardy({
        activeClue: {
          ...jeopardy.activeClue,
          ...pauseMediaPatch,
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.activeBuzzer,
    isClueListeningForBuzz,
    isSingles,
    jeopardy.activeClue,
    jeopardy.buzzerMode,
    jeopardy.singlePlayerIds,
    jeopardy.team1Ids,
    jeopardy.team2Ids,
  ]);

  // === PLAY MODE & ROSTER HANDLERS ===
  const handleSetPlayMode = (mode: JeopardyPlayMode) => {
    clearRoomBuzzer();
    const patch: Partial<JeopardyGameData> = {
      playMode: mode,
      activeClue: null,
    };
    if (mode === 'singles' && jeopardy.singlePlayerIds.length === 0) {
      const seedIds = state.contestants.slice(0, MAX_SINGLE_PLAYERS).map((c) => c.id);
      patch.singlePlayerIds = seedIds;
      patch.boardControlPlayerId = seedIds[0] ?? null;
    }
    patchJeopardy(patch);
  };

  const handleAddSinglePlayer = (pid: string = selectedPlayerId) => {
    if (!pid) return;
    if (jeopardy.singlePlayerIds.includes(pid) || jeopardy.singlePlayerIds.length >= MAX_SINGLE_PLAYERS) {
      return;
    }
    const nextIds = [...jeopardy.singlePlayerIds, pid];
    patchJeopardy({
      singlePlayerIds: nextIds,
      boardControlPlayerId: jeopardy.boardControlPlayerId ?? pid,
    });
  };

  const handleRemoveSinglePlayer = (pid: string) => {
    const nextIds = jeopardy.singlePlayerIds.filter((id) => id !== pid);
    const nextControl =
      jeopardy.boardControlPlayerId === pid ? nextIds[0] ?? null : jeopardy.boardControlPlayerId;
    patchJeopardy({
      singlePlayerIds: nextIds,
      boardControlPlayerId: nextControl,
    });
  };

  // === TEAM SETUP HANDLERS ===
  const handleAddToTeam = (team: 1 | 2) => {
    if (!selectedPlayerId) return;
    const targetList = team === 1 ? jeopardy.team1Ids : jeopardy.team2Ids;
    if (!targetList.includes(selectedPlayerId) && targetList.length >= MAX_TEAM_SIZE) return;

    const nextT1 = jeopardy.team1Ids.filter((id) => id !== selectedPlayerId);
    const nextT2 = jeopardy.team2Ids.filter((id) => id !== selectedPlayerId);
    if (team === 1) nextT1.push(selectedPlayerId);
    else nextT2.push(selectedPlayerId);

    patchJeopardy({ team1Ids: nextT1, team2Ids: nextT2 });
  };

  const handleRemoveFromTeam = (team: 1 | 2, pid: string) => {
    patchJeopardy({
      team1Ids: team === 1 ? jeopardy.team1Ids.filter((id) => id !== pid) : jeopardy.team1Ids,
      team2Ids: team === 2 ? jeopardy.team2Ids.filter((id) => id !== pid) : jeopardy.team2Ids,
    });
  };

  const feudData = state.gameData?.feud;
  const feudT1Ids: string[] = Array.isArray(feudData?.team1PlayerIds)
    ? feudData.team1PlayerIds
    : Array.isArray(feudData?.team1Ids)
    ? feudData.team1Ids
    : [];
  const feudT2Ids: string[] = Array.isArray(feudData?.team2PlayerIds)
    ? feudData.team2PlayerIds
    : Array.isArray(feudData?.team2Ids)
    ? feudData.team2Ids
    : [];
  const canImportFromFeud = feudT1Ids.length > 0 || feudT2Ids.length > 0;

  const handleImportFromFeud = () => {
    if (!canImportFromFeud) return;
    patchJeopardy({
      team1Name: feudData?.team1Name || jeopardy.team1Name,
      team2Name: feudData?.team2Name || jeopardy.team2Name,
      team1Ids: feudT1Ids.slice(0, MAX_TEAM_SIZE),
      team2Ids: feudT2Ids.slice(0, MAX_TEAM_SIZE),
    });
    playSfx('ding');
  };

  // === BOARD & CLUE HANDLERS ===
  const handleSelectBoard = (boardId: string) => {
    clearRoomBuzzer();
    patchJeopardy({
      boardId,
      answeredKeys: [],
      activeClue: null,
      finalJeopardy: createDefaultJeopardyData().finalJeopardy,
      matchFinished: false,
      winnerBanner: null,
      nightPointsAwarded: false,
    });
  };

  const handleResetMatch = () => {
    clearRoomBuzzer();
    const fresh = createDefaultJeopardyData();
    patchJeopardy({
      ...fresh,
      playMode: jeopardy.playMode,
      boardId: jeopardy.boardId,
      team1Name: jeopardy.team1Name,
      team2Name: jeopardy.team2Name,
      team1Ids: jeopardy.team1Ids,
      team2Ids: jeopardy.team2Ids,
      singlePlayerIds: jeopardy.singlePlayerIds,
      singleScores: {},
      boardControlPlayerId: jeopardy.singlePlayerIds[0] ?? null,
      buzzerMode: jeopardy.buzzerMode,
      nightPointsWorth: jeopardy.nightPointsWorth,
    });
  };

  const handleSelectSquare = (catIndex: number, clueIndex: number) => {
    const clue = board.categories[catIndex]?.clues[clueIndex];
    if (!clue) return;
    const key = clueKey(catIndex, clueIndex);
    const nextAnswered = jeopardy.answeredKeys.includes(key)
      ? jeopardy.answeredKeys
      : [...jeopardy.answeredKeys, key];

    clearRoomBuzzer();
    patchJeopardy({
      answeredKeys: nextAnswered,
      activeClue: {
        catIndex,
        clueIndex,
        revealed: false,
        buzzersArmed: true,
        buzzedTeam: !isSingles && clue.isDailyDouble ? jeopardy.boardControl : null,
        buzzedPlayerId: clue.isDailyDouble
          ? isSingles
            ? activeControlPlayerId
            : jeopardy.boardControl === 1
            ? activeT1Id
            : activeT2Id
          : null,
        lockedOutTeams: [],
        lockedOutPlayerIds: [],
        isRebound: false,
        dailyDoubleWager: clue.isDailyDouble ? clue.value : null,
        dailyDoubleRevealed: !clue.isDailyDouble,
        resultBanner: null,
        videoPlaying: Boolean(clue.isVideoClue && clue.youtubeId),
        videoPlayId: clue.isVideoClue ? Date.now() : undefined,
      },
      finalJeopardy: { ...jeopardy.finalJeopardy, active: false },
    });

    playSfx(clue.isDailyDouble ? 'fanfare' : 'reveal');
  };

  const handleArmBuzzers = () => {
    if (!jeopardy.activeClue) return;
    clearRoomBuzzer();
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        buzzersArmed: true,
      },
    });
    playSfx('tick');
  };

  const handleManualTeamBuzz = (team: 1 | 2) => {
    if (!jeopardy.activeClue) return;
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        buzzersArmed: true,
        buzzedTeam: team,
        buzzedPlayerId: team === 1 ? activeT1Id : activeT2Id,
        audioPlaying: false,
        audioMode: jeopardy.activeClue.audioPlaying ? 'pause' : jeopardy.activeClue.audioMode,
        videoPlaying: false,
      },
    });
  };

  const handleManualSingleBuzz = (playerId: string) => {
    if (!jeopardy.activeClue) return;
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        buzzersArmed: true,
        buzzedTeam: null,
        buzzedPlayerId: playerId,
        audioPlaying: false,
        audioMode: jeopardy.activeClue.audioPlaying ? 'pause' : jeopardy.activeClue.audioMode,
        videoPlaying: false,
      },
    });
  };

  const handleGradeCorrect = () => {
    if (!jeopardy.activeClue || !activeClueObj) return;
    const delta = activePointValue;

    if (isSingles) {
      const answeringId = activeClueObj.isDailyDouble
        ? activeControlPlayerId
        : jeopardy.activeClue.buzzedPlayerId ?? state.activeBuzzer?.contestantId ?? null;
      if (!answeringId) return;
      const pName = getPlayerLabel(answeringId, 'Player');
      const nextScores = {
        ...jeopardy.singleScores,
        [answeringId]: (jeopardy.singleScores[answeringId] ?? 0) + delta,
      };
      clearRoomBuzzer();
      patchJeopardy({
        singleScores: nextScores,
        boardControlPlayerId: answeringId,
        activeClue: {
          ...jeopardy.activeClue,
          revealed: true,
          dailyDoubleRevealed: true,
          resultBanner: `✅ ${pName} +$${delta}!`,
        },
      });
      if (activeClueObj.isDailyDouble) {
        playSfx('fanfare');
        triggerConfetti();
      } else {
        playSfx('ding');
      }
      return;
    }

    const fallbackTeam: 1 | 2 | null =
      state.activeBuzzer && jeopardy.team1Ids.includes(state.activeBuzzer.contestantId)
        ? 1
        : state.activeBuzzer && jeopardy.team2Ids.includes(state.activeBuzzer.contestantId)
        ? 2
        : null;
    const answeringTeam = activeClueObj.isDailyDouble
      ? jeopardy.boardControl
      : jeopardy.activeClue.buzzedTeam ?? fallbackTeam;
    if (!answeringTeam) return;

    const nextT1 = answeringTeam === 1 ? jeopardy.team1Score + delta : jeopardy.team1Score;
    const nextT2 = answeringTeam === 2 ? jeopardy.team2Score + delta : jeopardy.team2Score;
    const tName = answeringTeam === 1 ? jeopardy.team1Name : jeopardy.team2Name;

    clearRoomBuzzer();
    patchJeopardy({
      team1Score: nextT1,
      team2Score: nextT2,
      boardControl: answeringTeam,
      activeClue: {
        ...jeopardy.activeClue,
        revealed: true,
        dailyDoubleRevealed: true,
        resultBanner: `✅ ${tName} +$${delta}!`,
      },
    });

    if (activeClueObj.isDailyDouble) {
      playSfx('fanfare');
      triggerConfetti();
    } else {
      playSfx('ding');
    }
  };

  const handleGradeWrong = () => {
    if (!jeopardy.activeClue || !activeClueObj) return;
    const delta = activePointValue;

    if (isSingles) {
      const answeringId = activeClueObj.isDailyDouble
        ? activeControlPlayerId
        : jeopardy.activeClue.buzzedPlayerId ?? state.activeBuzzer?.contestantId ?? null;
      if (!answeringId) return;
      const pName = getPlayerLabel(answeringId, 'Player');
      const nextScores = {
        ...jeopardy.singleScores,
        [answeringId]: (jeopardy.singleScores[answeringId] ?? 0) - delta,
      };
      playSfx('wrong');
      clearRoomBuzzer();

      if (activeClueObj.isDailyDouble) {
        patchJeopardy({
          singleScores: nextScores,
          activeClue: {
            ...jeopardy.activeClue,
            revealed: true,
            dailyDoubleRevealed: true,
            resultBanner: `❌ ${pName} -$${delta}`,
          },
        });
        return;
      }

      const nextLocked = jeopardy.activeClue.lockedOutPlayerIds.includes(answeringId)
        ? jeopardy.activeClue.lockedOutPlayerIds
        : [...jeopardy.activeClue.lockedOutPlayerIds, answeringId];
      const remaining = jeopardy.singlePlayerIds.filter((id) => !nextLocked.includes(id));

      if (remaining.length > 0) {
        const label =
          remaining.length === 1
            ? getPlayerLabel(remaining[0], 'Player')
            : `${remaining.length} players`;
        patchJeopardy({
          singleScores: nextScores,
          activeClue: {
            ...jeopardy.activeClue,
            lockedOutPlayerIds: nextLocked,
            buzzedTeam: null,
            buzzedPlayerId: null,
            isRebound: true,
            buzzersArmed: true,
            resultBanner: `⚡ REBOUND! ${label} can steal for $${activeClueObj.value}!`,
          },
        });
      } else {
        patchJeopardy({
          singleScores: nextScores,
          activeClue: {
            ...jeopardy.activeClue,
            lockedOutPlayerIds: nextLocked,
            buzzedTeam: null,
            buzzedPlayerId: null,
            revealed: true,
            resultBanner:
              jeopardy.singlePlayerIds.length === 1
                ? `❌ ${pName} missed — Correct Response`
                : 'All players missed — Correct Response',
          },
        });
      }
      return;
    }

    const fallbackTeam: 1 | 2 | null =
      state.activeBuzzer && jeopardy.team1Ids.includes(state.activeBuzzer.contestantId)
        ? 1
        : state.activeBuzzer && jeopardy.team2Ids.includes(state.activeBuzzer.contestantId)
        ? 2
        : null;
    const answeringTeam = activeClueObj.isDailyDouble
      ? jeopardy.boardControl
      : jeopardy.activeClue.buzzedTeam ?? fallbackTeam;
    if (!answeringTeam) return;

    const nextT1 = answeringTeam === 1 ? jeopardy.team1Score - delta : jeopardy.team1Score;
    const nextT2 = answeringTeam === 2 ? jeopardy.team2Score - delta : jeopardy.team2Score;
    const tName = answeringTeam === 1 ? jeopardy.team1Name : jeopardy.team2Name;
    const otherTeam: 1 | 2 = answeringTeam === 1 ? 2 : 1;
    const otherTeamName = otherTeam === 1 ? jeopardy.team1Name : jeopardy.team2Name;

    playSfx('wrong');
    clearRoomBuzzer();

    if (activeClueObj.isDailyDouble) {
      patchJeopardy({
        team1Score: nextT1,
        team2Score: nextT2,
        activeClue: {
          ...jeopardy.activeClue,
          revealed: true,
          dailyDoubleRevealed: true,
          resultBanner: `❌ ${tName} -$${delta}`,
        },
      });
      return;
    }

    const nextLocked: (1 | 2)[] = jeopardy.activeClue.lockedOutTeams.includes(answeringTeam)
      ? jeopardy.activeClue.lockedOutTeams
      : [...jeopardy.activeClue.lockedOutTeams, answeringTeam];

    const canRebound = !nextLocked.includes(otherTeam);

    if (canRebound) {
      patchJeopardy({
        team1Score: nextT1,
        team2Score: nextT2,
        activeClue: {
          ...jeopardy.activeClue,
          lockedOutTeams: nextLocked,
          buzzedTeam: null,
          buzzedPlayerId: null,
          isRebound: true,
          buzzersArmed: true,
          resultBanner: `⚡ REBOUND! ${otherTeamName} Can Steal for $${activeClueObj.value}!`,
        },
      });
    } else {
      patchJeopardy({
        team1Score: nextT1,
        team2Score: nextT2,
        activeClue: {
          ...jeopardy.activeClue,
          lockedOutTeams: nextLocked,
          buzzedTeam: null,
          buzzedPlayerId: null,
          revealed: true,
          resultBanner: `Both teams missed — Correct Response`,
        },
      });
    }
  };

  const handleRevealAnswer = () => {
    if (!jeopardy.activeClue) return;
    clearRoomBuzzer();
    patchJeopardy({
      activeClue: {
        ...jeopardy.activeClue,
        revealed: true,
        dailyDoubleRevealed: true,
      },
    });
    playSfx('reveal');
  };

  const handleCloseClue = () => {
    clearRoomBuzzer();
    if (isSingles) {
      patchJeopardy({ activeClue: null });
      return;
    }
    patchJeopardy({
      activeClue: null,
      team1TurnIdx: jeopardy.team1TurnIdx + 1,
      team2TurnIdx: jeopardy.team2TurnIdx + 1,
    });
  };

  // === AUTOMATIC NIGHT TOTAL REWARD ENGINE ===
  const finalizeSinglesAndAward = (
    finalScores: Record<string, number>,
    extraPatch: Partial<JeopardyGameData> = {}
  ) => {
    const ids = jeopardy.singlePlayerIds;
    let winnerLabel = 'No Players';
    let winningPlayerIds: string[] = [];

    if (ids.length > 0) {
      const maxScore = Math.max(...ids.map((id) => finalScores[id] ?? 0));
      winningPlayerIds = ids.filter((id) => (finalScores[id] ?? 0) === maxScore);
      const names = winningPlayerIds.map((id) => getPlayerLabel(id, id));
      winnerLabel = names.length > 1 ? `${names.join(' & ')} (TIE!)` : names[0];
    }

    const jeopardyNightPts = Math.max(
      0,
      Math.floor(Number(jeopardy.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0)
    );
    if (!jeopardy.nightPointsAwarded && !state.funOnly && jeopardyNightPts > 0 && winningPlayerIds.length > 0) {
      awardNightPoints?.(winningPlayerIds, jeopardyNightPts);
    }

    const banner = state.funOnly
      ? `🎉 ${winnerLabel} WINS! (Fun Only Mode — No Night Points Added)`
      : `🏆 ${winnerLabel} WINS! ${winningPlayerIds.length > 1 ? 'Each winner' : 'Winner'} automatically received +${jeopardyNightPts} Night ${jeopardyNightPts === 1 ? 'pt' : 'pts'}!`;

    patchJeopardy({
      ...extraPatch,
      singleScores: finalScores,
      matchFinished: true,
      nightPointsAwarded: true,
      winnerBanner: banner,
    });

    playSfx('fanfare');
    triggerConfetti();
  };

  const finalizeMatchAndAward = (
    finalT1: number,
    finalT2: number,
    extraPatch: Partial<JeopardyGameData> = {}
  ) => {
    if (isSingles) {
      finalizeSinglesAndAward(jeopardy.singleScores, extraPatch);
      return;
    }

    let winnerLabel = '';
    let winningPlayerIds: string[] = [];

    if (finalT1 > finalT2) {
      winnerLabel = jeopardy.team1Name;
      winningPlayerIds = jeopardy.team1Ids;
    } else if (finalT2 > finalT1) {
      winnerLabel = jeopardy.team2Name;
      winningPlayerIds = jeopardy.team2Ids;
    } else {
      winnerLabel = `${jeopardy.team1Name} & ${jeopardy.team2Name} (TIE!)`;
      winningPlayerIds = Array.from(new Set([...jeopardy.team1Ids, ...jeopardy.team2Ids]));
    }

    const jeopardyNightPts = Math.max(
      0,
      Math.floor(Number(jeopardy.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0)
    );
    if (!jeopardy.nightPointsAwarded && !state.funOnly && jeopardyNightPts > 0) {
      awardNightPoints?.(winningPlayerIds, jeopardyNightPts);
    }

    const banner = state.funOnly
      ? `🎉 ${winnerLabel} WINS! (Fun Only Mode — No Night Points Added)`
      : `🏆 ${winnerLabel} WINS! Each winning player automatically received +${jeopardyNightPts} Night ${jeopardyNightPts === 1 ? 'pt' : 'pts'}!`;

    patchJeopardy({
      ...extraPatch,
      team1Score: finalT1,
      team2Score: finalT2,
      matchFinished: true,
      nightPointsAwarded: true,
      winnerBanner: banner,
    });

    playSfx('fanfare');
    triggerConfetti();
  };

  // === FINAL JEOPARDY HANDLERS ===
  const handleStartFinalJeopardy = () => {
    clearRoomBuzzer();
    const singleWagers: Record<string, number> = {};
    const singleGraded: Record<string, 'correct' | 'wrong' | null> = {};
    jeopardy.singlePlayerIds.forEach((id) => {
      const score = jeopardy.singleScores[id] ?? 0;
      const existing = jeopardy.finalJeopardy.singleWagers[id] || 500;
      singleWagers[id] = Math.max(0, Math.min(existing, Math.max(score, 500)));
      singleGraded[id] = null;
    });
    patchJeopardy({
      activeClue: null,
      finalJeopardy: {
        active: true,
        stage: 'category',
        team1Wager: Math.max(0, Math.min(jeopardy.finalJeopardy.team1Wager || 500, Math.max(jeopardy.team1Score, 500))),
        team2Wager: Math.max(0, Math.min(jeopardy.finalJeopardy.team2Wager || 500, Math.max(jeopardy.team2Score, 500))),
        team1Graded: null,
        team2Graded: null,
        singleWagers,
        singleGraded,
      },
    });
    playSfx('drumroll');
  };

  const handleGradeFinalSingle = (playerId: string, outcome: 'correct' | 'wrong') => {
    const fj = jeopardy.finalJeopardy;
    if (fj.singleGraded[playerId] != null) return;

    const wager = fj.singleWagers[playerId] ?? 0;
    const delta = outcome === 'correct' ? wager : -wager;
    const nextScores = {
      ...jeopardy.singleScores,
      [playerId]: (jeopardy.singleScores[playerId] ?? 0) + delta,
    };
    const nextGraded = {
      ...fj.singleGraded,
      [playerId]: outcome,
    };
    const nextFj = { ...fj, singleGraded: nextGraded };

    const allDone =
      jeopardy.singlePlayerIds.length > 0 &&
      jeopardy.singlePlayerIds.every((id) => nextGraded[id] != null);

    if (allDone) {
      finalizeSinglesAndAward(nextScores, { finalJeopardy: nextFj });
    } else {
      playSfx(outcome === 'correct' ? 'ding' : 'wrong');
      patchJeopardy({
        singleScores: nextScores,
        finalJeopardy: nextFj,
      });
    }
  };

  const handleFinalStage = (stage: 'category' | 'clue' | 'answer') => {
    patchJeopardy({
      finalJeopardy: {
        ...jeopardy.finalJeopardy,
        active: true,
        stage,
      },
    });
    playSfx(stage === 'answer' ? 'fanfare' : 'reveal');
  };

  const handleGradeFinalTeam = (team: 1 | 2, outcome: 'correct' | 'wrong') => {
    const fj = jeopardy.finalJeopardy;
    if (team === 1 && fj.team1Graded !== null) return;
    if (team === 2 && fj.team2Graded !== null) return;

    const wager = team === 1 ? fj.team1Wager : fj.team2Wager;
    const delta = outcome === 'correct' ? wager : -wager;
    const nextT1 = team === 1 ? jeopardy.team1Score + delta : jeopardy.team1Score;
    const nextT2 = team === 2 ? jeopardy.team2Score + delta : jeopardy.team2Score;

    const nextFj = {
      ...fj,
      team1Graded: team === 1 ? outcome : fj.team1Graded,
      team2Graded: team === 2 ? outcome : fj.team2Graded,
    };

    if (nextFj.team1Graded !== null && nextFj.team2Graded !== null) {
      finalizeMatchAndAward(nextT1, nextT2, { finalJeopardy: nextFj });
    } else {
      playSfx(outcome === 'correct' ? 'ding' : 'wrong');
      patchJeopardy({
        team1Score: nextT1,
        team2Score: nextT2,
        finalJeopardy: nextFj,
      });
    }
  };

  const ddMaxWager = Math.max(
    isSingles
      ? activeControlPlayerId
        ? jeopardy.singleScores[activeControlPlayerId] ?? 0
        : 0
      : jeopardy.boardControl === 1
      ? jeopardy.team1Score
      : jeopardy.team2Score,
    500
  );

  const gameStarted = state.gameData?.gameStarted === true;
  const jeopardyNightPts = jeopardy.nightPointsWorth ?? state.defaultNightPoints ?? 1;

  const handleRandomizeStarter = () => {
    if (isSingles) {
      if (jeopardy.singlePlayerIds.length === 0) return;
      const pickIdx = Math.floor(Math.random() * jeopardy.singlePlayerIds.length);
      patchJeopardy({ boardControlPlayerId: jeopardy.singlePlayerIds[pickIdx] });
    } else {
      const nextControl: 1 | 2 = Math.random() < 0.5 ? 1 : 2;
      const nextT1Idx =
        jeopardy.team1Ids.length > 0
          ? Math.floor(Math.random() * jeopardy.team1Ids.length)
          : 0;
      const nextT2Idx =
        jeopardy.team2Ids.length > 0
          ? Math.floor(Math.random() * jeopardy.team2Ids.length)
          : 0;
      patchJeopardy({
        boardControl: nextControl,
        team1TurnIdx: nextT1Idx,
        team2TurnIdx: nextT2Idx,
      });
    }
    playSfx('pop');
  };

  const handleStartJeopardy = () => {
    setShowTeamSetup(false);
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

  const handleReturnToJeopardySetup = () => {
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
      <div className="glass-panel relative mx-auto w-full max-w-7xl space-y-4 rounded-3xl border border-[#F5C542]/35 p-5 shadow-2xl">
        <SetupRulesButton gameId="jeopardy" showRulesOnTV={Boolean(state.showRules)} />
        <div className="text-center">
          <div className="text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
            Holiday Jeopardy Setup
          </div>
          <h2 className="font-display mt-0.5 text-2xl font-black text-white">
            Ready to Play?
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            TV stays on &ldquo;Get Ready&rdquo; standby until you hit Start Game.
          </p>
        </div>

        {/* Landscape 2-Column Grid (fits comfortably on 1920x1080 without scrolling) */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.25fr_1fr]">
          {/* LEFT COLUMN: Mode Toggle + Choose Board + Board Size */}
          <div className="flex flex-col gap-3">
            {/* Game Mode Toggle: Two Team vs Single Players (1–5) */}
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#0B1026]/85 p-1.5">
              <button
                type="button"
                onClick={() => handleSetPlayMode('teams')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition ${
                  !isSingles
                    ? 'bg-[#F5C542] text-[#0B1026] shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="h-4 w-4" />
                Two Team Mode
              </button>
              <button
                type="button"
                onClick={() => handleSetPlayMode('singles')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-black transition ${
                  isSingles
                    ? 'bg-[#F5C542] text-[#0B1026] shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <UserPlus className="h-4 w-4" />
                Single Players (1–5)
              </button>
            </div>

            {/* Board Type Toggle (Visual vs Audio vs Video) + Selector + Board Size */}
            <div className="flex-1 space-y-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                  Choose Board
                </span>
                <div className="inline-flex items-center rounded-xl border border-white/15 bg-[#070A1A] p-0.5 text-[11px] font-black">
                  <button
                    type="button"
                    onClick={() => {
                      if ((isAudioBoardSelected || isVideoBoardSelected) && visualBoards[0]) {
                        handleSelectBoard(visualBoards[0].id);
                      }
                    }}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      !isAudioBoardSelected && !isVideoBoardSelected
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    📺 Visual ({visualBoards.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isAudioBoardSelected && audioBoards[0]) {
                        handleSelectBoard(audioBoards[0].id);
                      }
                    }}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      isAudioBoardSelected
                        ? 'bg-emerald-500 text-[#0B1026]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🎵 Audio ({audioBoards.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (!isVideoBoardSelected && videoBoards[0]) {
                        handleSelectBoard(videoBoards[0].id);
                      }
                    }}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      isVideoBoardSelected
                        ? 'bg-rose-500 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    🎬 Video ({videoBoards.length})
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                {displayedSetupBoards.map((b) => {
                  const isSelected = jeopardy.boardId === b.id;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => handleSelectBoard(b.id)}
                      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-left text-sm font-extrabold transition active:scale-[0.98] ${
                        isSelected
                          ? 'border-[#FFE28A] bg-[#F5C542] text-[#0B1026] shadow-md shadow-[#F5C542]/20'
                          : 'border-white/15 bg-[#070A1A]/85 text-slate-100 hover:border-[#F5C542]/50 hover:text-white'
                      }`}
                    >
                      <span className="leading-snug">
                        {isAudioBoardSelected ? '🎵 ' : isVideoBoardSelected ? '🎬 ' : '📺 '}
                        {b.title}
                      </span>
                      {isSelected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Teams / Players Roster + Night Pts & First Pick */}
          <div className="flex flex-col gap-3">
            {isSingles ? (
              <div className="flex-1 space-y-2.5 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    Single Players ({jeopardy.singlePlayerIds.length}/{MAX_SINGLE_PLAYERS})
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    Individual podiums
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <UserPlus className="h-4 w-4 text-[#F5C542]" />
                  <select
                    value={selectedPlayerId}
                    onChange={(e) => setSelectedPlayerId(e.target.value)}
                    className="min-w-[160px] flex-1 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-2 text-xs font-bold text-white"
                  >
                    {state.contestants.map((c) => {
                      const added = jeopardy.singlePlayerIds.includes(c.id);
                      return (
                        <option key={c.id} value={c.id}>
                          {c.avatar} {c.name} {added ? '(Added)' : ''}
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAddSinglePlayer()}
                    disabled={
                      jeopardy.singlePlayerIds.length >= MAX_SINGLE_PLAYERS ||
                      jeopardy.singlePlayerIds.includes(selectedPlayerId) ||
                      !selectedPlayerId
                    }
                    className="rounded-lg bg-[#1B7A4E] px-3 py-2 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-40"
                  >
                    + Add
                  </button>
                </div>

                <div className="flex min-h-[44px] flex-wrap gap-2 rounded-xl border border-white/10 bg-[#070A1A]/80 p-2.5">
                  {jeopardy.singlePlayerIds.length === 0 ? (
                    <span className="text-xs italic text-slate-500">
                      Add 1 to {MAX_SINGLE_PLAYERS} players to start
                    </span>
                  ) : (
                    jeopardy.singlePlayerIds.map((pid) => {
                      const c = contestantById.get(pid);
                      return (
                        <span
                          key={pid}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C542]/45 bg-[#142568]/60 px-2.5 py-1 text-xs font-bold text-white"
                        >
                          {c?.avatar ?? '⭐'} {c?.name ?? pid}
                          <button
                            type="button"
                            onClick={() => handleRemoveSinglePlayer(pid)}
                            className="text-slate-300 hover:text-red-300"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      );
                    })
                  )}
                </div>
              </div>
            ) : (
              <div className="flex-1 space-y-2.5 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    Teams ({jeopardy.team1Ids.length}v{jeopardy.team2Ids.length})
                  </span>
                  {canImportFromFeud && (
                    <button
                      type="button"
                      onClick={handleImportFromFeud}
                      className="flex items-center gap-1.5 rounded-xl bg-[#F5C542] px-2.5 py-1 text-[11px] font-black text-[#0B1026] hover:bg-[#FFE28A]"
                    >
                      <Download className="h-3 w-3" /> Import Feud
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <UserPlus className="h-4 w-4 text-[#F5C542]" />
                  <select
                    value={selectedPlayerId}
                    onChange={(e) => setSelectedPlayerId(e.target.value)}
                    className="min-w-[140px] flex-1 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-xs font-bold text-white"
                  >
                    {state.contestants.map((c) => {
                      const status = jeopardy.team1Ids.includes(c.id)
                        ? `(${jeopardy.team1Name})`
                        : jeopardy.team2Ids.includes(c.id)
                        ? `(${jeopardy.team2Name})`
                        : '(Unassigned)';
                      return (
                        <option key={c.id} value={c.id}>
                          {c.name} — {status}
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAddToTeam(1)}
                    disabled={jeopardy.team1Ids.length >= MAX_TEAM_SIZE && !jeopardy.team1Ids.includes(selectedPlayerId)}
                    className="rounded-lg bg-[#C81D25] px-2.5 py-1.5 text-[11px] font-black text-white hover:bg-[#E62E38] disabled:opacity-40"
                  >
                    + T1
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddToTeam(2)}
                    disabled={jeopardy.team2Ids.length >= MAX_TEAM_SIZE && !jeopardy.team2Ids.includes(selectedPlayerId)}
                    className="rounded-lg bg-[#1B7A4E] px-2.5 py-1.5 text-[11px] font-black text-white hover:bg-[#25A168] disabled:opacity-40"
                  >
                    + T2
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-[#C81D25]/45 bg-[#070A1A]/80 p-2.5">
                    <input
                      type="text"
                      value={jeopardy.team1Name}
                      onChange={(e) => patchJeopardy({ team1Name: e.target.value })}
                      className="mb-1.5 w-full rounded-lg border border-white/15 bg-[#0B1026] px-2 py-1 text-xs font-black text-white focus:border-[#F5C542] focus:outline-none"
                      placeholder="Team One Name"
                    />
                    <div className="flex min-h-[26px] flex-wrap gap-1">
                      {jeopardy.team1Ids.length === 0 ? (
                        <span className="text-[11px] italic text-slate-500">No players yet</span>
                      ) : (
                        jeopardy.team1Ids.map((pid) => (
                          <span
                            key={pid}
                            className="inline-flex items-center gap-1 rounded-md border border-[#C81D25]/50 bg-[#C81D25]/20 px-1.5 py-0.5 text-[11px] font-bold text-white"
                          >
                            {getPlayerLabel(pid, pid)}
                            <button
                              type="button"
                              onClick={() => handleRemoveFromTeam(1, pid)}
                              className="text-red-300 hover:text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#1B7A4E]/45 bg-[#070A1A]/80 p-2.5">
                    <input
                      type="text"
                      value={jeopardy.team2Name}
                      onChange={(e) => patchJeopardy({ team2Name: e.target.value })}
                      className="mb-1.5 w-full rounded-lg border border-white/15 bg-[#0B1026] px-2 py-1 text-xs font-black text-white focus:border-[#F5C542] focus:outline-none"
                      placeholder="Team Two Name"
                    />
                    <div className="flex min-h-[26px] flex-wrap gap-1">
                      {jeopardy.team2Ids.length === 0 ? (
                        <span className="text-[11px] italic text-slate-500">No players yet</span>
                      ) : (
                        jeopardy.team2Ids.map((pid) => (
                          <span
                            key={pid}
                            className="inline-flex items-center gap-1 rounded-md border border-[#1B7A4E]/50 bg-[#1B7A4E]/20 px-1.5 py-0.5 text-[11px] font-bold text-white"
                          >
                            {getPlayerLabel(pid, pid)}
                            <button
                              type="button"
                              onClick={() => handleRemoveFromTeam(2, pid)}
                              className="text-emerald-300 hover:text-white"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Compact Bottom Row: Night Pts + Randomize Who Picks First */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr]">
              <label className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 px-3.5 py-2.5 sm:flex-col sm:justify-center sm:gap-1">
                <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">
                  Night Pts
                </span>
                <input
                  type="number"
                  min={0}
                  value={jeopardyNightPts}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v) && v >= 0) {
                      patchJeopardy({ nightPointsWorth: v });
                    }
                  }}
                  aria-label="Jeopardy Night Points Worth"
                  className="font-mono-score w-16 rounded-lg border border-white/15 bg-[#070A1A] px-2 py-1 text-center text-base font-black text-emerald-300 focus:border-emerald-400 focus:outline-none"
                />
              </label>

              <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-[#0B1026]/80 px-3.5 py-2.5">
                <div className="min-w-0">
                  <span className="block text-[10px] font-black tracking-widest text-slate-400 uppercase">
                    Who Picks First
                  </span>
                  <span className="truncate text-sm font-black text-[#FFE28A]">
                    {isSingles
                      ? jeopardy.singlePlayerIds.length > 0
                        ? getPlayerLabel(activeControlPlayerId, 'Select players')
                        : 'Add players'
                      : jeopardy.boardControl === 1
                      ? `🔴 ${jeopardy.team1Name}`
                      : `🟢 ${jeopardy.team2Name}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRandomizeStarter}
                  disabled={isSingles && jeopardy.singlePlayerIds.length === 0}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#F5C542] px-3 py-2 text-xs font-black text-[#0B1026] transition hover:bg-[#FFE28A] active:scale-95 disabled:opacity-40"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Randomize
                </button>
              </div>
            </div>
          </div>
        </div>

        <button
          onClick={handleStartJeopardy}
          disabled={isSingles && jeopardy.singlePlayerIds.length === 0}
          className="w-full rounded-2xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3.5 text-base font-black text-[#0B1026] shadow-xl shadow-[#F5C542]/25 transition hover:brightness-110 active:scale-[0.98] disabled:opacity-45"
        >
          ▶ Start Game
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* === HEADER + TEAM $ SCOREBOARD === */}
      <div className="glass-panel rounded-2xl p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-gold-gradient">
            Holiday Jeopardy!
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handleReturnToJeopardySetup}
              className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
              title="Return to Setup / Standby"
            >
              ← Setup
            </button>
            <button
              onClick={() => setShowTeamSetup((v) => !v)}
              className="flex items-center gap-1 rounded-lg border border-[#F5C542]/45 bg-[#0B1026] px-2.5 py-1.5 text-xs font-extrabold text-[#FFE28A] hover:bg-[#F5C542]/15"
            >
              <Users className="h-3.5 w-3.5" />
              {isSingles
                ? `Players (${jeopardy.singlePlayerIds.length}/${MAX_SINGLE_PLAYERS})`
                : `Teams (${jeopardy.team1Ids.length}v${jeopardy.team2Ids.length})`}
              {showTeamSetup ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </button>

            {/* Buzzer Mode Toggle */}
            <div className="flex items-center rounded-xl border border-white/15 bg-[#070A1A] p-0.5 text-[11px] font-black">
              <button
                onClick={() => patchJeopardy({ buzzerMode: 'strict-podium' })}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  jeopardy.buzzerMode === 'strict-podium'
                    ? 'bg-[#F5C542] text-[#0B1026]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {isSingles ? 'Wait for Arm' : 'Strict Podium'}
              </button>
              <button
                onClick={() => patchJeopardy({ buzzerMode: 'open-team' })}
                className={`rounded-lg px-2.5 py-1.5 transition ${
                  jeopardy.buzzerMode === 'open-team'
                    ? 'bg-[#1B7A4E] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {isSingles ? 'Open Buzz' : 'Open Team'}
              </button>
            </div>

            <button
              onClick={handleStartFinalJeopardy}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#C81D25] to-[#E62E38] px-3.5 py-2 text-xs font-black text-white shadow-lg"
            >
              <Crown className="h-4 w-4 text-[#FFE28A]" /> Final Jeopardy
            </button>

            <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1026] px-2.5 py-1.5">
              <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
                Night Pts:
              </span>
              <input
                type="number"
                min={0}
                value={jeopardy.nightPointsWorth ?? state.defaultNightPoints ?? 1}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isNaN(v) && v >= 0) {
                    patchJeopardy({ nightPointsWorth: v });
                  }
                }}
                aria-label="Jeopardy Night Points Worth"
                className="font-mono-score w-12 rounded-md border border-white/15 bg-[#070A1A] px-1.5 py-0.5 text-center text-xs font-bold text-emerald-300 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <button
              onClick={() => finalizeMatchAndAward(jeopardy.team1Score, jeopardy.team2Score)}
              disabled={!state.funOnly && jeopardy.nightPointsAwarded}
              className="flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-50"
              title="Declare Champion and automatically award Night Points to winning team"
            >
              <Trophy className="h-4 w-4 text-[#FFE28A]" />
              {state.funOnly
                ? 'Finish Fun Match'
                : jeopardy.nightPointsAwarded
                ? `+${jeopardy.nightPointsWorth ?? state.defaultNightPoints ?? 1} Awarded`
                : `Finish & Award +${jeopardy.nightPointsWorth ?? state.defaultNightPoints ?? 1}`}
            </button>
          </div>
        </div>

        {/* Scoreboard Strip: Single Players (1–5) OR Team One vs. Team Two */}
        {isSingles ? (
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {singlePlayers.length === 0 ? (
              <div className="col-span-full rounded-xl border border-white/10 bg-[#0B1026]/80 px-3 py-2 text-center text-xs text-slate-400">
                No single players selected — click &ldquo;Players&rdquo; above to add 1–5 players.
              </div>
            ) : (
              singlePlayers.map((player) => {
                const score = jeopardy.singleScores[player.id] ?? 0;
                const hasControl = activeControlPlayerId === player.id;
                return (
                  <div
                    key={player.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      hasControl
                        ? 'border-[#F5C542] bg-[#142568]/60'
                        : 'border-white/15 bg-[#0B1026]/85'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="block truncate text-xs font-black text-white uppercase">
                        {player.avatar} {player.name}
                      </span>
                      <button
                        onClick={() => patchJeopardy({ boardControlPlayerId: player.id })}
                        className={`mt-1 rounded px-1.5 py-0.5 text-[9px] font-black uppercase ${
                          hasControl
                            ? 'bg-[#F5C542] text-[#0B1026]'
                            : 'bg-white/10 text-slate-400 hover:text-white'
                        }`}
                      >
                        {hasControl ? 'Board Control' : 'Give Control'}
                      </button>
                    </div>
                    <span className="font-mono-score shrink-0 text-xl font-black text-[#F5C542]">
                      {formatDollar(score)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        ) : (
        <div className="mt-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {/* Team One */}
          <div
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 ${
              jeopardy.boardControl === 1
                ? 'border-[#F5C542] bg-[#C81D25]/20'
                : 'border-[#C81D25]/45 bg-[#0B1026]/85'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-xs font-black text-red-300 uppercase">
                  🔴 {jeopardy.team1Name}
                </span>
                <button
                  onClick={() => patchJeopardy({ boardControl: 1 })}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                    jeopardy.boardControl === 1
                      ? 'bg-[#F5C542] text-[#0B1026]'
                      : 'bg-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {jeopardy.boardControl === 1 ? 'Board Control' : 'Give Control'}
                </button>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <button
                  onClick={() =>
                    patchJeopardy({ team1TurnIdx: Math.max(0, jeopardy.team1TurnIdx - 1) })
                  }
                  className="rounded bg-white/10 p-0.5 text-slate-300 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="truncate text-xs font-bold text-white">
                  Up: {getPlayerLabel(activeT1Id, 'No players')}
                </span>
                <button
                  onClick={() => patchJeopardy({ team1TurnIdx: jeopardy.team1TurnIdx + 1 })}
                  className="rounded bg-white/10 p-0.5 text-slate-300 hover:text-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <span className="font-mono-score text-2xl font-black text-[#F5C542]">
              {formatDollar(jeopardy.team1Score)}
            </span>
          </div>

          {/* Team Two */}
          <div
            className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 ${
              jeopardy.boardControl === 2
                ? 'border-[#F5C542] bg-[#1B7A4E]/20'
                : 'border-[#1B7A4E]/45 bg-[#0B1026]/85'
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-xs font-black text-emerald-300 uppercase">
                  🟢 {jeopardy.team2Name}
                </span>
                <button
                  onClick={() => patchJeopardy({ boardControl: 2 })}
                  className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                    jeopardy.boardControl === 2
                      ? 'bg-[#F5C542] text-[#0B1026]'
                      : 'bg-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {jeopardy.boardControl === 2 ? 'Board Control' : 'Give Control'}
                </button>
              </div>
              <div className="mt-1 flex items-center gap-1.5">
                <button
                  onClick={() =>
                    patchJeopardy({ team2TurnIdx: Math.max(0, jeopardy.team2TurnIdx - 1) })
                  }
                  className="rounded bg-white/10 p-0.5 text-slate-300 hover:text-white"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="truncate text-xs font-bold text-white">
                  Up: {getPlayerLabel(activeT2Id, 'No players')}
                </span>
                <button
                  onClick={() => patchJeopardy({ team2TurnIdx: jeopardy.team2TurnIdx + 1 })}
                  className="rounded bg-white/10 p-0.5 text-slate-300 hover:text-white"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <span className="font-mono-score text-2xl font-black text-[#F5C542]">
              {formatDollar(jeopardy.team2Score)}
            </span>
          </div>
        </div>
        )}

        {/* Current Board Label & Reset Match Row */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3">
          <span className="text-xs font-extrabold tracking-wide text-[#FFE28A]">
            {board.title}
          </span>
          <button
            onClick={handleResetMatch}
            className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1026] px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset Match
          </button>
        </div>
      </div>

      {/* Match Winner Banner on Host */}
      {jeopardy.matchFinished && jeopardy.winnerBanner && (
        <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#FFE28A] bg-[#1B7A4E]/30 px-4 py-3 text-sm font-black text-[#FFE28A]">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#25A168]" />
          <span>{jeopardy.winnerBanner}</span>
        </div>
      )}

      {/* === COLLAPSIBLE MODE & ROSTER SETUP PANEL === */}
      {showTeamSetup && (
        <div className="glass-card rounded-2xl border border-[#F5C542]/45 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#070A1A] p-0.5 text-xs font-black">
              <button
                type="button"
                onClick={() => handleSetPlayMode('teams')}
                className={`rounded-lg px-3 py-1.5 transition ${
                  !isSingles ? 'bg-[#F5C542] text-[#0B1026]' : 'text-slate-400 hover:text-white'
                }`}
              >
                Two Team Mode
              </button>
              <button
                type="button"
                onClick={() => handleSetPlayMode('singles')}
                className={`rounded-lg px-3 py-1.5 transition ${
                  isSingles ? 'bg-[#F5C542] text-[#0B1026]' : 'text-slate-400 hover:text-white'
                }`}
              >
                Single Players (1–5)
              </button>
            </div>
            {!isSingles && canImportFromFeud && (
              <button
                onClick={handleImportFromFeud}
                className="flex items-center gap-1.5 rounded-xl bg-[#F5C542] px-3.5 py-1.5 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
              >
                <Download className="h-3.5 w-3.5" /> Import Teams from Family Feud
              </button>
            )}
          </div>

          {isSingles ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#070A1A]/85 p-2.5">
                <UserPlus className="h-4 w-4 text-[#F5C542]" />
                <select
                  value={selectedPlayerId}
                  onChange={(e) => setSelectedPlayerId(e.target.value)}
                  className="min-w-[200px] flex-1 rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-white"
                >
                  {state.contestants.map((c) => {
                    const added = jeopardy.singlePlayerIds.includes(c.id);
                    return (
                      <option key={c.id} value={c.id}>
                        {c.avatar} {c.name} {added ? '(Added)' : ''}
                      </option>
                    );
                  })}
                </select>
                <button
                  type="button"
                  onClick={() => handleAddSinglePlayer()}
                  disabled={
                    jeopardy.singlePlayerIds.length >= MAX_SINGLE_PLAYERS ||
                    jeopardy.singlePlayerIds.includes(selectedPlayerId) ||
                    !selectedPlayerId
                  }
                  className="rounded-lg bg-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-40"
                >
                  + Add Player ({jeopardy.singlePlayerIds.length}/{MAX_SINGLE_PLAYERS})
                </button>
              </div>

              <div className="flex min-h-[36px] flex-wrap gap-2 rounded-xl border border-white/10 bg-[#0B1026]/80 p-3">
                {jeopardy.singlePlayerIds.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players assigned</span>
                ) : (
                  jeopardy.singlePlayerIds.map((pid) => {
                    const c = contestantById.get(pid);
                    return (
                      <span
                        key={pid}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C542]/45 bg-[#142568]/60 px-2.5 py-1 text-xs font-bold text-white"
                      >
                        {c?.avatar ?? '⭐'} {c?.name ?? pid}
                        <button
                          type="button"
                          onClick={() => handleRemoveSinglePlayer(pid)}
                          className="text-slate-300 hover:text-red-300"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          ) : (
            <>
          {/* Player Dropdown + Add Buttons */}
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#070A1A]/85 p-2.5">
            <UserPlus className="h-4 w-4 text-[#F5C542]" />
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="min-w-[200px] flex-1 rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-white"
            >
              {state.contestants.map((c) => {
                const status = jeopardy.team1Ids.includes(c.id)
                  ? `(${jeopardy.team1Name})`
                  : jeopardy.team2Ids.includes(c.id)
                  ? `(${jeopardy.team2Name})`
                  : '(Unassigned)';
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} — {status}
                  </option>
                );
              })}
            </select>
            <button
              onClick={() => handleAddToTeam(1)}
              disabled={jeopardy.team1Ids.length >= MAX_TEAM_SIZE && !jeopardy.team1Ids.includes(selectedPlayerId)}
              className="rounded-lg bg-[#C81D25] px-3.5 py-2 text-xs font-black text-white hover:bg-[#E62E38] disabled:opacity-40"
            >
              + Add to {jeopardy.team1Name}
            </button>
            <button
              onClick={() => handleAddToTeam(2)}
              disabled={jeopardy.team2Ids.length >= MAX_TEAM_SIZE && !jeopardy.team2Ids.includes(selectedPlayerId)}
              className="rounded-lg bg-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-40"
            >
              + Add to {jeopardy.team2Name}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Team One Roster */}
            <div className="rounded-xl border border-[#C81D25]/45 bg-[#0B1026]/80 p-3">
              <input
                type="text"
                value={jeopardy.team1Name}
                onChange={(e) => patchJeopardy({ team1Name: e.target.value })}
                className="mb-2 w-full rounded-lg border border-white/15 bg-[#070A1A] px-3 py-1.5 text-sm font-black text-white"
                placeholder="Team One Name"
              />
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {jeopardy.team1Ids.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players assigned</span>
                ) : (
                  jeopardy.team1Ids.map((pid) => (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#C81D25]/50 bg-[#C81D25]/20 px-2.5 py-1 text-xs font-bold text-white"
                    >
                      {getPlayerLabel(pid, pid)}
                      <button
                        onClick={() => handleRemoveFromTeam(1, pid)}
                        className="text-red-300 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Team Two Roster */}
            <div className="rounded-xl border border-[#1B7A4E]/45 bg-[#0B1026]/80 p-3">
              <input
                type="text"
                value={jeopardy.team2Name}
                onChange={(e) => patchJeopardy({ team2Name: e.target.value })}
                className="mb-2 w-full rounded-lg border border-white/15 bg-[#070A1A] px-3 py-1.5 text-sm font-black text-white"
                placeholder="Team Two Name"
              />
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {jeopardy.team2Ids.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players assigned</span>
                ) : (
                  jeopardy.team2Ids.map((pid) => (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B7A4E]/50 bg-[#1B7A4E]/20 px-2.5 py-1 text-xs font-bold text-white"
                    >
                      {getPlayerLabel(pid, pid)}
                      <button
                        onClick={() => handleRemoveFromTeam(2, pid)}
                        className="text-emerald-300 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>
            </>
          )}
        </div>
      )}

      {/* === ACTIVE CLUE CONTROL PANEL === */}
      {jeopardy.activeClue && activeCategory && activeClueObj && (
        <div className="glass-panel rounded-2xl border-2 border-[#F5C542]/75 p-4 shadow-[0_0_35px_rgba(245,197,66,0.2)]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#15349C] px-3 py-1 text-xs font-black uppercase text-white">
                {activeCategory.title}
              </span>
              <span className="rounded-lg bg-[#F5C542] px-3 py-1 font-mono-score text-sm font-black text-[#0B1026]">
                ${activeClueObj.value}
              </span>
              {activeClueObj.isDailyDouble && (
                <span className="flex items-center gap-1 rounded-lg bg-[#C81D25] px-3 py-1 text-xs font-black uppercase text-[#FFE28A]">
                  <Star className="h-3.5 w-3.5 fill-current" /> Daily Double
                </span>
              )}
              {jeopardy.activeClue.isRebound && (
                <span className="flex items-center gap-1 rounded-lg bg-[#E62E38] px-3 py-1 text-xs font-black uppercase text-white animate-pulse">
                  <Flame className="h-3.5 w-3.5" /> Rebound Active!
                </span>
              )}
            </div>

            <button
              onClick={handleCloseClue}
              className="flex items-center gap-1 rounded-xl border border-white/20 bg-[#0B1026] px-3.5 py-2 text-xs font-black text-white hover:bg-slate-800"
            >
              <X className="h-4 w-4" /> {isSingles ? 'Close Clue' : 'Close Clue (Next Players)'}
            </button>
          </div>

          {/* Daily Double Wager Input */}
          {activeClueObj.isDailyDouble && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5C542]/50 bg-[#070A1A]/90 p-3">
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#F5C542]" />
                <span className="text-xs font-extrabold uppercase text-[#FFE28A]">
                  {isSingles
                    ? getPlayerLabel(activeControlPlayerId, 'Player')
                    : jeopardy.boardControl === 1
                    ? jeopardy.team1Name
                    : jeopardy.team2Name}{' '}
                  Wager (max ${ddMaxWager}):
                </span>
                <input
                  type="number"
                  step={100}
                  min={0}
                  max={ddMaxWager}
                  value={jeopardy.activeClue.dailyDoubleWager ?? activeClueObj.value}
                  onChange={(e) =>
                    patchJeopardy({
                      activeClue: {
                        ...jeopardy.activeClue!,
                        dailyDoubleWager: Math.max(
                          0,
                          Math.min(ddMaxWager, parseInt(e.target.value, 10) || 0)
                        ),
                      },
                    })
                  }
                  className="w-28 rounded-lg border border-[#F5C542]/50 bg-[#0B1026] px-3 py-1.5 font-mono-score text-sm font-black text-[#F5C542]"
                />
              </div>

              {!jeopardy.activeClue.dailyDoubleRevealed && (
                <button
                  onClick={() => {
                    patchJeopardy({
                      activeClue: { ...jeopardy.activeClue!, dailyDoubleRevealed: true },
                    });
                    playSfx('reveal');
                  }}
                  className="rounded-xl bg-[#F5C542] px-4 py-2 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
                >
                  Show Clue on TV →
                </button>
              )}
            </div>
          )}

          {/* Clue Text */}
          <p className="mb-3 rounded-xl border border-white/10 bg-[#0B1026]/80 p-3.5 text-sm font-bold text-white">
            {activeClueObj.clue}
          </p>

          {/* 15s Audio Preview Control with 3s Auto-Start & Resume (plays on TV screen only) */}
          {activeClueObj.isAudioClue && activeClueObj.audioQuery && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/45 bg-emerald-950/30 p-3">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-200">
                <Music className="h-4 w-4 shrink-0 text-[#F5C542]" />
                <span>
                  {jeopardy.activeClue?.audioPlaying
                    ? jeopardy.activeClue?.audioMode === 'resume'
                      ? 'Resumed song on TV (plays to end of preview)'
                      : 'Playing 15s clip on TV (auto-stops at 15s)'
                    : audioStartingSoon
                    ? 'Starting song on TV in 3 seconds...'
                    : 'Song paused on TV — click Resume song to continue'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {jeopardy.activeClue?.audioPlaying && (
                  <button
                    type="button"
                    onClick={handleStopAudioOnTV}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C81D25] px-4 py-2 text-xs font-black text-white shadow hover:bg-[#E62E38] active:scale-95"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    Stop on TV
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleResumeAudioOnTV}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5C542]/60 bg-[#F5C542]/20 px-4 py-2 text-xs font-black text-[#FFE28A] shadow hover:bg-[#F5C542] hover:text-[#0B1026] active:scale-95"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Resume song
                </button>
              </div>
            </div>
          )}

          {/* YouTube Video Clip Control (plays on TV screen using TV browser's YouTube Premium session) */}
          {activeClueObj.isVideoClue && activeClueObj.youtubeId && (
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-400/45 bg-rose-950/30 p-3">
              <div className="flex items-center gap-2 text-xs font-bold text-rose-100">
                <Film className="h-4 w-4 shrink-0 text-[#F5C542]" />
                <span>
                  {jeopardy.activeClue?.videoPlaying
                    ? `Playing YouTube clip on TV (${formatClipTime(activeClueObj.startSeconds)} – ${formatClipTime(activeClueObj.endSeconds)})`
                    : `YouTube clip ready (${formatClipTime(activeClueObj.startSeconds)} – ${formatClipTime(activeClueObj.endSeconds)})`}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleResumeVideoOnTV}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-4 py-2 text-xs font-black text-white shadow hover:bg-[#25A168] active:scale-95"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Resume play
                </button>
                {jeopardy.activeClue?.videoPlaying && (
                  <button
                    type="button"
                    onClick={handleStopVideoOnTV}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#C81D25] px-4 py-2 text-xs font-black text-white shadow hover:bg-[#E62E38] active:scale-95"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                    Stop on TV
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Secret Answer Box */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#25A168]/50 bg-[#1B7A4E]/15 p-3.5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[10px] font-extrabold tracking-widest text-[#25A168] uppercase">
                  Secret Answer
                </p>
                <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
              </div>
              {state.mirrorMode && !jeopardy.activeClue.revealed ? (
                <p className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold italic text-slate-400">
                  <ShieldAlert className="h-4 w-4 text-[#F5C542]" />
                  Hidden in Mirror Mode until revealed
                </p>
              ) : !hostReveal && !jeopardy.activeClue.revealed ? (
                <p className="mt-1 text-xs font-semibold italic text-slate-400">
                  Answer hidden — Host Play is ON (switch to Host Reveal to peek)
                </p>
              ) : (
                <p className="mt-0.5 text-base font-black text-white">{activeClueObj.answer}</p>
              )}
            </div>

            <button
              onClick={handleRevealAnswer}
              disabled={jeopardy.activeClue.revealed}
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-4 py-2.5 text-xs font-black text-[#0B1026] shadow-lg disabled:opacity-50"
            >
              {jeopardy.activeClue.revealed ? (
                <>
                  <Check className="h-4 w-4" /> ANSWER REVEALED
                </>
              ) : (
                <>
                  <Eye className="h-4 w-4" /> REVEAL ANSWER
                </>
              )}
            </button>
          </div>

          {/* Buzzer Arming, Team Buzz Override & Automatic Correct/Wrong Grading */}
          {(!jeopardy.activeClue.revealed || !jeopardy.activeClue.resultBanner) && (() => {
            const hasActiveTeamBuzz = Boolean(
              jeopardy.activeClue!.buzzedTeam ||
                (state.activeBuzzer &&
                  (jeopardy.team1Ids.includes(state.activeBuzzer.contestantId) ||
                    jeopardy.team2Ids.includes(state.activeBuzzer.contestantId)))
            );
            const hasActiveSingleBuzz = Boolean(
              jeopardy.activeClue!.buzzedPlayerId || state.activeBuzzer?.contestantId
            );
            const canGrade =
              Boolean(activeClueObj.isDailyDouble) ||
              (isSingles ? hasActiveSingleBuzz : hasActiveTeamBuzz);

            return (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-[#070A1A]/85 p-3">
              {!activeClueObj.isDailyDouble && !jeopardy.activeClue!.revealed && (
                <div className="flex flex-wrap items-center gap-2">
                  {jeopardy.buzzerMode === 'strict-podium' && !jeopardy.activeClue!.buzzersArmed && (
                    <button
                      onClick={handleArmBuzzers}
                      className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#25A168] via-[#1B7A4E] to-[#F5C542] px-4 py-2.5 text-xs font-black text-white shadow-lg ring-2 ring-[#FFE28A] animate-pulse"
                    >
                      <Zap className="h-4 w-4 fill-current" /> ⚡ Arm Buzzers
                    </button>
                  )}

                  {isSingles ? (
                    (singlePlayers.length > 0 ? singlePlayers : state.contestants).map((player) => {
                      if (jeopardy.activeClue!.lockedOutPlayerIds.includes(player.id)) return null;
                      const isBuzzed =
                        jeopardy.activeClue!.buzzedPlayerId === player.id ||
                        state.activeBuzzer?.contestantId === player.id;
                      return (
                        <button
                          key={player.id}
                          onClick={() => handleManualSingleBuzz(player.id)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                            isBuzzed
                              ? 'bg-[#F5C542] text-[#0B1026] shadow-lg'
                              : 'bg-[#14308E] text-white hover:bg-[#1D4ED8]'
                          }`}
                        >
                          {player.avatar} {player.name} Buzzed
                        </button>
                      );
                    })
                  ) : (
                    <>
                      {!jeopardy.activeClue!.lockedOutTeams.includes(1) && (
                        <button
                          onClick={() => handleManualTeamBuzz(1)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                            jeopardy.activeClue!.buzzedTeam === 1
                              ? 'bg-[#F5C542] text-[#0B1026] shadow-lg'
                              : 'bg-[#C81D25] text-white hover:bg-[#E62E38]'
                          }`}
                        >
                          🔴 {jeopardy.team1Name} Buzzed
                        </button>
                      )}

                      {!jeopardy.activeClue!.lockedOutTeams.includes(2) && (
                        <button
                          onClick={() => handleManualTeamBuzz(2)}
                          className={`rounded-xl px-3.5 py-2 text-xs font-black transition ${
                            jeopardy.activeClue!.buzzedTeam === 2
                              ? 'bg-[#F5C542] text-[#0B1026] shadow-lg'
                              : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
                          }`}
                        >
                          🟢 {jeopardy.team2Name} Buzzed
                        </button>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Automatic Correct / Wrong Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleGradeCorrect}
                  disabled={!canGrade}
                  className="flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-5 py-2.5 text-xs font-black text-white shadow-lg hover:bg-[#25A168] disabled:opacity-40"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  CORRECT (+${activePointValue})
                </button>
                <button
                  onClick={handleGradeWrong}
                  disabled={!canGrade}
                  className="flex items-center gap-1.5 rounded-xl bg-[#C81D25] px-5 py-2.5 text-xs font-black text-white shadow-lg hover:bg-[#E62E38] disabled:opacity-40"
                >
                  <XCircle className="h-4 w-4" />
                  WRONG (-${activePointValue})
                </button>
              </div>
            </div>
            );
          })()}
        </div>
      )}

      {/* === FINAL JEOPARDY HOST PANEL === */}
      {jeopardy.finalJeopardy.active && (
        <div className="glass-panel rounded-2xl border-2 border-[#FFE28A] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Crown className="h-5 w-5 text-[#F5C542]" />
              <h3 className="text-base font-black text-[#FFE28A]">
                Final Jeopardy — {board.finalJeopardy.category}
              </h3>
            </div>
            <button
              onClick={() =>
                patchJeopardy({
                  finalJeopardy: { ...jeopardy.finalJeopardy, active: false },
                })
              }
              className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
            >
              Exit Final Jeopardy
            </button>
          </div>

          <div className="mb-3 flex flex-wrap gap-2">
            <button
              onClick={() => handleFinalStage('category')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black uppercase ${
                jeopardy.finalJeopardy.stage === 'category'
                  ? 'bg-[#F5C542] text-[#0B1026]'
                  : 'border border-white/15 bg-[#0B1026] text-slate-300'
              }`}
            >
              1. Show Category
            </button>
            <button
              onClick={() => handleFinalStage('clue')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black uppercase ${
                jeopardy.finalJeopardy.stage === 'clue'
                  ? 'bg-[#F5C542] text-[#0B1026]'
                  : 'border border-white/15 bg-[#0B1026] text-slate-300'
              }`}
            >
              2. Show Clue
            </button>
            <button
              onClick={() => handleFinalStage('answer')}
              className={`rounded-xl px-3.5 py-2 text-xs font-black uppercase ${
                jeopardy.finalJeopardy.stage === 'answer'
                  ? 'bg-[#1B7A4E] text-white'
                  : 'border border-white/15 bg-[#0B1026] text-slate-300'
              }`}
            >
              3. Reveal Final Answer
            </button>
          </div>

          <div className="mb-3 rounded-xl border border-white/10 bg-[#0B1026]/80 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-white">{board.finalJeopardy.clue}</p>
              <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
            </div>
            <p className="mt-1.5 text-sm font-black text-[#25A168]">
              Answer:{' '}
              {state.mirrorMode && jeopardy.finalJeopardy.stage !== 'answer'
                ? 'Hidden (Mirror Mode)'
                : !hostReveal && jeopardy.finalJeopardy.stage !== 'answer'
                ? 'Hidden — Host Play is ON'
                : board.finalJeopardy.answer}
            </p>
          </div>

          {/* Final Jeopardy Wager & Grade Cards */}
          {isSingles ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {singlePlayers.map((player) => {
                const score = jeopardy.singleScores[player.id] ?? 0;
                const wager = jeopardy.finalJeopardy.singleWagers[player.id] ?? 0;
                const graded = jeopardy.finalJeopardy.singleGraded[player.id] ?? null;
                return (
                  <div
                    key={player.id}
                    className="rounded-xl border border-[#F5C542]/45 bg-[#0B1026] p-3"
                  >
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-black text-blue-200 uppercase">
                        {player.avatar} {player.name} ({formatDollar(score)})
                      </span>
                      <input
                        type="number"
                        step={100}
                        min={0}
                        disabled={graded !== null}
                        value={wager}
                        onChange={(e) =>
                          patchJeopardy({
                            finalJeopardy: {
                              ...jeopardy.finalJeopardy,
                              singleWagers: {
                                ...jeopardy.finalJeopardy.singleWagers,
                                [player.id]: Math.max(0, parseInt(e.target.value, 10) || 0),
                              },
                            },
                          })
                        }
                        className="w-24 rounded-lg border border-[#F5C542]/40 bg-[#070A1A] px-2.5 py-1 font-mono-score text-xs font-black text-[#F5C542]"
                      />
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleGradeFinalSingle(player.id, 'correct')}
                        disabled={graded !== null}
                        className="flex-1 rounded-lg bg-[#1B7A4E] py-2 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-45"
                      >
                        ✅ Correct (+${wager})
                      </button>
                      <button
                        onClick={() => handleGradeFinalSingle(player.id, 'wrong')}
                        disabled={graded !== null}
                        className="flex-1 rounded-lg bg-[#C81D25] py-2 text-xs font-black text-white hover:bg-[#E62E38] disabled:opacity-45"
                      >
                        ❌ Wrong (-${wager})
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Team One Final */}
            <div className="rounded-xl border border-[#C81D25]/50 bg-[#0B1026] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-black text-red-300 uppercase">
                  🔴 {jeopardy.team1Name} ({formatDollar(jeopardy.team1Score)})
                </span>
                <input
                  type="number"
                  step={100}
                  min={0}
                  disabled={jeopardy.finalJeopardy.team1Graded !== null}
                  value={jeopardy.finalJeopardy.team1Wager}
                  onChange={(e) =>
                    patchJeopardy({
                      finalJeopardy: {
                        ...jeopardy.finalJeopardy,
                        team1Wager: Math.max(0, parseInt(e.target.value, 10) || 0),
                      },
                    })
                  }
                  className="w-24 rounded-lg border border-[#F5C542]/40 bg-[#070A1A] px-2.5 py-1 font-mono-score text-xs font-black text-[#F5C542]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleGradeFinalTeam(1, 'correct')}
                  disabled={jeopardy.finalJeopardy.team1Graded !== null}
                  className="flex-1 rounded-lg bg-[#1B7A4E] py-2 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-45"
                >
                  ✅ Correct (+${jeopardy.finalJeopardy.team1Wager})
                </button>
                <button
                  onClick={() => handleGradeFinalTeam(1, 'wrong')}
                  disabled={jeopardy.finalJeopardy.team1Graded !== null}
                  className="flex-1 rounded-lg bg-[#C81D25] py-2 text-xs font-black text-white hover:bg-[#E62E38] disabled:opacity-45"
                >
                  ❌ Wrong (-${jeopardy.finalJeopardy.team1Wager})
                </button>
              </div>
            </div>

            {/* Team Two Final */}
            <div className="rounded-xl border border-[#1B7A4E]/50 bg-[#0B1026] p-3">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-black text-emerald-300 uppercase">
                  🟢 {jeopardy.team2Name} ({formatDollar(jeopardy.team2Score)})
                </span>
                <input
                  type="number"
                  step={100}
                  min={0}
                  disabled={jeopardy.finalJeopardy.team2Graded !== null}
                  value={jeopardy.finalJeopardy.team2Wager}
                  onChange={(e) =>
                    patchJeopardy({
                      finalJeopardy: {
                        ...jeopardy.finalJeopardy,
                        team2Wager: Math.max(0, parseInt(e.target.value, 10) || 0),
                      },
                    })
                  }
                  className="w-24 rounded-lg border border-[#F5C542]/40 bg-[#070A1A] px-2.5 py-1 font-mono-score text-xs font-black text-[#F5C542]"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleGradeFinalTeam(2, 'correct')}
                  disabled={jeopardy.finalJeopardy.team2Graded !== null}
                  className="flex-1 rounded-lg bg-[#1B7A4E] py-2 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-45"
                >
                  ✅ Correct (+${jeopardy.finalJeopardy.team2Wager})
                </button>
                <button
                  onClick={() => handleGradeFinalTeam(2, 'wrong')}
                  disabled={jeopardy.finalJeopardy.team2Graded !== null}
                  className="flex-1 rounded-lg bg-[#C81D25] py-2 text-xs font-black text-white hover:bg-[#E62E38] disabled:opacity-45"
                >
                  ❌ Wrong (-${jeopardy.finalJeopardy.team2Wager})
                </button>
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* === CLICKABLE DYNAMIC HOST CLUE GRID === */}
      <div className="glass-card overflow-x-auto rounded-2xl p-4">
        <div
          className="grid min-w-[420px] gap-2"
          style={{ gridTemplateColumns: `repeat(${visibleCategories.length}, minmax(0, 1fr))` }}
        >
          {visibleCategories.map((cat, catIdx) => (
            <div
              key={`hcat-${catIdx}`}
              className="flex min-h-[50px] items-center justify-center rounded-lg border border-[#F5C542]/40 bg-[#10256E] px-2 py-1.5 text-center text-xs font-extrabold uppercase text-white"
            >
              {cat.title}
            </div>
          ))}

          {visibleRowIndices.map((rowIdx) =>
            visibleCategories.map((cat, catIdx) => {
              const clue = cat.clues[rowIdx];
              const key = clueKey(catIdx, rowIdx);
              const isAnswered = jeopardy.answeredKeys.includes(key);
              const isSelected =
                jeopardy.activeClue?.catIndex === catIdx &&
                jeopardy.activeClue?.clueIndex === rowIdx;

              return (
                <button
                  key={key}
                  onClick={() => handleSelectSquare(catIdx, rowIdx)}
                  className={`relative flex h-13 items-center justify-center rounded-lg border font-mono-score text-lg font-black transition ${
                    isSelected
                      ? 'border-[#FFE28A] bg-[#F5C542] text-[#0B1026] shadow-lg'
                      : isAnswered
                      ? 'border-white/10 bg-[#070A1A]/70 text-slate-600 line-through hover:text-slate-300'
                      : 'border-[#3B82F6]/40 bg-[#14308E] text-[#F5C542] hover:border-[#F5C542] hover:brightness-125'
                  }`}
                >
                  ${clue?.value}
                  {clue?.isDailyDouble && !isAnswered && !state.mirrorMode && (
                    <span
                      className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#FFE28A]"
                      title="Daily Double"
                    />
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
