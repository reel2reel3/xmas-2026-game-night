import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crown,
  Eye,
  EyeOff,
  Flame,
  Mic,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  UserPlus,
  Users,
  X,
  XOctagon,
  Zap,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import {
  FAMILY_FEUD_ROUNDS,
  FAST_MONEY_SETS,
  type FastMoneySet,
  type FeudRound,
} from '../data/familyFeud';
import { SetupRulesButton } from '../components/SetupRulesButton';
import {
  createDefaultFeudData,
  createEmptyFastMoneyRows,
  getFeudData,
  getMultiplierForRound,
  type FastMoneyRow,
  type FeudGameData,
  type FeudTeamKey,
  type GameViewProps,
} from './FamilyFeudTV';

export const FamilyFeudHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardNightPoints,
}) => {
  const feud = useMemo(() => getFeudData(state.gameData), [state.gameData]);

  const [showTeamSetup, setShowTeamSetup] = useState<boolean>(feud.phase === 'setup');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(state.contestants[0]?.id ?? '');
  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty>('all');

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  useEffect(() => {
    if (!state.contestants.some((c) => c.id === selectedPlayerId)) {
      setSelectedPlayerId(state.contestants[0]?.id ?? '');
    }
  }, [state.contestants, selectedPlayerId]);

  const filteredRounds = useMemo(() => {
    return FAMILY_FEUD_ROUNDS.filter((r) => {
      if (themeFilter !== 'all' && r.theme !== themeFilter) return false;
      if (difficultyFilter !== 'all' && r.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [themeFilter, difficultyFilter]);

  const currentRound: FeudRound = useMemo(
    () => FAMILY_FEUD_ROUNDS.find((r) => r.id === feud.roundId) ?? FAMILY_FEUD_ROUNDS[0],
    [feud.roundId]
  );

  const currentFastMoneySet: FastMoneySet = useMemo(
    () => FAST_MONEY_SETS.find((s) => s.id === feud.fastMoneySetId) ?? FAST_MONEY_SETS[0],
    [feud.fastMoneySetId]
  );

  const patchFeud = (patch: Partial<FeudGameData>) => {
    updateGameData({ feud: { ...feud, ...patch } });
  };

  const teamName = (key: FeudTeamKey | null) =>
    key === 'team1' ? feud.team1Name : key === 'team2' ? feud.team2Name : '';

  const otherTeam = (key: FeudTeamKey): FeudTeamKey => (key === 'team1' ? 'team2' : 'team1');

  const getPlayerName = (id: string | null, fallback: string) => {
    if (!id) return fallback;
    const c = contestantById.get(id);
    return c ? c.name : fallback;
  };

  // === BUZZER GATING SYNC FOR FACE-OFF & SUDDEN DEATH ===
  const isFaceOffBuzzerPhase =
    (feud.phase === 'faceoff' || feud.phase === 'sudden-death') && feud.faceOffFirstTeam === null;

  const isWaitingForStart = isFaceOffBuzzerPhase && feud.faceOffQuestionState === 'hidden';

  const desiredAllowedIds = useMemo(() => {
    if (!isFaceOffBuzzerPhase) return [];
    if (isWaitingForStart) return ['__WAIT_START__'];
    if (!feud.strictFaceOffBuzzer) return [];
    const ids: string[] = [];
    if (feud.faceOffTeam1PlayerId) ids.push(feud.faceOffTeam1PlayerId);
    if (feud.faceOffTeam2PlayerId) ids.push(feud.faceOffTeam2PlayerId);
    return ids;
  }, [
    isFaceOffBuzzerPhase,
    isWaitingForStart,
    feud.strictFaceOffBuzzer,
    feud.faceOffTeam1PlayerId,
    feud.faceOffTeam2PlayerId,
  ]);

  const desiredRestrictionLabel = useMemo(() => {
    const p1 = contestantById.get(feud.faceOffTeam1PlayerId ?? '')?.name ?? feud.team1Name;
    const p2 = contestantById.get(feud.faceOffTeam2PlayerId ?? '')?.name ?? feud.team2Name;

    if (feud.phase === 'faceoff' || feud.phase === 'sudden-death') {
      if (isWaitingForStart) return 'Get Ready! Waiting for Host to reveal question...';
      if (!feud.faceOffFirstTeam) return `${p1} vs. ${p2} — Buzz in!`;
      const firstName = feud.faceOffFirstTeam === 'team1' ? p1 : p2;
      const secondName = feud.faceOffFirstTeam === 'team1' ? p2 : p1;
      if (feud.faceOffFirstRank === null) {
        return `${firstName}'s turn to answer (${teamName(feud.faceOffFirstTeam)})`;
      }
      if (feud.faceOffFirstRank === -1 && feud.faceOffSecondRank === -1) {
        return 'Both players missed — Re-Arm or Next Pair';
      }
      const target =
        feud.faceOffFirstRank === -1 ? 'a miss' : `rank #${feud.faceOffFirstRank + 1}`;
      return `${secondName}'s turn to answer — beat ${target}!`;
    }

    if (feud.phase === 'play-or-pass') {
      return `${teamName(feud.faceOffWinnerTeam)} won Face-Off — PLAY or PASS?`;
    }
    if (feud.phase === 'play') {
      return `${teamName(feud.controllingTeam)} in control (${feud.strikes}/3 strikes)`;
    }
    if (feud.phase === 'steal' && feud.controllingTeam) {
      return `STEAL! ${teamName(otherTeam(feud.controllingTeam))} gets 1 guess!`;
    }
    if (feud.phase === 'round-end') {
      return 'Round complete — ready for Next Round!';
    }
    return '';
  }, [
    feud.phase,
    feud.faceOffFirstTeam,
    feud.faceOffFirstRank,
    feud.faceOffSecondRank,
    feud.faceOffWinnerTeam,
    feud.controllingTeam,
    feud.strikes,
    isWaitingForStart,
    contestantById,
    feud.faceOffTeam1PlayerId,
    feud.faceOffTeam2PlayerId,
    feud.team1Name,
    feud.team2Name,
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

  // === AUTO-DETECT LIVE PHONE BUZZER IN FACE-OFF / SUDDEN DEATH ===
  const lastHandledBuzzerTs = useRef<number>(0);

  useEffect(() => {
    if (!isFaceOffBuzzerPhase || isWaitingForStart) return;
    const active = state.activeBuzzer;
    if (!active || active.timestamp === lastHandledBuzzerTs.current) return;

    let buzzedTeam: FeudTeamKey | null = null;
    if (
      active.contestantId === feud.faceOffTeam1PlayerId ||
      feud.team1PlayerIds.includes(active.contestantId)
    ) {
      buzzedTeam = 'team1';
    } else if (
      active.contestantId === feud.faceOffTeam2PlayerId ||
      feud.team2PlayerIds.includes(active.contestantId)
    ) {
      buzzedTeam = 'team2';
    }

    if (buzzedTeam) {
      lastHandledBuzzerTs.current = active.timestamp;
      patchFeud({
        faceOffFirstTeam: buzzedTeam,
        faceOffQuestionState: 'normal',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.activeBuzzer,
    isFaceOffBuzzerPhase,
    isWaitingForStart,
    feud.faceOffTeam1PlayerId,
    feud.faceOffTeam2PlayerId,
    feud.team1PlayerIds,
    feud.team2PlayerIds,
  ]);

  // === SYNCED FAST MONEY TIMER ===
  const [displaySeconds, setDisplaySeconds] = useState<number>(feud.fastMoneyTimerSeconds);
  const lastFastMoneyTickSecRef = useRef<number | null>(null);

  useEffect(() => {
    if (!feud.fastMoneyTimerRunning || !feud.fastMoneyTimerEndsAt) {
      lastFastMoneyTickSecRef.current = null;
      setDisplaySeconds(feud.fastMoneyTimerSeconds);
      return;
    }
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((feud.fastMoneyTimerEndsAt! - Date.now()) / 1000));
      setDisplaySeconds(remaining);

      if (lastFastMoneyTickSecRef.current !== remaining) {
        lastFastMoneyTickSecRef.current = remaining;
        if (remaining > 10) {
          playSfx('tick');
        } else if (remaining >= 1) {
          playSfx('tick-fast');
        } else {
          patchFeud({
            fastMoneyTimerRunning: false,
            fastMoneyTimerSeconds: 0,
            fastMoneyTimerEndsAt: null,
          });
          playSfx('timer-end');
        }
      }
    };
    tick();
    const interval = window.setInterval(tick, 200);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [feud.fastMoneyTimerRunning, feud.fastMoneyTimerEndsAt]);

  // === TEAM SETUP HELPERS ===
  const handleAddPlayerToTeam = (team: FeudTeamKey) => {
    if (!selectedPlayerId) return;
    const nextT1 = feud.team1PlayerIds.filter((id) => id !== selectedPlayerId);
    const nextT2 = feud.team2PlayerIds.filter((id) => id !== selectedPlayerId);
    if (team === 'team1') nextT1.push(selectedPlayerId);
    else nextT2.push(selectedPlayerId);

    patchFeud({
      team1PlayerIds: nextT1,
      team2PlayerIds: nextT2,
      faceOffTeam1PlayerId: feud.faceOffTeam1PlayerId ?? nextT1[0] ?? null,
      faceOffTeam2PlayerId: feud.faceOffTeam2PlayerId ?? nextT2[0] ?? null,
    });
  };

  const handleRemovePlayerFromTeam = (team: FeudTeamKey, playerId: string) => {
    const nextT1 =
      team === 'team1' ? feud.team1PlayerIds.filter((id) => id !== playerId) : feud.team1PlayerIds;
    const nextT2 =
      team === 'team2' ? feud.team2PlayerIds.filter((id) => id !== playerId) : feud.team2PlayerIds;
    patchFeud({
      team1PlayerIds: nextT1,
      team2PlayerIds: nextT2,
      faceOffTeam1PlayerId:
        feud.faceOffTeam1PlayerId === playerId ? nextT1[0] ?? null : feud.faceOffTeam1PlayerId,
      faceOffTeam2PlayerId:
        feud.faceOffTeam2PlayerId === playerId ? nextT2[0] ?? null : feud.faceOffTeam2PlayerId,
    });
  };

  const pickPairForRound = (roundNum: number, t1Ids = feud.team1PlayerIds, t2Ids = feud.team2PlayerIds) => ({
    p1: t1Ids.length > 0 ? t1Ids[(roundNum - 1) % t1Ids.length] : null,
    p2: t2Ids.length > 0 ? t2Ids[(roundNum - 1) % t2Ids.length] : null,
  });

  const clearRoomBuzzer = () => {
    updateState({ activeBuzzer: null, buzzerQueue: [], buzzerLocked: false });
  };

  const handleStartMatch = () => {
    const pair = pickPairForRound(1);
    const firstRound = filteredRounds[0] ?? FAMILY_FEUD_ROUNDS[0];
    setShowTeamSetup(false);
    updateState({
      gameData: {
        ...(state.gameData || {}),
        gameStarted: true,
        feud: {
          ...feud,
          phase: 'faceoff',
          team1Score: 0,
          team2Score: 0,
          nightTotalAwarded: false,
          roundNumber: 1,
          roundId: firstRound.id,
          usedRoundIds: [firstRound.id],
          multiplier: 1,
          revealedIndices: [],
          unclaimedRevealedIndices: [],
          roundBank: 0,
          strikes: 0,
          roundWinnerTeam: null,
          roundResultMessage: '',
          faceOffQuestionState: 'hidden',
          faceOffTeam1PlayerId: pair.p1,
          faceOffTeam2PlayerId: pair.p2,
          faceOffFirstTeam: null,
          faceOffFirstRank: null,
          faceOffSecondRank: null,
          faceOffWinnerTeam: null,
          controllingTeam: null,
          currentTurnIndex: 0,
        },
      },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
    });
    playSfx('jingle');
  };

  const handleResetMatch = () => {
    clearRoomBuzzer();
    const fresh = createDefaultFeudData();
    patchFeud({
      ...fresh,
      team1Name: feud.team1Name,
      team2Name: feud.team2Name,
      team1PlayerIds: feud.team1PlayerIds,
      team2PlayerIds: feud.team2PlayerIds,
      strictFaceOffBuzzer: feud.strictFaceOffBuzzer,
    });
    setShowTeamSetup(true);
  };

  // === ROUND & FACE-OFF HANDLERS ===
  const handleSelectRound = (roundId: string) => {
    const nextUsed = feud.usedRoundIds.includes(roundId)
      ? feud.usedRoundIds
      : [...feud.usedRoundIds, roundId];
    clearRoomBuzzer();
    const nextPhase =
      feud.phase === 'setup' || feud.phase === 'fast-money' ? 'faceoff' : feud.phase;
    patchFeud({
      roundId,
      usedRoundIds: nextUsed,
      revealedIndices: [],
      unclaimedRevealedIndices: [],
      roundBank: 0,
      strikes: 0,
      roundWinnerTeam: null,
      roundResultMessage: '',
      faceOffQuestionState:
        nextPhase === 'faceoff' || nextPhase === 'sudden-death' ? 'hidden' : 'normal',
      faceOffFirstTeam: null,
      faceOffFirstRank: null,
      faceOffSecondRank: null,
      faceOffWinnerTeam: null,
      controllingTeam: null,
      currentTurnIndex: 0,
      phase: nextPhase,
    });
  };

  const handleStartNextRound = () => {
    const nextNum = feud.roundNumber + 1;
    const nextMult = getMultiplierForRound(nextNum);
    const pair = pickPairForRound(nextNum);
    const unused =
      filteredRounds.find((r) => !feud.usedRoundIds.includes(r.id)) ??
      FAMILY_FEUD_ROUNDS.find((r) => !feud.usedRoundIds.includes(r.id)) ??
      FAMILY_FEUD_ROUNDS[(nextNum - 1) % FAMILY_FEUD_ROUNDS.length];

    clearRoomBuzzer();
    patchFeud({
      phase: 'faceoff',
      roundNumber: nextNum,
      roundId: unused.id,
      usedRoundIds: [...feud.usedRoundIds, unused.id],
      multiplier: nextMult,
      revealedIndices: [],
      unclaimedRevealedIndices: [],
      roundBank: 0,
      strikes: 0,
      roundWinnerTeam: null,
      roundResultMessage: '',
      faceOffQuestionState: 'hidden',
      faceOffTeam1PlayerId: pair.p1,
      faceOffTeam2PlayerId: pair.p2,
      faceOffFirstTeam: null,
      faceOffFirstRank: null,
      faceOffSecondRank: null,
      faceOffWinnerTeam: null,
      controllingTeam: null,
      currentTurnIndex: 0,
    });
    playSfx('reveal');
  };

  const handleStartSuddenDeath = () => {
    const pair = pickPairForRound(feud.roundNumber + 1);
    const unused =
      FAMILY_FEUD_ROUNDS.find((r) => !feud.usedRoundIds.includes(r.id)) ??
      FAMILY_FEUD_ROUNDS[FAMILY_FEUD_ROUNDS.length - 1];
    clearRoomBuzzer();
    patchFeud({
      phase: 'sudden-death',
      roundNumber: feud.roundNumber + 1,
      roundId: unused.id,
      usedRoundIds: [...feud.usedRoundIds, unused.id],
      multiplier: 3,
      revealedIndices: [],
      unclaimedRevealedIndices: [],
      roundBank: 0,
      strikes: 0,
      roundWinnerTeam: null,
      roundResultMessage: '',
      faceOffQuestionState: 'hidden',
      faceOffTeam1PlayerId: pair.p1,
      faceOffTeam2PlayerId: pair.p2,
      faceOffFirstTeam: null,
      faceOffFirstRank: null,
      faceOffSecondRank: null,
      faceOffWinnerTeam: null,
      controllingTeam: null,
    });
    playSfx('drumroll');
  };

  const handleStartFaceOffQuestion = () => {
    clearRoomBuzzer();
    patchFeud({
      faceOffQuestionState: 'spotlight',
      faceOffFirstTeam: null,
      faceOffFirstRank: null,
      faceOffSecondRank: null,
    });
    playSfx('reveal');
  };

  const handleReArmFaceOff = (advancePair: boolean) => {
    clearRoomBuzzer();
    let p1 = feud.faceOffTeam1PlayerId;
    let p2 = feud.faceOffTeam2PlayerId;
    if (advancePair) {
      const idx1 = feud.team1PlayerIds.indexOf(p1 ?? '');
      const idx2 = feud.team2PlayerIds.indexOf(p2 ?? '');
      if (feud.team1PlayerIds.length > 0) {
        p1 = feud.team1PlayerIds[(idx1 + 1) % feud.team1PlayerIds.length];
      }
      if (feud.team2PlayerIds.length > 0) {
        p2 = feud.team2PlayerIds[(idx2 + 1) % feud.team2PlayerIds.length];
      }
    }
    patchFeud({
      faceOffQuestionState: 'normal',
      faceOffTeam1PlayerId: p1,
      faceOffTeam2PlayerId: p2,
      faceOffFirstTeam: null,
      faceOffFirstRank: null,
      faceOffSecondRank: null,
    });
  };

  const awardRoundToTeam = (
    winningTeam: FeudTeamKey,
    bank: number,
    message: string,
    extraPatch: Partial<FeudGameData> = {}
  ) => {
    const nextT1 = winningTeam === 'team1' ? feud.team1Score + bank : feud.team1Score;
    const nextT2 = winningTeam === 'team2' ? feud.team2Score + bank : feud.team2Score;

    const reachedTarget =
      (nextT1 >= feud.targetScore && nextT1 > nextT2) ||
      (nextT2 >= feud.targetScore && nextT2 > nextT1);
    const wonMatch = reachedTarget || feud.phase === 'sudden-death';

    const feudNightPts = Math.max(
      0,
      Math.floor(Number(feud.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0)
    );
    let nextNightAwarded = feud.nightTotalAwarded;
    if (wonMatch && !feud.nightTotalAwarded && !state.funOnly) {
      const winnerKey: FeudTeamKey = nextT2 > nextT1 ? 'team2' : 'team1';
      const roster = winnerKey === 'team1' ? feud.team1PlayerIds : feud.team2PlayerIds;
      if (feudNightPts > 0) {
        awardNightPoints?.(roster, feudNightPts);
      }
      nextNightAwarded = true;
    }

    patchFeud({
      ...extraPatch,
      phase: 'round-end',
      roundBank: bank,
      team1Score: nextT1,
      team2Score: nextT2,
      roundWinnerTeam: winningTeam,
      roundResultMessage: message,
      nightTotalAwarded: nextNightAwarded,
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  // === TILE CLICK HANDLER (PHASE-AWARE OFFICIAL RULES) ===
  const handleTileClick = (idx: number) => {
    const ans = currentRound.answers[idx];
    if (!ans) return;

    // In round-end, clicking flips unclaimed tiles for fun without adding points
    if (feud.phase === 'round-end') {
      if (feud.revealedIndices.includes(idx) || feud.unclaimedRevealedIndices.includes(idx)) return;
      patchFeud({
        unclaimedRevealedIndices: [...feud.unclaimedRevealedIndices, idx],
      });
      playSfx('reveal');
      return;
    }

    if (feud.revealedIndices.includes(idx)) return;
    const pts = ans.points * feud.multiplier;
    const nextRevealed = [...feud.revealedIndices, idx];
    const nextBank = feud.roundBank + pts;

    // 1) SUDDEN DEATH (#1 Answer Only)
    if (feud.phase === 'sudden-death') {
      if (idx !== 0) return;
      const winner: FeudTeamKey =
        feud.faceOffFirstTeam ??
        (feud.team1Score <= feud.team2Score ? 'team1' : 'team2');
      awardRoundToTeam(
        winner,
        pts,
        `⚡ ${teamName(winner)} HIT #1 IN SUDDEN DEATH (+${pts} PTS)!`,
        { revealedIndices: nextRevealed }
      );
      return;
    }

    // 2) FACE-OFF
    if (feud.phase === 'faceoff') {
      const firstTeam: FeudTeamKey = feud.faceOffFirstTeam ?? 'team1';
      const secondTeam = otherTeam(firstTeam);

      // First player's answer
      if (feud.faceOffFirstRank === null) {
        playSfx('ding');
        if (idx === 0) {
          // #1 answer wins Face-Off immediately!
          clearRoomBuzzer();
          patchFeud({
            revealedIndices: nextRevealed,
            roundBank: nextBank,
            faceOffFirstTeam: firstTeam,
            faceOffFirstRank: 0,
            faceOffWinnerTeam: firstTeam,
            phase: 'play-or-pass',
          });
        } else {
          // #2-#8 answer: opposing player gets 1 shot to beat it — auto-reset buzzer
          clearRoomBuzzer();
          patchFeud({
            revealedIndices: nextRevealed,
            roundBank: nextBank,
            faceOffFirstTeam: firstTeam,
            faceOffFirstRank: idx,
          });
        }
        return;
      }

      // Second player's rebuttal answer
      playSfx('ding');
      clearRoomBuzzer();
      const secondWins = feud.faceOffFirstRank === -1 || idx < feud.faceOffFirstRank;
      const winner = secondWins ? secondTeam : firstTeam;
      patchFeud({
        revealedIndices: nextRevealed,
        roundBank: nextBank,
        faceOffSecondRank: idx,
        faceOffWinnerTeam: winner,
        phase: 'play-or-pass',
      });
      return;
    }

    // 3) MAIN PLAY
    if (feud.phase === 'play') {
      const allCleared = nextRevealed.length >= currentRound.answers.length;
      if (allCleared && feud.controllingTeam) {
        awardRoundToTeam(
          feud.controllingTeam,
          nextBank,
          `🎉 ${teamName(feud.controllingTeam)} CLEARED THE BOARD (+${nextBank} PTS)!`,
          {
            revealedIndices: nextRevealed,
            currentTurnIndex: feud.currentTurnIndex + 1,
          }
        );
      } else {
        playSfx('ding');
        patchFeud({
          revealedIndices: nextRevealed,
          roundBank: nextBank,
          currentTurnIndex: feud.currentTurnIndex + 1,
        });
      }
      return;
    }

    // 4) STEAL (1-Answer Steal Succeeds!)
    if (feud.phase === 'steal' && feud.controllingTeam) {
      const stealer = otherTeam(feud.controllingTeam);
      awardRoundToTeam(
        stealer,
        nextBank,
        `🔥 ${teamName(stealer)} STOLE THE BOARD (+${nextBank} PTS)!`,
        { revealedIndices: nextRevealed }
      );
    }
  };

  // === MISS / STRIKE HANDLER ===
  const handleMissOrStrike = () => {
    playSfx('strike');

    if (feud.phase === 'faceoff') {
      const firstTeam: FeudTeamKey = feud.faceOffFirstTeam ?? 'team1';
      // First player missed -> opposing player gets 1 shot — auto-reset buzzer
      if (feud.faceOffFirstRank === null) {
        clearRoomBuzzer();
        patchFeud({
          faceOffFirstTeam: firstTeam,
          faceOffFirstRank: -1,
          strikeOverlayId: feud.strikeOverlayId + 1,
          strikeOverlayCount: 1,
        });
        return;
      }
      // Second player missed
      if (feud.faceOffFirstRank >= 0) {
        // First player had an answer on the board -> first player's team wins Face-Off!
        clearRoomBuzzer();
        patchFeud({
          faceOffSecondRank: -1,
          faceOffWinnerTeam: firstTeam,
          phase: 'play-or-pass',
          strikeOverlayId: feud.strikeOverlayId + 1,
          strikeOverlayCount: 1,
        });
      } else {
        // Both missed! Stay in faceoff so Host can Re-Arm / Next Pair — auto-reset buzzer
        clearRoomBuzzer();
        patchFeud({
          faceOffSecondRank: -1,
          strikeOverlayId: feud.strikeOverlayId + 1,
          strikeOverlayCount: 1,
        });
      }
      return;
    }

    if (feud.phase === 'sudden-death') {
      patchFeud({
        faceOffFirstTeam: feud.faceOffFirstTeam ? otherTeam(feud.faceOffFirstTeam) : null,
        strikeOverlayId: feud.strikeOverlayId + 1,
        strikeOverlayCount: 1,
      });
      return;
    }

    if (feud.phase === 'play') {
      const nextStrikes = Math.min(3, feud.strikes + 1);
      if (nextStrikes >= 3) {
        patchFeud({
          strikes: 3,
          strikeOverlayId: feud.strikeOverlayId + 1,
          strikeOverlayCount: 3,
          phase: 'steal',
        });
      } else {
        patchFeud({
          strikes: nextStrikes,
          strikeOverlayId: feud.strikeOverlayId + 1,
          strikeOverlayCount: nextStrikes,
          currentTurnIndex: feud.currentTurnIndex + 1,
        });
      }
      return;
    }

    if (feud.phase === 'steal' && feud.controllingTeam) {
      // Steal failed -> original controlling team keeps 100% of Round Bank!
      awardRoundToTeam(
        feud.controllingTeam,
        feud.roundBank,
        `🛡️ STEAL BLOCKED! ${teamName(feud.controllingTeam)} KEEPS ${feud.roundBank} PTS!`,
        {
          strikeOverlayId: feud.strikeOverlayId + 1,
          strikeOverlayCount: 1,
        }
      );
    }
  };

  const handlePlayOrPass = (decision: 'play' | 'pass') => {
    if (!feud.faceOffWinnerTeam) return;
    const controller =
      decision === 'play' ? feud.faceOffWinnerTeam : otherTeam(feud.faceOffWinnerTeam);
    patchFeud({
      phase: 'play',
      controllingTeam: controller,
      currentTurnIndex: 0,
      strikes: 0,
    });
    playSfx('reveal');
  };

  const handleRevealUnclaimedAll = () => {
    const remaining = currentRound.answers
      .map((_, i) => i)
      .filter((i) => !feud.revealedIndices.includes(i));
    patchFeud({ unclaimedRevealedIndices: remaining });
    playSfx('reveal');
  };

  // === MATCH WINNER & NIGHT TOTAL AWARD ===
  const leadingTeam: FeudTeamKey = feud.team2Score > feud.team1Score ? 'team2' : 'team1';
  const matchWinnerTeam: FeudTeamKey | null =
    feud.team1Score >= feud.targetScore && feud.team1Score > feud.team2Score
      ? 'team1'
      : feud.team2Score >= feud.targetScore && feud.team2Score > feud.team1Score
      ? 'team2'
      : null;

  const handleFinishMatchAndAward = () => {
    let winningIds: string[] = [];
    let winnerTeam: FeudTeamKey = leadingTeam;

    if (feud.team1Score > feud.team2Score) {
      winnerTeam = 'team1';
      winningIds = feud.team1PlayerIds;
    } else if (feud.team2Score > feud.team1Score) {
      winnerTeam = 'team2';
      winningIds = feud.team2PlayerIds;
    } else {
      winningIds = Array.from(new Set([...feud.team1PlayerIds, ...feud.team2PlayerIds]));
    }

    const feudNightPts = Math.max(
      0,
      Math.floor(Number(feud.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0)
    );
    if (!state.funOnly && !feud.nightTotalAwarded) {
      if (feudNightPts > 0) {
        awardNightPoints?.(winningIds, feudNightPts);
      }
    }

    patchFeud({
      phase: feud.phase === 'fast-money' ? 'fast-money' : 'round-end',
      roundWinnerTeam: winnerTeam,
      nightTotalAwarded: state.funOnly ? feud.nightTotalAwarded : true,
      roundResultMessage: state.funOnly
        ? `🎉 ${teamName(winnerTeam)} WINS! (Fun Only Mode — No Night Points Added)`
        : `🏆 ${teamName(winnerTeam)} WINS! +${feudNightPts} Night ${feudNightPts === 1 ? 'pt' : 'pts'} automatically added to each winning player!`,
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  // === FAST MONEY HELPERS ===
  const handleEnterFastMoney = () => {
    const winner = matchWinnerTeam ?? leadingTeam;
    const roster = winner === 'team1' ? feud.team1PlayerIds : feud.team2PlayerIds;
    const fallbackIds = state.contestants.map((c) => c.id);
    const p1 = roster[0] ?? fallbackIds[0] ?? null;
    const p2 = roster[1] ?? fallbackIds[1] ?? roster[0] ?? null;

    clearRoomBuzzer();
    patchFeud({
      phase: 'fast-money',
      fastMoneyPlayer1Id: feud.fastMoneyPlayer1Id ?? p1,
      fastMoneyPlayer2Id: feud.fastMoneyPlayer2Id ?? p2,
      fastMoneyActivePlayer: 1,
      fastMoneyHideP1: false,
      fastMoneyTimerSeconds: 20,
      fastMoneyTimerRunning: false,
      fastMoneyTimerEndsAt: null,
    });
    playSfx('jingle');
  };

  const updateFastMoneyRow = (idx: number, patch: Partial<FastMoneyRow>) => {
    const next = feud.fastMoneyRows.map((row, i) => (i === idx ? { ...row, ...patch } : row));
    patchFeud({ fastMoneyRows: next });
  };

  const fastMoneyTotals = useMemo(() => {
    const p1 = feud.fastMoneyRows.reduce(
      (sum, r) => sum + (r.p1Revealed ? Number(r.p1Points) || 0 : 0),
      0
    );
    const p2 = feud.fastMoneyRows.reduce(
      (sum, r) => sum + (r.p2Revealed ? Number(r.p2Points) || 0 : 0),
      0
    );
    return { p1, p2, combined: p1 + p2 };
  }, [feud.fastMoneyRows]);

  const handleStartFastMoneyTimer = (seconds?: number) => {
    const baseSec =
      seconds ?? (displaySeconds > 0 ? displaySeconds : feud.fastMoneyActivePlayer === 1 ? 20 : 25);
    patchFeud({
      fastMoneyTimerSeconds: baseSec,
      fastMoneyTimerRunning: true,
      fastMoneyTimerEndsAt: Date.now() + baseSec * 1000,
    });
    playSfx('tick');
  };

  const handleDuplicateBuzzer = () => {
    patchFeud({ fastMoneyDuplicateId: feud.fastMoneyDuplicateId + 1 });
    playSfx('wrong');
  };

  const activeRoster =
    feud.controllingTeam === 'team1'
      ? feud.team1PlayerIds
      : feud.controllingTeam === 'team2'
      ? feud.team2PlayerIds
      : [];
  const activePlayerUpId =
    activeRoster.length > 0 ? activeRoster[feud.currentTurnIndex % activeRoster.length] : null;

  const gameStarted = state.gameData?.gameStarted === true;
  const feudNightPts = feud.nightPointsWorth ?? state.defaultNightPoints ?? 1;

  const handleReturnToFeudSetup = () => {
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
      <div className="glass-panel relative mx-auto max-w-2xl space-y-5 rounded-3xl border border-[#F5C542]/35 p-6 shadow-2xl">
        <SetupRulesButton gameId="family-feud" showRulesOnTV={Boolean(state.showRules)} />
        <div className="text-center">
          <div className="text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
            Family Feud Setup
          </div>
          <h2 className="font-display mt-1 text-3xl font-black text-white">
            Ready to Play?
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Assign players to each team and set Night Pts — TV stays on &ldquo;Get Ready&rdquo; until you hit Start Game.
          </p>
        </div>

        <div className="mx-auto max-w-xs">
          <label className="block rounded-2xl border border-white/10 bg-[#0B1026]/75 p-3 text-center">
            <span className="block text-[10px] font-black tracking-widest text-slate-400 uppercase">
              Night Pts Worth (Per Winning Player)
            </span>
            <input
              type="number"
              min={0}
              value={feudNightPts}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (!Number.isNaN(v) && v >= 0) {
                  patchFeud({ nightPointsWorth: v });
                }
              }}
              aria-label="Family Feud Night Points Worth"
              className="font-mono-score mt-1.5 w-24 rounded-xl border border-white/15 bg-[#070A1A] px-3 py-2 text-center text-lg font-black text-emerald-300 focus:border-emerald-400 focus:outline-none"
            />
          </label>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <UserPlus className="h-4 w-4 text-[#F5C542]" />
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="min-w-[180px] flex-1 rounded-lg border border-white/15 bg-[#070A1A] px-3 py-2 text-xs font-bold text-white"
            >
              {state.contestants.map((c) => {
                const status = feud.team1PlayerIds.includes(c.id)
                  ? `(${feud.team1Name})`
                  : feud.team2PlayerIds.includes(c.id)
                  ? `(${feud.team2Name})`
                  : '(Unassigned)';
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} — {status}
                  </option>
                );
              })}
            </select>
            <button
              onClick={() => handleAddPlayerToTeam('team1')}
              className="rounded-lg bg-[#C81D25] px-3 py-2 text-xs font-black text-white hover:bg-[#E62E38]"
            >
              + {feud.team1Name}
            </button>
            <button
              onClick={() => handleAddPlayerToTeam('team2')}
              className="rounded-lg bg-[#1B7A4E] px-3 py-2 text-xs font-black text-white hover:bg-[#25A168]"
            >
              + {feud.team2Name}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-[#C81D25]/45 bg-[#070A1A]/80 p-3">
              <input
                type="text"
                value={feud.team1Name}
                onChange={(e) => patchFeud({ team1Name: e.target.value })}
                className="mb-2 w-full rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1 text-xs font-black text-white focus:border-[#F5C542] focus:outline-none"
                placeholder="Team One Name"
              />
              <div className="flex min-h-[28px] flex-wrap gap-1.5">
                {feud.team1PlayerIds.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players yet</span>
                ) : (
                  feud.team1PlayerIds.map((pid) => (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#C81D25]/50 bg-[#C81D25]/20 px-2 py-0.5 text-xs font-bold text-white"
                    >
                      {getPlayerName(pid, pid)}
                      <button
                        onClick={() => handleRemovePlayerFromTeam('team1', pid)}
                        className="text-red-300 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-[#1B7A4E]/45 bg-[#070A1A]/80 p-3">
              <input
                type="text"
                value={feud.team2Name}
                onChange={(e) => patchFeud({ team2Name: e.target.value })}
                className="mb-2 w-full rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1 text-xs font-black text-white focus:border-[#F5C542] focus:outline-none"
                placeholder="Team Two Name"
              />
              <div className="flex min-h-[28px] flex-wrap gap-1.5">
                {feud.team2PlayerIds.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players yet</span>
                ) : (
                  feud.team2PlayerIds.map((pid) => (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#1B7A4E]/50 bg-[#1B7A4E]/20 px-2 py-0.5 text-xs font-bold text-white"
                    >
                      {getPlayerName(pid, pid)}
                      <button
                        onClick={() => handleRemovePlayerFromTeam('team2', pid)}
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

        <button
          onClick={handleStartMatch}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3.5 text-base font-black text-[#0B1026] shadow-xl shadow-[#F5C542]/25 transition hover:brightness-110 active:scale-[0.98]"
        >
          <Play className="h-5 w-5 fill-current" /> Start Game (Round 1 Face-Off)
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* === SLIM LIVE PLAY HEADER + MATCH SCOREBOARD === */}
      <div className="glass-panel rounded-2xl p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-gold-gradient">
            Family Feud
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handleReturnToFeudSetup}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
              title="Return to Setup / Standby"
            >
              ← Setup
            </button>
            <button
              onClick={handleEnterFastMoney}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-black transition ${
                feud.phase === 'fast-money'
                  ? 'bg-[#C81D25] text-white'
                  : 'border border-white/15 bg-[#0B1026] text-slate-200 hover:border-[#F5C542]'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              Fast Money
            </button>
            <button
              onClick={handleFinishMatchAndAward}
              disabled={!state.funOnly && feud.nightTotalAwarded}
              className="flex items-center gap-1 rounded-lg bg-[#1B7A4E] px-3 py-1.5 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-50"
              title="Finish match and automatically award Night Points to winning team"
            >
              <Trophy className="h-3.5 w-3.5 text-[#FFE28A]" />
              {state.funOnly
                ? 'Finish (Fun)'
                : feud.nightTotalAwarded
                ? `+${feudNightPts} Awarded`
                : `Finish & Award +${feudNightPts}`}
            </button>
            <button
              onClick={handleResetMatch}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#0B1026] px-2 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
              title="Reset Match"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Dedicated Match Scoreboard Strip */}
        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {/* Team One Score */}
          <div className="flex items-center justify-between rounded-xl border border-[#C81D25]/50 bg-[#0B1026]/85 px-3.5 py-2">
            <p className="truncate text-xs font-black text-red-300 uppercase">🔴 {feud.team1Name}</p>
            <p className="font-mono-score text-2xl font-black text-white">{feud.team1Score}</p>
          </div>

          {/* Round & Multiplier Control */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-3 py-2">
            <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
              Round {feud.roundNumber} • Bank:{' '}
              <strong className="text-[#F5C542]">{feud.roundBank}</strong>
            </span>
            <div className="mt-1 flex items-center gap-1">
              {([1, 2, 3] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => patchFeud({ multiplier: m })}
                  className={`rounded px-2.5 py-0.5 font-mono-score text-xs font-black ${
                    feud.multiplier === m
                      ? 'bg-[#F5C542] text-[#0B1026]'
                      : 'bg-white/10 text-slate-300 hover:text-white'
                  }`}
                >
                  {m}×
                </button>
              ))}
            </div>
          </div>

          {/* Team Two Score */}
          <div className="flex items-center justify-between rounded-xl border border-[#1B7A4E]/50 bg-[#0B1026]/85 px-3.5 py-2">
            <p className="truncate text-xs font-black text-emerald-300 uppercase">🟢 {feud.team2Name}</p>
            <p className="font-mono-score text-2xl font-black text-white">{feud.team2Score}</p>
          </div>
        </div>
      </div>

      {/* === COLLAPSIBLE TEAM SETUP PANEL === */}
      {showTeamSetup && (
        <div className="glass-card rounded-2xl border border-[#F5C542]/45 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-black tracking-widest text-[#F5C542] uppercase">
              <Swords className="h-4 w-4" /> Team One vs. Team Two Roster Setup
            </span>
            {feud.phase === 'setup' && (
              <button
                onClick={handleStartMatch}
                className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-5 py-2 text-xs font-black text-[#0B1026] shadow-lg hover:brightness-110"
              >
                <Play className="h-4 w-4 fill-current" /> Start Match (Round 1 Face-Off)
              </button>
            )}
          </div>

          {/* Player Assignment Dropdown + Add Buttons */}
          <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#070A1A]/85 p-3">
            <UserPlus className="h-4 w-4 text-[#F5C542]" />
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="min-w-[200px] flex-1 rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-white"
            >
              {state.contestants.map((c) => {
                const status = feud.team1PlayerIds.includes(c.id)
                  ? `(${feud.team1Name})`
                  : feud.team2PlayerIds.includes(c.id)
                  ? `(${feud.team2Name})`
                  : '(Unassigned)';
                return (
                  <option key={c.id} value={c.id}>
                    {c.name} — {status}
                  </option>
                );
              })}
            </select>
            <button
              onClick={() => handleAddPlayerToTeam('team1')}
              className="rounded-lg bg-[#C81D25] px-3.5 py-2 text-xs font-black text-white hover:bg-[#E62E38]"
            >
              + Add to {feud.team1Name}
            </button>
            <button
              onClick={() => handleAddPlayerToTeam('team2')}
              className="rounded-lg bg-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white hover:bg-[#25A168]"
            >
              + Add to {feud.team2Name}
            </button>
          </div>

          {/* Editable Names + Roster Chips */}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {/* Team One */}
            <div className="rounded-xl border border-[#C81D25]/45 bg-[#0B1026]/80 p-3">
              <input
                type="text"
                value={feud.team1Name}
                onChange={(e) => patchFeud({ team1Name: e.target.value })}
                className="mb-2 w-full rounded-lg border border-white/15 bg-[#070A1A] px-3 py-1.5 text-sm font-black text-white focus:border-[#F5C542] focus:outline-none"
                placeholder="Team One Name"
              />
              <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                {feud.team1PlayerIds.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players assigned yet</span>
                ) : (
                  feud.team1PlayerIds.map((pid) => (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#C81D25]/50 bg-[#C81D25]/20 px-2.5 py-1 text-xs font-bold text-white"
                    >
                      {getPlayerName(pid, pid)}
                      <button
                        onClick={() => handleRemovePlayerFromTeam('team1', pid)}
                        className="text-red-300 hover:text-white"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>

            {/* Team Two */}
            <div className="rounded-xl border border-[#1B7A4E]/45 bg-[#0B1026]/80 p-3">
              <input
                type="text"
                value={feud.team2Name}
                onChange={(e) => patchFeud({ team2Name: e.target.value })}
                className="mb-2 w-full rounded-lg border border-white/15 bg-[#070A1A] px-3 py-1.5 text-sm font-black text-white focus:border-[#F5C542] focus:outline-none"
                placeholder="Team Two Name"
              />
              <div className="flex flex-wrap gap-1.5 min-h-[32px]">
                {feud.team2PlayerIds.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players assigned yet</span>
                ) : (
                  feud.team2PlayerIds.map((pid) => (
                    <span
                      key={pid}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#1B7A4E]/50 bg-[#1B7A4E]/20 px-2.5 py-1 text-xs font-bold text-white"
                    >
                      {getPlayerName(pid, pid)}
                      <button
                        onClick={() => handleRemovePlayerFromTeam('team2', pid)}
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

      {/* === FAST MONEY HOST CONTROLS === */}
      {feud.phase === 'fast-money' ? (
        <div className="flex flex-col gap-4">
          <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={feud.fastMoneySetId}
                onChange={(e) =>
                  patchFeud({
                    fastMoneySetId: e.target.value,
                    fastMoneyRows: createEmptyFastMoneyRows(),
                  })
                }
                className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-white"
              >
                {FAST_MONEY_SETS.map((set) => (
                  <option key={set.id} value={set.id}>
                    {set.title}
                  </option>
                ))}
              </select>

              <button
                onClick={() =>
                  patchFeud({
                    fastMoneyActivePlayer: 1,
                    fastMoneyHideP1: false,
                    fastMoneyTimerSeconds: 20,
                    fastMoneyTimerRunning: false,
                    fastMoneyTimerEndsAt: null,
                  })
                }
                className={`rounded-lg px-3 py-2 text-xs font-black ${
                  feud.fastMoneyActivePlayer === 1
                    ? 'bg-[#F5C542] text-[#0B1026]'
                    : 'bg-[#0B1026] text-slate-300 border border-white/15'
                }`}
              >
                Player 1 (20s)
              </button>
              <button
                onClick={() =>
                  patchFeud({
                    fastMoneyActivePlayer: 2,
                    fastMoneyTimerSeconds: 25,
                    fastMoneyTimerRunning: false,
                    fastMoneyTimerEndsAt: null,
                  })
                }
                className={`rounded-lg px-3 py-2 text-xs font-black ${
                  feud.fastMoneyActivePlayer === 2
                    ? 'bg-[#1B7A4E] text-white'
                    : 'bg-[#0B1026] text-slate-300 border border-white/15'
                }`}
              >
                Player 2 (25s)
              </button>

              <button
                onClick={() => patchFeud({ fastMoneyHideP1: !feud.fastMoneyHideP1 })}
                className={`flex items-center gap-1 rounded-lg border px-3 py-2 text-xs font-bold ${
                  feud.fastMoneyHideP1
                    ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                    : 'border-white/15 bg-[#0B1026] text-slate-300'
                }`}
              >
                {feud.fastMoneyHideP1 ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {feud.fastMoneyHideP1 ? 'Show P1 Answers' : 'Hide P1 Answers'}
              </button>

              <button
                onClick={handleDuplicateBuzzer}
                className="flex items-center gap-1 rounded-lg bg-[#C81D25] px-3 py-2 text-xs font-black text-white hover:bg-[#E62E38]"
              >
                <AlertTriangle className="h-3.5 w-3.5" /> Duplicate “UH-OH!”
              </button>
            </div>

            {/* Timer Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-3 py-1.5">
                <Timer className="h-4 w-4 text-[#F5C542]" />
                <span className="font-mono-score text-lg font-black text-[#F5C542]">
                  {displaySeconds}s
                </span>
              </div>
              {feud.fastMoneyTimerRunning ? (
                <button
                  onClick={() =>
                    patchFeud({
                      fastMoneyTimerSeconds: displaySeconds,
                      fastMoneyTimerRunning: false,
                      fastMoneyTimerEndsAt: null,
                    })
                  }
                  className="flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-2 text-xs font-black text-[#0B1026]"
                >
                  <Pause className="h-3.5 w-3.5" /> Pause
                </button>
              ) : (
                <button
                  onClick={() => handleStartFastMoneyTimer()}
                  className="flex items-center gap-1 rounded-lg bg-[#1B7A4E] px-3 py-2 text-xs font-black text-white"
                >
                  <Play className="h-3.5 w-3.5" /> Start
                </button>
              )}
              <button
                onClick={() =>
                  patchFeud({
                    fastMoneyTimerSeconds: feud.fastMoneyActivePlayer === 1 ? 20 : 25,
                    fastMoneyTimerRunning: false,
                    fastMoneyTimerEndsAt: null,
                  })
                }
                className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-2 text-xs font-bold text-slate-300"
              >
                Reset
              </button>
            </div>
          </div>

          {/* Fast Money Player Selectors */}
          <div className="glass-card grid grid-cols-1 gap-3 rounded-2xl p-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-xs font-bold text-[#FFE28A]">
              <span>1️⃣ Player 1:</span>
              <select
                value={feud.fastMoneyPlayer1Id ?? ''}
                onChange={(e) => patchFeud({ fastMoneyPlayer1Id: e.target.value || null })}
                className="flex-1 rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-bold text-white"
              >
                <option value="">(Player 1)</option>
                {state.contestants.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <span>2️⃣ Player 2:</span>
              <select
                value={feud.fastMoneyPlayer2Id ?? ''}
                onChange={(e) => patchFeud({ fastMoneyPlayer2Id: e.target.value || null })}
                className="flex-1 rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-bold text-white"
              >
                <option value="">(Player 2)</option>
                {state.contestants.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* 5 Fast Money Questions */}
          <div className="flex flex-col gap-3">
            {currentFastMoneySet.questions.map((q, idx) => {
              const row = feud.fastMoneyRows[idx];
              const isP1 = feud.fastMoneyActivePlayer === 1;
              return (
                <div key={idx} className="glass-panel rounded-2xl p-4">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#FFE28A]">
                      Q{idx + 1}: {q.question}
                    </p>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => {
                          const next = !row.p1Revealed;
                          updateFastMoneyRow(idx, { p1Revealed: next });
                          if (next) playSfx(row.p1Points > 0 ? 'ding' : 'wrong');
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-black uppercase ${
                          row.p1Revealed
                            ? 'bg-slate-700 text-slate-200'
                            : 'bg-[#F5C542] text-[#0B1026]'
                        }`}
                      >
                        {row.p1Revealed ? 'Hide P1' : 'Reveal P1'}
                      </button>
                      <button
                        onClick={() => {
                          const next = !row.p2Revealed;
                          updateFastMoneyRow(idx, { p2Revealed: next });
                          if (next) {
                            playSfx(row.p2Points > 0 ? 'ding' : 'wrong');
                            if (fastMoneyTotals.combined + row.p2Points >= feud.fastMoneyGoal) {
                              triggerConfetti();
                            }
                          }
                        }}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-black uppercase ${
                          row.p2Revealed
                            ? 'bg-slate-700 text-slate-200'
                            : 'bg-[#1B7A4E] text-white'
                        }`}
                      >
                        {row.p2Revealed ? 'Hide P2' : 'Reveal P2'}
                      </button>
                    </div>
                  </div>

                  {/* Quick-pick answers for active player */}
                  {!state.mirrorMode ? (
                    <div className="mb-2.5 flex flex-wrap gap-1.5">
                      {q.answers.map((a, aIdx) => (
                        <button
                          key={aIdx}
                          onClick={() =>
                            updateFastMoneyRow(
                              idx,
                              isP1
                                ? { p1Text: a.text, p1Points: a.points }
                                : { p2Text: a.text, p2Points: a.points }
                            )
                          }
                          className="rounded-lg border border-white/15 bg-[#0B1026] px-2 py-1 text-[11px] font-semibold text-slate-200 hover:border-[#F5C542]"
                        >
                          {a.text} ({a.points})
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="mb-2 text-xs italic text-slate-400">
                      Survey key hidden (Mirror Mode active)
                    </p>
                  )}

                  {/* P1 & P2 Inputs */}
                  <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                    <div className="grid grid-cols-[1fr_72px] gap-1.5">
                      <input
                        type="text"
                        value={row.p1Text}
                        onChange={(e) => updateFastMoneyRow(idx, { p1Text: e.target.value })}
                        placeholder="P1 answer..."
                        className="rounded-lg border border-[#F5C542]/30 bg-[#070A1A] px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.p1Points}
                        onChange={(e) =>
                          updateFastMoneyRow(idx, {
                            p1Points: Math.max(0, parseInt(e.target.value, 10) || 0),
                          })
                        }
                        className="rounded-lg border border-[#F5C542]/30 bg-[#070A1A] px-2 py-1.5 font-mono-score text-xs font-bold text-[#F5C542]"
                      />
                    </div>
                    <div className="grid grid-cols-[1fr_72px] gap-1.5">
                      <input
                        type="text"
                        value={row.p2Text}
                        onChange={(e) => updateFastMoneyRow(idx, { p2Text: e.target.value })}
                        placeholder="P2 answer..."
                        className="rounded-lg border border-[#25A168]/30 bg-[#070A1A] px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={row.p2Points}
                        onChange={(e) =>
                          updateFastMoneyRow(idx, {
                            p2Points: Math.max(0, parseInt(e.target.value, 10) || 0),
                          })
                        }
                        className="rounded-lg border border-[#25A168]/30 bg-[#070A1A] px-2 py-1.5 font-mono-score text-xs font-bold text-[#25A168]"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Fast Money Footer */}
          <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
            <span className="text-sm font-bold text-white">
              Combined Total:{' '}
              <strong className="font-mono-score text-lg text-[#F5C542]">
                {fastMoneyTotals.combined}
              </strong>{' '}
              / {feud.fastMoneyGoal}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => patchFeud({ fastMoneyRows: createEmptyFastMoneyRows() })}
                className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-slate-300"
              >
                Clear Board
              </button>
              <button
                onClick={() => patchFeud({ phase: 'round-end' })}
                className="rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-slate-200"
              >
                Back to Match
              </button>
              <button
                onClick={handleFinishMatchAndAward}
                disabled={!state.funOnly && feud.nightTotalAwarded}
                className="rounded-xl bg-[#F5C542] px-4 py-2 text-xs font-black text-[#0B1026] disabled:opacity-50"
              >
                {state.funOnly
                  ? '🎉 Fun Only — No Night Pts'
                  : feud.nightTotalAwarded
                  ? '✅ +5 Night Pts Awarded'
                  : 'Award +5 Night Pts'}
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* === MAIN TV-SHOW GAMEPLAY CONTROLS === */
        <>
          {(feud.phase === 'faceoff' || feud.phase === 'sudden-death') && (() => {
            const isHidden = feud.faceOffQuestionState === 'hidden';
            const isWaitingForBuzz = !isHidden && !feud.faceOffFirstTeam;
            const isWaitingForFirstAnswer =
              !isHidden && Boolean(feud.faceOffFirstTeam) && feud.faceOffFirstRank === null;
            const isBothMissed =
              !isHidden &&
              Boolean(feud.faceOffFirstTeam) &&
              feud.faceOffFirstRank === -1 &&
              feud.faceOffSecondRank === -1;
            const isWaitingForRebuttal =
              !isHidden &&
              Boolean(feud.faceOffFirstTeam) &&
              feud.faceOffFirstRank !== null &&
              !isBothMissed;

            const firstTeamObj = feud.faceOffFirstTeam;
            const secondTeamObj = firstTeamObj ? otherTeam(firstTeamObj) : null;
            const firstPlayerName =
              firstTeamObj === 'team1'
                ? getPlayerName(feud.faceOffTeam1PlayerId, feud.team1Name)
                : getPlayerName(feud.faceOffTeam2PlayerId, feud.team2Name);
            const secondPlayerName =
              secondTeamObj === 'team1'
                ? getPlayerName(feud.faceOffTeam1PlayerId, feud.team1Name)
                : getPlayerName(feud.faceOffTeam2PlayerId, feud.team2Name);

            const statusText = isHidden
              ? 'Step 1 · Reveal Question'
              : isWaitingForBuzz
              ? 'Step 2 · Waiting for Buzz'
              : isWaitingForFirstAnswer
              ? `Step 3 · ${teamName(firstTeamObj)} Answers`
              : isBothMissed
              ? 'Step 4 · Both Missed — Re-Arm'
              : `Step 4 · ${teamName(secondTeamObj)} Rebuttal`;

            return (
              <div className="glass-panel space-y-3 rounded-2xl border-2 border-[#F5C542]/60 p-4">
                {/* 1. Compact Header: Phase + Live Step Pill + Next Pair */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Mic className="h-4 w-4 text-[#F5C542]" />
                    <h3 className="text-sm font-black tracking-wide text-[#FFE28A] uppercase">
                      {feud.phase === 'sudden-death'
                        ? 'Sudden Death (3× • #1 Only)'
                        : `Round ${feud.roundNumber} Face-Off (${feud.multiplier}×)`}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                        isHidden
                          ? 'bg-[#F5C542]/20 text-[#FFE28A]'
                          : isWaitingForBuzz
                          ? 'animate-pulse bg-emerald-500/25 text-emerald-300'
                          : isWaitingForFirstAnswer
                          ? 'bg-sky-500/25 text-sky-200'
                          : isBothMissed
                          ? 'bg-amber-500/25 text-amber-200'
                          : 'animate-pulse bg-[#F5C542] text-[#0B1026]'
                      }`}
                    >
                      {statusText}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      title="Only let the 2 players currently facing off buzz in"
                      className="flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-slate-400 hover:text-slate-200"
                    >
                      <input
                        type="checkbox"
                        checked={feud.strictFaceOffBuzzer}
                        onChange={(e) => patchFeud({ strictFaceOffBuzzer: e.target.checked })}
                        className="h-3.5 w-3.5 accent-[#F5C542]"
                      />
                      Lock Buzzers to Pair
                    </label>
                    <button
                      onClick={() => handleReArmFaceOff(true)}
                      className="rounded-lg border border-[#F5C542]/40 bg-[#0B1026] px-2.5 py-1 text-[11px] font-bold text-[#FFE28A] hover:bg-[#F5C542]/15"
                    >
                      Next Pair →
                    </button>
                  </div>
                </div>

                {/* 2. Hero Question Box (Front & Center for the Host to Read!) */}
                <div
                  className={`rounded-2xl border px-4 py-3 text-center transition ${
                    isHidden
                      ? 'border-[#F5C542]/35 bg-[#070A1A]/90'
                      : 'border-emerald-400/50 bg-emerald-950/25'
                  }`}
                >
                  <div className="mb-1 text-[10px] font-black tracking-[0.2em] text-slate-400 uppercase">
                    {isHidden
                      ? 'Read Question Out Loud (Hidden on TV)'
                      : 'Live on TV'}
                  </div>
                  {state.mirrorMode && isHidden ? (
                    <p className="text-sm italic text-slate-400">
                      Question masked in Mirror Mode until you press Start.
                    </p>
                  ) : (
                    <p className="font-display text-xl font-black leading-snug text-white sm:text-2xl">
                      “{currentRound.question}”
                    </p>
                  )}

                  {/* Compact Inline Matchup Bar */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 border-t border-white/10 pt-2.5">
                    <select
                      value={feud.faceOffTeam1PlayerId ?? ''}
                      onChange={(e) => patchFeud({ faceOffTeam1PlayerId: e.target.value || null })}
                      aria-label={`${feud.team1Name} player`}
                      className="rounded-lg border border-[#C81D25]/60 bg-[#0B1026] px-2.5 py-1 text-xs font-extrabold text-red-200 focus:border-[#F5C542] focus:outline-none"
                    >
                      <option value="">{feud.team1Name} Player</option>
                      {state.contestants.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <span className="text-[10px] font-black tracking-widest text-[#F5C542] uppercase">
                      vs
                    </span>
                    <select
                      value={feud.faceOffTeam2PlayerId ?? ''}
                      onChange={(e) => patchFeud({ faceOffTeam2PlayerId: e.target.value || null })}
                      aria-label={`${feud.team2Name} player`}
                      className="rounded-lg border border-[#1B7A4E]/60 bg-[#0B1026] px-2.5 py-1 text-xs font-extrabold text-emerald-200 focus:border-[#F5C542] focus:outline-none"
                    >
                      <option value="">{feud.team2Name} Player</option>
                      {state.contestants.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 3. Clear Action Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={handleStartFaceOffQuestion}
                      className={`flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-black transition active:scale-95 ${
                        isHidden
                          ? 'bg-[#F5C542] text-[#0B1026] shadow-lg shadow-[#F5C542]/30 hover:bg-[#FFE28A]'
                          : 'border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Play className="h-4 w-4 fill-current" />
                      {isHidden ? 'Reveal & Unlock Buzzers' : 'Re-Show on TV'}
                    </button>

                    <button
                      onClick={() =>
                        patchFeud({
                          faceOffFirstTeam: 'team1',
                          faceOffQuestionState: 'normal',
                        })
                      }
                      className={`rounded-xl px-4 py-2.5 text-xs font-black transition ${
                        feud.faceOffFirstTeam === 'team1'
                          ? 'bg-[#F5C542] text-[#0B1026] ring-2 ring-[#FFE28A]'
                          : 'bg-[#C81D25] text-white hover:bg-[#E62E38]'
                      }`}
                    >
                      {feud.team1Name} Buzzed
                    </button>

                    <button
                      onClick={() =>
                        patchFeud({
                          faceOffFirstTeam: 'team2',
                          faceOffQuestionState: 'normal',
                        })
                      }
                      className={`rounded-xl px-4 py-2.5 text-xs font-black transition ${
                        feud.faceOffFirstTeam === 'team2'
                          ? 'bg-[#F5C542] text-[#0B1026] ring-2 ring-[#FFE28A]'
                          : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
                      }`}
                    >
                      {feud.team2Name} Buzzed
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={handleMissOrStrike}
                      disabled={!feud.faceOffFirstTeam}
                      className="flex items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#E62E38] to-[#991118] px-4 py-2.5 text-xs font-black text-white transition hover:brightness-110 disabled:opacity-35"
                    >
                      <XOctagon className="h-4 w-4" /> Miss (X)
                    </button>
                    <button
                      onClick={() => handleReArmFaceOff(false)}
                      className="rounded-xl border border-white/15 bg-[#0B1026] px-3 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
                    >
                      Re-Arm
                    </button>
                  </div>
                </div>

                {/* Step-by-Step Host Action Callout */}
                <div
                  className={`rounded-xl border px-3.5 py-2 text-xs font-bold ${
                    isWaitingForRebuttal
                      ? 'border-[#FFE28A] bg-[#F5C542]/15 text-[#FFE28A]'
                      : isBothMissed
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                      : isWaitingForFirstAnswer
                      ? 'border-sky-400/45 bg-sky-500/10 text-sky-200'
                      : 'border-white/10 bg-[#070A1A]/70 text-slate-300'
                  }`}
                >
                  {isHidden
                    ? 'STEP 1: Read the question out loud, then click "Reveal & Unlock Buzzers".'
                    : isWaitingForBuzz
                    ? 'STEP 2: Waiting for buzz-in (phone buzzer or click a team button above).'
                    : isWaitingForFirstAnswer
                    ? `STEP 3: ${firstPlayerName} (${teamName(firstTeamObj)}) buzzed first — click their matching answer on the board below, or click Miss (X).`
                    : isBothMissed
                    ? 'STEP 4: Both players missed! Click Re-Arm to try again, or Next Pair →.'
                    : `STEP 4 — ${secondPlayerName} (${teamName(secondTeamObj)})'S TURN: Try to beat ${
                        feud.faceOffFirstRank === -1 ? 'a miss' : `rank #${(feud.faceOffFirstRank ?? 0) + 1}`
                      }! Click their matching answer below, or click Miss (X). Higher answer wins Play or Pass!`}
                </div>
              </div>
            );
          })()}

          {feud.phase === 'play-or-pass' && (
            <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#FFE28A] p-4">
              <div className="flex items-center gap-2.5">
                <Crown className="h-6 w-6 text-[#F5C542]" />
                <div>
                  <div className="mb-0.5 inline-block rounded-full bg-[#F5C542] px-2 py-0.5 text-[9px] font-black tracking-wider text-[#0B1026] uppercase">
                    Step 5 · Play or Pass
                  </div>
                  <p className="text-base font-black text-[#FFE28A] uppercase">
                    {teamName(feud.faceOffWinnerTeam)} Won the Face-Off!
                  </p>
                  <p className="text-xs text-slate-300">Do they choose to PLAY or PASS the board?</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => handlePlayOrPass('play')}
                  className="rounded-xl bg-[#1B7A4E] px-6 py-3 text-sm font-black text-white shadow-lg hover:bg-[#25A168]"
                >
                  PLAY ({teamName(feud.faceOffWinnerTeam)})
                </button>
                <button
                  onClick={() => handlePlayOrPass('pass')}
                  className="rounded-xl bg-[#C81D25] px-6 py-3 text-sm font-black text-white shadow-lg hover:bg-[#E62E38]"
                >
                  PASS to {feud.faceOffWinnerTeam ? teamName(otherTeam(feud.faceOffWinnerTeam)) : ''}
                </button>
              </div>
            </div>
          )}

          {feud.phase === 'play' && (
            <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#F5C542]/60 p-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-[#F5C542]/20 px-3 py-1 text-xs font-black text-[#FFE28A] uppercase">
                  Control: {teamName(feud.controllingTeam)}
                </span>
                {activePlayerUpId && (
                  <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#0B1026] px-2 py-1">
                    <button
                      onClick={() =>
                        patchFeud({
                          currentTurnIndex: Math.max(0, feud.currentTurnIndex - 1),
                        })
                      }
                      className="rounded p-1 text-slate-300 hover:bg-white/10"
                      title="Previous Player"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="px-2 text-xs font-black text-white">
                      Up: {getPlayerName(activePlayerUpId, '')}
                    </span>
                    <button
                      onClick={() => patchFeud({ currentTurnIndex: feud.currentTurnIndex + 1 })}
                      className="rounded p-1 text-slate-300 hover:bg-white/10"
                      title="Next Player"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleMissOrStrike}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-b from-[#E62E38] to-[#B0161D] px-5 py-2.5 text-sm font-black text-white shadow-lg shadow-[#C81D25]/40 hover:brightness-110 active:scale-95"
                >
                  <XOctagon className="h-5 w-5" />
                  STRIKE (X) — {feud.strikes}/3
                </button>
                <button
                  onClick={() => patchFeud({ strikes: 0 })}
                  className="rounded-xl border border-white/15 bg-[#0B1026] px-3 py-2.5 text-xs font-bold text-slate-300 hover:text-white"
                >
                  Reset X
                </button>
              </div>
            </div>
          )}

          {feud.phase === 'steal' && (
            <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#E62E38] bg-[#C81D25]/15 p-4">
              <div className="flex items-center gap-2.5">
                <Flame className="h-6 w-6 text-[#FFE28A]" />
                <div>
                  <p className="text-base font-black text-white uppercase">
                    ⚡ STEAL ATTEMPT —{' '}
                    {feud.controllingTeam ? teamName(otherTeam(feud.controllingTeam)) : ''}
                  </p>
                  <p className="text-xs text-red-100">
                    Click a remaining tile below if they get it right — OR click STEAL FAILED (X)!
                  </p>
                </div>
              </div>
              <button
                onClick={handleMissOrStrike}
                className="flex items-center gap-2 rounded-xl bg-[#C81D25] px-5 py-3 text-sm font-black text-white shadow-lg hover:bg-[#E62E38]"
              >
                <XOctagon className="h-5 w-5" /> STEAL FAILED (X)
              </button>
            </div>
          )}

          {feud.phase === 'round-end' && (
            <div className="glass-panel flex flex-col gap-3 rounded-2xl border-2 border-[#25A168] p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <Trophy className="h-6 w-6 text-[#F5C542]" />
                  <div>
                    <p className="text-base font-black text-white">
                      {matchWinnerTeam
                        ? `🏆 MATCH WINNER: ${teamName(matchWinnerTeam)}!`
                        : feud.roundResultMessage || 'Round Complete!'}
                    </p>
                    <p className="text-xs text-slate-300">
                      Click any leftover tile below (or Reveal Remaining) to show unclaimed answers without adding points.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={handleRevealUnclaimedAll}
                    className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1026] px-3.5 py-2 text-xs font-bold text-slate-200 hover:border-[#F5C542]"
                  >
                    <Eye className="h-4 w-4" /> Reveal Remaining
                  </button>
                  {matchWinnerTeam ? (
                    <button
                      onClick={handleEnterFastMoney}
                      className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-5 py-2.5 text-xs font-black text-[#0B1026] shadow-lg"
                    >
                      <Zap className="h-4 w-4" /> Advance to Fast Money →
                    </button>
                  ) : feud.roundNumber >= 4 && feud.team1Score < feud.targetScore && feud.team2Score < feud.targetScore ? (
                    <button
                      onClick={handleStartSuddenDeath}
                      className="flex items-center gap-1.5 rounded-xl bg-[#C81D25] px-5 py-2.5 text-xs font-black text-white shadow-lg"
                    >
                      <Sparkles className="h-4 w-4" /> Start Sudden Death (3× #1 Only)
                    </button>
                  ) : (
                    <button
                      onClick={handleStartNextRound}
                      className="flex items-center gap-1.5 rounded-xl bg-[#1B7A4E] px-5 py-2.5 text-xs font-black text-white shadow-lg hover:bg-[#25A168]"
                    >
                      Next Round (Round {feud.roundNumber + 1} •{' '}
                      {getMultiplierForRound(feud.roundNumber + 1)}×) →
                    </button>
                  )}
                </div>
              </div>

              {/* Automatic +5 Game Night Total Reward Status & Fallback */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F5C542]/30 bg-[#070A1A]/85 px-3.5 py-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-[#FFE28A]">
                  <Award className="h-4 w-4 text-[#F5C542]" />
                  {state.funOnly ? (
                    <span>🎉 Fun Only Mode — No Night Points Added</span>
                  ) : feud.nightTotalAwarded ? (
                    <span className="inline-flex items-center gap-1.5 text-[#25A168]">
                      <CheckCircle2 className="h-4 w-4" />
                      +5 Night Total pts automatically awarded to each player on{' '}
                      {teamName(matchWinnerTeam ?? leadingTeam)}!
                    </span>
                  ) : (
                    <span>
                      Winning team earns +5 Night Total pts automatically at {feud.targetScore} pts
                      (or end early):
                    </span>
                  )}
                </div>
                {!state.funOnly && !feud.nightTotalAwarded && (
                  <button
                    onClick={handleFinishMatchAndAward}
                    className="rounded-lg bg-[#F5C542] px-3.5 py-1.5 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
                  >
                    Award +5 Night Pts
                  </button>
                )}
              </div>
            </div>
          )}

          {/* === SURVEY ROUND SELECTOR & ANSWERS BOARD === */}
          <div className="glass-panel rounded-2xl p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                Survey Question ({filteredRounds.length})
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={themeFilter}
                  onChange={(e) => setThemeFilter(e.target.value as ThemeFilter)}
                  className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1 text-xs font-semibold text-white"
                >
                  <option value="all">All Themes</option>
                  <option value="christmas">🎄 Christmas</option>
                  <option value="general">🎬 General / Retro</option>
                </select>
                <select
                  value={difficultyFilter}
                  onChange={(e) => setDifficultyFilter(e.target.value as Difficulty)}
                  className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1 text-xs font-semibold text-white"
                >
                  <option value="all">All Difficulties</option>
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                </select>
              </div>
            </div>

            <select
              value={feud.roundId}
              onChange={(e) => handleSelectRound(e.target.value)}
              className="mb-4 w-full rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-3.5 py-2.5 text-sm font-bold text-white focus:border-[#F5C542] focus:outline-none"
            >
              {filteredRounds.map((round, i) => (
                <option key={round.id} value={round.id}>
                  #{i + 1} [{round.theme === 'christmas' ? '🎄' : '🎬'} {round.difficulty}] —{' '}
                  {round.question}
                </option>
              ))}
            </select>

            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {currentRound.answers.map((ans, idx) => {
                if (feud.phase === 'sudden-death' && idx > 0) return null;
                const isScored = feud.revealedIndices.includes(idx);
                const isUnclaimed = feud.unclaimedRevealedIndices.includes(idx);
                const isRevealed = isScored || isUnclaimed;
                const hideSecret = state.mirrorMode && !isRevealed;

                return (
                  <div
                    key={idx}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border p-2.5 transition ${
                      isScored
                        ? 'border-[#25A168]/70 bg-[#1B7A4E]/20'
                        : isUnclaimed
                        ? 'border-slate-500/40 bg-slate-800/40'
                        : 'border-white/10 bg-[#0B1026]/85'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#F5C542]/20 font-mono-score text-xs font-black text-[#F5C542]">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        {hideSecret ? (
                          <div className="flex items-center gap-1 text-xs font-semibold text-slate-400 italic">
                            <ShieldAlert className="h-3.5 w-3.5 text-[#F5C542]" />
                            Hidden (Mirror Mode)
                          </div>
                        ) : (
                          <p className="truncate text-sm font-bold text-white">{ans.text}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded bg-[#070A1A] px-2 py-1 font-mono-score text-xs font-black text-[#FFE28A]">
                        {hideSecret ? '??' : `${ans.points}${feud.multiplier > 1 ? `×${feud.multiplier}` : ''}`}
                      </span>
                      <button
                        onClick={() => handleTileClick(idx)}
                        disabled={isRevealed || feud.phase === 'setup' || feud.phase === 'play-or-pass'}
                        className={`flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-black uppercase transition ${
                          isRevealed
                            ? 'bg-slate-700 text-slate-300 opacity-65'
                            : 'bg-[#F5C542] text-[#0B1026] hover:bg-[#FFE28A] disabled:opacity-40'
                        }`}
                      >
                        {isScored ? 'Scored' : isUnclaimed ? 'Shown' : 'Reveal'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
