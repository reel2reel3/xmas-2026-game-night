import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Zap,
  ThumbsUp,
  Trophy,
  Sun,
  Wifi,
  WifiOff,
  UserPlus,
  LogOut,
  CheckCircle2,
  Lock,
  Sparkles,
  Flame,
} from 'lucide-react';
import { StudioLayout } from '../components/StudioLayout';
import {
  CONTESTANT_AVATARS,
  CONTESTANT_COLORS,
  Contestant,
  GameId,
} from '../types/game';
import { normalizeRoomCode, useRoomSync } from '../lib/socket';
import {
  DEFAULT_MYSTERY_SCENE_DATA,
  getActiveMysteryPicker,
  type MysterySceneData,
} from '../games/MysterySceneTV';
import {
  DEFAULT_PRICE_YEAR_DATA,
  formatPriceYearValue,
  type PriceYearData,
} from '../games/PriceYearTV';
import { PRICE_AND_YEAR_ITEMS } from '../data/priceAndYear';
import {
  DEFAULT_QUICK_FIRE_DATA,
  type QuickFireData,
} from '../games/QuickFireTV';
import { QUICK_FIRE_QUESTIONS } from '../data/quickFire';
import {
  DEFAULT_SCATTERGORIES_DATA,
  type ScattergoriesData,
} from '../games/ScattergoriesTV';
import { SCATTERGORIES_LISTS, TWO_TRUTHS_ITEMS } from '../data/partyExtras';
import {
  DEFAULT_TWO_TRUTHS_DATA,
  type TwoTruthsData,
} from '../games/TwoTruthsTV';
import {
  DEFAULT_CHARADES_DATA,
  type CharadesData,
} from '../games/CharadesTV';
import { CHARADES_PROMPTS, FIVE_SECOND_PROMPTS, WHO_SAID_IT_QUOTES } from '../data/partyExtras';
import {
  DEFAULT_FIVE_SECOND_DATA,
  type FiveSecondData,
} from '../games/FiveSecondTV';
import {
  DEFAULT_WHO_SAID_IT_DATA,
  type WhoSaidItData,
} from '../games/WhoSaidItTV';
import { getTeamTurnInfo, type TeamTurnData } from '../lib/teamTurnHelper';
import {
  SUDDEN_DEATH_CHARADES,
  SUDDEN_DEATH_FIVE_SECOND,
  SUDDEN_DEATH_PRICE_YEAR,
  SUDDEN_DEATH_QUICK_FIRE,
  SUDDEN_DEATH_SCATTERGORIES,
  SUDDEN_DEATH_TWO_TRUTHS,
  SUDDEN_DEATH_WHO_SAID_IT,
} from '../data/suddenDeath';
import { playSound, setActiveBuzzInSound, unlockAudio } from '../lib/soundEngine';

const GAME_LABELS: Record<GameId, string> = {
  lobby: 'Studio Lobby',
  scoreboard: 'Full Night Scoreboard',
  'mystery-scene': 'Mystery Scene Reveal',
  'family-feud': 'Family Feud',
  jeopardy: 'Holiday Jeopardy!',
  wheel: 'Wheel of Fortune',
  'word-scramble': 'Word Scramble',
  'emoji-rebus': 'Emoji Rebus',
  'music-trivia': 'Music Trivia',
  'price-year': 'Price Is Right / Guess the Year',
  'quick-fire': 'Quick-Fire Trivia',
  'five-second': '5-Second Rule',
  charades: 'Holiday Charades',
  'who-said-it': 'Who Said It?',
  scattergories: 'Holiday Scattergories',
  'two-truths': 'Two Truths & a Lie',
  'kids-corner': 'Kids Corner',
};

interface SavedIdentity {
  contestantId: string;
  contestantName: string;
  color: string;
  avatar: string;
}

const LAST_BUZZER_ROOM_KEY = 'xmas-2026-last-buzzer-room';

export const BuzzerPage: React.FC = () => {
  const { roomCode: paramCode } = useParams<{ roomCode?: string }>();
  const navigate = useNavigate();

  const [manualRoomCode, setManualRoomCode] = useState('');

  useEffect(() => {
    if (!paramCode) {
      try {
        const last = localStorage.getItem(LAST_BUZZER_ROOM_KEY);
        const normalized = last ? normalizeRoomCode(last) : '';
        if (normalized) {
          navigate(`/buzzer/${normalized}`, { replace: true });
        }
      } catch {
        // ignore
      }
    }
  }, [paramCode, navigate]);

  if (!paramCode) {
    return (
      <StudioLayout snowEnabled={true}>
        <div className="mx-auto flex min-h-screen w-full max-w-md flex-col items-center justify-center px-5 py-10 text-center">
          <div className="glass-panel gold-border-glow w-full rounded-3xl p-7">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-[#C81D25] to-[#E62E38] text-white shadow-lg shadow-[#C81D25]/35">
              <Zap className="h-7 w-7" />
            </div>
            <h1 className="font-display text-gold-gradient text-3xl font-bold">
              Phone Buzzer
            </h1>
            <p className="mt-2 text-sm text-slate-300">
              Enter the 4-letter Studio Room Code shown on the TV screen.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const code = normalizeRoomCode(manualRoomCode);
                if (code) navigate(`/buzzer/${code}`);
              }}
              className="mt-6 flex flex-col gap-3"
            >
              <input
                type="text"
                value={manualRoomCode}
                onChange={(e) =>
                  setManualRoomCode(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
                  )
                }
                placeholder="ROOM CODE"
                autoFocus
                className="font-mono-score w-full rounded-2xl border border-white/20 bg-[#0B1026]/90 px-4 py-4 text-center text-2xl font-extrabold tracking-[0.28em] text-[#F5C542] placeholder:text-slate-600 focus:border-[#F5C542] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!manualRoomCode.trim()}
                className="w-full rounded-2xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3.5 text-base font-extrabold text-[#0B1026] shadow-lg transition hover:brightness-105 active:scale-95 disabled:opacity-40"
              >
                Enter Studio Room
              </button>
            </form>
          </div>
        </div>
      </StudioLayout>
    );
  }

  return <BuzzerRoomView rawRoomCode={paramCode} />;
};

const BuzzerRoomView: React.FC<{ rawRoomCode: string }> = ({ rawRoomCode }) => {
  const roomCode = normalizeRoomCode(rawRoomCode);
  const storageKey = `xmas-2026-buzzer-id-${roomCode}`;

  useEffect(() => {
    if (roomCode) {
      try {
        localStorage.setItem(LAST_BUZZER_ROOM_KEY, roomCode);
      } catch {
        // ignore
      }
    }
  }, [roomCode]);

  const [keepAwake, setKeepAwake] = useState(true);
  const [wakeActive, setWakeActive] = useState(false);

  useEffect(() => {
    if (!keepAwake || typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      setWakeActive(false);
      return;
    }

    let sentinel: { release: () => Promise<void>; addEventListener?: (t: string, cb: () => void) => void } | null = null;
    let cancelled = false;

    const requestLock = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      try {
        const wl = await (navigator as any).wakeLock.request('screen');
        if (cancelled) {
          wl.release?.().catch(() => {});
          return;
        }
        sentinel = wl;
        setWakeActive(true);
        wl.addEventListener?.('release', () => {
          if (!cancelled) setWakeActive(false);
        });
      } catch {
        setWakeActive(false);
      }
    };

    requestLock();
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        requestLock();
      }
    };
    const onFirstTouch = () => {
      if (!sentinel) requestLock();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pointerdown', onFirstTouch, { passive: true });

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pointerdown', onFirstTouch);
      sentinel?.release?.().catch(() => {});
      sentinel = null;
    };
  }, [keepAwake]);

  const {
    state,
    connected,
    pressBuzzer,
    joinContestant,
    pickMysteryTile,
    submitPriceYearGuess,
    submitQuickFireSelection,
    submitScattergoriesAnswers,
    submitScattergoriesGoodVotes,
    submitTwoTruthsSelection,
    submitCharadesGuess,
    submitCharadesGoodVote,
    submitFiveSecondAnswer,
    submitFiveSecondGoodVote,
    submitWhoSaidItGuess,
    submitWhoSaidItGoodVote,
  } = useRoomSync(roomCode, 'buzzer');

  const [identity, setIdentity] = useState<SavedIdentity | null>(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      return raw ? (JSON.parse(raw) as SavedIdentity) : null;
    } catch {
      return null;
    }
  });

  const [customName, setCustomName] = useState('');
  const [pickedColor, setPickedColor] = useState<string>(CONTESTANT_COLORS[0]);
  const [pickedAvatar, setPickedAvatar] = useState<string>(CONTESTANT_AVATARS[0]);
  const [justBuzzed, setJustBuzzed] = useState(false);

  useEffect(() => {
    if (!state.buzzerLocked) {
      setJustBuzzed(false);
    }
  }, [state.buzzerLocked]);

  useEffect(() => {
    if (state.buzzInSoundUrl) {
      setActiveBuzzInSound(state.buzzInSoundUrl);
    }
  }, [state.buzzInSoundUrl]);

  const activeContestant: Contestant | undefined = useMemo(() => {
    if (!identity) return undefined;
    return state.contestants.find(
      (c) =>
        c.id === identity.contestantId ||
        c.name.toLowerCase() === identity.contestantName.toLowerCase()
    );
  }, [identity, state.contestants]);

  const sortedRank = useMemo(() => {
    if (!activeContestant) return null;
    const sorted = [...state.contestants].sort((a, b) => b.score - a.score);
    const idx = sorted.findIndex((c) => c.id === activeContestant.id);
    return idx >= 0 ? idx + 1 : null;
  }, [activeContestant, state.contestants]);

  const saveIdentity = (id: SavedIdentity) => {
    setIdentity(id);
    try {
      localStorage.setItem(storageKey, JSON.stringify(id));
    } catch {
      // ignore
    }
  };

  const handleSelectTeam = (c: Contestant) => {
    unlockAudio();
    saveIdentity({
      contestantId: c.id,
      contestantName: c.name,
      color: c.color,
      avatar: c.avatar,
    });
  };

  const handleCreateGuest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    unlockAudio();
    const newPlayer: Contestant = {
      id: `guest-${Date.now().toString(36)}`,
      name: trimmed.slice(0, 28),
      score: 0,
      nightTotal: 0,
      color: pickedColor,
      avatar: pickedAvatar,
      streak: 0,
    };
    joinContestant(newPlayer);
    saveIdentity({
      contestantId: newPlayer.id,
      contestantName: newPlayer.name,
      color: newPlayer.color,
      avatar: newPlayer.avatar,
    });
  };

  const currentContestantId = activeContestant?.id || identity?.contestantId || '';
  const hasFaceOffRestriction =
    Array.isArray(state.allowedBuzzerIds) && state.allowedBuzzerIds.length > 0;
  const isAllowedToBuzz =
    !hasFaceOffRestriction ||
    (!!currentContestantId && state.allowedBuzzerIds!.includes(currentContestantId));
  const isFaceOffSpectator = hasFaceOffRestriction && !isAllowedToBuzz;
  const isAtPodium = hasFaceOffRestriction && isAllowedToBuzz;

  const handleBuzz = () => {
    if (!identity || isFaceOffSpectator) return;
    unlockAudio();
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate([55, 25, 95]);
      } catch {
        // ignore unsupported vibration
      }
    }
    setJustBuzzed(true);
    playSound('buzzer');
    pressBuzzer({
      contestantId: activeContestant?.id || identity.contestantId,
      contestantName: activeContestant?.name || identity.contestantName,
      color: activeContestant?.color || identity.color,
    });
  };

  const handleSwitchPlayer = () => {
    setIdentity(null);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const isMyBuzzWinner =
    !!identity &&
    !!state.activeBuzzer &&
    (state.activeBuzzer.contestantId === identity.contestantId ||
      state.activeBuzzer.contestantName.toLowerCase() === identity.contestantName.toLowerCase());

  const myQueueIndex = identity
    ? state.buzzerQueue.findIndex(
        (b) =>
          b.contestantId === identity.contestantId ||
          b.contestantName.toLowerCase() === identity.contestantName.toLowerCase()
      )
    : -1;

  const isMysterySceneActive = state.activeGame === 'mystery-scene';
  const mysteryData: MysterySceneData = useMemo(
    () => ({
      ...DEFAULT_MYSTERY_SCENE_DATA,
      ...(state.gameData?.mysteryScene || {}),
    }),
    [state.gameData?.mysteryScene]
  );
  const mysteryRevealedSet = useMemo(
    () => new Set<number>(mysteryData.revealedTiles ?? []),
    [mysteryData.revealedTiles]
  );
  const mysteryPicker = useMemo(
    () => getActiveMysteryPicker(mysteryData, state.contestants),
    [mysteryData, state.contestants]
  );
  const isPriceYearActive =
    state.activeGame === 'price-year' && state.gameData?.gameStarted === true;
  const priceYearData: PriceYearData = useMemo(
    () => ({
      ...DEFAULT_PRICE_YEAR_DATA,
      ...(state.gameData?.priceYear || {}),
    }),
    [state.gameData?.priceYear]
  );
  const priceYearItem = useMemo(
    () =>
      PRICE_AND_YEAR_ITEMS.find((i) => i.id === priceYearData.currentId) ??
      SUDDEN_DEATH_PRICE_YEAR.find((i) => i.id === priceYearData.currentId) ??
      PRICE_AND_YEAR_ITEMS[0],
    [priceYearData.currentId]
  );
  const [priceYearInput, setPriceYearInput] = useState('');
  const lastPriceYearItemIdRef = useRef<string>('');
  const submittedPriceYearGuess = currentContestantId
    ? (priceYearData.guesses?.[currentContestantId] ?? '').trim()
    : '';

  useEffect(() => {
    if (lastPriceYearItemIdRef.current !== priceYearData.currentId) {
      lastPriceYearItemIdRef.current = priceYearData.currentId;
      setPriceYearInput(submittedPriceYearGuess);
    }
  }, [priceYearData.currentId, submittedPriceYearGuess]);

  const handleSubmitPriceYearGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentContestantId || priceYearData.revealed) return;
    const cleaned = priceYearInput.replace(/[^0-9.]/g, '').trim();
    if (!cleaned) return;
    submitPriceYearGuess({
      contestantId: currentContestantId,
      guess: cleaned,
    });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(40);
      } catch {
        // ignore
      }
    }
  };

  const isQuickFireActive =
    state.activeGame === 'quick-fire' && state.gameData?.gameStarted === true;
  const quickFireData: QuickFireData = useMemo(
    () => ({
      ...DEFAULT_QUICK_FIRE_DATA,
      ...(state.gameData?.quickFire || {}),
    }),
    [state.gameData?.quickFire]
  );
  const quickFireQuestion = useMemo(
    () =>
      QUICK_FIRE_QUESTIONS.find((q) => q.id === quickFireData.currentId) ??
      SUDDEN_DEATH_QUICK_FIRE.find((q) => q.id === quickFireData.currentId) ??
      QUICK_FIRE_QUESTIONS[0],
    [quickFireData.currentId]
  );
  const myQuickFireSelection = currentContestantId
    ? quickFireData.selections?.[currentContestantId]
    : undefined;

  const handleSelectQuickFireOption = (optionIndex: number) => {
    if (!currentContestantId || quickFireData.answerRevealed) {
      return;
    }
    submitQuickFireSelection({
      contestantId: currentContestantId,
      optionIndex,
    });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(35);
      } catch {
        // ignore
      }
    }
  };

  // === TWO TRUTHS PHONE STATE ===
  const isTwoTruthsActive =
    state.activeGame === 'two-truths' && state.gameData?.gameStarted === true;
  const twoTruthsData: TwoTruthsData = useMemo(
    () => ({
      ...DEFAULT_TWO_TRUTHS_DATA,
      ...(state.gameData?.twoTruths || {}),
    }),
    [state.gameData?.twoTruths]
  );
  const twoTruthsItem = useMemo(
    () =>
      TWO_TRUTHS_ITEMS.find((i) => i.id === twoTruthsData.currentId) ??
      SUDDEN_DEATH_TWO_TRUTHS.find((i) => i.id === twoTruthsData.currentId) ??
      TWO_TRUTHS_ITEMS[0],
    [twoTruthsData.currentId]
  );
  const myTwoTruthsSelection = currentContestantId
    ? twoTruthsData.selections?.[currentContestantId]
    : undefined;

  const handleSelectTwoTruthsOption = (optionIndex: number) => {
    if (!currentContestantId || twoTruthsData.revealed) return;
    submitTwoTruthsSelection({
      contestantId: currentContestantId,
      optionIndex,
    });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(35);
      } catch {
        // ignore
      }
    }
  };

  // === CHARADES PHONE STATE ===
  const isCharadesActive =
    state.activeGame === 'charades' && state.gameData?.gameStarted === true;
  const charadesData: CharadesData = useMemo(
    () => ({
      ...DEFAULT_CHARADES_DATA,
      ...(state.gameData?.charades || {}),
    }),
    [state.gameData?.charades]
  );
  const charadesPrompt = useMemo(
    () =>
      CHARADES_PROMPTS.find((p) => p.id === charadesData.currentId) ??
      SUDDEN_DEATH_CHARADES.find((p) => p.id === charadesData.currentId) ??
      CHARADES_PROMPTS[0],
    [charadesData.currentId]
  );
  const [charadesNow, setCharadesNow] = useState(() => Date.now());
  const [charadesLocalEndAt, setCharadesLocalEndAt] = useState<number | null>(null);
  const charadesLastSyncIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isCharadesActive || !charadesData.timerEndAt) {
      setCharadesLocalEndAt(null);
      charadesLastSyncIdRef.current = null;
      return;
    }
    if (
      typeof charadesData.timerSyncId === 'number' &&
      typeof charadesData.timerRemainingAtSync === 'number'
    ) {
      if (charadesLastSyncIdRef.current !== charadesData.timerSyncId) {
        charadesLastSyncIdRef.current = charadesData.timerSyncId;
        setCharadesLocalEndAt(
          Date.now() + Math.max(0, charadesData.timerRemainingAtSync) * 1000
        );
        setCharadesNow(Date.now());
      }
    } else {
      setCharadesLocalEndAt(charadesData.timerEndAt);
      setCharadesNow(Date.now());
    }
  }, [
    isCharadesActive,
    charadesData.timerEndAt,
    charadesData.timerSyncId,
    charadesData.timerRemainingAtSync,
  ]);

  useEffect(() => {
    if (!isCharadesActive || !charadesLocalEndAt) return;
    setCharadesNow(Date.now());
    const id = window.setInterval(() => setCharadesNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [isCharadesActive, charadesLocalEndAt]);

  const charadesSecondsLeft = useMemo(() => {
    if (charadesLocalEndAt) {
      const refNow = Math.max(charadesNow, Date.now());
      return Math.max(0, Math.ceil((charadesLocalEndAt - refNow) / 1000));
    }
    if (charadesData.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(charadesData.timerPausedLeft));
    }
    return charadesData.timerTotal;
  }, [
    charadesLocalEndAt,
    charadesData.timerPausedLeft,
    charadesData.timerTotal,
    charadesNow,
  ]);

  const isCharadesTimeUp =
    charadesData.timerEndAt !== null && charadesSecondsLeft === 0;
  const isCharadesLocked =
    isCharadesTimeUp || charadesData.wordRevealed || charadesData.roundScored;
  const myCharadesGuess = currentContestantId
    ? charadesData.guesses?.[currentContestantId]
    : undefined;
  const isMyCharadesGood = Boolean(
    currentContestantId && charadesData.goodIds?.[currentContestantId]
  );
  const isMyCharadesLocked = Boolean(
    currentContestantId && charadesData.goodVotesLocked?.[currentContestantId]
  );

  const handleToggleCharadesGood = () => {
    if (!currentContestantId || charadesData.roundScored || isMyCharadesLocked) return;
    submitCharadesGoodVote({
      contestantId: currentContestantId,
      isGood: !isMyCharadesGood,
      locked: false,
    });
  };

  const handleLockCharadesVote = () => {
    if (!currentContestantId || charadesData.roundScored) return;
    submitCharadesGoodVote({
      contestantId: currentContestantId,
      isGood: isMyCharadesGood,
      locked: true,
    });
  };
  const [charadesDraft, setCharadesDraft] = useState('');
  const [charadesSaved, setCharadesSaved] = useState(false);

  const prevCharadesIdRef = useRef(charadesData.currentId);
  useEffect(() => {
    if (prevCharadesIdRef.current !== charadesData.currentId) {
      prevCharadesIdRef.current = charadesData.currentId;
      setCharadesDraft(myCharadesGuess ?? '');
      setCharadesSaved(false);
    }
  }, [charadesData.currentId, myCharadesGuess]);

  useEffect(() => {
    if (
      !isCharadesActive ||
      !isCharadesTimeUp ||
      !currentContestantId ||
      charadesData.wordRevealed ||
      charadesData.roundScored
    ) {
      return;
    }
    const trimmed = charadesDraft.trim();
    if (trimmed && trimmed !== (myCharadesGuess ?? '').trim()) {
      submitCharadesGuess({
        contestantId: currentContestantId,
        guess: trimmed,
      });
    }
  }, [
    isCharadesActive,
    isCharadesTimeUp,
    currentContestantId,
    charadesData.wordRevealed,
    charadesData.roundScored,
    charadesDraft,
    myCharadesGuess,
    submitCharadesGuess,
  ]);

  const handleSubmitCharadesGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentContestantId || isCharadesLocked || !charadesDraft.trim()) return;
    submitCharadesGuess({
      contestantId: currentContestantId,
      guess: charadesDraft.trim(),
    });
    setCharadesSaved(true);
    window.setTimeout(() => setCharadesSaved(false), 1800);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(35);
      } catch {
        // ignore
      }
    }
  };

  // === 5-SECOND RULE PHONE STATE ===
  const isFiveSecondActive =
    state.activeGame === 'five-second' && state.gameData?.gameStarted === true;
  const fiveSecondData: FiveSecondData = useMemo(
    () => ({
      ...DEFAULT_FIVE_SECOND_DATA,
      ...(state.gameData?.fiveSecond || {}),
    }),
    [state.gameData?.fiveSecond]
  );
  const fiveSecondPrompt = useMemo(
    () =>
      FIVE_SECOND_PROMPTS.find((p) => p.id === fiveSecondData.currentId) ??
      SUDDEN_DEATH_FIVE_SECOND.find((p) => p.id === fiveSecondData.currentId) ??
      FIVE_SECOND_PROMPTS[0],
    [fiveSecondData.currentId]
  );
  const [fsNow, setFsNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isFiveSecondActive || !fiveSecondData.timerEndAt || fiveSecondData.status !== 'running') {
      return;
    }
    setFsNow(Date.now());
    const id = window.setInterval(() => setFsNow(Date.now()), 120);
    return () => window.clearInterval(id);
  }, [isFiveSecondActive, fiveSecondData.timerEndAt, fiveSecondData.status]);

  const fsSecondsLeft = useMemo(() => {
    if (fiveSecondData.status === 'passed' || fiveSecondData.status === 'buzzed') return 0;
    if (fiveSecondData.timerEndAt) {
      return Math.max(0, Math.ceil((fiveSecondData.timerEndAt - fsNow) / 1000));
    }
    return fiveSecondData.timerTotal;
  }, [fiveSecondData.status, fiveSecondData.timerEndAt, fiveSecondData.timerTotal, fsNow]);

  const isFsTimeUp =
    fiveSecondData.status === 'buzzed' ||
    (fiveSecondData.timerEndAt !== null && fsSecondsLeft === 0);
  const isFsLocked =
    fiveSecondData.status === 'idle' ||
    isFsTimeUp ||
    Boolean(fiveSecondData.answersRevealed) ||
    Boolean(fiveSecondData.roundScored);
  const myFsAnswer = currentContestantId
    ? fiveSecondData.answers?.[currentContestantId]
    : undefined;
  const isMyFsGood = Boolean(
    currentContestantId && fiveSecondData.goodIds?.[currentContestantId]
  );
  const isMyFsVoteLocked = Boolean(
    currentContestantId && fiveSecondData.goodVotesLocked?.[currentContestantId]
  );
  const [fsDraftLines, setFsDraftLines] = useState<[string, string, string]>(['', '', '']);
  const [fsSaved, setFsSaved] = useState(false);

  const fsCombinedDraft = fsDraftLines
    .map((line) => line.trim())
    .filter(Boolean)
    .join(', ');

  const prevFsIdRef = useRef(fiveSecondData.currentId);
  useEffect(() => {
    if (prevFsIdRef.current !== fiveSecondData.currentId) {
      prevFsIdRef.current = fiveSecondData.currentId;
      const parts = (myFsAnswer ?? '').split(',').map((p) => p.trim());
      setFsDraftLines([parts[0] ?? '', parts[1] ?? '', parts[2] ?? '']);
      setFsSaved(false);
    }
  }, [fiveSecondData.currentId, myFsAnswer]);

  useEffect(() => {
    if (
      !isFiveSecondActive ||
      !isFsTimeUp ||
      !currentContestantId ||
      fiveSecondData.answersRevealed ||
      fiveSecondData.roundScored
    ) {
      return;
    }
    if (fsCombinedDraft && fsCombinedDraft !== (myFsAnswer ?? '').trim()) {
      submitFiveSecondAnswer({ contestantId: currentContestantId, answer: fsCombinedDraft });
    }
  }, [
    isFiveSecondActive,
    isFsTimeUp,
    currentContestantId,
    fiveSecondData.answersRevealed,
    fiveSecondData.roundScored,
    fsCombinedDraft,
    myFsAnswer,
    submitFiveSecondAnswer,
  ]);

  const handleSubmitFsAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentContestantId || isFsLocked || !fsCombinedDraft) return;
    submitFiveSecondAnswer({ contestantId: currentContestantId, answer: fsCombinedDraft });
    setFsSaved(true);
    window.setTimeout(() => setFsSaved(false), 1800);
  };

  const handleToggleFsGood = () => {
    if (!currentContestantId || fiveSecondData.roundScored || isMyFsVoteLocked) return;
    submitFiveSecondGoodVote({
      contestantId: currentContestantId,
      isGood: !isMyFsGood,
    });
  };

  const handleLockFsVote = () => {
    if (!currentContestantId || fiveSecondData.roundScored) return;
    submitFiveSecondGoodVote({
      contestantId: currentContestantId,
      isGood: isMyFsGood,
      locked: true,
    });
  };

  // === WHO SAID IT PHONE STATE ===
  const isWhoSaidItActive =
    state.activeGame === 'who-said-it' && state.gameData?.gameStarted === true;
  const whoSaidItData: WhoSaidItData = useMemo(
    () => ({
      ...DEFAULT_WHO_SAID_IT_DATA,
      ...(state.gameData?.whoSaidIt || {}),
    }),
    [state.gameData?.whoSaidIt]
  );
  const whoSaidItQuote = useMemo(
    () =>
      WHO_SAID_IT_QUOTES.find((q) => q.id === whoSaidItData.currentId) ??
      SUDDEN_DEATH_WHO_SAID_IT.find((q) => q.id === whoSaidItData.currentId) ??
      WHO_SAID_IT_QUOTES[0],
    [whoSaidItData.currentId]
  );
  const myWhoGuess = currentContestantId
    ? (whoSaidItData.guesses?.[currentContestantId] ?? '').trim()
    : '';
  const isMyWhoGood = Boolean(
    currentContestantId && whoSaidItData.goodVotes?.[currentContestantId]
  );
  const isMyWhoLocked = Boolean(
    currentContestantId && whoSaidItData.goodVotesLocked?.[currentContestantId]
  );
  const [whoGuessInput, setWhoGuessInput] = useState('');
  const prevWhoIdRef = useRef(whoSaidItData.currentId);
  useEffect(() => {
    if (prevWhoIdRef.current !== whoSaidItData.currentId) {
      prevWhoIdRef.current = whoSaidItData.currentId;
      setWhoGuessInput(myWhoGuess);
    }
  }, [whoSaidItData.currentId, myWhoGuess]);

  const [whoNow, setWhoNow] = useState(() => Date.now());
  const [whoLocalEndAt, setWhoLocalEndAt] = useState<number | null>(null);
  const whoLastSyncIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isWhoSaidItActive || !whoSaidItData.timerEndAt) {
      setWhoLocalEndAt(null);
      whoLastSyncIdRef.current = null;
      return;
    }
    if (
      typeof whoSaidItData.timerSyncId === 'number' &&
      typeof whoSaidItData.timerRemainingAtSync === 'number'
    ) {
      if (whoLastSyncIdRef.current !== whoSaidItData.timerSyncId) {
        whoLastSyncIdRef.current = whoSaidItData.timerSyncId;
        setWhoLocalEndAt(
          Date.now() + Math.max(0, whoSaidItData.timerRemainingAtSync) * 1000
        );
        setWhoNow(Date.now());
      }
    } else {
      setWhoLocalEndAt(whoSaidItData.timerEndAt);
      setWhoNow(Date.now());
    }
  }, [
    isWhoSaidItActive,
    whoSaidItData.timerEndAt,
    whoSaidItData.timerSyncId,
    whoSaidItData.timerRemainingAtSync,
  ]);

  useEffect(() => {
    if (!isWhoSaidItActive || !whoLocalEndAt) return;
    setWhoNow(Date.now());
    const id = window.setInterval(() => setWhoNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [isWhoSaidItActive, whoLocalEndAt]);

  const whoIsTimed = whoSaidItData.timerMode === 'timed';
  const whoSecondsLeft = useMemo(() => {
    if (whoLocalEndAt) {
      const refNow = Math.max(whoNow, Date.now());
      return Math.max(0, Math.ceil((whoLocalEndAt - refNow) / 1000));
    }
    if (
      whoSaidItData.timerPausedLeft !== null &&
      whoSaidItData.timerPausedLeft !== undefined
    ) {
      return Math.max(0, Math.ceil(whoSaidItData.timerPausedLeft));
    }
    return whoSaidItData.timerTotal ?? 60;
  }, [whoLocalEndAt, whoSaidItData.timerPausedLeft, whoSaidItData.timerTotal, whoNow]);

  const isWhoTimeUp =
    whoIsTimed && whoSaidItData.timerEndAt !== null && whoSecondsLeft === 0;

  useEffect(() => {
    if (
      !isWhoSaidItActive ||
      !isWhoTimeUp ||
      !currentContestantId ||
      whoSaidItData.answersRevealed ||
      whoSaidItData.roundScored
    ) {
      return;
    }
    const cleaned = whoGuessInput.trim();
    if (cleaned && cleaned !== myWhoGuess) {
      submitWhoSaidItGuess({ contestantId: currentContestantId, guess: cleaned });
    }
  }, [
    isWhoSaidItActive,
    isWhoTimeUp,
    currentContestantId,
    whoSaidItData.answersRevealed,
    whoSaidItData.roundScored,
    whoGuessInput,
    myWhoGuess,
    submitWhoSaidItGuess,
  ]);

  const handleSubmitWhoGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentContestantId || whoSaidItData.answersRevealed || whoSaidItData.roundScored) return;
    const cleaned = whoGuessInput.trim();
    if (!cleaned) return;
    submitWhoSaidItGuess({ contestantId: currentContestantId, guess: cleaned });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(35);
      } catch {
        // ignore
      }
    }
  };

  const handleToggleWhoGood = () => {
    if (!currentContestantId || whoSaidItData.roundScored || isMyWhoLocked) return;
    submitWhoSaidItGoodVote({
      contestantId: currentContestantId,
      isGood: !isMyWhoGood,
      locked: false,
    });
  };

  const handleLockWhoVote = () => {
    if (!currentContestantId || whoSaidItData.roundScored) return;
    submitWhoSaidItGoodVote({
      contestantId: currentContestantId,
      isGood: isMyWhoGood,
      locked: true,
    });
  };

  // === SCATTERGORIES PHONE STATE ===
  const isScattergoriesActive =
    state.activeGame === 'scattergories' && state.gameData?.gameStarted === true;
  const scatterData: ScattergoriesData = useMemo(
    () => ({
      ...DEFAULT_SCATTERGORIES_DATA,
      ...(state.gameData?.scattergories || {}),
    }),
    [state.gameData?.scattergories]
  );
  const scatterList = useMemo(
    () =>
      SCATTERGORIES_LISTS.find((l) => l.id === scatterData.listId) ??
      SUDDEN_DEATH_SCATTERGORIES.find((l) => l.id === scatterData.listId) ??
      SCATTERGORIES_LISTS[0],
    [scatterData.listId]
  );
  const [scatterNow, setScatterNow] = useState(() => Date.now());
  const [scatterLocalEndAt, setScatterLocalEndAt] = useState<number | null>(null);
  const scatterLastSyncIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isScattergoriesActive || !scatterData.timerEndAt) {
      setScatterLocalEndAt(null);
      scatterLastSyncIdRef.current = null;
      return;
    }
    if (
      typeof scatterData.timerSyncId === 'number' &&
      typeof scatterData.timerRemainingAtSync === 'number'
    ) {
      if (scatterLastSyncIdRef.current !== scatterData.timerSyncId) {
        scatterLastSyncIdRef.current = scatterData.timerSyncId;
        setScatterLocalEndAt(
          Date.now() + Math.max(0, scatterData.timerRemainingAtSync) * 1000
        );
        setScatterNow(Date.now());
      }
    } else {
      setScatterLocalEndAt(scatterData.timerEndAt);
      setScatterNow(Date.now());
    }
  }, [
    isScattergoriesActive,
    scatterData.timerEndAt,
    scatterData.timerSyncId,
    scatterData.timerRemainingAtSync,
  ]);

  useEffect(() => {
    if (!isScattergoriesActive || !scatterLocalEndAt) return;
    setScatterNow(Date.now());
    const id = window.setInterval(() => setScatterNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [isScattergoriesActive, scatterLocalEndAt]);

  const scatterSecondsLeft = useMemo(() => {
    if (scatterLocalEndAt) {
      const refNow = Math.max(scatterNow, Date.now());
      return Math.max(0, Math.ceil((scatterLocalEndAt - refNow) / 1000));
    }
    if (scatterData.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(scatterData.timerPausedLeft));
    }
    return scatterData.timerTotal;
  }, [scatterData.timerEndAt, scatterData.timerPausedLeft, scatterData.timerTotal, scatterNow]);

  const isScatterTimeUp =
    scatterData.timerEndAt !== null && scatterSecondsLeft === 0;
  const isScatterLocked = isScatterTimeUp || scatterData.roundScored;

  const mySubmittedScatter = currentContestantId
    ? scatterData.submissions?.[currentContestantId]
    : undefined;

  const [scatterDraft, setScatterDraft] = useState<string[]>(['', '', '', '', '', '']);
  const [scatterJustSaved, setScatterJustSaved] = useState(false);

  const scatterRoundKey = `${scatterData.listId}-${scatterData.letter}-${scatterData.spinNonce}`;
  const prevScatterRoundKeyRef = useRef(scatterRoundKey);
  useEffect(() => {
    if (prevScatterRoundKeyRef.current !== scatterRoundKey) {
      prevScatterRoundKeyRef.current = scatterRoundKey;
      setScatterDraft(
        mySubmittedScatter
          ? Array.from({ length: 6 }, (_, i) => mySubmittedScatter[i] ?? '')
          : ['', '', '', '', '', '']
      );
      setScatterJustSaved(false);
    }
  }, [scatterRoundKey, mySubmittedScatter]);

  useEffect(() => {
    if (mySubmittedScatter && scatterDraft.every((v) => v === '')) {
      setScatterDraft(Array.from({ length: 6 }, (_, i) => mySubmittedScatter[i] ?? ''));
    }
  }, [mySubmittedScatter]);

  // Auto-submit draft if timer hits 0 and player has unsaved answers
  useEffect(() => {
    if (!isScattergoriesActive || !isScatterTimeUp || !currentContestantId || scatterData.roundScored) {
      return;
    }
    const hasDraft = scatterDraft.some((a) => a.trim().length > 0);
    if (!hasDraft) return;
    const differs = scatterDraft.some(
      (a, i) => a.trim() !== (mySubmittedScatter?.[i] ?? '').trim()
    );
    if (differs) {
      submitScattergoriesAnswers({
        contestantId: currentContestantId,
        answers: scatterDraft,
      });
    }
  }, [
    isScattergoriesActive,
    isScatterTimeUp,
    currentContestantId,
    scatterData.roundScored,
    scatterDraft,
    mySubmittedScatter,
    submitScattergoriesAnswers,
  ]);

  const handleSubmitScattergories = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentContestantId || isScatterLocked) return;
    submitScattergoriesAnswers({
      contestantId: currentContestantId,
      answers: scatterDraft,
    });
    setScatterJustSaved(true);
    window.setTimeout(() => setScatterJustSaved(false), 1800);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(35);
      } catch {
        // ignore
      }
    }
  };

  const myGoodVotes: number[] = currentContestantId
    ? scatterData.goodVotes?.[currentContestantId] ?? []
    : [];
  const isMyGoodVotesLocked = Boolean(
    currentContestantId && scatterData.goodVotesLocked?.[currentContestantId]
  );

  const handleToggleGoodVote = (catIdx: number) => {
    if (!currentContestantId || scatterData.roundScored || isMyGoodVotesLocked) return;
    const exists = myGoodVotes.includes(catIdx);
    const next = exists
      ? myGoodVotes.filter((i) => i !== catIdx)
      : [...myGoodVotes, catIdx];
    submitScattergoriesGoodVotes({
      contestantId: currentContestantId,
      goodIndices: next,
      locked: false,
    });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(25);
      } catch {
        // ignore
      }
    }
  };

  const handleLockGoodVotes = () => {
    if (!currentContestantId || scatterData.roundScored) return;
    submitScattergoriesGoodVotes({
      contestantId: currentContestantId,
      goodIndices: myGoodVotes,
      locked: true,
    });
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(40);
      } catch {
        // ignore
      }
    }
  };

  const showMysteryTilePicker =
    isMysterySceneActive &&
    !mysteryData.fullRevealed &&
    mysteryData.phonePickEnabled !== false &&
    Boolean(mysteryPicker.playerId);
  const isMyTurnToPickTile =
    showMysteryTilePicker &&
    Boolean(activeContestant && mysteryPicker.playerId === activeContestant.id);

  const handlePhoneTilePick = (tileNum: number) => {
    if (!activeContestant || !isMyTurnToPickTile || mysteryRevealedSet.has(tileNum)) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(35);
    }
    pickMysteryTile({
      tileNum,
      contestantId: activeContestant.id,
      contestantName: activeContestant.name,
    });
  };

  return (
    <StudioLayout snowEnabled={state.snowEnabled}>
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-between px-4 py-5">
        {/* Top Status Bar */}
        <header className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 rounded-full border border-[#F5C542]/30 bg-[#141C3A]/85 px-3.5 py-1.5 text-xs font-bold text-[#F5C542]">
            <Sparkles className="h-3.5 w-3.5" />
            <span className="font-mono-score tracking-widest">{roomCode}</span>
          </div>

          <button
            type="button"
            onClick={() => setKeepAwake((v) => !v)}
            title="Keep phone screen awake during gameplay"
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
              keepAwake
                ? wakeActive
                  ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                  : 'border-[#F5C542]/40 bg-[#F5C542]/15 text-[#FFE28A]'
                : 'border-white/15 bg-white/5 text-slate-400'
            }`}
          >
            <Sun className="h-3 w-3" />
            <span>{keepAwake ? 'Always On' : 'Sleep OK'}</span>
          </button>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                connected
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'bg-rose-500/15 text-rose-300'
              }`}
            >
              {connected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
              {connected ? 'Live' : 'Reconnecting'}
            </span>
            {identity && (
              <button
                type="button"
                onClick={handleSwitchPlayer}
                title="Switch Player"
                className="rounded-full border border-white/10 bg-white/5 p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </header>

        {/* Step 1: Pick Team or Join as New Player */}
        {!identity ? (
          <main className="my-6 flex flex-1 flex-col justify-center gap-5">
            <div className="text-center">
              <h1 className="font-display text-gold-gradient text-3xl font-bold">
                Who&apos;s Buzzing?
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Tap your team below or enter your name to join the scoreboard.
              </p>
            </div>

            {/* Existing Teams / Contestants */}
            <div className="glass-panel rounded-3xl p-4">
              <p className="mb-3 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                Tap Your Team / Player
              </p>
              <div className="grid grid-cols-1 gap-2.5">
                {state.contestants.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectTeam(c)}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#0B1026]/70 px-4 py-3 text-left transition hover:border-[#F5C542]/60 active:scale-[0.98]"
                  >
                    <div className="flex items-center gap-3">
                      <div>
                        <div className="font-bold text-white">{c.name}</div>
                        <div className="font-mono-score text-xs text-slate-400">
                          {(c.nightTotal ?? 0).toLocaleString()} night pts
                        </div>
                      </div>
                    </div>
                    <span className="rounded-lg bg-[#F5C542]/15 px-2.5 py-1 text-xs font-bold text-[#F5C542]">
                      Select
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Or Join as New Contestant */}
            <form onSubmit={handleCreateGuest} className="glass-card rounded-3xl p-4">
              <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-400 uppercase">
                <UserPlus className="h-3.5 w-3.5 text-[#F5C542]" />
                Or Join as a New Player
              </div>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Your name or team name..."
                maxLength={28}
                className="w-full rounded-xl border border-white/15 bg-[#0B1026]/90 px-4 py-3 text-sm font-semibold text-white placeholder:text-slate-500 focus:border-[#F5C542] focus:outline-none"
              />

              <button
                type="submit"
                disabled={!customName.trim()}
                className="mt-4 w-full rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3 text-sm font-extrabold text-[#0B1026] transition hover:brightness-105 active:scale-95 disabled:opacity-40"
              >
                Join Game Show
              </button>
            </form>
          </main>
        ) : (
          /* Step 2: Live Buzzer Pad */
          <main className="my-4 flex flex-1 flex-col items-center justify-between gap-5">
            {/* Contestant Score Card */}
            <div className="glass-panel w-full rounded-3xl p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div>
                    <div className="text-lg font-extrabold text-white">
                      {activeContestant?.name || identity.contestantName}
                    </div>
                    <div className="text-xs font-medium text-slate-400">
                      Now Playing:{' '}
                      <span className="text-[#F5C542]">{GAME_LABELS[state.activeGame]}</span>
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="font-mono-score text-2xl font-extrabold text-[#F5C542]">
                    {(activeContestant?.score ?? 0).toLocaleString()}
                  </div>
                  <div className="flex items-center justify-end gap-1.5 text-xs text-slate-400">
                    {sortedRank && (
                      <span className="inline-flex items-center gap-0.5">
                        <Trophy className="h-3 w-3 text-[#F5C542]" />#{sortedRank}
                      </span>
                    )}
                    {(activeContestant?.streak ?? 0) >= 2 && (
                      <span className="inline-flex items-center gap-0.5 text-amber-400">
                        <Flame className="h-3 w-3" />
                        {activeContestant?.streak}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Face-Off Podium / Spectator Banner */}
            {isAtPodium &&
              !isPriceYearActive &&
              !isQuickFireActive &&
              !isScattergoriesActive &&
              !isTwoTruthsActive &&
              !isCharadesActive &&
              !isFiveSecondActive &&
              !isWhoSaidItActive && (
              <div className="w-full rounded-2xl border-2 border-[#F5C542] bg-gradient-to-r from-[#F5C542]/25 via-[#FFE28A]/20 to-[#F5C542]/25 px-4 py-3 text-center shadow-lg shadow-[#F5C542]/20">
                <div className="text-sm font-black tracking-wide text-[#FFE28A]">
                  ⚡ YOU&apos;RE AT THE PODIUM! BUZZ IN!
                </div>
                {state.buzzerRestrictionLabel && (
                  <div className="mt-0.5 text-xs font-semibold text-amber-100/90">
                    {state.buzzerRestrictionLabel}
                  </div>
                )}
              </div>
            )}

            {isFaceOffSpectator && (
              <div className="glass-card w-full rounded-2xl border border-amber-400/35 bg-[#141C3A]/85 px-4 py-3.5 text-center">
                <div className="text-sm font-extrabold text-[#F5C542]">
                  🎤 Face-Off in Progress
                </div>
                {state.buzzerRestrictionLabel && (
                  <div className="mt-1 text-base font-bold text-white">
                    {state.buzzerRestrictionLabel}
                  </div>
                )}
                <div className="mt-1 text-xs text-slate-400">
                  Only the two podium players can buzz in right now.
                </div>
              </div>
            )}

            {/* Hidden Scene Phone Tile Picker (1-16) */}
            {showMysteryTilePicker && (
              <div className="glass-card w-full rounded-2xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-3.5 shadow-lg">
                {isMyTurnToPickTile ? (
                  <>
                    <div className="mb-2.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-black tracking-wide text-[#FFE28A] uppercase">
                        🎯 Your Turn! Pick a Square (1–16)
                      </span>
                      <span className="rounded-full bg-[#F5C542]/20 px-2 py-0.5 font-mono-score text-[11px] font-bold text-[#FFE28A]">
                        {mysteryRevealedSet.size}/16
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {Array.from({ length: 16 }, (_, idx) => idx + 1).map((num) => {
                        const picked = mysteryRevealedSet.has(num);
                        return (
                          <button
                            key={num}
                            type="button"
                            disabled={picked}
                            onClick={() => handlePhoneTilePick(num)}
                            className={`flex h-12 items-center justify-center rounded-xl border font-mono-score text-lg font-black transition active:scale-92 ${
                              picked
                                ? 'cursor-not-allowed border-white/10 bg-slate-900/60 text-slate-600 line-through'
                                : 'border-[#F5C542]/65 bg-gradient-to-br from-[#9E1720] via-[#1B7A4E]/80 to-[#162147] text-[#FFE28A] shadow-md hover:brightness-115'
                            }`}
                          >
                            {num}
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <div className="text-center">
                    <div className="text-xs font-extrabold tracking-wide text-[#FFE28A] uppercase">
                      🎯 {mysteryPicker.playerName} is picking a square...
                    </div>
                    {mysteryData.lastPickedBy && (
                      <div className="mt-0.5 text-[11px] text-slate-300">
                        {mysteryData.lastPickedBy}
                      </div>
                    )}
                    <div className="mt-1 text-[11px] text-slate-400">
                      Know the scene? Tap BUZZ IN below!
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Price / Year Phone Guess Entry */}
            {isPriceYearActive && priceYearItem && (() => {
              const turn = getTeamTurnInfo(
                state.gameData?.universalMatch?.['price-year'],
                priceYearData as TeamTurnData,
                state.contestants
              );
              if (turn.isTeamsMode && !turn.isPlayerAllowed(currentContestantId)) {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-white/15 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                    <div className="text-3xl">👀</div>
                    <div className="text-sm font-black tracking-wide text-[#FFE28A] uppercase">
                      {turn.isTeamTurnActive
                        ? `${turn.activeTeamName}${turn.isRotateActive && turn.activeTeamPlayerName ? ` · ${turn.activeTeamPlayerName}` : ''}'s Turn`
                        : 'Waiting for Your Turn'}
                    </div>
                    <p className="max-w-xs text-xs font-semibold text-slate-300">
                      Another player is up for Price / Year this round. Watch and wait for your turn!
                    </p>
                  </div>
                );
              }
              return (
              <div className="glass-card flex flex-1 flex-col justify-center gap-4 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-5 shadow-xl">
                <div className="text-center">
                  <div className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    {priceYearItem.mode === 'price' ? '💰 Guess the Price ($)' : '📅 Guess the Year'}
                  </div>
                  <div className="font-display mt-1 text-2xl font-black text-white">
                    {priceYearItem.title}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-300">
                    {priceYearItem.subtitle}
                  </div>
                </div>

                {priceYearData.revealed ? (
                  <div className="rounded-2xl border border-[#F5C542] bg-[#F5C542]/15 p-4 text-center">
                    <div className="text-[11px] font-bold tracking-widest text-[#FFE28A] uppercase">
                      Actual Answer
                    </div>
                    <div className="font-mono-score mt-1 text-3xl font-black text-[#FFE28A]">
                      {formatPriceYearValue(priceYearItem.actualValue, priceYearItem.unit)}
                    </div>
                    {submittedPriceYearGuess && (
                      <div className="mt-1.5 text-xs font-bold text-slate-200">
                        Your guess:{' '}
                        {formatPriceYearValue(Number(submittedPriceYearGuess), priceYearItem.unit)}
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSubmitPriceYearGuess} className="flex flex-col gap-3">
                    <input
                      type="text"
                      inputMode={priceYearItem.unit === 'usd' ? 'decimal' : 'numeric'}
                      value={priceYearInput}
                      onChange={(e) =>
                        setPriceYearInput(e.target.value.replace(/[^0-9.]/g, ''))
                      }
                      placeholder={priceYearItem.unit === 'usd' ? 'e.g. 499' : 'e.g. 1984'}
                      className="font-mono-score w-full rounded-2xl border-2 border-white/20 bg-[#070A1A] px-4 py-4 text-center text-3xl font-black text-[#FFE28A] placeholder:text-slate-600 focus:border-[#F5C542] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!priceYearInput.trim()}
                      className="w-full rounded-2xl bg-gradient-to-r from-[#25A168] to-[#1B7A4E] py-3.5 text-base font-black text-white shadow-lg transition hover:brightness-110 active:scale-95 disabled:opacity-40"
                    >
                      {submittedPriceYearGuess ? 'Update Guess' : 'Lock In Guess'}
                    </button>
                    {submittedPriceYearGuess && (
                      <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-center text-xs font-bold text-emerald-200">
                        ✓ Locked In:{' '}
                        {formatPriceYearValue(Number(submittedPriceYearGuess), priceYearItem.unit)}
                      </div>
                    )}
                  </form>
                )}
              </div>
              );
            })()}

            {/* Quick-Fire Phone A/B/C/D Selection */}
            {isQuickFireActive && quickFireQuestion && (() => {
              const turn = getTeamTurnInfo(
                state.gameData?.universalMatch?.['quick-fire'],
                quickFireData as TeamTurnData,
                state.contestants
              );
              if (turn.isTeamsMode && !turn.isPlayerAllowed(currentContestantId)) {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-white/15 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                    <div className="text-3xl">👀</div>
                    <div className="text-sm font-black tracking-wide text-[#FFE28A] uppercase">
                      {turn.isTeamTurnActive
                        ? `${turn.activeTeamName}${turn.isRotateActive && turn.activeTeamPlayerName ? ` · ${turn.activeTeamPlayerName}` : ''}'s Turn`
                        : 'Waiting for Your Turn'}
                    </div>
                    <p className="max-w-xs text-xs font-semibold text-slate-300">
                      Another player is answering Quick-Fire this round. Watch and wait for your turn!
                    </p>
                  </div>
                );
              }
              if (!quickFireData.boardRevealed) {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow">
                      <Sparkles className="h-7 w-7" />
                    </div>
                    <div className="font-display text-2xl font-black text-[#FFE28A]">
                      Players, Get Ready!
                    </div>
                    <p className="text-xs font-semibold text-slate-300">
                      The question and A/B/C/D options will appear here as soon as the Host starts the timer.
                    </p>
                  </div>
                );
              }
              return (
              <div className="glass-card flex flex-1 flex-col justify-center gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-4 shadow-xl">
                <div className="text-center">
                  <div className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    ⚡ Quick-Fire · Pick A, B, C, or D
                  </div>
                  <div className="font-display mt-1.5 text-lg font-bold leading-snug text-white">
                    {quickFireQuestion.question}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {quickFireQuestion.options.map((opt, idx) => {
                    const letter = (['A', 'B', 'C', 'D'] as const)[idx];
                    const isSelected = myQuickFireSelection === idx;
                    const isCorrect = idx === quickFireQuestion.correctIndex;
                    const showCorrect = quickFireData.answerRevealed && isCorrect;
                    const showWrongPick =
                      quickFireData.answerRevealed && isSelected && !isCorrect;

                    return (
                      <button
                        key={`${quickFireQuestion.id}-${idx}`}
                        type="button"
                        disabled={quickFireData.answerRevealed}
                        onClick={() => handleSelectQuickFireOption(idx)}
                        className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition active:scale-[0.98] ${
                          showCorrect
                            ? 'border-[#FFE28A] bg-[#1B7A4E]/70 text-white shadow-[0_0_24px_rgba(245,197,66,0.4)]'
                            : showWrongPick
                            ? 'border-rose-400 bg-[#C81D25]/45 text-rose-100'
                            : isSelected
                            ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] shadow-[0_0_16px_rgba(245,197,66,0.25)]'
                            : 'border-white/15 bg-[#070A1A]/75 text-white hover:border-[#F5C542]/60'
                        }`}
                      >
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base font-black ${
                            showCorrect || isSelected
                              ? 'bg-[#F5C542] text-[#0B1026]'
                              : 'bg-white/10 text-[#FFE28A]'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="flex-1 text-sm font-bold">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {quickFireData.answerRevealed ? (
                  <div
                    className={`rounded-xl border px-3 py-2 text-center text-xs font-black ${
                      myQuickFireSelection === quickFireQuestion.correctIndex
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    {myQuickFireSelection === quickFireQuestion.correctIndex
                      ? '✅ Correct! +1 pt!'
                      : typeof myQuickFireSelection === 'number'
                      ? `❌ Incorrect — Answer was ${(['A', 'B', 'C', 'D'] as const)[quickFireQuestion.correctIndex]}`
                      : `Answer: ${(['A', 'B', 'C', 'D'] as const)[quickFireQuestion.correctIndex]}`}
                  </div>
                ) : typeof myQuickFireSelection === 'number' ? (
                  <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-center text-xs font-bold text-emerald-200">
                    ✓ Locked In: {(['A', 'B', 'C', 'D'] as const)[myQuickFireSelection]} (tap another to change)
                  </div>
                ) : (
                  <div className="text-center text-xs text-slate-400">
                    Tap an option above to lock in your answer!
                  </div>
                )}
              </div>
              );
            })()}

            {/* Scattergories Phone 6-Category Answer Sheet */}
            {isScattergoriesActive && scatterList && !scatterData.boardRevealed && (
              <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div className="font-display text-2xl font-black text-[#FFE28A]">
                  Players, Get Ready!
                </div>
                <p className="text-xs font-semibold text-slate-300">
                  The letter and 6 categories will appear on your phone when the Host starts the timer.
                </p>
              </div>
            )}

            {isScattergoriesActive && scatterList && scatterData.boardRevealed && (
              <form
                onSubmit={handleSubmitScattergories}
                className="glass-card flex flex-1 flex-col justify-between gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-4 shadow-xl"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] font-display text-2xl font-black text-[#0B1026] shadow">
                      {scatterData.spinning ? '?' : scatterData.letter}
                    </div>
                    <div>
                      <div className="text-[10px] font-black tracking-widest text-[#F5C542] uppercase">
                        Starts with &ldquo;{scatterData.spinning ? '?' : scatterData.letter}&rdquo;
                      </div>
                      <div className="text-xs font-extrabold text-white">
                        {scatterList.title}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-mono-score rounded-xl border px-2.5 py-1 text-sm font-black ${
                      isScatterTimeUp
                        ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                        : scatterSecondsLeft <= 10 && scatterData.timerEndAt
                        ? 'animate-pulse border-rose-400 bg-rose-500/20 text-rose-200'
                        : 'border-[#F5C542]/40 bg-[#070A1A] text-[#FFE28A]'
                    }`}
                  >
                    {isScatterTimeUp ? 'TIME!' : `${scatterSecondsLeft}s`}
                  </span>
                </div>

                <div className="space-y-2">
                  {scatterList.categories.map((cat, idx) => {
                    const draftAnswer = (scatterDraft[idx] ?? '').trim();
                    const isSelfScoreMode = isScatterTimeUp && !scatterData.roundScored;
                    const isVotedGood = myGoodVotes.includes(idx);

                    // Check if another player submitted the exact same answer
                    const isDup =
                      isSelfScoreMode &&
                      draftAnswer.length > 0 &&
                      Object.entries(scatterData.submissions || {}).some(
                        ([cid, ans]) =>
                          cid !== currentContestantId &&
                          (ans?.[idx] ?? '').trim().toLowerCase() ===
                            draftAnswer.toLowerCase()
                      );

                    if (isSelfScoreMode) {
                      return (
                        <div
                          key={`${scatterList.id}-${idx}`}
                          className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                            isDup
                              ? 'border-rose-400/30 bg-rose-500/10'
                              : isVotedGood
                              ? 'border-emerald-400/60 bg-emerald-500/15'
                              : 'border-white/10 bg-[#070A1A]/75'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="block text-[10px] font-bold text-[#FFE28A]">
                              {idx + 1}. {cat}
                            </span>
                            <span
                              className={`block truncate text-sm font-bold ${
                                !draftAnswer
                                  ? 'italic text-slate-500'
                                  : isDup
                                  ? 'text-rose-300/80 line-through'
                                  : 'text-white'
                              }`}
                            >
                              {draftAnswer || '(No answer)'}
                            </span>
                          </div>

                          {!draftAnswer ? (
                            <span className="text-xs font-bold text-slate-500">—</span>
                          ) : isDup ? (
                            <span className="rounded-lg bg-rose-500/20 px-2 py-1 text-[10px] font-black text-rose-200 uppercase">
                              Dup (0)
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleToggleGoodVote(idx)}
                              className={`inline-flex shrink-0 items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-black transition active:scale-95 ${
                                isVotedGood
                                  ? 'border-emerald-300 bg-emerald-500 text-[#0B1026] shadow-[0_0_14px_rgba(52,211,153,0.45)]'
                                  : 'border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'
                              }`}
                            >
                              <ThumbsUp className="h-3.5 w-3.5" />
                              {isVotedGood ? 'Good +1' : 'Good?'}
                            </button>
                          )}
                        </div>
                      );
                    }

                    return (
                      <label
                        key={`${scatterList.id}-${idx}`}
                        className="block rounded-xl border border-white/10 bg-[#070A1A]/75 px-3 py-2"
                      >
                        <span className="block text-[11px] font-bold text-[#FFE28A]">
                          {idx + 1}. {cat}
                        </span>
                        <input
                          type="text"
                          maxLength={48}
                          disabled={isScatterLocked}
                          value={scatterDraft[idx] ?? ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setScatterDraft((prev) => {
                              const next = [...prev];
                              next[idx] = val;
                              return next;
                            });
                          }}
                          placeholder={`${scatterData.spinning ? '' : scatterData.letter}...`}
                          className="mt-1 w-full rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-sm font-semibold text-white placeholder-slate-500 focus:border-[#F5C542] focus:outline-none disabled:opacity-60"
                        />
                      </label>
                    );
                  })}
                </div>

                {isScatterLocked ? (
                  scatterData.roundScored ? (
                    <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 py-2.5 text-center text-xs font-black text-[#FFE28A]">
                      🏆 Round Scored — Waiting for Next Round!
                    </div>
                  ) : isMyGoodVotesLocked ? (
                    <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 py-2.5 text-center text-xs font-black text-emerald-200">
                      ✓ Good Answers Locked In ({myGoodVotes.length} pts) — Waiting for Host!
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={handleLockGoodVotes}
                      className="w-full rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3 text-sm font-black tracking-wide text-[#0B1026] shadow-lg transition hover:brightness-110 active:scale-[0.98]"
                    >
                      🔒 Lock In Good Answers ({myGoodVotes.length} pts)
                    </button>
                  )
                ) : (
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] py-3 text-sm font-black tracking-wide text-white shadow-lg transition hover:brightness-110 active:scale-[0.98]"
                  >
                    {scatterJustSaved
                      ? '✓ Answers Saved!'
                      : mySubmittedScatter
                      ? 'Update Answers'
                      : 'Submit Answers'}
                  </button>
                )}
              </form>
            )}

            {/* Two Truths & a Lie Phone 1 / 2 / 3 Selection */}
            {isTwoTruthsActive && twoTruthsItem && !twoTruthsData.statementsRevealed && (
              <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div className="font-display text-2xl font-black text-[#FFE28A]">
                  Get Ready to Play!
                </div>
                <p className="text-xs font-semibold text-slate-300">
                  The 3 statements will appear here as soon as the Host reveals them.
                </p>
              </div>
            )}

            {isTwoTruthsActive && twoTruthsItem && twoTruthsData.statementsRevealed && (() => {
              const turn = getTeamTurnInfo(
                state.gameData?.universalMatch?.['two-truths'],
                twoTruthsData as TeamTurnData,
                state.contestants
              );
              if (turn.isTeamsMode && !turn.isPlayerAllowed(currentContestantId)) {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-white/15 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                    <div className="text-3xl">👀</div>
                    <div className="text-sm font-black tracking-wide text-[#FFE28A] uppercase">
                      {turn.isTeamTurnActive
                        ? `${turn.activeTeamName}${turn.isRotateActive && turn.activeTeamPlayerName ? ` · ${turn.activeTeamPlayerName}` : ''}'s Turn`
                        : 'Waiting for Your Turn'}
                    </div>
                    <p className="max-w-xs text-xs font-semibold text-slate-300">
                      Another player is up for Two Truths &amp; a Lie this round. Watch and wait for your turn!
                    </p>
                  </div>
                );
              }
              return (
              <div className="glass-card flex flex-1 flex-col justify-center gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-4 shadow-xl">
                <div className="text-center">
                  <div className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    ⚖️ Two Truths &amp; a Lie · Pick the Lie
                  </div>
                  <div className="font-display mt-1 text-lg font-bold leading-snug text-white">
                    Topic: {twoTruthsItem.topic}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {twoTruthsItem.statements.map((stmt, idx) => {
                    const num = idx + 1;
                    const isSelected = myTwoTruthsSelection === idx;
                    const isLie = idx === twoTruthsItem.lieIndex;
                    const showLie = twoTruthsData.revealed && isLie;
                    const showWrongPick =
                      twoTruthsData.revealed && isSelected && !isLie;

                    return (
                      <button
                        key={`${twoTruthsItem.id}-${idx}`}
                        type="button"
                        disabled={twoTruthsData.revealed}
                        onClick={() => handleSelectTwoTruthsOption(idx)}
                        className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left transition active:scale-[0.98] ${
                          showLie
                            ? 'border-[#FFE28A] bg-[#C81D25]/60 text-white shadow-[0_0_24px_rgba(200,29,37,0.45)]'
                            : showWrongPick
                            ? 'border-rose-400 bg-rose-500/25 text-rose-100'
                            : isSelected
                            ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] shadow-[0_0_16px_rgba(245,197,66,0.25)]'
                            : 'border-white/15 bg-[#070A1A]/75 text-white hover:border-[#F5C542]/60'
                        }`}
                      >
                        <span
                          className={`font-mono-score flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-base font-black ${
                            showLie || isSelected
                              ? 'bg-[#F5C542] text-[#0B1026]'
                              : 'bg-white/10 text-[#FFE28A]'
                          }`}
                        >
                          {num}
                        </span>
                        <span className="flex-1 text-sm font-bold">{stmt}</span>
                      </button>
                    );
                  })}
                </div>

                {twoTruthsData.revealed ? (
                  <div
                    className={`rounded-xl border px-3 py-2 text-center text-xs font-black ${
                      myTwoTruthsSelection === twoTruthsItem.lieIndex
                        ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200'
                        : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                    }`}
                  >
                    {myTwoTruthsSelection === twoTruthsItem.lieIndex
                      ? '✅ Correct! You spotted the lie! (+1 pt)'
                      : typeof myTwoTruthsSelection === 'number'
                      ? `❌ That was a Truth — The Lie was #${twoTruthsItem.lieIndex + 1}`
                      : `The Lie was #${twoTruthsItem.lieIndex + 1}`}
                  </div>
                ) : typeof myTwoTruthsSelection === 'number' ? (
                  <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-center text-xs font-bold text-emerald-200">
                    ✓ Locked In: #{myTwoTruthsSelection + 1} (tap another to change)
                  </div>
                ) : (
                  <div className="text-center text-xs text-slate-400">
                    Tap 1, 2, or 3 above to pick the lie!
                  </div>
                )}
              </div>
              );
            })()}

            {/* 5-Second Rule Phone Answer Entry */}
            {isFiveSecondActive && fiveSecondPrompt && (() => {
              const fsMatch = state.gameData?.universalMatch?.['five-second'];
              const isTeamsMode = fsMatch?.playerMode === 'teams';
              const isTeamTurn = isTeamsMode && Boolean(fiveSecondData.teamTurnMode);
              const isRotate = isTeamsMode && fiveSecondData.rotateTeamPlayers !== false;
              const activeTeamTurn =
                fiveSecondData.activeTeamTurn === 'team2' ? 'team2' : 'team1';
              const activeTeamName =
                activeTeamTurn === 'team2'
                  ? fsMatch?.team2Name || 'Team Two'
                  : fsMatch?.team1Name || 'Team One';
              const t1Ids: string[] = fsMatch?.team1Ids || [];
              const t2Ids: string[] = fsMatch?.team2Ids || [];
              const t1ActiveId =
                isRotate && t1Ids.length > 0
                  ? t1Ids[(fiveSecondData.team1TurnIndex ?? 0) % t1Ids.length]
                  : null;
              const t2ActiveId =
                isRotate && t2Ids.length > 0
                  ? t2Ids[(fiveSecondData.team2TurnIndex ?? 0) % t2Ids.length]
                  : null;

              const activeTeamIds: string[] =
                activeTeamTurn === 'team2' ? t2Ids : t1Ids;
              const activeTeamPlayerId =
                activeTeamTurn === 'team2' ? t2ActiveId : t1ActiveId;
              const activeTeamPlayerName = activeTeamPlayerId
                ? state.contestants.find((c) => c.id === activeTeamPlayerId)?.name ??
                  activeTeamName
                : activeTeamName;

              const isMyTurn = !isTeamsMode
                ? true
                : isTeamTurn
                ? Boolean(currentContestantId) &&
                  (isRotate && activeTeamPlayerId
                    ? currentContestantId === activeTeamPlayerId
                    : activeTeamIds.includes(currentContestantId))
                : !isRotate ||
                  (Boolean(currentContestantId) &&
                    (currentContestantId === t1ActiveId ||
                      currentContestantId === t2ActiveId));

              if (isTeamsMode && !isMyTurn) {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-white/15 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                    <div className="text-3xl">👀</div>
                    <div className="text-sm font-black tracking-wide text-[#FFE28A] uppercase">
                      {isTeamTurn
                        ? `${activeTeamName}${isRotate ? ` · ${activeTeamPlayerName}` : ''}'s Turn`
                        : 'Waiting for Your Turn'}
                    </div>
                    <p className="max-w-xs text-xs font-semibold text-slate-300">
                      {isTeamTurn
                        ? isRotate
                          ? `${activeTeamPlayerName} is answering their 5-Second Rule prompt right now. Watch and wait for your turn!`
                          : `${activeTeamName} is answering their 5-Second Rule prompt right now. Watch and wait for your team's turn!`
                        : 'Another player from your team is up this round. Watch and wait for your turn!'}
                    </p>
                  </div>
                );
              }

              if (fiveSecondData.status === 'idle') {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow">
                      <Sparkles className="h-7 w-7" />
                    </div>
                    <div className="font-display text-2xl font-black text-[#FFE28A]">
                      Players, Get Ready!
                    </div>
                    <p className="text-xs font-semibold text-slate-300">
                      The prompt will appear here as soon as the Host starts the {fiveSecondData.timerTotal}s timer.
                    </p>
                  </div>
                );
              }

              return (
                <form
                  onSubmit={handleSubmitFsAnswer}
                  className="glass-card flex flex-1 flex-col justify-center gap-4 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-5 shadow-xl"
                >
                  {isTeamTurn && (
                    <div className="rounded-xl border border-[#F5C542]/45 bg-[#F5C542]/15 px-3 py-1.5 text-center text-xs font-black text-[#FFE28A]">
                      🔥 Your Team&apos;s Turn: {activeTeamName}
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                      🔥 5-Second Rule
                    </div>
                    <span
                      className={`font-mono-score rounded-xl border px-2.5 py-1 text-sm font-black ${
                        isFsTimeUp
                          ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                          : 'border-[#F5C542]/40 bg-[#070A1A] text-[#FFE28A]'
                      }`}
                    >
                      {isFsTimeUp ? 'TIME!' : `${fsSecondsLeft}s`}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-[#070A1A]/75 p-3.5 text-center text-base font-extrabold text-white">
                    {fiveSecondPrompt.prompt}!
                  </div>

                  {fiveSecondData.answersRevealed || isFsTimeUp ? (
                    <div className="space-y-3">
                      {myFsAnswer && (
                        <div className="rounded-xl border border-white/15 bg-[#070A1A]/75 px-3 py-2.5 text-center">
                          <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                            Your Answer
                          </div>
                          <div className="mt-0.5 text-sm font-black text-white">
                            {myFsAnswer}
                          </div>
                        </div>
                      )}
                      {fiveSecondData.roundScored ? (
                        <div
                          className={`rounded-xl border px-3 py-2.5 text-center text-xs font-black ${
                            isMyFsGood
                              ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                              : 'border-white/15 bg-white/5 text-slate-300'
                          }`}
                        >
                          {isMyFsGood
                            ? '✓ Scored +1 Good Point!'
                            : 'Round scored by Host'}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <button
                            type="button"
                            disabled={!myFsAnswer || isMyFsVoteLocked}
                            onClick={handleToggleFsGood}
                            className={`flex w-full items-center justify-center gap-2 rounded-2xl border-2 py-3.5 text-sm font-black transition disabled:opacity-45 ${
                              isMyFsGood
                                ? 'border-emerald-400 bg-emerald-500 text-[#0B1026]'
                                : 'border-white/20 bg-white/10 text-white hover:border-emerald-400/60'
                            }`}
                          >
                            <ThumbsUp className="h-4 w-4" />
                            {isMyFsGood ? 'Voted Good (+1 pt)' : 'Tap 👍 if Voted Good'}
                          </button>
                          {isMyFsVoteLocked ? (
                            <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-center text-xs font-black text-emerald-200">
                              ✓ Locked In ({isMyFsGood ? '+1 pt' : '0 pts'}) — Waiting for Host!
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={!myFsAnswer}
                              onClick={handleLockFsVote}
                              className="w-full rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-3 text-xs font-black tracking-wide text-[#0B1026] shadow transition hover:brightness-110 disabled:opacity-45"
                            >
                              🔒 Lock In Vote ({isMyFsGood ? '+1 pt' : '0 pts'})
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2.5">
                        {[0, 1, 2].map((idx) => (
                          <div key={idx} className="flex items-center gap-2">
                            <span className="font-mono-score flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#F5C542]/45 bg-[#F5C542]/15 text-sm font-black text-[#FFE28A]">
                              {idx + 1}
                            </span>
                            <input
                              type="text"
                              maxLength={50}
                              disabled={isFsLocked}
                              value={fsDraftLines[idx]}
                              onChange={(e) => {
                                const val = e.target.value;
                                setFsDraftLines((prev) => {
                                  const next: [string, string, string] = [...prev] as [
                                    string,
                                    string,
                                    string,
                                  ];
                                  next[idx] = val;
                                  return next;
                                });
                              }}
                              placeholder={`Answer #${idx + 1}...`}
                              className="w-full rounded-2xl border-2 border-[#F5C542]/45 bg-[#070A1A] px-3.5 py-2.5 text-base font-bold text-white placeholder-slate-500 focus:border-[#F5C542] focus:outline-none disabled:opacity-60"
                            />
                          </div>
                        ))}
                      </div>
                      <button
                        type="submit"
                        disabled={isFsLocked || !fsCombinedDraft}
                        className="w-full rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] py-3.5 text-sm font-black tracking-wide text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:opacity-45"
                      >
                        {fsSaved
                          ? '✓ Answer Saved!'
                          : myFsAnswer
                          ? 'Update Answer'
                          : 'Submit 3 Answers'}
                      </button>
                      {myFsAnswer && (
                        <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-center text-xs font-bold text-emerald-200">
                          ✓ Locked In: &ldquo;{myFsAnswer}&rdquo;
                        </div>
                      )}
                    </>
                  )}
                </form>
              );
            })()}

            {/* Charades Phone Guess Entry */}
            {isCharadesActive && charadesPrompt && (() => {
              const chMatch = state.gameData?.universalMatch?.charades;
              const isTeamsMode = chMatch?.playerMode === 'teams';
              const isTeamTurn = isTeamsMode && Boolean(charadesData.teamTurnMode);
              const isRotate = isTeamsMode && charadesData.rotateTeamPlayers !== false;
              const activeTeamTurn =
                charadesData.activeTeamTurn === 'team2' ? 'team2' : 'team1';
              const activeTeamName =
                activeTeamTurn === 'team2'
                  ? chMatch?.team2Name || 'Team Two'
                  : chMatch?.team1Name || 'Team One';
              const t1Ids: string[] = chMatch?.team1Ids || [];
              const t2Ids: string[] = chMatch?.team2Ids || [];
              const t1ActorId =
                isRotate && t1Ids.length > 1
                  ? t1Ids[(charadesData.team1TurnIndex ?? 0) % t1Ids.length]
                  : null;
              const t2ActorId =
                isRotate && t2Ids.length > 1
                  ? t2Ids[(charadesData.team2TurnIndex ?? 0) % t2Ids.length]
                  : null;

              const activeTeamIds: string[] =
                activeTeamTurn === 'team2' ? t2Ids : t1Ids;
              const isMyTeamTurn =
                !isTeamTurn ||
                (Boolean(currentContestantId) && activeTeamIds.includes(currentContestantId));
              const myTeamName =
                currentContestantId && t2Ids.includes(currentContestantId)
                  ? chMatch?.team2Name || 'Team Two'
                  : chMatch?.team1Name || 'Team One';
              const isMeActor =
                isTeamsMode &&
                isRotate &&
                isMyTeamTurn &&
                Boolean(currentContestantId) &&
                (isTeamTurn
                  ? currentContestantId === (activeTeamTurn === 'team2' ? t2ActorId : t1ActorId)
                  : currentContestantId === t1ActorId || currentContestantId === t2ActorId);

              if (isTeamTurn && !isMyTeamTurn) {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-white/15 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                    <div className="text-3xl">👀</div>
                    <div className="text-sm font-black tracking-wide text-[#FFE28A] uppercase">
                      {activeTeamName}&apos;s Turn
                    </div>
                    <p className="max-w-xs text-xs font-semibold text-slate-300">
                      {activeTeamName} is acting &amp; guessing their charade right now. Watch and wait for your team&apos;s turn!
                    </p>
                  </div>
                );
              }

              if (isMeActor) {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border-2 border-[#F5C542] bg-[#121B3A]/95 p-6 text-center shadow-xl">
                    <div className="text-3xl">🎭</div>
                    <div className="text-xs font-black tracking-widest text-[#FFE28A] uppercase">
                      You&apos;re the Actor for {isTeamTurn ? activeTeamName : myTeamName}!
                    </div>
                    <div className="font-display rounded-2xl border border-[#F5C542]/50 bg-[#070A1A]/80 px-5 py-4 text-2xl font-black text-white">
                      {charadesPrompt.prompt}
                    </div>
                    <p className="max-w-xs text-xs font-semibold text-slate-300">
                      💡 Tip: {charadesPrompt.hint}
                    </p>
                  </div>
                );
              }

              return (
              <form
                onSubmit={handleSubmitCharadesGuess}
                className="glass-card flex flex-1 flex-col justify-center gap-4 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-5 shadow-xl"
              >
                {isTeamTurn && (
                  <div className="rounded-xl border border-[#F5C542]/45 bg-[#F5C542]/15 px-3 py-1.5 text-center text-xs font-black text-[#FFE28A]">
                    🎭 Your Team&apos;s Turn: {activeTeamName}
                  </div>
                )}
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                      🎭 Charades · Guess the Act
                    </div>
                    <div className="mt-0.5 text-xs font-bold text-slate-300">
                      Category: {charadesPrompt.category}
                    </div>
                  </div>
                  <span
                    className={`font-mono-score rounded-xl border px-2.5 py-1 text-sm font-black ${
                      isCharadesTimeUp
                        ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                        : 'border-[#F5C542]/40 bg-[#070A1A] text-[#FFE28A]'
                    }`}
                  >
                    {isCharadesTimeUp ? 'TIME!' : `${charadesSecondsLeft}s`}
                  </span>
                </div>

                {charadesData.wordRevealed ? (
                  <div className="space-y-3">
                    <div className="rounded-2xl border border-[#F5C542] bg-[#F5C542]/15 p-4 text-center">
                      <div className="text-[11px] font-bold tracking-widest text-[#FFE28A] uppercase">
                        The Charade Was
                      </div>
                      <div className="font-display mt-1 text-2xl font-black text-white">
                        {charadesPrompt.prompt}
                      </div>
                    </div>
                    {myCharadesGuess && (
                      <div className="rounded-xl border border-white/15 bg-[#070A1A]/75 px-3 py-2.5 text-center">
                        <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Your Guess
                        </div>
                        <div className="mt-0.5 text-sm font-black text-white">
                          {myCharadesGuess}
                        </div>
                      </div>
                    )}

                    {charadesData.roundScored ? (
                      <div
                        className={`rounded-xl border px-3 py-2.5 text-center text-xs font-black ${
                          isMyCharadesGood
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-amber-400/40 bg-amber-500/15 text-[#FFE28A]'
                        }`}
                      >
                        {isMyCharadesGood
                          ? '👍 GOOD! +1 pt awarded!'
                          : '🏆 Round Scored — Waiting for Next Charade!'}
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled={!myCharadesGuess || isMyCharadesLocked}
                          onClick={handleToggleCharadesGood}
                          className={`flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-black transition active:scale-[0.98] disabled:opacity-50 ${
                            isMyCharadesGood
                              ? 'border-emerald-300 bg-emerald-500 text-[#0B1026] shadow-[0_0_16px_rgba(52,211,153,0.45)]'
                              : 'border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'
                          }`}
                        >
                          <ThumbsUp className="h-4 w-4" />
                          {isMyCharadesGood ? 'Voted Good (+1 pt)' : 'Tap 👍 if Voted Good'}
                        </button>

                        {isMyCharadesLocked ? (
                          <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 py-2.5 text-center text-xs font-black text-emerald-200">
                            ✓ Locked In ({isMyCharadesGood ? '+1 pt' : '0 pts'}) — Waiting for Host!
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={handleLockCharadesVote}
                            className="w-full rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-2.5 text-xs font-black tracking-wide text-[#0B1026] shadow transition hover:brightness-110"
                          >
                            🔒 Lock In Vote ({isMyCharadesGood ? '+1 pt' : '0 pts'})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                    <input
                      type="text"
                      maxLength={64}
                      disabled={isCharadesLocked}
                      value={charadesDraft}
                      onChange={(e) => setCharadesDraft(e.target.value)}
                      placeholder="Type what they're acting out..."
                      className="w-full rounded-2xl border-2 border-[#F5C542]/45 bg-[#070A1A] px-4 py-3.5 text-base font-bold text-white placeholder-slate-500 focus:border-[#F5C542] focus:outline-none disabled:opacity-60"
                    />
                    <button
                      type="submit"
                      disabled={isCharadesLocked || !charadesDraft.trim()}
                      className="w-full rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] py-3.5 text-sm font-black tracking-wide text-white shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:opacity-45"
                    >
                      {charadesSaved
                        ? '✓ Guess Saved!'
                        : myCharadesGuess
                        ? 'Update Guess'
                        : 'Submit Guess'}
                    </button>
                    {myCharadesGuess && (
                      <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-center text-xs font-bold text-emerald-200">
                        ✓ Locked In: &ldquo;{myCharadesGuess}&rdquo;
                      </div>
                    )}
                  </>
                )}
              </form>
              );
            })()}

            {/* Who Said It? Phone Guess & 👍 Self-Score */}
            {isWhoSaidItActive && whoSaidItQuote && !whoSaidItData.quoteRevealed && (
              <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div className="font-display text-2xl font-black text-[#FFE28A]">
                  Players, Get Ready!
                </div>
                <p className="text-xs font-semibold text-slate-300">
                  The quote will appear here as soon as the Host starts the round.
                </p>
              </div>
            )}

            {isWhoSaidItActive && whoSaidItQuote && whoSaidItData.quoteRevealed && (() => {
              const turn = getTeamTurnInfo(
                state.gameData?.universalMatch?.['who-said-it'],
                whoSaidItData as TeamTurnData,
                state.contestants
              );
              if (turn.isTeamsMode && !turn.isPlayerAllowed(currentContestantId)) {
                return (
                  <div className="glass-card flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-white/15 bg-[#121B3A]/90 p-6 text-center shadow-xl">
                    <div className="text-3xl">👀</div>
                    <div className="text-sm font-black tracking-wide text-[#FFE28A] uppercase">
                      {turn.isTeamTurnActive
                        ? `${turn.activeTeamName}${turn.isRotateActive && turn.activeTeamPlayerName ? ` · ${turn.activeTeamPlayerName}` : ''}'s Turn`
                        : 'Waiting for Your Turn'}
                    </div>
                    <p className="max-w-xs text-xs font-semibold text-slate-300">
                      Another player is answering Who Said It? this round. Watch and wait for your turn!
                    </p>
                  </div>
                );
              }
              return (
              <div className="glass-card flex flex-1 flex-col justify-center gap-3 rounded-3xl border border-[#F5C542]/45 bg-[#121B3A]/90 p-5 shadow-xl">
                <div className="text-center">
                  <div className="flex items-center justify-center gap-2">
                    <span className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                      💬 Who Said It?
                    </span>
                    {whoIsTimed && (
                      <span
                        className={`font-mono-score rounded-lg border px-2 py-0.5 text-xs font-black ${
                          isWhoTimeUp
                            ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                            : 'border-[#F5C542]/45 bg-[#070A1A] text-[#FFE28A]'
                        }`}
                      >
                        {isWhoTimeUp ? 'TIME!' : `${whoSecondsLeft}s`}
                      </span>
                    )}
                  </div>
                  <blockquote className="font-display mt-2 text-base font-bold italic leading-snug text-white">
                    &ldquo;{whoSaidItQuote.quote}&rdquo;
                  </blockquote>
                  {whoSaidItData.hintShown && !whoSaidItData.revealed && (
                    <div className="mt-2 rounded-xl border border-[#F5C542]/35 bg-[#F5C542]/10 px-3 py-1.5 text-xs font-semibold text-[#FFE28A]">
                      💡 Hint: {whoSaidItQuote.hint}
                    </div>
                  )}
                </div>

                {whoSaidItData.answersRevealed || whoSaidItData.revealed || isWhoTimeUp ? (
                  <div className="space-y-3">
                    {whoSaidItData.revealed && (
                      <div className="rounded-2xl border border-[#FFE28A] bg-[#F5C542]/15 p-3 text-center">
                        <div className="text-[10px] font-black tracking-widest text-[#F5C542] uppercase">
                          Official Answer
                        </div>
                        <div className="font-display mt-0.5 text-lg font-black text-white">
                          {whoSaidItQuote.character}
                        </div>
                        <div className="text-xs font-bold text-[#FFE28A]">
                          {whoSaidItQuote.source} ({whoSaidItQuote.year})
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl border border-white/15 bg-[#070A1A]/75 px-3 py-2.5 text-center">
                      <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                        Your Answer
                      </div>
                      <div className="mt-0.5 text-sm font-black text-white">
                        {myWhoGuess || '(No answer submitted)'}
                      </div>
                    </div>

                    {whoSaidItData.roundScored ? (
                      <div className="rounded-xl border border-amber-400/40 bg-amber-500/15 py-2.5 text-center text-xs font-black text-[#FFE28A]">
                        🏆 Round Scored — Waiting for Next Quote!
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <button
                          type="button"
                          disabled={!myWhoGuess || isMyWhoLocked}
                          onClick={handleToggleWhoGood}
                          className={`flex w-full items-center justify-center gap-2 rounded-xl border py-3 text-sm font-black transition active:scale-[0.98] disabled:opacity-50 ${
                            isMyWhoGood
                              ? 'border-emerald-300 bg-emerald-500 text-[#0B1026] shadow-[0_0_16px_rgba(52,211,153,0.45)]'
                              : 'border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'
                          }`}
                        >
                          <ThumbsUp className="h-4 w-4" />
                          {isMyWhoGood ? 'Voted Good (+1 pt)' : 'Tap 👍 if Voted Good'}
                        </button>

                        {isMyWhoLocked ? (
                          <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/20 py-2.5 text-center text-xs font-black text-emerald-200">
                            ✓ Locked In ({isMyWhoGood ? '+1 pt' : '0 pts'}) — Waiting for Host!
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={handleLockWhoVote}
                            className="w-full rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] py-2.5 text-xs font-black tracking-wide text-[#0B1026] shadow transition hover:brightness-110"
                          >
                            🔒 Lock In Vote ({isMyWhoGood ? '+1 pt' : '0 pts'})
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <form onSubmit={handleSubmitWhoGuess} className="space-y-3">
                    <input
                      type="text"
                      maxLength={64}
                      value={whoGuessInput}
                      onChange={(e) => setWhoGuessInput(e.target.value)}
                      placeholder="Who said it? (Character / Movie)"
                      className="w-full rounded-2xl border-2 border-[#F5C542]/45 bg-[#070A1A] px-4 py-3.5 text-center text-base font-bold text-white placeholder-slate-500 focus:border-[#F5C542] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!whoGuessInput.trim()}
                      className="w-full rounded-2xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] py-3.5 text-sm font-black tracking-wide text-white shadow-lg transition hover:brightness-110 disabled:opacity-40"
                    >
                      {myWhoGuess ? 'Update Answer' : 'Submit Answer'}
                    </button>
                    {myWhoGuess && (
                      <div className="rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2 text-center text-xs font-bold text-emerald-200">
                        ✓ Locked In: &ldquo;{myWhoGuess}&rdquo;
                      </div>
                    )}
                  </form>
                )}
              </div>
              );
            })()}

            {/* Giant Glowing Tactile Buzzer Button */}
            {!isPriceYearActive &&
              !isQuickFireActive &&
              !isScattergoriesActive &&
              !isTwoTruthsActive &&
              !isCharadesActive &&
              !isFiveSecondActive &&
              !isWhoSaidItActive && (
            <div className="flex flex-1 flex-col items-center justify-center py-2">
              <button
                type="button"
                onClick={handleBuzz}
                disabled={
                  isFaceOffSpectator ||
                  (state.buzzerLocked && (isMyBuzzWinner || myQueueIndex >= 0))
                }
                className={`relative flex select-none flex-col items-center justify-center rounded-full border-4 transition-all duration-150 ${
                  isMyTurnToPickTile
                    ? 'h-36 w-36 sm:h-40 sm:w-40'
                    : 'h-64 w-64 sm:h-72 sm:w-72'
                } ${
                  isFaceOffSpectator
                    ? 'cursor-not-allowed border-slate-600/50 bg-gradient-to-b from-slate-800 to-slate-950 opacity-55'
                    : isMyBuzzWinner
                      ? 'border-[#FFE28A] bg-gradient-to-b from-[#25A168] to-[#1B7A4E] shadow-[0_0_70px_rgba(37,161,104,0.65)] active:scale-92'
                      : state.buzzerLocked
                        ? 'border-slate-600/60 bg-gradient-to-b from-slate-700 to-slate-900 opacity-85'
                        : 'animate-buzzer-pulse border-[#FFE28A] bg-gradient-to-b from-[#E62E38] via-[#C81D25] to-[#8C1117] active:scale-92'
                }`}
              >
                {/* Inner glossy ring */}
                <span className="pointer-events-none absolute inset-3 rounded-full border border-white/25" />

                {isFaceOffSpectator ? (
                  <>
                    <Lock className="mb-2 h-12 w-12 text-slate-400" />
                    <span className="font-display text-2xl font-bold text-slate-200">
                      FACE-OFF
                    </span>
                    <span className="mt-1 max-w-[190px] truncate text-xs font-semibold text-slate-400">
                      {state.buzzerRestrictionLabel || 'Podium players only'}
                    </span>
                  </>
                ) : isMyBuzzWinner ? (
                  <>
                    <CheckCircle2 className="mb-2 h-14 w-14 text-[#FFE28A]" />
                    <span className="font-display text-3xl font-black tracking-wide text-white">
                      YOU&apos;RE FIRST!
                    </span>
                    <span className="mt-1 text-xs font-bold tracking-widest text-emerald-100 uppercase">
                      Speak your answer!
                    </span>
                  </>
                ) : state.buzzerLocked ? (
                  <>
                    <Lock className="mb-2 h-12 w-12 text-slate-300" />
                    <span className="font-display text-2xl font-bold text-white">
                      {myQueueIndex > 0 ? `Queue #${myQueueIndex + 1}` : 'LOCKED'}
                    </span>
                    <span className="mt-1 max-w-[180px] truncate text-xs font-semibold text-slate-300">
                      {state.activeBuzzer?.contestantName} buzzed first
                    </span>
                  </>
                ) : (
                  <>
                    <Zap className="mb-2 h-14 w-14 fill-[#FFE28A] text-[#FFE28A] drop-shadow" />
                    <span className="font-display text-4xl font-black tracking-wider text-white drop-shadow">
                      BUZZ IN!
                    </span>
                    <span className="mt-1 text-xs font-bold tracking-widest text-rose-100 uppercase">
                      Tap fast to answer
                    </span>
                  </>
                )}
              </button>

              {justBuzzed && !state.buzzerLocked && (
                <p className="mt-3 text-xs font-semibold text-[#F5C542]">Sending buzz...</p>
              )}
            </div>
            )}

            {/* Live Buzzer Status Footer */}
            <div className="glass-card w-full rounded-2xl px-4 py-3 text-center text-xs text-slate-300">
              {state.activeBuzzer ? (
                <div className="flex items-center justify-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: state.activeBuzzer.color }}
                  />
                  <span>
                    <strong className="text-white">{state.activeBuzzer.contestantName}</strong> has
                    the floor
                  </span>
                </div>
              ) : (
                <span>Buzzers are open — stay ready for the host!</span>
              )}
            </div>
          </main>
        )}
      </div>
    </StudioLayout>
  );
};

export default BuzzerPage;
