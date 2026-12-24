import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Disc3,
  Download,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trophy,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { WHEEL_OF_FORTUNE_PHRASES, type WheelPhrase } from '../data/wheelOfFortune';
import { SetupRulesButton } from '../components/SetupRulesButton';
import { HostPlayToggle } from '../components/HostPlayToggle';
import {
  getWheelData,
  resolveClassicOrder,
  VOWELS,
  WHEEL_WEDGES,
  type GameViewProps,
  type WheelGameData,
} from './WheelTV';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const SLICE_DEG = 360 / WHEEL_WEDGES.length;
const MAX_TEAM_SIZE = 6;
const HOUSE_MINIMUM = 500;

export const WheelHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
  awardNightPoints,
}) => {
  const wheel = useMemo(() => getWheelData(state.gameData), [state.gameData]);

  const [themeFilter, setThemeFilter] = useState<ThemeFilter>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<Difficulty>('all');
  const [customBonus, setCustomBonus] = useState<number>(1000);
  const [spinningLock, setSpinningLock] = useState<boolean>(false);
  const [showTeamSetup, setShowTeamSetup] = useState<boolean>(
    wheel.mode === 'teams' && wheel.team1Ids.length === 0 && wheel.team2Ids.length === 0
  );
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(state.contestants[0]?.id ?? '');
  const [hostReveal, setHostReveal] = useState(false);

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  useEffect(() => {
    if (!state.contestants.some((c) => c.id === selectedPlayerId)) {
      setSelectedPlayerId(state.contestants[0]?.id ?? '');
    }
  }, [state.contestants, selectedPlayerId]);

  const filteredPhrases = useMemo(() => {
    return WHEEL_OF_FORTUNE_PHRASES.filter((p) => {
      if (themeFilter !== 'all' && p.theme !== themeFilter) return false;
      if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
      return true;
    });
  }, [themeFilter, difficultyFilter]);

  const currentPhrase: WheelPhrase = useMemo(
    () =>
      WHEEL_OF_FORTUNE_PHRASES.find((p) => p.id === wheel.phraseId) ??
      WHEEL_OF_FORTUNE_PHRASES[0],
    [wheel.phraseId]
  );

  const phraseUpper = currentPhrase.phrase.toUpperCase();
  const activeWedge =
    wheel.currentWedgeIndex !== null ? WHEEL_WEDGES[wheel.currentWedgeIndex] : null;
  const isTeamMode = wheel.mode === 'teams';

  const patchWheel = (patch: Partial<WheelGameData>) => {
    updateGameData({ wheel: { ...wheel, ...patch } });
  };

  const getPlayerLabel = (id: string | null, fallback: string) => {
    if (!id) return fallback;
    const c = contestantById.get(id);
    return c ? c.name : fallback;
  };

  const activeT1Id =
    wheel.team1Ids.length > 0 ? wheel.team1Ids[wheel.team1TurnIdx % wheel.team1Ids.length] : null;
  const activeT2Id =
    wheel.team2Ids.length > 0 ? wheel.team2Ids[wheel.team2TurnIdx % wheel.team2Ids.length] : null;

  const classicOrder = useMemo(
    () =>
      resolveClassicOrder(
        wheel.classicOrder,
        state.contestants.map((c) => c.id)
      ),
    [wheel.classicOrder, state.contestants]
  );

  const activeClassicIdx =
    classicOrder.length > 0 ? wheel.classicTurnIdx % classicOrder.length : 0;
  const activeClassicId = classicOrder.length > 0 ? classicOrder[activeClassicIdx] : null;

  const handleRandomizeClassicOrder = () => {
    if (classicOrder.length === 0) return;
    const shuffled = [...classicOrder];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const firstName = getPlayerLabel(shuffled[0], 'Player');
    patchWheel({
      classicOrder: shuffled,
      classicTurnIdx: 0,
      classicStarterIdx: 0,
      turnNotice: `🎲 Randomized order! ${firstName} spins first!`,
    });
    playSfx('pop');
  };

  const handleRotateClassicStarter = () => {
    if (classicOrder.length === 0) return;
    const nextIdx = (activeClassicIdx + 1) % classicOrder.length;
    const nextName = getPlayerLabel(classicOrder[nextIdx], 'Player');
    patchWheel({
      classicOrder,
      classicTurnIdx: nextIdx,
      classicStarterIdx: nextIdx,
      turnNotice: `🔄 Rotated turn — ${nextName} is up to spin!`,
    });
    playSfx('tick');
  };

  const handleStepClassicTurn = (delta: number) => {
    if (classicOrder.length === 0) return;
    const nextIdx =
      (activeClassicIdx + delta + classicOrder.length) % classicOrder.length;
    const nextName = getPlayerLabel(classicOrder[nextIdx], 'Player');
    patchWheel({
      classicOrder,
      classicTurnIdx: nextIdx,
      turnNotice: `${nextName} is up to spin!`,
    });
  };

  const teamName = (t: 1 | 2) => (t === 1 ? wheel.team1Name : wheel.team2Name);
  const otherTeam = (t: 1 | 2): 1 | 2 => (t === 1 ? 2 : 1);

  // Sync live turn status into the Phone Buzzer sidebar card
  const wheelStatusLabel = useMemo(() => {
    if (state.gameData?.gameStarted !== true) {
      return 'Get Ready! Waiting for Host to Start Game...';
    }
    if (wheel.solved) return 'Puzzle solved! Start Next Puzzle when ready.';
    if (isTeamMode) {
      const activeTeamPlayer =
        wheel.activeTeam === 1 ? activeT1Id : activeT2Id;
      const pName = activeTeamPlayer ? getPlayerLabel(activeTeamPlayer, '') : '';
      return `${teamName(wheel.activeTeam)}'s turn${pName ? ` (${pName})` : ''} to spin!`;
    }
    if (activeClassicId) {
      return `${getPlayerLabel(activeClassicId, 'Player')}'s turn to spin!`;
    }
    return '';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    state.gameData?.gameStarted,
    wheel.solved,
    isTeamMode,
    wheel.activeTeam,
    wheel.team1Name,
    wheel.team2Name,
    activeT1Id,
    activeT2Id,
    activeClassicId,
    contestantById,
  ]);

  useEffect(() => {
    if (state.gameData?.gameStarted !== true) return;
    if (state.buzzerRestrictionLabel === wheelStatusLabel) return;
    updateState({ buzzerRestrictionLabel: wheelStatusLabel });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wheelStatusLabel, state.gameData?.gameStarted]);

  useEffect(() => {
    return () => {
      updateState({ buzzerRestrictionLabel: '' });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // === IMPORT TEAMS FROM FAMILY FEUD / JEOPARDY ===
  const importSource = useMemo(() => {
    const j = state.gameData?.jeopardy;
    const jT1 = Array.isArray(j?.team1Ids) ? j.team1Ids : [];
    const jT2 = Array.isArray(j?.team2Ids) ? j.team2Ids : [];
    if (jT1.length > 0 || jT2.length > 0) {
      return {
        label: 'Jeopardy',
        t1Name: j.team1Name || 'Team One',
        t2Name: j.team2Name || 'Team Two',
        t1Ids: jT1.slice(0, MAX_TEAM_SIZE),
        t2Ids: jT2.slice(0, MAX_TEAM_SIZE),
      };
    }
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
        t1Ids: fT1.slice(0, MAX_TEAM_SIZE),
        t2Ids: fT2.slice(0, MAX_TEAM_SIZE),
      };
    }
    return null;
  }, [state.gameData]);

  const handleImportTeams = () => {
    if (!importSource) return;
    patchWheel({
      team1Name: importSource.t1Name,
      team2Name: importSource.t2Name,
      team1Ids: importSource.t1Ids,
      team2Ids: importSource.t2Ids,
    });
    playSfx('ding');
  };

  const handleAddToTeam = (team: 1 | 2) => {
    if (!selectedPlayerId) return;
    const target = team === 1 ? wheel.team1Ids : wheel.team2Ids;
    if (!target.includes(selectedPlayerId) && target.length >= MAX_TEAM_SIZE) return;
    const nextT1 = wheel.team1Ids.filter((id) => id !== selectedPlayerId);
    const nextT2 = wheel.team2Ids.filter((id) => id !== selectedPlayerId);
    if (team === 1) nextT1.push(selectedPlayerId);
    else nextT2.push(selectedPlayerId);
    patchWheel({ team1Ids: nextT1, team2Ids: nextT2 });
  };

  const handleRemoveFromTeam = (team: 1 | 2, pid: string) => {
    patchWheel({
      team1Ids: team === 1 ? wheel.team1Ids.filter((id) => id !== pid) : wheel.team1Ids,
      team2Ids: team === 2 ? wheel.team2Ids.filter((id) => id !== pid) : wheel.team2Ids,
    });
  };

  // === PUZZLE & MATCH CONTROLS ===
  const handleSelectPhrase = (phraseId: string) => {
    patchWheel({
      phraseId,
      guessedLetters: [],
      solved: false,
      roundPot: 0,
      team1RoundBank: 0,
      team2RoundBank: 0,
      lastGuessedLetter: null,
      lastGuessCount: null,
      turnNotice: null,
    });
  };

  const handleResetPuzzle = () => {
    patchWheel({
      guessedLetters: [],
      solved: false,
      roundPot: 0,
      team1RoundBank: 0,
      team2RoundBank: 0,
      lastGuessedLetter: null,
      lastGuessCount: null,
      turnNotice: null,
    });
  };

  const handleNextPuzzle = () => {
    const list = filteredPhrases.length > 0 ? filteredPhrases : WHEEL_OF_FORTUNE_PHRASES;
    const curIdx = list.findIndex((p) => p.id === wheel.phraseId);
    const nextPhrase = list[(curIdx + 1) % list.length];
    const nextStarterIdx =
      classicOrder.length > 0 ? (wheel.classicStarterIdx + 1) % classicOrder.length : 0;
    const nextStarterName =
      !isTeamMode && classicOrder.length > 0
        ? getPlayerLabel(classicOrder[nextStarterIdx], 'Player')
        : null;
    patchWheel({
      phraseId: nextPhrase.id,
      guessedLetters: [],
      solved: false,
      roundPot: 0,
      team1RoundBank: 0,
      team2RoundBank: 0,
      lastGuessedLetter: null,
      lastGuessCount: null,
      turnNotice: nextStarterName ? `New puzzle! ${nextStarterName} spins first!` : null,
      team1TurnIdx: wheel.team1TurnIdx + 1,
      team2TurnIdx: wheel.team2TurnIdx + 1,
      classicOrder,
      classicStarterIdx: nextStarterIdx,
      classicTurnIdx: nextStarterIdx,
    });
    playSfx('reveal');
  };

  const handleNewTeamMatch = () => {
    patchWheel({
      team1Total: 0,
      team2Total: 0,
      team1RoundBank: 0,
      team2RoundBank: 0,
      activeTeam: 1,
      team1TurnIdx: 0,
      team2TurnIdx: 0,
      turnNotice: null,
      matchFinished: false,
      winnerBanner: null,
      nightPointsAwarded: false,
      puzzlesCompleted: 0,
      guessedLetters: [],
      solved: false,
      lastGuessedLetter: null,
      lastGuessCount: null,
    });
  };

  // === SPIN WHEEL ===
  const handleSpinWheel = () => {
    if (spinningLock) return;
    setSpinningLock(true);

    const targetIndex = Math.floor(Math.random() * WHEEL_WEDGES.length);
    const landedWedge = WHEEL_WEDGES[targetIndex];

    const currentMod = ((wheel.wheelRotation % 360) + 360) % 360;
    const targetCenter = (360 - targetIndex * SLICE_DEG) % 360;
    const jitter = (Math.random() - 0.5) * 10;
    const desiredMod = (targetCenter + jitter + 360) % 360;
    const delta = ((desiredMod - currentMod) + 360) % 360;
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 2));
    const nextRotation = wheel.wheelRotation + extraSpins + delta;

    const patch: Partial<WheelGameData> = {
      wheelRotation: nextRotation,
      currentWedgeIndex: targetIndex,
      spinId: wheel.spinId + 1,
    };

    if (!isTeamMode) {
      const curName = getPlayerLabel(activeClassicId, 'Player');
      const nextIdx = classicOrder.length > 0 ? (activeClassicIdx + 1) % classicOrder.length : 0;
      const nextName =
        classicOrder.length > 0 ? getPlayerLabel(classicOrder[nextIdx], 'Player') : 'Next Player';
      if (landedWedge.type === 'bankrupt') {
        patch.roundPot = 0;
        patch.classicOrder = classicOrder;
        patch.classicTurnIdx = nextIdx;
        patch.turnNotice =
          classicOrder.length > 1
            ? `💥 BANKRUPT! ${curName} loses round pot — Turn passes to ${nextName}!`
            : `💥 BANKRUPT! ${curName} loses round pot!`;
      } else if (landedWedge.type === 'lose-turn') {
        patch.classicOrder = classicOrder;
        patch.classicTurnIdx = nextIdx;
        patch.turnNotice =
          classicOrder.length > 1
            ? `⏭️ LOSE A TURN! Turn passes to ${nextName}!`
            : `⏭️ LOSE A TURN!`;
      } else {
        patch.turnNotice = `${curName} spun ${landedWedge.label}!`;
      }
    } else {
      const curTeam = wheel.activeTeam;
      const nextTeam = otherTeam(curTeam);
      if (landedWedge.type === 'bankrupt') {
        if (curTeam === 1) {
          patch.team1RoundBank = 0;
          patch.team1TurnIdx = wheel.team1TurnIdx + 1;
        } else {
          patch.team2RoundBank = 0;
          patch.team2TurnIdx = wheel.team2TurnIdx + 1;
        }
        patch.activeTeam = nextTeam;
        patch.turnNotice = `💥 BANKRUPT! ${teamName(curTeam)} loses round bank — Turn passes to ${teamName(nextTeam)}!`;
      } else if (landedWedge.type === 'lose-turn') {
        if (curTeam === 1) patch.team1TurnIdx = wheel.team1TurnIdx + 1;
        else patch.team2TurnIdx = wheel.team2TurnIdx + 1;
        patch.activeTeam = nextTeam;
        patch.turnNotice = `⏭️ LOSE A TURN! Turn passes to ${teamName(nextTeam)}!`;
      } else {
        patch.turnNotice = `${teamName(curTeam)} spun ${landedWedge.label}!`;
      }
    }

    patchWheel(patch);
    playSfx('wheel-tick');

    window.setTimeout(() => {
      setSpinningLock(false);
      if (landedWedge.type === 'bankrupt' || landedWedge.type === 'lose-turn') {
        playSfx('wrong');
      } else if (landedWedge.value >= 1000) {
        playSfx('ding');
      }
    }, 4200);
  };

  // === SOLVE PUZZLE HELPER ===
  const solveForActiveTeam = (extraPatch: Partial<WheelGameData> = {}) => {
    if (!isTeamMode) {
      patchWheel({ ...extraPatch, solved: true });
      playSfx('fanfare');
      triggerConfetti();
      return;
    }

    const curTeam = wheel.activeTeam;
    const curBank =
      curTeam === 1
        ? extraPatch.team1RoundBank ?? wheel.team1RoundBank
        : extraPatch.team2RoundBank ?? wheel.team2RoundBank;
    const banked = Math.max(curBank, HOUSE_MINIMUM);
    const nextT1 = curTeam === 1 ? wheel.team1Total + banked : wheel.team1Total;
    const nextT2 = curTeam === 2 ? wheel.team2Total + banked : wheel.team2Total;
    const nextCompleted = wheel.solved ? wheel.puzzlesCompleted : wheel.puzzlesCompleted + 1;
    const targetPuzzles = Math.max(1, wheel.puzzlesPerMatch || 1);
    const finishedMatch = nextCompleted >= targetPuzzles;

    let matchPatch: Partial<WheelGameData> = {};
    if (finishedMatch) {
      let winnerLabel = '';
      let winningIds: string[] = [];
      if (nextT1 > nextT2) {
        winnerLabel = wheel.team1Name;
        winningIds = wheel.team1Ids;
      } else if (nextT2 > nextT1) {
        winnerLabel = wheel.team2Name;
        winningIds = wheel.team2Ids;
      } else {
        winnerLabel = `${wheel.team1Name} & ${wheel.team2Name} (TIE!)`;
        winningIds = Array.from(new Set([...wheel.team1Ids, ...wheel.team2Ids]));
      }

      const pts = Math.max(
        0,
        Math.floor(Number(wheel.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0)
      );
      if (state.funOnly) {
        matchPatch = {
          matchFinished: true,
          winnerBanner: `🎉 ${winnerLabel} WINS! (Fun Only Mode — No Night Points Added)`,
        };
      } else {
        if (!wheel.nightPointsAwarded && pts > 0) {
          awardNightPoints?.(winningIds, pts);
        }
        matchPatch = {
          matchFinished: true,
          nightPointsAwarded: true,
          winnerBanner: `🏆 ${winnerLabel} WINS WHEEL OF FORTUNE! +${pts} Night ${pts === 1 ? 'pt' : 'pts'} added to each winning player!`,
        };
      }
    }

    patchWheel({
      ...extraPatch,
      solved: true,
      team1Total: nextT1,
      team2Total: nextT2,
      team1RoundBank: 0,
      team2RoundBank: 0,
      puzzlesCompleted: nextCompleted,
      turnNotice: `🎉 ${teamName(curTeam)} SOLVED IT! +$${banked} banked!`,
      ...matchPatch,
    });
    playSfx('fanfare');
    triggerConfetti();
  };

  // === LETTER GUESS HANDLER ===
  const handleGuessLetter = (letter: string) => {
    if (wheel.guessedLetters.includes(letter)) return;
    const occurrences = phraseUpper.split('').filter((ch) => ch === letter).length;
    const nextGuessed = [...wheel.guessedLetters, letter];
    const isVowel = VOWELS.has(letter);

    const allLettersRevealed = phraseUpper
      .split('')
      .filter((ch) => /[A-Z]/.test(ch))
      .every((ch) => nextGuessed.includes(ch));

    if (!isTeamMode) {
      let nextPot = wheel.roundPot;
      if (isVowel && activeWedge?.type !== 'free-play') {
        if (nextPot < 250) return;
        nextPot -= 250;
      }
      if (occurrences > 0 && activeWedge) {
        if (activeWedge.type === 'cash' && !isVowel) {
          nextPot += occurrences * activeWedge.value;
        } else if (activeWedge.type === 'free-play') {
          nextPot += occurrences * activeWedge.value;
        }
      }

      const curName = getPlayerLabel(activeClassicId, 'Player');
      const nextIdx = classicOrder.length > 0 ? (activeClassicIdx + 1) % classicOrder.length : 0;
      const nextName =
        classicOrder.length > 0 ? getPlayerLabel(classicOrder[nextIdx], 'Player') : 'Next Player';
      const advanceOnMiss = occurrences === 0 && !allLettersRevealed && classicOrder.length > 1;

      patchWheel({
        guessedLetters: nextGuessed,
        roundPot: nextPot,
        lastGuessedLetter: letter,
        lastGuessCount: occurrences,
        solved: allLettersRevealed ? true : wheel.solved,
        classicOrder,
        classicTurnIdx: advanceOnMiss ? nextIdx : activeClassicIdx,
        turnNotice: isVowel
          ? occurrences > 0
            ? `🔤 ${curName} bought "${letter}"${activeWedge?.type === 'free-play' ? ' (FREE PLAY)' : ' (-$250)'} — ${occurrences} ${occurrences === 1 ? 'match' : 'matches'}! Keep Turn!`
            : `❌ ${curName} bought "${letter}"${activeWedge?.type === 'free-play' ? ' (FREE PLAY)' : ' (-$250)'} — No "${letter}"!${advanceOnMiss ? ` Turn passes to ${nextName}!` : ''}`
          : occurrences > 0
          ? `✅ ${occurrences} "${letter}"! ${curName} keeps turn!`
          : `❌ No "${letter}"!${advanceOnMiss ? ` Turn passes to ${nextName}!` : ''}`,
      });

      if (allLettersRevealed) {
        playSfx('fanfare');
        triggerConfetti();
      } else {
        playSfx(occurrences > 0 ? 'ding' : 'wrong');
      }
      return;
    }

    // === TEAM MODE LETTER LOGIC ===
    const curTeam = wheel.activeTeam;
    const nextTeam = otherTeam(curTeam);
    let t1Bank = wheel.team1RoundBank;
    let t2Bank = wheel.team2RoundBank;
    const curBank = curTeam === 1 ? t1Bank : t2Bank;
    const isFreePlay = activeWedge?.type === 'free-play';

    // Vowel purchase ($250 required unless FREE PLAY)
    if (isVowel && !isFreePlay) {
      if (curBank < 250) return;
      if (curTeam === 1) t1Bank -= 250;
      if (curTeam === 2) t2Bank -= 250;
    }

    if (occurrences > 0) {
      const spinVal =
        activeWedge && (activeWedge.type === 'cash' || activeWedge.type === 'free-play')
          ? activeWedge.value
          : 500;
      const earned = !isVowel || isFreePlay ? occurrences * spinVal : 0;
      if (curTeam === 1) t1Bank += earned;
      else t2Bank += earned;

      if (allLettersRevealed) {
        solveForActiveTeam({
          guessedLetters: nextGuessed,
          lastGuessedLetter: letter,
          lastGuessCount: occurrences,
          team1RoundBank: t1Bank,
          team2RoundBank: t2Bank,
        });
        return;
      }

      patchWheel({
        guessedLetters: nextGuessed,
        lastGuessedLetter: letter,
        lastGuessCount: occurrences,
        team1RoundBank: t1Bank,
        team2RoundBank: t2Bank,
        turnNotice: isVowel
          ? `🔤 ${teamName(curTeam)} bought "${letter}"${isFreePlay ? ' (FREE PLAY)' : ' (-$250)'} — ${occurrences} ${occurrences === 1 ? 'match' : 'matches'}! Keep Turn!`
          : earned > 0
          ? `✅ ${occurrences} "${letter}"! ${teamName(curTeam)} +$${earned} (Keep Turn!)`
          : `✅ ${occurrences} "${letter}"! ${teamName(curTeam)} keeps turn!`,
      });
      playSfx('ding');
    } else {
      // Wrong letter -> switch turn & advance outgoing team's player pointer
      patchWheel({
        guessedLetters: nextGuessed,
        lastGuessedLetter: letter,
        lastGuessCount: 0,
        team1RoundBank: t1Bank,
        team2RoundBank: t2Bank,
        activeTeam: nextTeam,
        team1TurnIdx: curTeam === 1 ? wheel.team1TurnIdx + 1 : wheel.team1TurnIdx,
        team2TurnIdx: curTeam === 2 ? wheel.team2TurnIdx + 1 : wheel.team2TurnIdx,
        turnNotice: isVowel
          ? `❌ ${teamName(curTeam)} bought "${letter}"${isFreePlay ? ' (FREE PLAY)' : ' (-$250)'} — No "${letter}"! Turn passes to ${teamName(nextTeam)}!`
          : `❌ No "${letter}"! Turn passes to ${teamName(nextTeam)}!`,
      });
      playSfx('wrong');
    }
  };

  // === FINISH MATCH & AUTOMATIC +5 NIGHT TOTAL REWARD ===
  const handleFinishTeamMatch = () => {
    let winnerLabel = '';
    let winningIds: string[] = [];

    if (wheel.team1Total > wheel.team2Total) {
      winnerLabel = wheel.team1Name;
      winningIds = wheel.team1Ids;
    } else if (wheel.team2Total > wheel.team1Total) {
      winnerLabel = wheel.team2Name;
      winningIds = wheel.team2Ids;
    } else {
      winnerLabel = `${wheel.team1Name} & ${wheel.team2Name} (TIE!)`;
      winningIds = Array.from(new Set([...wheel.team1Ids, ...wheel.team2Ids]));
    }

    const wheelNightPts = Math.max(
      0,
      Math.floor(Number(wheel.nightPointsWorth ?? state.defaultNightPoints ?? 1) || 0)
    );
    if (state.funOnly) {
      patchWheel({
        matchFinished: true,
        winnerBanner: `🎉 ${winnerLabel} WINS! (Fun Only Mode — No Night Points Added)`,
      });
    } else {
      if (!wheel.nightPointsAwarded && wheelNightPts > 0) {
        awardNightPoints?.(winningIds, wheelNightPts);
      }
      patchWheel({
        matchFinished: true,
        nightPointsAwarded: true,
        winnerBanner: `🏆 ${winnerLabel} WINS WHEEL OF FORTUNE! +${wheelNightPts} Night ${wheelNightPts === 1 ? 'pt' : 'pts'} added to each winning player!`,
      });
    }

    playSfx('fanfare');
    triggerConfetti();
  };

  const handleAwardClassicPoints = (contestantId: string, amount: number) => {
    if (!contestantId || amount <= 0) return;
    awardPoints(contestantId, amount);
    playSfx('fanfare');
    triggerConfetti();
  };

  const gameStarted = state.gameData?.gameStarted === true;
  const wheelNightPts = wheel.nightPointsWorth ?? state.defaultNightPoints ?? 1;

  const handleStartWheel = () => {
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

  const handleReturnToWheelSetup = () => {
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
        <SetupRulesButton gameId="wheel" showRulesOnTV={Boolean(state.showRules)} />
        <div className="text-center">
          <div className="text-[11px] font-black tracking-[0.22em] text-[#F5C542] uppercase">
            Wheel of Fortune Setup
          </div>
          <h2 className="font-display mt-1 text-3xl font-black text-white">
            Ready to Play?
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            TV stays on &ldquo;Get Ready&rdquo; standby until you hit Start Game.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-2xl bg-[#0B1026]/85 p-1.5">
          <button
            type="button"
            onClick={() => patchWheel({ mode: 'classic' })}
            className={`rounded-xl py-2.5 text-sm font-black transition ${
              !isTeamMode ? 'bg-[#F5C542] text-[#0B1026]' : 'text-slate-400 hover:text-white'
            }`}
          >
            Classic Mode
          </button>
          <button
            type="button"
            onClick={() => patchWheel({ mode: 'teams' })}
            className={`rounded-xl py-2.5 text-sm font-black transition ${
              isTeamMode ? 'bg-[#1B7A4E] text-white' : 'text-slate-400 hover:text-white'
            }`}
          >
            2-Team Mode
          </button>
        </div>

        <div className="mx-auto max-w-xs">
          <label className="block rounded-2xl border border-white/10 bg-[#0B1026]/75 p-3 text-center">
            <span className="block text-[10px] font-black tracking-widest text-slate-400 uppercase">
              Night Pts Worth (Per Winning Player)
            </span>
            <input
              type="number"
              min={0}
              value={wheelNightPts}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                if (!Number.isNaN(v) && v >= 0) {
                  patchWheel({ nightPointsWorth: v });
                }
              }}
              aria-label="Wheel of Fortune Night Points Worth"
              className="font-mono-score mt-1.5 w-24 rounded-xl border border-white/15 bg-[#070A1A] px-3 py-2 text-center text-lg font-black text-emerald-300 focus:border-emerald-400 focus:outline-none"
            />
          </label>
        </div>

        {/* Starting Puzzle Picker (organized by Difficulty) */}
        <div className="space-y-2 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-4">
          <label
            htmlFor="wheel-setup-puzzle-select"
            className="block text-xs font-black tracking-widest text-[#F5C542] uppercase"
          >
            Pick Starting Puzzle (By Difficulty)
          </label>
          <select
            id="wheel-setup-puzzle-select"
            value={wheel.phraseId}
            onChange={(e) => handleSelectPhrase(e.target.value)}
            className="w-full rounded-xl border border-[#F5C542]/45 bg-[#070A1A] px-3.5 py-2.5 text-sm font-bold text-white focus:border-[#F5C542] focus:outline-none"
          >
            {(['easy', 'medium', 'hard'] as const).map((diff) => {
              const group = WHEEL_OF_FORTUNE_PHRASES.filter((p) => p.difficulty === diff);
              if (group.length === 0) return null;
              const label =
                diff === 'easy'
                  ? `🟢 Easy (${group.length})`
                  : diff === 'medium'
                  ? `🟡 Medium (${group.length})`
                  : `🔴 Hard (${group.length})`;
              return (
                <optgroup key={diff} label={label}>
                  {group.map((p, idx) => (
                    <option key={p.id} value={p.id}>
                      {p.theme === 'christmas' ? '🎄' : '🎬'} {p.category}
                      {!state.mirrorMode ? ` — ${p.phrase}` : ` (#${idx + 1})`}
                    </option>
                  ))}
                </optgroup>
              );
            })}
          </select>
        </div>

        {!isTeamMode && classicOrder.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                Spin Order ({classicOrder.length} {classicOrder.length === 1 ? 'Player' : 'Players'})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRotateClassicStarter}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-[#F5C542]/50 hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" /> Rotate First
                </button>
                <button
                  type="button"
                  onClick={handleRandomizeClassicOrder}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F5C542] px-2.5 py-1.5 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
                >
                  <Shuffle className="h-3.5 w-3.5" /> Randomize Order
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {classicOrder.map((pid, idx) => {
                const c = contestantById.get(pid);
                const isFirst = idx === activeClassicIdx;
                return (
                  <button
                    key={pid}
                    type="button"
                    onClick={() =>
                      patchWheel({
                        classicOrder,
                        classicTurnIdx: idx,
                        classicStarterIdx: idx,
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold transition ${
                      isFirst
                        ? 'border-[#FFE28A] bg-[#F5C542]/20 text-[#FFE28A]'
                        : 'border-white/10 bg-[#070A1A] text-slate-300 hover:text-white'
                    }`}
                  >
                    <span className="font-mono-score text-[10px] opacity-70">{idx + 1}.</span>
                    {c?.avatar ?? '⭐'} {c?.name ?? pid}
                    {isFirst && (
                      <span className="rounded bg-[#F5C542] px-1 py-0.5 text-[8px] font-black text-[#0B1026] uppercase">
                        1st
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {isTeamMode && (
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#0B1026]/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                Teams ({wheel.team1Ids.length}v{wheel.team2Ids.length})
              </span>
              <button
                type="button"
                onClick={handleImportTeams}
                className="flex items-center gap-1.5 rounded-xl bg-[#F5C542] px-3 py-1.5 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
              >
                <Download className="h-3.5 w-3.5" /> Import Teams
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#F5C542]" />
              <select
                value={selectedPlayerId}
                onChange={(e) => setSelectedPlayerId(e.target.value)}
                className="min-w-[180px] flex-1 rounded-lg border border-white/15 bg-[#070A1A] px-3 py-2 text-xs font-bold text-white"
              >
                {state.contestants.map((c) => {
                  const status = wheel.team1Ids.includes(c.id)
                    ? `(${wheel.team1Name})`
                    : wheel.team2Ids.includes(c.id)
                    ? `(${wheel.team2Name})`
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
                className="rounded-lg bg-[#C81D25] px-3 py-2 text-xs font-black text-white hover:bg-[#E62E38]"
              >
                + {wheel.team1Name}
              </button>
              <button
                type="button"
                onClick={() => handleAddToTeam(2)}
                className="rounded-lg bg-[#1B7A4E] px-3 py-2 text-xs font-black text-white hover:bg-[#25A168]"
              >
                + {wheel.team2Name}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#C81D25]/45 bg-[#070A1A]/80 p-3">
                <input
                  type="text"
                  value={wheel.team1Name}
                  onChange={(e) => patchWheel({ team1Name: e.target.value })}
                  className="mb-2 w-full rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1 text-xs font-black text-white focus:border-[#F5C542] focus:outline-none"
                  placeholder="Team One Name"
                />
                <div className="flex min-h-[28px] flex-wrap gap-1.5">
                  {wheel.team1Ids.length === 0 ? (
                    <span className="text-xs italic text-slate-500">No players yet</span>
                  ) : (
                    wheel.team1Ids.map((pid) => (
                      <span
                        key={pid}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#C81D25]/50 bg-[#C81D25]/20 px-2 py-0.5 text-xs font-bold text-white"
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

              <div className="rounded-xl border border-[#1B7A4E]/45 bg-[#070A1A]/80 p-3">
                <input
                  type="text"
                  value={wheel.team2Name}
                  onChange={(e) => patchWheel({ team2Name: e.target.value })}
                  className="mb-2 w-full rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1 text-xs font-black text-white focus:border-[#F5C542] focus:outline-none"
                  placeholder="Team Two Name"
                />
                <div className="flex min-h-[28px] flex-wrap gap-1.5">
                  {wheel.team2Ids.length === 0 ? (
                    <span className="text-xs italic text-slate-500">No players yet</span>
                  ) : (
                    wheel.team2Ids.map((pid) => (
                      <span
                        key={pid}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#1B7A4E]/50 bg-[#1B7A4E]/20 px-2 py-0.5 text-xs font-bold text-white"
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

        <button
          onClick={handleStartWheel}
          className="w-full rounded-2xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3.5 text-base font-black text-[#0B1026] shadow-xl shadow-[#F5C542]/25 transition hover:brightness-110 active:scale-[0.98]"
        >
          ▶ Start Game
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* === HEADER + MODE SWITCHER === */}
      <div className="glass-panel rounded-2xl p-3">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-gold-gradient">
            Wheel of Fortune
          </h2>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={handleReturnToWheelSetup}
              className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
              title="Return to Setup / Standby"
            >
              ← Setup
            </button>
            {/* Classic / 2-Team Mode Switcher */}
            <div className="flex items-center rounded-xl border border-white/15 bg-[#070A1A] p-0.5 text-xs font-black">
              <button
                onClick={() => patchWheel({ mode: 'classic' })}
                className={`rounded-lg px-2.5 py-1 transition ${
                  !isTeamMode ? 'bg-[#F5C542] text-[#0B1026]' : 'text-slate-400 hover:text-white'
                }`}
              >
                Classic
              </button>
              <button
                onClick={() => {
                  patchWheel({ mode: 'teams' });
                  if (wheel.team1Ids.length === 0 && wheel.team2Ids.length === 0) {
                    setShowTeamSetup(true);
                  }
                }}
                className={`rounded-lg px-3 py-1.5 transition ${
                  isTeamMode ? 'bg-[#1B7A4E] text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                2-Team Mode
              </button>
            </div>

        {isTeamMode && (
              <>
                <button
                  onClick={() => setShowTeamSetup((v) => !v)}
                  className="flex items-center gap-1.5 rounded-xl border border-[#F5C542]/45 bg-[#0B1026] px-3 py-2 text-xs font-extrabold text-[#FFE28A]"
                >
                  <Users className="h-4 w-4" />
                  Teams ({wheel.team1Ids.length}v{wheel.team2Ids.length})
                  {showTeamSetup ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
                <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1026] px-2.5 py-1.5">
                  <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
                    Puzzles:
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={wheel.puzzlesPerMatch}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isNaN(v) && v >= 1) {
                        patchWheel({ puzzlesPerMatch: v });
                      }
                    }}
                    aria-label="Wheel of Fortune Puzzles Per Match"
                    className="font-mono-score w-11 rounded-md border border-white/15 bg-[#070A1A] px-1.5 py-0.5 text-center text-xs font-bold text-[#FFE28A] focus:border-[#F5C542] focus:outline-none"
                  />
                  <span className="font-mono-score text-[11px] font-bold text-slate-400">
                    ({wheel.puzzlesCompleted}/{wheel.puzzlesPerMatch})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#0B1026] px-2.5 py-1.5">
                  <span className="text-[10px] font-black tracking-wider text-slate-400 uppercase">
                    Night Pts:
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={wheel.nightPointsWorth ?? state.defaultNightPoints ?? 1}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10);
                      if (!Number.isNaN(v) && v >= 0) {
                        patchWheel({ nightPointsWorth: v });
                      }
                    }}
                    aria-label="Wheel of Fortune Night Points Worth"
                    className="font-mono-score w-12 rounded-md border border-white/15 bg-[#070A1A] px-1.5 py-0.5 text-center text-xs font-bold text-emerald-300 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <button
                  onClick={handleFinishTeamMatch}
                  disabled={!state.funOnly && wheel.nightPointsAwarded}
                  className="flex items-center gap-1.5 rounded-xl bg-[#F5C542] px-3.5 py-2 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A] disabled:opacity-50"
                >
                  <Trophy className="h-4 w-4" />
                  {state.funOnly
                    ? 'Finish Fun Match'
                    : wheel.nightPointsAwarded
                    ? `+${wheel.nightPointsWorth ?? state.defaultNightPoints ?? 1} Awarded`
                    : `Finish & Award +${wheel.nightPointsWorth ?? state.defaultNightPoints ?? 1}`}
                </button>
                <button
                  onClick={handleNewTeamMatch}
                  className="flex items-center gap-1 rounded-xl border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-slate-300 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> New Match
                </button>
              </>
            )}
          </div>
        </div>

        {/* Classic Mode Turn Order Strip */}
        {!isTeamMode && classicOrder.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F5C542]/35 bg-[#0B1026]/85 px-3.5 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleStepClassicTurn(-1)}
                  className="rounded bg-white/10 p-1 text-slate-300 hover:text-white"
                  title="Previous player"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="rounded-lg bg-[#F5C542] px-2.5 py-0.5 text-xs font-black text-[#0B1026] uppercase">
                  Up: {getPlayerLabel(activeClassicId, 'Player')}
                </span>
                <button
                  type="button"
                  onClick={() => handleStepClassicTurn(1)}
                  className="rounded bg-white/10 p-1 text-slate-300 hover:text-white"
                  title="Next player"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                {classicOrder.map((pid, idx) => {
                  const c = contestantById.get(pid);
                  const isActive = idx === activeClassicIdx;
                  return (
                    <button
                      key={pid}
                      type="button"
                      onClick={() =>
                        patchWheel({
                          classicOrder,
                          classicTurnIdx: idx,
                          turnNotice: `${c?.name ?? 'Player'} is up to spin!`,
                        })
                      }
                      className={`rounded-md border px-2 py-0.5 text-[11px] font-bold transition ${
                        isActive
                          ? 'border-[#FFE28A] bg-[#F5C542]/20 text-[#FFE28A]'
                          : 'border-white/10 bg-[#070A1A] text-slate-400 hover:text-white'
                      }`}
                    >
                      {idx + 1}. {c?.name ?? pid}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleRotateClassicStarter}
                className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-[#F5C542]/50 hover:text-white"
              >
                <RefreshCw className="h-3 w-3" /> Rotate
              </button>
              <button
                type="button"
                onClick={handleRandomizeClassicOrder}
                className="inline-flex items-center gap-1 rounded-lg bg-[#F5C542]/20 border border-[#F5C542]/50 px-2.5 py-1 text-[11px] font-black text-[#FFE28A] hover:bg-[#F5C542]/30"
              >
                <Shuffle className="h-3 w-3" /> Randomize
              </button>
            </div>
          </div>
        )}

        {/* Dedicated 2-Team Match Scoreboard Strip */}
        {isTeamMode && (
          <div className="mb-3 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {/* Team One */}
            <div
              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 ${
                wheel.activeTeam === 1
                  ? 'border-[#F5C542] bg-[#C81D25]/25'
                  : 'border-[#C81D25]/45 bg-[#0B1026]/85'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-black text-red-300 uppercase">
                    🔴 {wheel.team1Name}
                  </span>
                  <button
                    onClick={() => patchWheel({ activeTeam: 1 })}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                      wheel.activeTeam === 1
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'bg-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {wheel.activeTeam === 1 ? 'Active Turn' : 'Set Turn'}
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      patchWheel({ team1TurnIdx: Math.max(0, wheel.team1TurnIdx - 1) })
                    }
                    className="rounded bg-white/10 p-0.5 text-slate-300"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="truncate text-xs font-bold text-white">
                    Up: {getPlayerLabel(activeT1Id, 'No players')}
                  </span>
                  <button
                    onClick={() => patchWheel({ team1TurnIdx: wheel.team1TurnIdx + 1 })}
                    className="rounded bg-white/10 p-0.5 text-slate-300"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400">
                  Bank: <strong className="font-mono-score text-white">${wheel.team1RoundBank}</strong>
                </p>
                <p className="font-mono-score text-xl font-black text-[#F5C542]">
                  ${wheel.team1Total}
                </p>
              </div>
            </div>

            {/* Team Two */}
            <div
              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2 ${
                wheel.activeTeam === 2
                  ? 'border-[#F5C542] bg-[#1B7A4E]/25'
                  : 'border-[#1B7A4E]/45 bg-[#0B1026]/85'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-xs font-black text-emerald-300 uppercase">
                    🟢 {wheel.team2Name}
                  </span>
                  <button
                    onClick={() => patchWheel({ activeTeam: 2 })}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-black uppercase ${
                      wheel.activeTeam === 2
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'bg-white/10 text-slate-400 hover:text-white'
                    }`}
                  >
                    {wheel.activeTeam === 2 ? 'Active Turn' : 'Set Turn'}
                  </button>
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <button
                    onClick={() =>
                      patchWheel({ team2TurnIdx: Math.max(0, wheel.team2TurnIdx - 1) })
                    }
                    className="rounded bg-white/10 p-0.5 text-slate-300"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="truncate text-xs font-bold text-white">
                    Up: {getPlayerLabel(activeT2Id, 'No players')}
                  </span>
                  <button
                    onClick={() => patchWheel({ team2TurnIdx: wheel.team2TurnIdx + 1 })}
                    className="rounded bg-white/10 p-0.5 text-slate-300"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400">
                  Bank: <strong className="font-mono-score text-white">${wheel.team2RoundBank}</strong>
                </p>
                <p className="font-mono-score text-xl font-black text-[#F5C542]">
                  ${wheel.team2Total}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Phrase Filters & Selector */}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            Puzzle Phrase ({filteredPhrases.length})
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
          value={wheel.phraseId}
          onChange={(e) => handleSelectPhrase(e.target.value)}
          className="w-full rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-3.5 py-2.5 text-sm font-bold text-white focus:border-[#F5C542] focus:outline-none"
        >
          {filteredPhrases.map((p, i) => (
            <option key={p.id} value={p.id}>
              #{i + 1} [{p.theme === 'christmas' ? '🎄' : '🎬'} {p.difficulty}] {p.category}
              {!state.mirrorMode ? ` — ${p.phrase}` : ''}
            </option>
          ))}
        </select>

        {/* Secret Phrase Preview */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1026]/80 px-4 py-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold tracking-widest text-[#F5C542] uppercase">
                Category: {currentPhrase.category}
              </span>
              <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
            </div>
            {state.mirrorMode && !wheel.solved ? (
              <p className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold italic text-slate-400">
                <ShieldAlert className="h-4 w-4 text-[#F5C542]" />
                Phrase hidden (Mirror Mode active)
              </p>
            ) : !hostReveal && !wheel.solved ? (
              <p className="mt-0.5 text-xs font-semibold italic text-slate-400">
                Phrase hidden — Host Play is ON (switch to Host Reveal to peek)
              </p>
            ) : (
              <p className="mt-0.5 font-mono-score text-base font-black tracking-wider text-white">
                {phraseUpper}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleResetPuzzle}
              className="flex items-center gap-1 rounded-lg border border-white/15 bg-[#070A1A] px-3 py-1.5 text-xs font-bold text-slate-300 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Puzzle
            </button>
            <button
              onClick={handleNextPuzzle}
              className="flex items-center gap-1 rounded-lg bg-[#F5C542]/20 border border-[#F5C542]/50 px-3 py-1.5 text-xs font-black text-[#FFE28A] hover:bg-[#F5C542]/30"
            >
              Next Puzzle <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Match Champion Banner on Host */}
      {isTeamMode && wheel.matchFinished && wheel.winnerBanner && (
        <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#FFE28A] bg-[#1B7A4E]/30 px-4 py-3 text-sm font-black text-[#FFE28A]">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-[#25A168]" />
          <span>{wheel.winnerBanner}</span>
        </div>
      )}

      {/* === COLLAPSIBLE TEAM SETUP PANEL (TEAM MODE) === */}
      {isTeamMode && showTeamSetup && (
        <div className="glass-card rounded-2xl border border-[#F5C542]/45 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
              Team One vs. Team Two Setup (1–{MAX_TEAM_SIZE} Players Each)
            </span>
            {importSource && (
              <button
                onClick={handleImportTeams}
                className="flex items-center gap-1.5 rounded-xl bg-[#F5C542] px-3.5 py-1.5 text-xs font-black text-[#0B1026] hover:bg-[#FFE28A]"
              >
                <Download className="h-3.5 w-3.5" /> Import Teams from {importSource.label}
              </button>
            )}
          </div>

          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-white/10 bg-[#070A1A]/85 p-2.5">
            <UserPlus className="h-4 w-4 text-[#F5C542]" />
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="min-w-[200px] flex-1 rounded-lg border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-white"
            >
              {state.contestants.map((c) => {
                const status = wheel.team1Ids.includes(c.id)
                  ? `(${wheel.team1Name})`
                  : wheel.team2Ids.includes(c.id)
                  ? `(${wheel.team2Name})`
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
              disabled={wheel.team1Ids.length >= MAX_TEAM_SIZE && !wheel.team1Ids.includes(selectedPlayerId)}
              className="rounded-lg bg-[#C81D25] px-3.5 py-2 text-xs font-black text-white hover:bg-[#E62E38] disabled:opacity-40"
            >
              + Add to {wheel.team1Name}
            </button>
            <button
              onClick={() => handleAddToTeam(2)}
              disabled={wheel.team2Ids.length >= MAX_TEAM_SIZE && !wheel.team2Ids.includes(selectedPlayerId)}
              className="rounded-lg bg-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white hover:bg-[#25A168] disabled:opacity-40"
            >
              + Add to {wheel.team2Name}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[#C81D25]/45 bg-[#0B1026]/80 p-3">
              <input
                type="text"
                value={wheel.team1Name}
                onChange={(e) => patchWheel({ team1Name: e.target.value })}
                className="mb-2 w-full rounded-lg border border-white/15 bg-[#070A1A] px-3 py-1.5 text-sm font-black text-white"
                placeholder="Team One Name"
              />
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {wheel.team1Ids.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players assigned</span>
                ) : (
                  wheel.team1Ids.map((pid) => (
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

            <div className="rounded-xl border border-[#1B7A4E]/45 bg-[#0B1026]/80 p-3">
              <input
                type="text"
                value={wheel.team2Name}
                onChange={(e) => patchWheel({ team2Name: e.target.value })}
                className="mb-2 w-full rounded-lg border border-white/15 bg-[#070A1A] px-3 py-1.5 text-sm font-black text-white"
                placeholder="Team Two Name"
              />
              <div className="flex flex-wrap gap-1.5 min-h-[28px]">
                {wheel.team2Ids.length === 0 ? (
                  <span className="text-xs italic text-slate-500">No players assigned</span>
                ) : (
                  wheel.team2Ids.map((pid) => (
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
        </div>
      )}

      {/* === PRIMARY CONTROLS: SPIN WHEEL + SOLVE PUZZLE === */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Spin Wheel Box */}
        <div className="glass-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
          <button
            onClick={handleSpinWheel}
            disabled={spinningLock || wheel.solved}
            className="flex items-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#F5C542] via-[#FFE28A] to-[#D99B1E] px-6 py-3.5 text-base font-black text-[#0B1026] shadow-lg shadow-[#F5C542]/30 transition hover:brightness-110 active:scale-95 disabled:opacity-60"
          >
            <Disc3 className={`h-6 w-6 ${spinningLock ? 'animate-spin' : ''}`} />
            {spinningLock ? 'SPINNING...' : 'SPIN WHEEL'}
          </button>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <p className="text-[11px] font-bold uppercase text-slate-400">Landed Wedge</p>
              <p className="font-mono-score text-lg font-black text-white">
                {activeWedge ? activeWedge.label : 'Not Spun'}
              </p>
            </div>
            {!isTeamMode && (
              <div className="rounded-xl border border-[#F5C542]/40 bg-[#070A1A] px-3.5 py-2 text-right">
                <p className="text-[10px] font-bold uppercase text-slate-400">Round Pot</p>
                <p className="font-mono-score text-xl font-black text-[#F5C542]">
                  ${wheel.roundPot}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Solve Puzzle Box */}
        <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase text-slate-400">
              {isTeamMode ? 'Turn Status' : 'Last Letter Called'}
            </p>
            <p className="truncate text-sm font-bold text-white">
              {wheel.turnNotice ? (
                wheel.turnNotice
              ) : wheel.lastGuessedLetter ? (
                <>
                  <span className="font-mono-score text-lg text-[#F5C542]">
                    {wheel.lastGuessedLetter}
                  </span>{' '}
                  — {wheel.lastGuessCount} {wheel.lastGuessCount === 1 ? 'match' : 'matches'}
                </>
              ) : (
                'Spin to start!'
              )}
            </p>
          </div>

          <button
            onClick={() => solveForActiveTeam()}
            disabled={wheel.solved}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] px-5 py-3 text-xs font-black text-white shadow-lg shadow-[#1B7A4E]/40 transition hover:brightness-110 disabled:opacity-50"
          >
            {wheel.solved ? (
              <>
                <CheckCircle2 className="h-5 w-5" /> PUZZLE SOLVED
              </>
            ) : (
              <>
                <Sparkles className="h-5 w-5" />{' '}
                {isTeamMode
                  ? `SOLVE (${teamName(wheel.activeTeam)} Wins Round!)`
                  : 'REVEAL / SOLVE PUZZLE'}
              </>
            )}
          </button>
        </div>
      </div>

      {/* === BUY A VOWEL ($250) === */}
      {(() => {
        const vowelList = ['A', 'E', 'I', 'O', 'U'];
        const activeBank = isTeamMode
          ? wheel.activeTeam === 1
            ? wheel.team1RoundBank
            : wheel.team2RoundBank
          : wheel.roundPot;
        const isFreePlay = activeWedge?.type === 'free-play';
        const canBuyVowel = !wheel.solved && (isFreePlay || activeBank >= 250);
        const remainingPuzzleVowels = vowelList.filter(
          (v) => phraseUpper.includes(v) && !wheel.guessedLetters.includes(v)
        );
        const allVowelsBought = remainingPuzzleVowels.length === 0;

        return (
          <div className="glass-panel rounded-2xl border border-[#F5C542]/30 p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                  Buy a Vowel
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                    isFreePlay
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-[#F5C542]/15 text-[#FFE28A]'
                  }`}
                >
                  {isFreePlay ? 'Free Play ($0)' : '$250'}
                </span>
                {allVowelsBought && (
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-black text-emerald-300 uppercase">
                    No Vowels Left!
                  </span>
                )}
              </div>
              <span className="text-xs font-semibold text-slate-400">
                {isFreePlay
                  ? 'Free vowel on Free Play!'
                  : canBuyVowel
                  ? `${isTeamMode ? teamName(wheel.activeTeam) : 'Round Pot'} Bank: $${activeBank.toLocaleString()} — click a vowel to buy (-$250)`
                  : `Need $250 in ${isTeamMode ? `${teamName(wheel.activeTeam)}'s Bank` : 'Round Pot'} (currently $${activeBank.toLocaleString()})`}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {vowelList.map((letter) => {
                const isGuessed = wheel.guessedLetters.includes(letter);
                const isHit = phraseUpper.includes(letter);

                return (
                  <button
                    key={letter}
                    onClick={() => handleGuessLetter(letter)}
                    disabled={isGuessed || !canBuyVowel}
                    className={`flex h-12 items-center justify-center gap-1.5 rounded-xl border font-mono-score text-lg font-black transition ${
                      isGuessed
                        ? isHit
                          ? 'border-[#25A168] bg-[#1B7A4E]/40 text-emerald-200 opacity-75'
                          : 'border-red-500/30 bg-[#C81D25]/20 text-red-400/60 line-through opacity-50'
                        : canBuyVowel
                        ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] hover:bg-[#F5C542] hover:text-[#0B1026] active:scale-95'
                        : 'cursor-not-allowed border-white/10 bg-[#0B1026]/60 text-slate-500 opacity-50'
                    }`}
                  >
                    <span>{letter}</span>
                    {!isGuessed && (
                      <span className="text-[10px] font-bold opacity-75">
                        {isFreePlay ? 'FREE' : '$250'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* === CALL A CONSONANT GRID === */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-widest text-slate-200 uppercase">
            Call a Consonant
          </span>
          <span className="text-xs text-slate-400">
            Click to reveal all occurrences on TV
          </span>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {ALPHABET.filter((l) => !VOWELS.has(l)).map((letter) => {
            const isGuessed = wheel.guessedLetters.includes(letter);
            const isHit = phraseUpper.includes(letter);

            return (
              <button
                key={letter}
                onClick={() => handleGuessLetter(letter)}
                disabled={isGuessed || wheel.solved}
                className={`flex h-11 items-center justify-center rounded-xl border font-mono-score text-lg font-black transition ${
                  isGuessed
                    ? isHit
                      ? 'border-[#25A168] bg-[#1B7A4E]/40 text-emerald-200 opacity-75'
                      : 'border-red-500/30 bg-[#C81D25]/20 text-red-400/60 line-through opacity-50'
                    : 'border-white/15 bg-[#0B1026] text-white hover:border-[#F5C542] hover:bg-[#141C3A]'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      </div>

      {/* === CLASSIC MODE ONLY: AWARD ROUND POINTS TO INDIVIDUAL CONTESTANT === */}
      {!isTeamMode && (
        <div className="glass-card rounded-2xl p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-[#F5C542]" />
              <span className="text-sm font-bold text-white">
                Award Round Points to Contestant
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase text-slate-400">Solve Bonus:</span>
              <input
                type="number"
                step={100}
                min={0}
                value={customBonus}
                onChange={(e) => setCustomBonus(Math.max(0, parseInt(e.target.value, 10) || 0))}
                className="w-24 rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1 font-mono-score text-xs font-bold text-[#F5C542]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {state.contestants.map((c) => {
              const awardPot = wheel.roundPot > 0 ? wheel.roundPot : customBonus;
              return (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0B1026] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-white">
                      {c.name}
                    </p>
                    <p className="font-mono-score text-xs text-[#F5C542]">${c.score}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleAwardClassicPoints(c.id, awardPot)}
                      className="rounded-lg bg-[#1B7A4E] px-3 py-1.5 font-mono-score text-xs font-black text-white hover:bg-[#25A168]"
                    >
                      +${awardPot}
                    </button>
                    {wheel.roundPot > 0 && (
                      <button
                        onClick={() => handleAwardClassicPoints(c.id, customBonus)}
                        className="rounded-lg border border-[#F5C542]/40 bg-[#070A1A] px-2.5 py-1.5 font-mono-score text-xs font-bold text-[#FFE28A] hover:bg-[#F5C542]/20"
                        title="Award Solve Bonus"
                      >
                        +${customBonus}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
