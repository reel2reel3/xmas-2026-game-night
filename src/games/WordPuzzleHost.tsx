import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BellRing,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crown,
  Dices,
  Download,
  Eye,
  EyeOff,
  Flame,
  Lightbulb,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Type,
  User,
  UserPlus,
  Users,
  X,
  Zap,
} from 'lucide-react';
import type { Difficulty, ThemeFilter, WordScrambleItem } from '../types/game';
import { WORD_SCRAMBLE_PACKS, WORD_SCRAMBLES } from '../data/wordPuzzles';
import { SetupRulesButton } from '../components/SetupRulesButton';
import {
  buildWordScrambleStandings,
  computeWordScrambleChampion,
  DEFAULT_WORD_PUZZLE_DATA,
  type GameViewProps,
  type WordPuzzleData,
  type WordScramblePlayerMode,
  type WordScrambleStage,
} from './WordPuzzleTV';

const MAX_TEAM_SIZE = 6;
const BUZZ_ANSWER_MS = 5000;
const PENALTY_PTS = 50;

function shuffleWord(source: string, avoid1: string, avoid2: string): string {
  const letters = source.split('');
  if (letters.length <= 1) return source;
  for (let attempt = 0; attempt < 12; attempt++) {
    const arr = [...letters];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    const candidate = arr.join('');
    if (candidate !== avoid1 && candidate !== avoid2) {
      return candidate;
    }
  }
  return letters.reverse().join('');
}

export const WordPuzzleHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardNightPoints,
}) => {
  const data: WordPuzzleData = {
    ...DEFAULT_WORD_PUZZLE_DATA,
    ...(state.gameData?.wordPuzzle || {}),
  };

  const stage: WordScrambleStage =
    data.answerRevealed ? 'solved' : data.scrambleStage ?? 'ready';
  const isReady = stage === 'ready';
  const isLive = stage === 'live';
  const isSolved = stage === 'solved';
  const isTeamMode = data.playerMode === 'teams';
  const isSpeedMode = data.gameMode === 'speed';

  const systemGamesCount = Math.max(
    1,
    Math.floor(Number(data.packSize ?? state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 5) || 5)
  );
  const [gamesCountInput, setGamesCountInput] = useState<string>(String(systemGamesCount));
  const isEditingGamesCountRef = useRef(false);
  const completedPackIds = data.completedPackIds ?? [];

  const participatingIds = data.participatingIds ?? [];
  const participatingPlayers = useMemo(() => {
    if (participatingIds.length === 0) return state.contestants;
    const filtered = state.contestants.filter((c) => participatingIds.includes(c.id));
    return filtered.length > 0 ? filtered : state.contestants;
  }, [state.contestants, participatingIds]);

  const toggleParticipant = (playerId: string) => {
    const allIds = state.contestants.map((c) => c.id);
    const currentSet = new Set(participatingIds.length === 0 ? allIds : participatingIds);
    if (currentSet.has(playerId)) {
      if (currentSet.size <= 1) return;
      currentSet.delete(playerId);
    } else {
      currentSet.add(playerId);
    }
    const next = Array.from(currentSet);
    patchData({
      participatingIds: next.length === allIds.length ? [] : next,
    });
  };

  useEffect(() => {
    if (!isEditingGamesCountRef.current) {
      setGamesCountInput(String(systemGamesCount));
    }
  }, [systemGamesCount]);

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

  const patchData = (patch: Partial<WordPuzzleData>) => {
    updateGameData({
      wordPuzzle: {
        ...data,
        ...patch,
      },
    });
  };

  const clearRoomBuzzer = () => {
    updateState({ activeBuzzer: null, buzzerLocked: false, buzzerQueue: [] });
  };

  // === IMPORT TEAMS FROM FAMILY FEUD / JEOPARDY / WHEEL / HIDDEN SCENE ===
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

    const m = state.gameData?.mysteryScene;
    const mT1 = Array.isArray(m?.team1Ids) ? m.team1Ids : [];
    const mT2 = Array.isArray(m?.team2Ids) ? m.team2Ids : [];
    if (mT1.length > 0 || mT2.length > 0) {
      return {
        label: 'Hidden Scene',
        t1Name: m.team1Name || 'Team One',
        t2Name: m.team2Name || 'Team Two',
        t1Ids: mT1.slice(0, MAX_TEAM_SIZE) as string[],
        t2Ids: mT2.slice(0, MAX_TEAM_SIZE) as string[],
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

  const selectedPackId = data.selectedPackId ?? 'pack-xmas-1';
  const selectedPackIds = useMemo(() => {
    if (selectedPackId === 'all') return [];
    if (Array.isArray(data.selectedPackIds) && data.selectedPackIds.length > 0) {
      return data.selectedPackIds;
    }
    return selectedPackId ? [selectedPackId] : ['pack-xmas-1'];
  }, [data.selectedPackIds, selectedPackId]);

  const activePackObjs = useMemo(
    () =>
      selectedPackIds
        .map((id) => WORD_SCRAMBLE_PACKS.find((p) => p.id === id))
        .filter((p): p is NonNullable<typeof p> => Boolean(p)),
    [selectedPackIds]
  );

  const filteredItems = useMemo(() => {
    if (activePackObjs.length > 0 && selectedPackId !== 'all') {
      const byId = new Map(WORD_SCRAMBLES.map((w) => [w.id, w]));
      const seen = new Set<string>();
      const combined: WordScrambleItem[] = [];
      for (const pack of activePackObjs) {
        for (const id of pack.itemIds) {
          if (seen.has(id)) continue;
          seen.add(id);
          const item = byId.get(id);
          if (item) combined.push(item);
        }
      }
      return combined;
    }
    return WORD_SCRAMBLES.filter((item) => {
      const themeOk = data.themeFilter === 'all' || item.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || item.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [activePackObjs, selectedPackId, data.themeFilter, data.difficultyFilter]);

  const handleSelectScramblePack = (packId: string) => {
    if (packId === 'all') {
      patchData({
        selectedPackId: 'all',
        selectedPackIds: [],
        scramblesCompleted: 0,
        scrambleStage: 'ready',
        customScrambled: null,
        showHint: false,
        revealedLetterCount: 0,
        answerRevealed: false,
        lockedOutIds: [],
        roundWinnerKey: null,
      });
      return;
    }

    const foundPack = WORD_SCRAMBLE_PACKS.find((p) => p.id === packId);
    if (!foundPack) return;

    let nextIds: string[];
    if (selectedPackId === 'all') {
      nextIds = [packId];
    } else if (selectedPackIds.includes(packId)) {
      if (selectedPackIds.length <= 1) return;
      nextIds = selectedPackIds.filter((id) => id !== packId);
    } else {
      nextIds = [...selectedPackIds, packId];
    }

    const nextPacks = nextIds
      .map((id) => WORD_SCRAMBLE_PACKS.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    const totalItems = nextPacks.reduce((sum, p) => sum + p.itemIds.length, 0) || foundPack.itemIds.length;
    const firstItemId = nextPacks[0]?.itemIds[0] ?? data.currentId;

    setGamesCountInput(String(totalItems));
    updateState({
      defaultGamesCount: totalItems,
      gameData: {
        ...(state.gameData || {}),
        defaultGamesCount: totalItems,
        wordPuzzle: {
          ...data,
          selectedPackId: nextIds[0],
          selectedPackIds: nextIds,
          currentId: firstItemId,
          packSize: totalItems,
          scramblesCompleted: 0,
          scrambleStage: 'ready',
          customScrambled: null,
          showHint: false,
          revealedLetterCount: 0,
          answerRevealed: false,
          lockedOutIds: [],
          roundWinnerKey: null,
          scrambleWins: {},
          matchScores: {},
          penalties: {},
          packWinnerKey: null,
          nightPointsAwarded: false,
          lastNightAwardLabel: null,
        },
      },
    });
  };

  const currentIndex = useMemo(() => {
    const idx = filteredItems.findIndex((i) => i.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredItems, data.currentId]);

  const currentItem: WordScrambleItem | undefined = filteredItems[currentIndex];

  useEffect(() => {
    if (filteredItems.length > 0 && !filteredItems.some((i) => i.id === data.currentId)) {
      patchData({
        currentId: filteredItems[0].id,
        scrambleStage: 'ready',
        customScrambled: null,
        showHint: false,
        revealedLetterCount: 0,
        answerRevealed: false,
        timerEndAt: null,
        timerPausedLeft: null,
        buzzAnswerEndAt: null,
        buzzAnswerForId: null,
        lockedOutIds: [],
        roundWinnerKey: null,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredItems]);

  const lockedSet = useMemo(
    () => new Set<string>(data.lockedOutIds ?? []),
    [data.lockedOutIds]
  );

  // === SMART PHONE BUZZER AUTO-LOCKOUT SYNC ===
  const { desiredAllowedIds, desiredRestrictionLabel } = useMemo(() => {
    if (isReady) {
      return {
        desiredAllowedIds: ['__WAIT_SCRAMBLE__'],
        desiredRestrictionLabel: 'Get Ready! Waiting for Host to Reveal Scramble...',
      };
    }

    if (isSolved) {
      return {
        desiredAllowedIds: ['__SCRAMBLE_DONE__'],
        desiredRestrictionLabel: 'Scramble solved! Get ready for the next one...',
      };
    }

    // Live stage: arm eligible (non-locked-out) players/teams
    if (isTeamMode) {
      const t1Out = lockedSet.has('team1');
      const t2Out = lockedSet.has('team2');
      const t1Name = data.team1Name || 'Team One';
      const t2Name = data.team2Name || 'Team Two';

      if (t1Out && t2Out) {
        return {
          desiredAllowedIds: ['__ALL_OUT__'],
          desiredRestrictionLabel: 'Both teams locked out! Waiting for reveal...',
        };
      }
      if (t1Out && !t2Out) {
        return {
          desiredAllowedIds: data.team2Ids.length > 0 ? data.team2Ids : ['__ALL_OUT__'],
          desiredRestrictionLabel: `${t2Name} can steal!`,
        };
      }
      if (!t1Out && t2Out) {
        return {
          desiredAllowedIds: data.team1Ids.length > 0 ? data.team1Ids : ['__ALL_OUT__'],
          desiredRestrictionLabel: `${t1Name} can steal!`,
        };
      }
      const combined = [...data.team1Ids, ...data.team2Ids];
      if (combined.length > 0) {
        return {
          desiredAllowedIds: combined,
          desiredRestrictionLabel: `${t1Name} vs ${t2Name} — Buzz in!`,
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
        desiredRestrictionLabel: 'Everyone locked out! Waiting for reveal...',
      };
    }
    if ((data.lockedOutIds?.length ?? 0) > 0) {
      return {
        desiredAllowedIds: eligible,
        desiredRestrictionLabel: 'Steal chance! Locked-out players wait for next scramble.',
      };
    }
    return { desiredAllowedIds: [] as string[], desiredRestrictionLabel: '' };
  }, [
    isReady,
    isSolved,
    isTeamMode,
    lockedSet,
    data.team1Name,
    data.team2Name,
    data.team1Ids,
    data.team2Ids,
    data.lockedOutIds,
    state.contestants,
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

  // === LIVE TIMERS (MAIN + 5s BUZZ-IN ANSWER COUNTDOWN) ===
  const [now, setNow] = useState(() => Date.now());
  const lastMainTickSecRef = useRef<number | null>(null);
  const lastBuzzTickSecRef = useRef<number | null>(null);

  // Auto-pause main timer when activeBuzzer fires while live (no 5s buzz-in countdown)
  useEffect(() => {
    if (!isLive || !state.activeBuzzer) {
      if (data.buzzAnswerEndAt !== null || data.buzzAnswerForId !== null) {
        patchData({ buzzAnswerEndAt: null, buzzAnswerForId: null });
      }
      return;
    }

    const buzzId = `${state.activeBuzzer.contestantId}:${state.activeBuzzer.timestamp}`;
    if (data.buzzAnswerForId !== buzzId && data.timerEndAt) {
      const remainingMain = Math.max(0, (data.timerEndAt - Date.now()) / 1000);
      patchData({
        timerEndAt: null,
        timerPausedLeft: remainingMain,
        buzzAnswerEndAt: null,
        buzzAnswerForId: buzzId,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.activeBuzzer, isLive]);

  // Main countdown tick SFX disabled (timerless buzz-in gameplay)

  // 5-second Buzz-In Answer Countdown tick SFX (tick-fast on 5..1, buzzer at 0)
  useEffect(() => {
    if (!data.buzzAnswerEndAt || !state.activeBuzzer) {
      lastBuzzTickSecRef.current = null;
      return;
    }
    setNow(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const left = Math.max(0, Math.ceil((data.buzzAnswerEndAt! - t) / 1000));
      if (left !== lastBuzzTickSecRef.current) {
        lastBuzzTickSecRef.current = left;
        if (left >= 1 && left <= 5) {
          playSfx('tick-fast');
        } else if (left === 0) {
          playSfx('timer-end');
        }
      }
    }, 80);
    return () => window.clearInterval(id);
  }, [data.buzzAnswerEndAt, state.activeBuzzer, playSfx]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const buzzMsLeft = useMemo(() => {
    if (!data.buzzAnswerEndAt || !state.activeBuzzer) return null;
    return Math.max(0, data.buzzAnswerEndAt - now);
  }, [data.buzzAnswerEndAt, state.activeBuzzer, now]);

  const totalLetters = useMemo(() => {
    if (!currentItem) return 0;
    return currentItem.answer.replace(/[^A-Za-z0-9]/g, '').length;
  }, [currentItem]);

  const standings = useMemo(
    () => buildWordScrambleStandings(data, state.contestants),
    [data, state.contestants]
  );

  // Resolve active buzzer player/team info
  const activeBuzzInfo = useMemo(() => {
    const active = state.activeBuzzer;
    if (!active) return null;
    if (isTeamMode) {
      if (data.team1Ids.includes(active.contestantId)) {
        return {
          key: 'team1',
          playerName: active.contestantName,
          teamLabel: data.team1Name || 'Team One',
          color: '#C81D25',
        };
      }
      if (data.team2Ids.includes(active.contestantId)) {
        return {
          key: 'team2',
          playerName: active.contestantName,
          teamLabel: data.team2Name || 'Team Two',
          color: '#1B7A4E',
        };
      }
    }
    return {
      key: active.contestantId,
      playerName: active.contestantName,
      teamLabel: null as string | null,
      color: active.color,
    };
  }, [state.activeBuzzer, isTeamMode, data.team1Ids, data.team2Ids, data.team1Name, data.team2Name]);

  // === PACK FINISH & NIGHT TOTAL AWARD HELPER ===
  const finishPackWithStandings = (
    nextWins: Record<string, number>,
    nextScores: Record<string, number>,
    alreadyAwarded: boolean
  ): Partial<WordPuzzleData> => {
    const tempData: WordPuzzleData = {
      ...data,
      scrambleWins: nextWins,
      matchScores: nextScores,
    };
    const nextStandings = buildWordScrambleStandings(tempData, state.contestants);
    const champ = computeWordScrambleChampion(nextStandings);
    if (!champ.winnerKey) {
      return { packWinnerKey: null };
    }
    if (alreadyAwarded) {
      return { packWinnerKey: champ.winnerKey };
    }
    const reward = Math.max(0, Math.floor(Number(data.nightRewardPoints ?? state.defaultNightPoints ?? 1) || 0));
    if (state.funOnly) {
      return {
        packWinnerKey: champ.winnerKey,
        nightPointsAwarded: true,
        lastNightAwardLabel: `🎉 Fun Only Mode — ${champ.winnerLabel} Wins (No Night Points Added)`,
      };
    }
    if (reward > 0) {
      awardNightPoints?.(champ.winnerPlayerIds, reward);
    }
    return {
      packWinnerKey: champ.winnerKey,
      nightPointsAwarded: true,
      lastNightAwardLabel: `+${reward} Night ${reward === 1 ? 'Pt' : 'Pts'} → ${champ.winnerLabel}`,
    };
  };

  // === NAVIGATION & STAGE ACTIONS ===
  const loadItem = (
    item: WordScrambleItem,
    extra: Partial<WordPuzzleData> = {}
  ) => {
    clearRoomBuzzer();
    patchData({
      currentId: item.id,
      scrambleStage: 'ready',
      customScrambled: null,
      showHint: false,
      revealedLetterCount: 0,
      answerRevealed: false,
      timerEndAt: null,
      timerPausedLeft: null,
      buzzAnswerEndAt: null,
      buzzAnswerForId: null,
      lockedOutIds: [],
      roundWinnerKey: null,
      ...extra,
    });
  };

  const handleRevealScramble = () => {
    clearRoomBuzzer();
    playSfx('reveal');
    patchData({
      scrambleStage: 'live',
      answerRevealed: false,
      lockedOutIds: [],
      buzzAnswerEndAt: null,
      buzzAnswerForId: null,
      timerEndAt: Date.now() + data.timerTotal * 1000,
      timerPausedLeft: null,
    });
  };

  const handleAwardRoundWin = (winnerKey: string, useSpeedAutoAdvance = false) => {
    if (!currentItem) return;
    const speedBonus = Math.max(0, secondsLeft) * 5;
    const roundPts = 100 + speedBonus;
    const nextWins = {
      ...data.scrambleWins,
      [winnerKey]: (data.scrambleWins?.[winnerKey] ?? 0) + 1,
    };
    const nextScores = {
      ...data.matchScores,
      [winnerKey]: (data.matchScores?.[winnerKey] ?? 0) + roundPts,
    };
    const nextCompleted = isSolved ? data.scramblesCompleted : data.scramblesCompleted + 1;
    const packSize = systemGamesCount;
    const shouldFinishPack = nextCompleted >= packSize;

    const packPatch = shouldFinishPack
      ? {
          ...finishPackWithStandings(nextWins, nextScores, data.nightPointsAwarded),
          ...(selectedPackId !== 'all' && selectedPackIds.length > 0
            ? {
                completedPackIds: Array.from(new Set([...completedPackIds, ...selectedPackIds])),
              }
            : {}),
        }
      : {};

    playSfx('fanfare');
    triggerConfetti();

    const nextPuzzleData: WordPuzzleData =
      useSpeedAutoAdvance && !shouldFinishPack && filteredItems.length > 0
        ? {
            ...data,
            currentId: filteredItems[(currentIndex + 1) % filteredItems.length].id,
            scrambleStage: 'live',
            customScrambled: null,
            showHint: false,
            revealedLetterCount: 0,
            answerRevealed: false,
            lockedOutIds: [],
            roundWinnerKey: null,
            buzzAnswerEndAt: null,
            buzzAnswerForId: null,
            scrambleWins: nextWins,
            matchScores: nextScores,
            scramblesCompleted: nextCompleted,
            speedStreak: data.speedStreak + 1,
            timerTotal: 15,
            timerEndAt: Date.now() + 15000,
            timerPausedLeft: null,
          }
        : {
            ...data,
            scrambleStage: 'solved',
            answerRevealed: true,
            roundWinnerKey: winnerKey,
            scrambleWins: nextWins,
            matchScores: nextScores,
            scramblesCompleted: nextCompleted,
            speedStreak: isSpeedMode ? data.speedStreak + 1 : data.speedStreak,
            timerEndAt: null,
            timerPausedLeft: secondsLeft,
            buzzAnswerEndAt: null,
            buzzAnswerForId: null,
            ...packPatch,
          };

    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      gameData: {
        ...(state.gameData || {}),
        wordPuzzle: nextPuzzleData,
      },
    });
  };

  const handleBuzzWrongPenalty = () => {
    if (!activeBuzzInfo) return;
    const key = activeBuzzInfo.key;
    const nextLocked = Array.from(new Set([...(data.lockedOutIds ?? []), key]));
    const nextScores = {
      ...data.matchScores,
      [key]: (data.matchScores?.[key] ?? 0) - PENALTY_PTS,
    };
    const nextPenalties = {
      ...data.penalties,
      [key]: (data.penalties?.[key] ?? 0) + 1,
    };

    const resumeSec =
      data.timerPausedLeft !== null && data.timerPausedLeft > 0
        ? data.timerPausedLeft
        : 0;

    playSfx('strike');
    clearRoomBuzzer();
    patchData({
      lockedOutIds: nextLocked,
      matchScores: nextScores,
      penalties: nextPenalties,
      buzzAnswerEndAt: null,
      buzzAnswerForId: null,
      timerEndAt: resumeSec > 0 ? Date.now() + resumeSec * 1000 : null,
      timerPausedLeft: resumeSec > 0 ? null : 0,
    });
  };

  const handleDismissBuzz = () => {
    const resumeSec =
      data.timerPausedLeft !== null && data.timerPausedLeft > 0
        ? data.timerPausedLeft
        : 0;
    clearRoomBuzzer();
    patchData({
      buzzAnswerEndAt: null,
      buzzAnswerForId: null,
      timerEndAt: resumeSec > 0 ? Date.now() + resumeSec * 1000 : null,
      timerPausedLeft: resumeSec > 0 ? null : 0,
    });
  };

  const handleRevealAnswer = () => {
    const nextCompleted = isSolved ? data.scramblesCompleted : data.scramblesCompleted + 1;
    const packSize = systemGamesCount;
    const packPatch =
      nextCompleted >= packSize
        ? {
            ...finishPackWithStandings(data.scrambleWins, data.matchScores, data.nightPointsAwarded),
            ...(selectedPackId !== 'all' && selectedPackIds.length > 0
              ? {
                  completedPackIds: Array.from(new Set([...completedPackIds, ...selectedPackIds])),
                }
              : {}),
          }
        : {};

    updateState({
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      gameData: {
        ...(state.gameData || {}),
        wordPuzzle: {
          ...data,
          scrambleStage: 'solved',
          answerRevealed: true,
          scramblesCompleted: nextCompleted,
          timerEndAt: null,
          timerPausedLeft: secondsLeft,
          buzzAnswerEndAt: null,
          buzzAnswerForId: null,
          ...packPatch,
        },
      },
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  const handleFinishPackNow = () => {
    const packPatch = finishPackWithStandings(
      data.scrambleWins,
      data.matchScores,
      data.nightPointsAwarded
    );
    clearRoomBuzzer();
    playSfx('fanfare');
    triggerConfetti();
    patchData({
      scrambleStage: 'solved',
      answerRevealed: true,
      scramblesCompleted: Math.max(data.scramblesCompleted, systemGamesCount),
      timerEndAt: null,
      buzzAnswerEndAt: null,
      buzzAnswerForId: null,
      ...packPatch,
    });
  };

  const handleNewPack = () => {
    const nextItem =
      filteredItems.length > 0
        ? filteredItems[(currentIndex + 1) % filteredItems.length]
        : WORD_SCRAMBLES[0];
    loadItem(nextItem, {
      scramblesCompleted: 0,
      scrambleWins: {},
      matchScores: {},
      penalties: {},
      packWinnerKey: null,
      nightPointsAwarded: false,
      lastNightAwardLabel: null,
      speedStreak: 0,
    });
  };

  const handleGamesCountChange = (rawValue: string) => {
    setGamesCountInput(rawValue);
    const parsed = parseInt(rawValue, 10);
    if (!Number.isNaN(parsed) && parsed >= 1) {
      updateState({
        defaultGamesCount: parsed,
        gameData: {
          ...(state.gameData || {}),
          defaultGamesCount: parsed,
          wordPuzzle: {
            ...data,
            packSize: parsed,
          },
        },
      });
    }
  };

  const handlePlayerModeChange = (mode: WordScramblePlayerMode) => {
    if (mode === data.playerMode) return;
    if (mode === 'teams' && data.team1Ids.length === 0 && data.team2Ids.length === 0) {
      setShowTeamSetup(true);
    }
    clearRoomBuzzer();
    patchData({
      playerMode: mode,
      lockedOutIds: [],
      roundWinnerKey: null,
      scramblesCompleted: 0,
      scrambleWins: {},
      matchScores: {},
      penalties: {},
      packWinnerKey: null,
      nightPointsAwarded: false,
      lastNightAwardLabel: null,
    });
  };

  const handleGameModeChange = (gameMode: 'classic' | 'speed') => {
    const newTotal = gameMode === 'speed' ? 15 : 30;
    patchData({
      gameMode,
      timerTotal: newTotal,
      timerEndAt: null,
      timerPausedLeft: null,
      speedStreak: 0,
    });
  };

  const handlePrev = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex - 1 + filteredItems.length) % filteredItems.length]);
  };

  const handleNext = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex + 1) % filteredItems.length]);
  };

  const handleRandom = () => {
    if (filteredItems.length <= 1) return;
    const others = filteredItems.filter((i) => i.id !== currentItem?.id);
    loadItem(others[Math.floor(Math.random() * others.length)]);
  };

  const handleReshuffleLetters = () => {
    if (!currentItem) return;
    const prev = data.customScrambled || currentItem.scrambled;
    const next = shuffleWord(currentItem.scrambled, currentItem.answer.toUpperCase(), prev);
    patchData({
      customScrambled: next,
      shuffleCount: data.shuffleCount + 1,
    });
    playSfx('pop');
  };

  const handleSpeedSolvedNext = () => {
    if (filteredItems.length === 0) return;
    const nextItem = filteredItems[(currentIndex + 1) % filteredItems.length];
    const nextStreak = data.speedStreak + 1;
    playSfx('ding');
    if (nextStreak % 3 === 0) triggerConfetti();
    loadItem(nextItem, {
      scrambleStage: 'live',
      speedStreak: nextStreak,
      timerTotal: 15,
      timerEndAt: Date.now() + 15000,
      timerPausedLeft: null,
    });
  };

  const handleSpeedResetStreak = () => {
    playSfx('wrong');
    patchData({
      speedStreak: 0,
      timerEndAt: null,
      timerPausedLeft: null,
    });
  };

  const handleStartPauseTimer = () => {
    if (data.timerEndAt) {
      const left = Math.max(0, (data.timerEndAt - Date.now()) / 1000);
      patchData({ timerEndAt: null, timerPausedLeft: left });
    } else {
      const dur =
        data.timerPausedLeft !== null && data.timerPausedLeft > 0
          ? data.timerPausedLeft
          : data.timerTotal;
      patchData({
        timerEndAt: Date.now() + dur * 1000,
        timerPausedLeft: null,
      });
    }
  };

  const handleResetTimer = (newTotal?: number) => {
    const total = newTotal ?? data.timerTotal;
    patchData({
      timerTotal: total,
      timerEndAt: null,
      timerPausedLeft: null,
    });
  };

  const handleToggleHint = () => {
    const next = !data.showHint;
    patchData({ showHint: next });
    if (next) playSfx('reveal');
  };

  const handleRevealNextLetter = () => {
    if (!currentItem) return;
    const nextCount = Math.min(totalLetters, data.revealedLetterCount + 1);
    patchData({ revealedLetterCount: nextCount });
    playSfx('ding');
  };

  const displayedScrambled = currentItem
    ? data.customScrambled || currentItem.scrambled
    : '';
  const packSize = systemGamesCount;
  const nightReward = Math.max(0, Math.floor(Number(data.nightRewardPoints ?? state.defaultNightPoints ?? 1) || 0));

  const gameStarted = state.gameData?.gameStarted === true;

  const handleStartWordScramble = () => {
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

  const handleReturnToWordSetup = () => {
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
        <SetupRulesButton gameId="word-scramble" showRulesOnTV={Boolean(state.showRules)} />
        <div className="text-center">
          <div className="text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
            Word Scramble Setup
          </div>
          <h2 className="font-display mt-0.5 text-2xl font-black text-white">
            Ready to Play?
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            TV stays on &ldquo;Get Ready&rdquo; standby until you hit Start Game.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[0.82fr_1.18fr]">
          {/* LEFT COLUMN: Players Mode, Game Mode, Pack & Filters */}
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
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition ${
                    !isTeamMode
                      ? 'bg-[#F5C542] text-[#0B1026] shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <User className="h-3.5 w-3.5" /> Individual
                </button>
                <button
                  type="button"
                  onClick={() => handlePlayerModeChange('teams')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-black transition ${
                    isTeamMode
                      ? 'bg-[#F5C542] text-[#0B1026] shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" /> 2-Team Mode
                </button>
              </div>
            </div>

            {/* Game Mode */}
            <div className="rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              <div className="mb-2 text-xs font-black tracking-widest text-[#F5C542] uppercase">
                Round Format
              </div>
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#070A1A] p-1">
                <button
                  type="button"
                  onClick={() => handleGameModeChange('classic')}
                  className={`rounded-lg py-2 text-xs font-black transition ${
                    !isSpeedMode
                      ? 'bg-[#F5C542] text-[#0B1026] shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  🔤 Classic (20s/30s)
                </button>
                <button
                  type="button"
                  onClick={() => handleGameModeChange('speed')}
                  className={`flex items-center justify-center gap-1 rounded-lg py-2 text-xs font-black transition ${
                    isSpeedMode
                      ? 'bg-amber-400 text-[#0B1026] shadow'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" /> Speed Round (15s)
                </button>
              </div>
            </div>

            {/* Scrambles in Match & Night Pts */}
            <div className="grid grid-cols-2 gap-3">
              <label className="rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3 text-center">
                <span className="block text-[10px] font-black tracking-widest text-slate-400 uppercase">
                  Scrambles in Match
                </span>
                <input
                  type="number"
                  min={1}
                  value={gamesCountInput}
                  onFocus={() => {
                    isEditingGamesCountRef.current = true;
                  }}
                  onChange={(e) => handleGamesCountChange(e.target.value)}
                  onBlur={() => {
                    isEditingGamesCountRef.current = false;
                    const parsed = parseInt(gamesCountInput, 10);
                    if (Number.isNaN(parsed) || parsed < 1) {
                      setGamesCountInput(String(systemGamesCount));
                    } else {
                      setGamesCountInput(String(parsed));
                    }
                  }}
                  className="font-mono-score mt-1.5 w-24 rounded-xl border border-white/15 bg-[#070A1A] px-3 py-2 text-center text-lg font-black text-[#FFE28A] focus:border-[#F5C542] focus:outline-none"
                />
                <span className="mt-1 block text-[10px] text-slate-400">
                  Auto-updates with packs
                </span>
              </label>
              <label className="rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3 text-center">
                <span className="block text-[10px] font-black tracking-widest text-slate-400 uppercase">
                  Night Pts Worth
                </span>
                <input
                  type="number"
                  min={0}
                  value={nightReward}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (!Number.isNaN(v) && v >= 0) {
                      patchData({ nightRewardPoints: v });
                    }
                  }}
                  className="font-mono-score mt-1.5 w-24 rounded-xl border border-white/15 bg-[#070A1A] px-3 py-2 text-center text-lg font-black text-emerald-300 focus:border-emerald-400 focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* RIGHT COLUMN: Pick 5-Pack Game + Participating Players / Teams */}
          <div className="flex flex-col gap-3">
            {/* Pick 5-Pack Scramble Game (yellow = completed full 5-pack) */}
            <div className="space-y-2 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    Pick Scramble Games (5 Each)
                  </span>
                  <p className="text-[11px] text-slate-400">
                    Click 1 or more packs to combine into the upcoming match.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-200">
                    {selectedPackId === 'all'
                      ? `Custom (${filteredItems.length})`
                      : `${selectedPackIds.length} Selected · ${filteredItems.length} Scrambles`}
                  </span>
                  {completedPackIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => patchData({ completedPackIds: [] })}
                      className="text-[10px] font-bold text-slate-400 underline hover:text-white"
                    >
                      Clear Played ({completedPackIds.length})
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {WORD_SCRAMBLE_PACKS.map((p) => {
                  const selectionIndex = selectedPackIds.indexOf(p.id);
                  const isSelected = selectedPackId !== 'all' && selectionIndex >= 0;
                  const isPlayed = completedPackIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handleSelectScramblePack(p.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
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
                            #{selectionIndex + 1}
                          </span>
                        )}
                        <span>{p.title}</span>
                      </span>
                      <span className="shrink-0 text-[10px] font-black uppercase opacity-85">
                        {isPlayed ? '✓ Played' : p.difficulty}
                      </span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => handleSelectScramblePack('all')}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                    selectedPackId === 'all'
                      ? 'border-emerald-400 bg-emerald-500/20 text-white ring-1 ring-emerald-400/60 shadow'
                      : 'border-white/10 bg-[#070A1A]/85 text-slate-300 hover:border-white/30 hover:text-white'
                  }`}
                >
                  <span className="leading-snug">🎲 Custom Filter (All {WORD_SCRAMBLES.length})</span>
                  <span className="shrink-0 text-[10px] font-black uppercase opacity-85">Filter</span>
                </button>
              </div>

              {selectedPackId === 'all' && (
                <div className="space-y-2 border-t border-white/10 pt-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'christmas', 'general'] as ThemeFilter[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => patchData({ themeFilter: t })}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-wider transition ${
                          data.themeFilter === t
                            ? 'bg-[#C81D25] text-white'
                            : 'bg-[#070A1A] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {t === 'all' ? 'All Themes' : t === 'christmas' ? '🎄 Xmas' : '✨ General'}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['all', 'easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => patchData({ difficultyFilter: d })}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase tracking-wider transition ${
                          data.difficultyFilter === d
                            ? 'bg-[#1B7A4E] text-white'
                            : 'bg-[#070A1A] text-slate-300 hover:bg-white/10'
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Teams Roster OR Participating Players */}
            {isTeamMode ? (
              <div className="flex-1 space-y-2.5 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    2-Team Roster ({data.team1Ids.length} vs {data.team2Ids.length})
                  </span>
                  {importSource && (
                    <button
                      type="button"
                      onClick={handleImportTeams}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#F5C542] px-2.5 py-1 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
                    >
                      <Download className="h-3.5 w-3.5" /> Import ({importSource.label})
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={selectedPlayerId}
                    onChange={(e) => setSelectedPlayerId(e.target.value)}
                    className="min-w-[140px] flex-1 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-xs font-semibold text-white"
                  >
                    {state.contestants.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => handleAddToTeam(1)}
                    className="rounded-lg bg-[#C81D25] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#E62E38]"
                  >
                    + {data.team1Name || 'Team One'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddToTeam(2)}
                    className="rounded-lg bg-[#1B7A4E] px-2.5 py-1.5 text-xs font-bold text-white hover:bg-[#25A168]"
                  >
                    + {data.team2Name || 'Team Two'}
                  </button>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {([1, 2] as const).map((t) => {
                    const name = t === 1 ? data.team1Name : data.team2Name;
                    const ids = t === 1 ? data.team1Ids : data.team2Ids;
                    return (
                      <div
                        key={t}
                        className="rounded-xl border border-white/10 bg-[#070A1A]/75 p-2"
                      >
                        <input
                          type="text"
                          value={name}
                          onChange={(e) =>
                            patchData(
                              t === 1
                                ? { team1Name: e.target.value }
                                : { team2Name: e.target.value }
                            )
                          }
                          className="mb-1.5 w-full rounded bg-black/40 px-2 py-1 text-xs font-extrabold text-[#FFE28A] focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-1">
                          {ids.length === 0 ? (
                            <span className="text-[11px] italic text-slate-500">No players yet</span>
                          ) : (
                            ids.map((pid) => {
                              const p = contestantById.get(pid);
                              return (
                                <span
                                  key={pid}
                                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold"
                                >
                                  {p?.name ?? pid}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveFromTeam(t, pid)}
                                    className="text-rose-300 hover:text-rose-100"
                                  >
                                    <X className="h-3 w-3" />
                                  </button>
                                </span>
                              );
                            })
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex-1 space-y-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    Participating Players ({participatingPlayers.length}/{state.contestants.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => patchData({ participatingIds: [] })}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-black transition ${
                      participatingIds.length === 0
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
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
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleStartWordScramble}
          className="w-full rounded-2xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3.5 text-base font-black text-[#0B1026] shadow-xl shadow-[#F5C542]/25 transition hover:brightness-110 active:scale-[0.98]"
        >
          ▶ Start Game
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 text-white">
      {/* INLINE LIVE BUZZ-IN JUDGING BAR */}
      {isLive && activeBuzzInfo && (
        <div className="animate-strike-pop rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E]/35 via-[#141C3A] to-[#C81D25]/30 p-4 shadow-[0_0_32px_rgba(245,197,66,0.4)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-xl text-white shadow-lg"
                style={{ backgroundColor: activeBuzzInfo.color }}
              >
                <BellRing className="h-6 w-6 animate-bounce" />
              </span>
              <div>
                <div className="text-xs font-extrabold tracking-widest text-[#FFE28A] uppercase">
                  🔔 Live Buzz-In!
                </div>
                <div className="text-lg font-black text-white">
                  {activeBuzzInfo.playerName}
                  {activeBuzzInfo.teamLabel && (
                    <span className="ml-1.5 text-sm font-bold text-[#FFE28A]">
                      ({activeBuzzInfo.teamLabel})
                    </span>
                  )}{' '}
                  BUZZED IN!
                </div>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              onClick={() => handleAwardRoundWin(activeBuzzInfo.key, isSpeedMode)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1B7A4E] px-4 py-3 text-sm font-black text-white shadow transition hover:bg-[#25A168]"
            >
              <Check className="h-4 w-4" /> ✓ Correct! (+1 Win &amp; Reveal)
            </button>
            <button
              onClick={handleBuzzWrongPenalty}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#C81D25] px-4 py-3 text-sm font-black text-white shadow transition hover:bg-[#E62E38]"
            >
              <X className="h-4 w-4" /> ✗ Wrong (-{PENALTY_PTS} &amp; Lock Out)
            </button>
            <button
              onClick={handleDismissBuzz}
              className="rounded-xl border border-white/20 bg-white/10 px-3.5 py-3 text-xs font-bold text-slate-200 hover:bg-white/20"
            >
              Dismiss / Re-Arm
            </button>
          </div>
        </div>
      )}

      {/* Compact Top Gameplay Bar (Setup moved to dedicated Setup Screen) */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleReturnToWordSetup}
            title="Return to Setup / Standby"
            className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:border-[#F5C542]/50 hover:text-white"
          >
            ← Setup
          </button>
          <span className="font-mono-score rounded-lg bg-[#F5C542]/15 px-2.5 py-1 font-extrabold text-[#FFE28A]">
            Pack Progress: {data.scramblesCompleted} / {packSize}
          </span>
          {data.lastNightAwardLabel && (
            <span className="inline-flex items-center gap-1 rounded-lg bg-[#1B7A4E]/30 px-2.5 py-1 font-bold text-emerald-200">
              <Crown className="h-3.5 w-3.5 text-[#F5C542]" /> {data.lastNightAwardLabel}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {!data.nightPointsAwarded && (
            <button
              onClick={handleFinishPackNow}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C542]/50 bg-[#F5C542]/15 px-3 py-1.5 text-xs font-extrabold text-[#FFE28A] hover:bg-[#F5C542]/25"
            >
              <Trophy className="h-3.5 w-3.5" />
              Finish Pack &amp; Award +{nightReward} Night Pts
            </button>
          )}
          <button
            onClick={handleNewPack}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" /> New Pack
          </button>
        </div>
      </div>

      {/* Speed Round Rapid-Fire Bar */}
      {isSpeedMode && (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/40 bg-amber-500/10 p-3.5">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-amber-400" />
            <span className="font-mono-score text-lg font-black text-white">
              Streak: {data.speedStreak}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSpeedSolvedNext}
              className="flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white shadow hover:bg-[#25A168]"
            >
              <Check className="h-4 w-4" /> Solved! Next (+Streak &amp; 15s)
            </button>
            <button
              onClick={handleSpeedResetStreak}
              className="flex items-center gap-1 rounded-xl border border-rose-400/40 bg-[#C81D25]/25 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-[#C81D25]/45"
            >
              <X className="h-4 w-4" /> Reset Streak
            </button>
          </div>
        </div>
      )}

      {/* Puzzle Preview, Reveal Scramble CTA & Navigation */}
      <div className="glass-panel gold-border-glow rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <span>
              Scramble{' '}
              <span className="font-mono-score font-bold text-[#F5C542]">
                {filteredItems.length > 0 ? currentIndex + 1 : 0}
              </span>{' '}
              / {filteredItems.length}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase ${
                isReady
                  ? 'bg-amber-500/25 text-amber-200'
                  : isLive
                  ? 'bg-emerald-500/25 text-emerald-200'
                  : 'bg-[#F5C542]/25 text-[#FFE28A]'
              }`}
            >
              {isReady ? '🔒 Get Ready (TV Hidden)' : isLive ? '🟢 Live' : '🏆 Solved'}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handlePrev}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold hover:bg-white/15"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              onClick={handleRandom}
              className="flex items-center gap-1 rounded-xl border border-[#F5C542]/40 bg-[#F5C542]/15 px-3 py-1.5 text-xs font-semibold text-[#FFE28A] hover:bg-[#F5C542]/25"
            >
              <Shuffle className="h-3.5 w-3.5" /> Random
            </button>
            <button
              onClick={handleNext}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold hover:bg-white/15"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* BIG PRE-REVEAL CTA */}
        {isReady && (
          <button
            onClick={handleRevealScramble}
            className="mb-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#1B7A4E] via-[#25A168] to-[#F5C542] px-6 py-4 text-lg font-black tracking-wide text-[#0B1026] shadow-[0_0_30px_rgba(37,161,104,0.45)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <Play className="h-5 w-5 fill-current" />▶ Reveal Scramble &amp; Arm Buzzers!
          </button>
        )}

        {currentItem ? (
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-[#070A1A]/70 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                  {isReady ? 'Secret Scramble (Hidden on TV)' : 'On TV Screen'}
                </span>
                <button
                  onClick={handleReshuffleLetters}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#F5C542]/40 bg-[#F5C542]/15 px-2.5 py-1 text-xs font-bold text-[#FFE28A] hover:bg-[#F5C542]/25"
                >
                  <Dices className="h-3.5 w-3.5" /> Reshuffle
                </button>
              </div>
              {state.mirrorMode && isReady ? (
                <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-dashed border-white/20 bg-black/30 px-3 py-2 text-xs font-semibold text-slate-400">
                  <EyeOff className="h-4 w-4" /> Hidden in Mirror Mode until Revealed
                </div>
              ) : (
                <div className="mt-1.5 text-2xl font-black tracking-wider text-white">
                  {displayedScrambled}
                </div>
              )}
              <div className="mt-1.5 text-xs text-slate-300">
                <span className="font-semibold text-[#F5C542]">Hint:</span> {currentItem.hint}
              </div>
            </div>

            <div className="rounded-xl border border-[#F5C542]/30 bg-[#141C3A]/80 p-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                  Host Answer Key
                </span>
                {state.mirrorMode && !isSolved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/30 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                    <EyeOff className="h-3 w-3" /> Mirror Mode
                  </span>
                )}
              </div>
              {state.mirrorMode && !isSolved ? (
                <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-dashed border-white/20 bg-black/30 px-3 py-2 text-xs font-semibold text-slate-400">
                  <EyeOff className="h-4 w-4" /> Answer hidden while Mirror Mode is ON
                </div>
              ) : (
                <div className="font-display mt-1.5 text-2xl font-extrabold text-[#FFE28A]">
                  {currentItem.answer}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="py-4 text-center text-slate-400">
            No scrambles match the current filters.
          </div>
        )}
      </div>

      {/* Clue & Reveal Controls */}
      <div className="glass-panel flex flex-col gap-2.5 rounded-2xl p-4">
          <div className="text-xs font-bold tracking-widest text-slate-400 uppercase">
            Clue &amp; Reveal Controls
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleToggleHint}
              disabled={isReady}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition disabled:opacity-40 ${
                data.showHint
                  ? 'border-[#F5C542] bg-[#F5C542]/25 text-[#FFE28A]'
                  : 'border-white/15 bg-white/5 text-white hover:bg-white/10'
              }`}
            >
              <Lightbulb className="h-4 w-4" />
              {data.showHint ? 'Hide Hint' : 'Show Hint'}
            </button>
            <button
              onClick={handleRevealNextLetter}
              disabled={!isLive || data.revealedLetterCount >= totalLetters}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/15 px-3 py-2.5 text-xs font-bold text-sky-200 transition hover:bg-sky-500/25 disabled:opacity-40"
            >
              <Type className="h-4 w-4" />
              Letter ({data.revealedLetterCount}/{totalLetters})
            </button>
          </div>

          <button
            onClick={handleRevealAnswer}
            disabled={isSolved}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-4 py-3 text-sm font-black tracking-wide text-[#0B1026] shadow-[0_0_20px_rgba(245,197,66,0.35)] transition hover:brightness-110 disabled:opacity-50"
          >
            {isSolved ? (
              <>
                <Sparkles className="h-4 w-4" /> ANSWER REVEALED
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" /> REVEAL ANSWER
              </>
            )}
          </button>
      </div>

      {/* Manual Award / Lockout Management per Player or Team */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            <Trophy className="h-4 w-4" /> Award Scramble Win ({isTeamMode ? '2-Team' : 'Individual'})
          </div>
          {(data.lockedOutIds?.length ?? 0) > 0 && (
            <button
              onClick={() => patchData({ lockedOutIds: [] })}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold text-slate-200 hover:bg-white/20"
            >
              <Lock className="h-3 w-3" /> Reset Lockouts
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {standings.map((entry) => {
            const isLocked = lockedSet.has(entry.key);
            return (
              <div
                key={entry.key}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 transition ${
                  isLocked
                    ? 'border-rose-500/40 bg-[#C81D25]/15'
                    : 'border-white/15 bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div>
                    <div className="text-sm font-bold text-white">{entry.name}</div>
                    <div className="font-mono-score text-xs text-slate-400">
                      {entry.wins}W • {entry.score} pts
                      {entry.penalties > 0 && (
                        <span className="ml-1 text-rose-400">({entry.penalties} pen)</span>
                      )}
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleAwardRoundWin(entry.key)}
                  className="rounded-lg px-2.5 py-1.5 text-xs font-black text-white shadow transition hover:brightness-110 active:scale-95"
                  style={{ backgroundColor: entry.color }}
                >
                  +1 Win
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export const WordScrambleHost = WordPuzzleHost;
export default WordPuzzleHost;
