import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  Baby,
  Bell,
  BookOpen,
  ChevronDown,
  Disc3,
  DollarSign,
  ExternalLink,
  Eye,
  EyeOff,
  Grid3X3,
  Home,
  Image,
  ListChecks,
  Maximize,
  Maximize2,
  MessageSquareText,
  Minimize,
  Minimize2,
  MonitorPlay,
  Music,
  PanelRightClose,
  PanelRightOpen,
  PartyPopper,
  Pause,
  Play,
  QrCode,
  Quote,
  RotateCcw,
  Scale,
  Settings,
  Smile,
  Snowflake,
  Sparkles,
  Theater,
  Timer,
  Trophy,
  Tv,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Zap,
} from 'lucide-react';
import { StudioLayout } from '../components/StudioLayout';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { ContestantManager } from '../components/ContestantManager';
import { SoundboardPanel } from '../components/SoundboardPanel';
import { ScoreboardBar } from '../components/ScoreboardBar';
import { QRCodeModal } from '../components/QRCodeModal';
import { BuzzerAlertModal } from '../components/BuzzerAlertModal';
import { StudioTimerControl } from '../components/StudioTimerControl';
import { NightLeaderboardModal } from '../components/NightLeaderboardModal';
import { FullScoreboardView } from '../components/FullScoreboardView';
import { MiniSessionControl } from '../components/MiniSessionControl';
import { TeamBuilderPanel } from '../components/TeamBuilderPanel';
import { TeamRosterModal } from '../components/TeamRosterModal';
import { RulesModal } from '../components/RulesModal';
import {
  UniversalMatchHostBar,
  isUniversalMatchGame,
} from '../components/UniversalMatchHostBar';
import { HostPlayByPlayBar } from '../components/HostPlayByPlayBar';
import { UniversalMatchTVStrip } from '../components/UniversalMatchTVStrip';
import { GetReadyCurtain } from '../components/GetReadyCurtain';
import { normalizeRoomCode, useRoomSync } from '../lib/socket';
import { useFullscreen } from '../lib/useFullscreen';
import { playSound, setActiveBuzzInSound, setSoundMuted, unlockAudio } from '../lib/soundEngine';
import {
  ChampionshipSort,
  CompletedPackRecord,
  Contestant,
  GameId,
  GameScoreRecord,
  GameState,
  MiniSessionPack,
  ScoreboardTab,
  SoundEffect,
  TeamGroup,
  TimerState,
} from '../types/game';

import { FamilyFeudHost } from '../games/FamilyFeudHost';
import { FamilyFeudTV } from '../games/FamilyFeudTV';
import { JeopardyHost } from '../games/JeopardyHost';
import { JeopardyTV } from '../games/JeopardyTV';
import { WheelHost } from '../games/WheelHost';
import { WheelTV } from '../games/WheelTV';
import { MysterySceneHost } from '../games/MysterySceneHost';
import { MysterySceneTV } from '../games/MysterySceneTV';
import { WordPuzzleHost } from '../games/WordPuzzleHost';
import { WordPuzzleTV } from '../games/WordPuzzleTV';
import { EmojiRebusHost } from '../games/EmojiRebusHost';
import { EmojiRebusTV } from '../games/EmojiRebusTV';
import { MusicTriviaHost } from '../games/MusicTriviaHost';
import { MusicTriviaTV } from '../games/MusicTriviaTV';
import { PriceYearHost } from '../games/PriceYearHost';
import { PriceYearTV } from '../games/PriceYearTV';
import { QuickFireHost } from '../games/QuickFireHost';
import { QuickFireTV } from '../games/QuickFireTV';
import { FiveSecondHost } from '../games/FiveSecondHost';
import { FiveSecondTV } from '../games/FiveSecondTV';
import { CharadesHost } from '../games/CharadesHost';
import { CharadesTV } from '../games/CharadesTV';
import { WhoSaidItHost } from '../games/WhoSaidItHost';
import { WhoSaidItTV } from '../games/WhoSaidItTV';
import { ScattergoriesHost } from '../games/ScattergoriesHost';
import { ScattergoriesTV } from '../games/ScattergoriesTV';
import { TwoTruthsHost } from '../games/TwoTruthsHost';
import { TwoTruthsTV } from '../games/TwoTruthsTV';
import { KidsCornerHost } from '../games/KidsCornerHost';
import { KidsCornerTV } from '../games/KidsCornerTV';

type NavGroupId = 'classic' | 'picture-word' | 'party-trivia' | 'kids';

interface GameNavItem {
  id: GameId;
  label: string;
  shortDesc: string;
  group: NavGroupId;
  icon: React.ComponentType<{ className?: string }>;
  accent: string;
}

const GAME_GROUPS: { id: NavGroupId; title: string; badgeClass: string }[] = [
  { id: 'classic', title: 'Classic Shows', badgeClass: 'text-[#F5C542]' },
  { id: 'picture-word', title: 'Picture & Word', badgeClass: 'text-purple-300' },
  { id: 'party-trivia', title: 'Party & Trivia', badgeClass: 'text-rose-300' },
  { id: 'kids', title: 'Kids Corner', badgeClass: 'text-lime-300' },
];

const GAME_NAV_ITEMS: GameNavItem[] = [
  // Classic Shows
  {
    id: 'family-feud',
    label: 'Family Feud',
    shortDesc: 'Survey boards, strikes & Fast Money',
    group: 'classic',
    icon: MessageSquareText,
    accent: 'text-amber-300',
  },
  {
    id: 'jeopardy',
    label: 'Jeopardy!',
    shortDesc: '6x5 clue board, Daily Double & Final',
    group: 'classic',
    icon: Grid3X3,
    accent: 'text-sky-300',
  },
  {
    id: 'wheel',
    label: 'Wheel of Fortune',
    shortDesc: 'Spinning wheel & letter puzzle board',
    group: 'classic',
    icon: Disc3,
    accent: 'text-emerald-300',
  },
  // Picture & Word
  {
    id: 'mystery-scene',
    label: 'Hidden Scene',
    shortDesc: '16-tile festive picture reveal (1 guess/team)',
    group: 'picture-word',
    icon: Image,
    accent: 'text-amber-300',
  },
  {
    id: 'word-scramble',
    label: 'Word Scramble',
    shortDesc: '45 verified anagrams + Speed Round',
    group: 'picture-word',
    icon: Sparkles,
    accent: 'text-purple-300',
  },
  {
    id: 'emoji-rebus',
    label: 'Emoji Rebus',
    shortDesc: '26 holiday movie & song emoji puzzles',
    group: 'picture-word',
    icon: Smile,
    accent: 'text-pink-300',
  },
  // Party & Trivia
  {
    id: 'music-trivia',
    label: 'Music Trivia',
    shortDesc: 'Playable synth tunes & finish the lyric',
    group: 'party-trivia',
    icon: Music,
    accent: 'text-rose-300',
  },
  {
    id: 'price-year',
    label: 'Price / Year',
    shortDesc: 'Guess launch prices & release years',
    group: 'party-trivia',
    icon: DollarSign,
    accent: 'text-amber-400',
  },
  {
    id: 'quick-fire',
    label: 'Quick-Fire',
    shortDesc: 'Timed A/B/C/D blitz with 50/50 lifeline',
    group: 'party-trivia',
    icon: Zap,
    accent: 'text-yellow-300',
  },
  {
    id: 'five-second',
    label: '5-Second Rule',
    shortDesc: 'Name 3 things before the 5s buzzer!',
    group: 'party-trivia',
    icon: Timer,
    accent: 'text-red-300',
  },
  {
    id: 'charades',
    label: 'Charades',
    shortDesc: '60s acting prompts with secret peek',
    group: 'party-trivia',
    icon: Theater,
    accent: 'text-indigo-300',
  },
  {
    id: 'who-said-it',
    label: 'Who Said It?',
    shortDesc: 'Iconic Christmas & classic movie quotes',
    group: 'party-trivia',
    icon: Quote,
    accent: 'text-cyan-300',
  },
  {
    id: 'scattergories',
    label: 'Scattergories',
    shortDesc: 'Random letter spinner + 6 categories',
    group: 'party-trivia',
    icon: ListChecks,
    accent: 'text-teal-300',
  },
  {
    id: 'two-truths',
    label: 'Two Truths & a Lie',
    shortDesc: 'Spot the fake holiday fact!',
    group: 'party-trivia',
    icon: Scale,
    accent: 'text-orange-300',
  },
  // Kids Corner
  {
    id: 'kids-corner',
    label: 'Kids Corner (2 / 6 / 13)',
    shortDesc: 'Peek-a-Boo, I Spy, Riddles & Teen Challenge',
    group: 'kids',
    icon: Baby,
    accent: 'text-lime-300',
  },
];

const DEFAULT_FALLBACK_TEAMS: Contestant[] = [
  { id: 'team-santa', name: 'Team Santa', score: 0, nightTotal: 0, color: '#C81D25', avatar: '🎅', streak: 0 },
  { id: 'team-grinch', name: 'Team Grinch', score: 0, nightTotal: 0, color: '#1B7A4E', avatar: '🎄', streak: 0 },
];

export const HostPage: React.FC = () => {
  const { roomCode: rawParam } = useParams<{ roomCode?: string }>();
  const [searchParams] = useSearchParams();
  const roomCode = normalizeRoomCode(rawParam || 'XMAS');

  const [qrOpen, setQrOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarTab, setSidebarTab] = useState<'timer' | 'sound' | 'pack' | 'teams'>('timer');
  const settingsRef = useRef<HTMLDivElement | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    if (!settingsOpen) return;
    const onDown = (e: MouseEvent) => {
      if (settingsRef.current && !settingsRef.current.contains(e.target as Node)) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, [settingsOpen]);
  const [mirrorView, setMirrorView] = useState<'controls' | 'split' | 'tv'>('split');
  const [localConfetti, setLocalConfetti] = useState(0);
  const [activeNavGroup, setActiveNavGroup] = useState<'all' | NavGroupId>('all');
  const { isFullscreen, isSupported: fullscreenSupported, toggleFullscreen } = useFullscreen();

  const mirrorModeRef = useRef(false);
  const mutedRef = useRef(false);

  // Play SFX locally only when in Mirror Mode (single-screen laptop mirroring to TV)
  const handleHostSfx = useCallback((sfx: SoundEffect) => {
    if (mirrorModeRef.current && !mutedRef.current) {
      playSound(sfx);
    }
  }, []);

  const handleHostConfetti = useCallback(() => {
    if (mirrorModeRef.current) {
      setLocalConfetti((c) => c + 1);
    }
  }, []);

  const {
    state,
    connected,
    updateState,
    playSfx,
    triggerConfetti,
    resetBuzzer,
  } = useRoomSync(roomCode, 'host', {
    onSfx: handleHostSfx,
    onConfetti: handleHostConfetti,
  });

  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    mirrorModeRef.current = state.mirrorMode;
    mutedRef.current = state.soundMuted;
    setSoundMuted(state.soundMuted);
  }, [state.mirrorMode, state.soundMuted]);

  // Honor ?mirror=1 query param from LandingPage
  const mirrorInitRef = useRef(false);
  useEffect(() => {
    if (!mirrorInitRef.current && searchParams.get('mirror') === '1') {
      mirrorInitRef.current = true;
      updateState({ mirrorMode: true });
    }
  }, [searchParams, updateState]);

  // Pre-seed 2 default teams if contestants list is empty on mount
  const seededRef = useRef(false);
  useEffect(() => {
    if (!seededRef.current && state.contestants.length === 0) {
      seededRef.current = true;
      updateState({ contestants: DEFAULT_FALLBACK_TEAMS.map((c) => ({ ...c })) });
    }
  }, [state.contestants.length, updateState]);

  const updateGameData = useCallback(
    (patch: Record<string, any>) => {
      const nextGameData = { ...(stateRef.current.gameData || {}), ...patch };
      updateState({ gameData: nextGameData });
    },
    [updateState]
  );

  useEffect(() => {
    if (state.buzzInSoundUrl) {
      setActiveBuzzInSound(state.buzzInSoundUrl);
    }
  }, [state.buzzInSoundUrl]);

  useEffect(() => {
    const onOpenRules = (evt: Event) => {
      const custom = evt as CustomEvent<{ gameId?: GameId }>;
      const targetId = custom.detail?.gameId || stateRef.current.activeGame;
      updateGameData({ rulesGameId: targetId });
      setRulesOpen(true);
    };
    window.addEventListener('xmas-open-rules', onOpenRules);
    return () => window.removeEventListener('xmas-open-rules', onOpenRules);
  }, [updateGameData]);

  useEffect(() => {
    const onToggleQuick = () => {
      const current = stateRef.current.gameData?.showQuickRulesOnTV !== false;
      const next = !current;
      updateGameData({ showQuickRulesOnTV: next });
      window.dispatchEvent(
        new CustomEvent('xmas-quick-rules-tv-changed', {
          detail: {
            show: next,
            fullScreen: Boolean(stateRef.current.gameData?.showQuickRulesFullScreenOnTV),
          },
        })
      );
    };
    const onToggleQuickFullScreen = () => {
      const current = Boolean(stateRef.current.gameData?.showQuickRulesFullScreenOnTV);
      const next = !current;
      updateGameData({ showQuickRulesFullScreenOnTV: next });
      window.dispatchEvent(
        new CustomEvent('xmas-quick-rules-tv-changed', {
          detail: {
            show: stateRef.current.gameData?.showQuickRulesOnTV !== false,
            fullScreen: next,
          },
        })
      );
    };
    const onQueryQuick = () => {
      window.dispatchEvent(
        new CustomEvent('xmas-quick-rules-tv-changed', {
          detail: {
            show: stateRef.current.gameData?.showQuickRulesOnTV !== false,
            fullScreen: Boolean(stateRef.current.gameData?.showQuickRulesFullScreenOnTV),
          },
        })
      );
    };
    window.addEventListener('xmas-toggle-quick-rules-tv', onToggleQuick);
    window.addEventListener('xmas-toggle-quick-rules-fullscreen', onToggleQuickFullScreen);
    window.addEventListener('xmas-query-quick-rules-tv', onQueryQuick);
    return () => {
      window.removeEventListener('xmas-toggle-quick-rules-tv', onToggleQuick);
      window.removeEventListener('xmas-toggle-quick-rules-fullscreen', onToggleQuickFullScreen);
      window.removeEventListener('xmas-query-quick-rules-tv', onQueryQuick);
    };
  }, [updateGameData]);

  const awardPoints = useCallback(
    (contestantId: string, delta: number) => {
      const isFunOnly = Boolean(stateRef.current.funOnly);
      const hasPack = Boolean(stateRef.current.activePack && !stateRef.current.activePack.completed);
      const nextContestants = stateRef.current.contestants.map((c) =>
        c.id === contestantId
          ? {
              ...c,
              score: c.score + delta,
              packScore:
                !isFunOnly && hasPack ? (c.packScore ?? 0) + delta : c.packScore ?? 0,
            }
          : c
      );
      updateState({ contestants: nextContestants });
    },
    [updateState]
  );

  const awardNightPoints = useCallback(
    (contestantIds: string[], delta: number, options?: { force?: boolean }) => {
      if (!delta || contestantIds.length === 0) return;
      if (stateRef.current.funOnly && !options?.force) return;
      const idSet = new Set(contestantIds);
      const nextContestants = stateRef.current.contestants.map((c) =>
        idSet.has(c.id)
          ? {
              ...c,
              nightTotal: (c.nightTotal ?? 0) + delta,
            }
          : c
      );
      const currentGame = stateRef.current.activeGame;
      const prevCompleted: GameId[] = Array.isArray(stateRef.current.gameData?.completedGames)
        ? stateRef.current.gameData.completedGames
        : [];
      const shouldMark =
        currentGame &&
        currentGame !== 'lobby' &&
        currentGame !== 'scoreboard' &&
        !prevCompleted.includes(currentGame);
      updateState({
        contestants: nextContestants,
        ...(shouldMark
          ? {
              gameData: {
                ...(stateRef.current.gameData || {}),
                completedGames: [...prevCompleted, currentGame],
              },
            }
          : {}),
      });
    },
    [updateState]
  );

  const handlePlaySfx = useCallback(
    (sfx: SoundEffect) => {
      unlockAudio();
      playSfx(sfx);
      // When offline (BroadcastChannel doesn't echo to same tab), play locally in mirror mode
      if (!connected && stateRef.current.mirrorMode && !stateRef.current.soundMuted) {
        playSound(sfx);
      }
    },
    [playSfx, connected]
  );

  // Universal Studio Answer Timer — wall-clock anchored so countdown never drifts or stutters
  const timerEndAtRef = useRef<number | null>(null);
  const timerLastSecRef = useRef<number | null>(null);
  const updateStateRef = useRef(updateState);
  updateStateRef.current = updateState;
  const handlePlaySfxRef = useRef(handlePlaySfx);
  handlePlaySfxRef.current = handlePlaySfx;

  useEffect(() => {
    if (!state.timer.running) {
      timerEndAtRef.current = null;
      timerLastSecRef.current = null;
      return;
    }

    const startSec = Math.max(0, stateRef.current.timer.secondsLeft);
    timerEndAtRef.current = Date.now() + startSec * 1000;
    timerLastSecRef.current = startSec;

    const id = window.setInterval(() => {
      const current = stateRef.current.timer;
      if (!current.running) return;

      // Detect external jump (e.g. clicking a new preset or +10s while already running)
      if (
        timerLastSecRef.current !== null &&
        current.secondsLeft !== timerLastSecRef.current
      ) {
        timerEndAtRef.current = Date.now() + Math.max(0, current.secondsLeft) * 1000;
        timerLastSecRef.current = current.secondsLeft;
      }

      if (timerEndAtRef.current === null) {
        timerEndAtRef.current = Date.now() + Math.max(0, current.secondsLeft) * 1000;
      }

      const nextSec = Math.max(0, Math.ceil((timerEndAtRef.current - Date.now()) / 1000));
      if (nextSec === timerLastSecRef.current) return;

      timerLastSecRef.current = nextSec;

      if (nextSec <= 0) {
        timerEndAtRef.current = null;
        updateStateRef.current({
          timer: {
            ...current,
            running: false,
            secondsLeft: 0,
            visible: true,
            expired: true,
          },
        });
        if (stateRef.current.activeGame !== 'word-scramble') {
          handlePlaySfxRef.current('timer-end');
        }
      } else {
        updateStateRef.current({
          timer: {
            ...current,
            secondsLeft: nextSec,
            visible: true,
            expired: false,
          },
        });
        if (stateRef.current.activeGame !== 'word-scramble') {
          if (nextSec > 5) {
            handlePlaySfxRef.current('tick');
          } else {
            handlePlaySfxRef.current('tick-fast');
          }
        }
      }
    }, 100);

    return () => window.clearInterval(id);
  }, [state.timer.running]);

  const handleUpdateTimer = useCallback(
    (nextTimer: TimerState) => {
      updateState({ timer: nextTimer });
    },
    [updateState]
  );

  const handleStartPack = useCallback(
    (name: string, targetGames: number, playlist: GameId[], nightPointsWorth = 1) => {
      const safeWorth = Math.max(0, Math.floor(Number(nightPointsWorth) || 0));
      const newPack: MiniSessionPack = {
        id: `pack-${Date.now()}`,
        name,
        targetGames,
        nightPointsWorth: safeWorth,
        gamesCompleted: 0,
        playlist,
        completed: false,
        winnerIds: [],
        startedAt: Date.now(),
      };
      const nextContestants = stateRef.current.contestants.map((c) => ({
        ...c,
        score: 0,
        packScore: 0,
        streak: 0,
      }));
      updateState({
        activePack: newPack,
        contestants: nextContestants,
        scoreboardTab: 'pack',
      });
      handlePlaySfx('jingle');
    },
    [updateState, handlePlaySfx]
  );

  const handleEndPack = useCallback(() => {
    const nextContestants = stateRef.current.contestants.map((c) => ({
      ...c,
      packScore: 0,
    }));
    updateState({
      activePack: null,
      contestants: nextContestants,
    });
  }, [updateState]);

  const handleSaveGameAndNext = useCallback(() => {
    const current = stateRef.current;
    // In Fun Only mode, simply clear current game scores for the next fun round without recording a Night Ledger entry or wins/packs
    if (current.funOnly) {
      const nextContestants = current.contestants.map((c) => ({
        ...c,
        score: 0,
        streak: 0,
      }));
      updateState({ contestants: nextContestants });
      handlePlaySfx('pop');
      return;
    }

    const matchedNav = GAME_NAV_ITEMS.find((g) => g.id === current.activeGame);
    const gameLabel = matchedNav ? matchedNav.label : 'Game Round';

    const activePlayers = current.contestants.filter((c) => c.active !== false);
    const scoringPool = activePlayers.length > 0 ? activePlayers : current.contestants;
    const maxGameScore = scoringPool.length > 0 ? Math.max(...scoringPool.map((c) => c.score)) : 0;
    const gameWinnerIds =
      maxGameScore > 0
        ? scoringPool.filter((c) => c.score === maxGameScore).map((c) => c.id)
        : [];

    const scores: Record<string, number> = {};
    for (const c of current.contestants) {
      scores[c.id] = c.score;
    }

    const activePack = current.activePack;
    const record: GameScoreRecord = {
      id: `game-${Date.now()}`,
      gameId: current.activeGame,
      gameLabel,
      packId: activePack?.id,
      packName: activePack?.name,
      scores,
      winnerIds: gameWinnerIds,
      timestamp: Date.now(),
    };

    let nextPack: MiniSessionPack | null = activePack ?? null;
    let nextCompletedPacks: CompletedPackRecord[] = [...(current.completedPacks || [])];
    let packWinnerIds: string[] = [];
    let packJustCompleted = false;

    if (activePack && !activePack.completed) {
      const nextGamesCompleted = activePack.gamesCompleted + 1;
      const reachedTarget = activePack.targetGames > 0 && nextGamesCompleted >= activePack.targetGames;
      if (reachedTarget) {
        packJustCompleted = true;
        const maxPackScore =
          scoringPool.length > 0 ? Math.max(...scoringPool.map((c) => c.packScore ?? 0)) : 0;
        packWinnerIds =
          maxPackScore > 0
            ? scoringPool.filter((c) => (c.packScore ?? 0) === maxPackScore).map((c) => c.id)
            : [];
        const packScores: Record<string, number> = {};
        for (const c of current.contestants) {
          packScores[c.id] = c.packScore ?? 0;
        }
        nextPack = {
          ...activePack,
          gamesCompleted: nextGamesCompleted,
          completed: true,
          winnerIds: packWinnerIds,
        };
        nextCompletedPacks.push({
          id: activePack.id,
          name: activePack.name,
          targetGames: activePack.targetGames,
          gamesPlayed: nextGamesCompleted,
          scores: packScores,
          winnerNames: current.contestants
            .filter((c) => packWinnerIds.includes(c.id))
            .map((c) => c.name),
          completedAt: Date.now(),
        });
      } else {
        nextPack = {
          ...activePack,
          gamesCompleted: nextGamesCompleted,
        };
      }
    }

    const packNightReward =
      packJustCompleted && activePack ? Math.max(0, activePack.nightPointsWorth ?? 1) : 0;
    const singleGameNightReward = !activePack ? Math.max(0, current.defaultNightPoints ?? 1) : 0;

    const nextContestants = current.contestants.map((c) => {
      const participated = c.active !== false;
      const wonGame = gameWinnerIds.includes(c.id);
      const wonPack = packWinnerIds.includes(c.id);
      const nightDelta =
        (wonPack ? packNightReward : 0) + (wonGame && !activePack ? singleGameNightReward : 0);
      return {
        ...c,
        score: 0,
        streak: 0,
        nightTotal: (c.nightTotal ?? 0) + nightDelta,
        gamesPlayed: (c.gamesPlayed ?? 0) + (participated ? 1 : 0),
        gamesWon: (c.gamesWon ?? 0) + (wonGame ? 1 : 0),
        packsWon: (c.packsWon ?? 0) + (wonPack ? 1 : 0),
      };
    });

    updateState({
      gameHistory: [...(current.gameHistory || []), record],
      contestants: nextContestants,
      activePack: nextPack,
      completedPacks: nextCompletedPacks,
      ...(packJustCompleted
        ? { activeGame: 'scoreboard', scoreboardTab: 'pack', showNightLeaderboard: false }
        : {}),
    });

    handlePlaySfx('fanfare');
    if (packJustCompleted) {
      triggerConfetti();
    }
  }, [updateState, handlePlaySfx, triggerConfetti]);

  const handleToggleNightLeaderboard = useCallback(() => {
    const nextVal = !stateRef.current.showNightLeaderboard;
    updateState({
      showNightLeaderboard: nextVal,
      ...(nextVal ? { showTeamRoster: false, scoreboardTab: 'championship' } : {}),
    });
    if (nextVal) {
      handlePlaySfx('fanfare');
    }
  }, [updateState, handlePlaySfx]);

  const handleToggleTeamRoster = useCallback(() => {
    const nextVal = !stateRef.current.showTeamRoster;
    updateState({
      showTeamRoster: nextVal,
      ...(nextVal ? { showNightLeaderboard: false } : {}),
    });
    if (nextVal) {
      handlePlaySfx('jingle');
    }
  }, [updateState, handlePlaySfx]);

  const handleAwardTeamBonus = useCallback(
    (teamName: string, delta: number) => {
      const hasPack = Boolean(stateRef.current.activePack && !stateRef.current.activePack.completed);
      const nextContestants = stateRef.current.contestants.map((c) => {
        if (c.teamName !== teamName || c.active === false) return c;
        const isFunOnly = Boolean(stateRef.current.funOnly);
        return {
          ...c,
          score: c.score + delta,
          packScore:
            !isFunOnly && hasPack ? (c.packScore ?? 0) + delta : c.packScore ?? 0,
        };
      });
      updateState({ contestants: nextContestants });
      handlePlaySfx('ding');
    },
    [updateState, handlePlaySfx]
  );

  const handleChangeCustomTeams = useCallback(
    (nextTeams: TeamGroup[]) => {
      updateState({ customTeams: nextTeams });
    },
    [updateState]
  );

  const handleCycleScoreDisplayMode = useCallback(() => {
    const order: ('both' | 'game' | 'pack' | 'night')[] = ['both', 'game', 'pack', 'night'];
    const curr = stateRef.current.scoreDisplayMode || 'both';
    const next = order[(order.indexOf(curr) + 1) % order.length];
    updateState({ scoreDisplayMode: next });
  }, [updateState]);

  const handleResetCurrentGame = useCallback(() => {
    const current = stateRef.current;
    const gameId = current.activeGame;
    const GAME_DATA_KEYS: Partial<Record<GameId, string>> = {
      'family-feud': 'feud',
      jeopardy: 'jeopardy',
      wheel: 'wheel',
      'mystery-scene': 'mysteryScene',
      'word-scramble': 'wordPuzzle',
      'emoji-rebus': 'emojiRebus',
      'music-trivia': 'musicTrivia',
      'price-year': 'priceYear',
      'quick-fire': 'quickFire',
      'five-second': 'fiveSecond',
      charades: 'charades',
      'who-said-it': 'whoSaidIt',
      scattergories: 'scattergories',
      'two-truths': 'twoTruths',
      'kids-corner': 'kidsCorner',
    };

    const nextGameData: Record<string, any> = { ...(current.gameData || {}) };
    const dataKey = GAME_DATA_KEYS[gameId];
    if (dataKey) {
      delete nextGameData[dataKey];
    }
    if (nextGameData.universalMatch && nextGameData.universalMatch[gameId]) {
      const nextUniversal = { ...nextGameData.universalMatch };
      delete nextUniversal[gameId];
      nextGameData.universalMatch = nextUniversal;
    }

    const nextContestants = current.contestants.map((c) => ({
      ...c,
      score: 0,
      streak: 0,
    }));

    updateState({
      contestants: nextContestants,
      gameData: nextGameData,
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
      timer: {
        ...current.timer,
        running: false,
        secondsLeft: 0,
        expired: false,
      },
    });
    resetBuzzer();
    handlePlaySfx('pop');
  }, [updateState, resetBuzzer, handlePlaySfx]);

  const handleResetAllActiveGames = useCallback(() => {
    const current = stateRef.current;
    const nextContestants = current.contestants.map((c) => ({
      ...c,
      score: 0,
      streak: 0,
    }));

    updateState({
      contestants: nextContestants,
      gameData: { gameStarted: false },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: ['__WAIT_GAME_START__'],
      buzzerRestrictionLabel: 'Get Ready! Waiting for Host to Start Game...',
      timer: {
        ...current.timer,
        running: false,
        secondsLeft: 0,
        expired: false,
      },
    });
    resetBuzzer();
    handlePlaySfx('pop');
  }, [updateState, resetBuzzer, handlePlaySfx]);

  useEffect(() => {
    const onResetActiveGames = () => {
      handleResetAllActiveGames();
    };
    window.addEventListener('xmas-reset-active-games', onResetActiveGames);
    return () => window.removeEventListener('xmas-reset-active-games', onResetActiveGames);
  }, [handleResetAllActiveGames]);

  const handleResetEntireNight = useCallback(() => {
    const nextContestants = stateRef.current.contestants.map((c) => ({
      ...c,
      score: 0,
      packScore: 0,
      nightTotal: 0,
      streak: 0,
      gamesWon: 0,
      packsWon: 0,
      gamesPlayed: 0,
    }));
    updateState({
      contestants: nextContestants,
      gameHistory: [],
      activePack: null,
      completedPacks: [],
      showNightLeaderboard: false,
    });
  }, [updateState]);

  const handleSelectScoreboardTab = useCallback(
    (tab: ScoreboardTab) => {
      updateState({ scoreboardTab: tab });
    },
    [updateState]
  );

  const handleSelectChampionshipSort = useCallback(
    (sort: ChampionshipSort) => {
      updateState({ championshipSort: sort });
    },
    [updateState]
  );

  const handleTriggerConfetti = useCallback(() => {
    triggerConfetti();
    if (!connected && stateRef.current.mirrorMode) {
      setLocalConfetti((c) => c + 1);
    }
  }, [triggerConfetti, connected]);

  const handleLaunchTV = () => {
    window.open(`/tv/${roomCode}`, `xmas-tv-${roomCode}`, 'noopener,noreferrer');
  };

  const handleSwitchGame = (gameId: GameId) => {
    const current = stateRef.current;
    const isLobby = gameId === 'lobby';
    const isStandby = !isLobby && gameId !== 'scoreboard';
    updateState({
      activeGame: gameId,
      gameData: { ...(current.gameData || {}), gameStarted: false },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: isStandby ? ['__WAIT_GAME_START__'] : [],
      buzzerRestrictionLabel: isStandby ? 'Get Ready! Waiting for Host to Start Game...' : '',
    });
    resetBuzzer();
  };

  const handleStartGame = () => {
    const current = stateRef.current;
    updateState({
      gameData: { ...(current.gameData || {}), gameStarted: true },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: [],
      buzzerRestrictionLabel: '',
    });
    handlePlaySfx('reveal');
  };

  const handleReturnToStandby = () => {
    const current = stateRef.current;
    updateState({
      gameData: { ...(current.gameData || {}), gameStarted: false },
      activeBuzzer: null,
      buzzerLocked: false,
      buzzerQueue: [],
      allowedBuzzerIds: ['__WAIT_GAME_START__'],
      buzzerRestrictionLabel: 'Get Ready! Waiting for Host to Start Game...',
    });
  };

  const isInGame = state.activeGame !== 'lobby' && state.activeGame !== 'scoreboard';
  const gameStarted = state.gameData?.gameStarted === true;
  const activeNavMeta = GAME_NAV_ITEMS.find((g) => g.id === state.activeGame);

  // Guard child game components from clearing the standby buzzer lock before Host clicks "▶ Start Game"
  const guardedUpdateState = useCallback(
    (patch: Partial<GameState>) => {
      const cur = stateRef.current;
      const standby =
        cur.activeGame !== 'lobby' &&
        cur.activeGame !== 'scoreboard' &&
        cur.gameData?.gameStarted !== true;
      if (standby && ('allowedBuzzerIds' in patch || 'buzzerRestrictionLabel' in patch)) {
        const nextPatch: Partial<GameState> = {
          ...patch,
          allowedBuzzerIds: ['__WAIT_GAME_START__'],
          buzzerRestrictionLabel: 'Get Ready! Waiting for Host to Start Game...',
        };
        updateState(nextPatch);
        return;
      }
      updateState(patch);
    },
    [updateState]
  );

  // Safety net: keep phones locked while in Get Ready standby
  useEffect(() => {
    if (!isInGame || gameStarted) return;
    const allowed = state.allowedBuzzerIds || [];
    if (allowed.length !== 1 || allowed[0] !== '__WAIT_GAME_START__') {
      updateState({
        allowedBuzzerIds: ['__WAIT_GAME_START__'],
        buzzerRestrictionLabel: 'Get Ready! Waiting for Host to Start Game...',
      });
    }
  }, [isInGame, gameStarted, state.allowedBuzzerIds, updateState]);

  const gameProps = {
    state,
    updateState: guardedUpdateState,
    updateGameData,
    playSfx: handlePlaySfx,
    triggerConfetti: handleTriggerConfetti,
    awardPoints,
    awardNightPoints,
  };

  const visibleSwitcherItems =
    activeNavGroup === 'all'
      ? GAME_NAV_ITEMS
      : GAME_NAV_ITEMS.filter((item) => item.group === activeNavGroup);

  const renderTVPreview = () => {
    if (state.showTeamRoster) {
      return (
        <TeamRosterModal
          isOpen={true}
          inline={true}
          contestants={state.contestants}
          customTeams={state.customTeams || []}
          activePack={state.activePack ?? null}
        />
      );
    }
    if (state.showNightLeaderboard || state.activeGame === 'scoreboard') {
      return (
        <FullScoreboardView
          contestants={state.contestants}
          gameHistory={state.gameHistory || []}
          activePack={state.activePack ?? null}
          completedPacks={state.completedPacks || []}
          customTeams={state.customTeams || []}
          activeTab={state.scoreboardTab || 'championship'}
          championshipSort={state.championshipSort || 'points'}
          onSelectTab={handleSelectScoreboardTab}
          onSelectSort={handleSelectChampionshipSort}
          onLaunchGame={handleSwitchGame}
          compact={true}
          interactive={true}
        />
      );
    }
    switch (state.activeGame) {
      case 'family-feud':
        return <FamilyFeudTV {...gameProps} />;
      case 'jeopardy':
        return <JeopardyTV {...gameProps} />;
      case 'wheel':
        return <WheelTV {...gameProps} />;
      case 'mystery-scene':
        return <MysterySceneTV {...gameProps} />;
      case 'word-scramble':
        return <WordPuzzleTV {...gameProps} />;
      case 'emoji-rebus':
        return <EmojiRebusTV {...gameProps} />;
      case 'music-trivia':
        return <MusicTriviaTV {...gameProps} />;
      case 'price-year':
        return <PriceYearTV {...gameProps} />;
      case 'quick-fire':
        return <QuickFireTV {...gameProps} />;
      case 'five-second':
        return <FiveSecondTV {...gameProps} />;
      case 'charades':
        return <CharadesTV {...gameProps} />;
      case 'who-said-it':
        return <WhoSaidItTV {...gameProps} />;
      case 'scattergories':
        return <ScattergoriesTV {...gameProps} />;
      case 'two-truths':
        return <TwoTruthsTV {...gameProps} />;
      case 'kids-corner':
        return <KidsCornerTV {...gameProps} />;
      case 'lobby':
      default:
        return (
          <div className="glass-panel rounded-2xl p-8 text-center">
            <h2 className="font-display text-gold-gradient text-4xl font-black">
              Holiday Showtime • Room {roomCode}
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Pick any of the 15 games from the switcher to begin!
            </p>
          </div>
        );
    }
  };

  const renderHostGame = () => {
    switch (state.activeGame) {
      case 'scoreboard':
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F5C542]/30 bg-[#F5C542]/10 px-4 py-3">
              <div>
                <div className="text-xs font-black tracking-widest text-[#F5C542] uppercase">
                  Live On TV Right Now
                </div>
                <div className="text-sm font-bold text-white">
                  Full Championship Scoreboard — Current Game, Night Totals &amp; Game-by-Game History
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveGameAndNext}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#25A168] to-[#1B7A4E] px-3.5 py-2 text-xs font-black text-white shadow-md transition hover:brightness-110 active:scale-95"
                >
                  Save Game &amp; Start Next
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handlePlaySfx('fanfare');
                    handleTriggerConfetti();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-3.5 py-2 text-xs font-black text-[#0B1026] shadow-md transition hover:brightness-110 active:scale-95"
                >
                  <PartyPopper className="h-3.5 w-3.5" />
                  Celebrate Winner!
                </button>
              </div>
            </div>
            <FullScoreboardView
              contestants={state.contestants}
              gameHistory={state.gameHistory || []}
              activePack={state.activePack ?? null}
              completedPacks={state.completedPacks || []}
              customTeams={state.customTeams || []}
              activeTab={state.scoreboardTab || 'championship'}
              championshipSort={state.championshipSort || 'points'}
              onSelectTab={handleSelectScoreboardTab}
              onSelectSort={handleSelectChampionshipSort}
              onLaunchGame={handleSwitchGame}
              interactive={true}
            />
          </div>
        );
      case 'family-feud':
        return <FamilyFeudHost {...gameProps} />;
      case 'jeopardy':
        return <JeopardyHost {...gameProps} />;
      case 'wheel':
        return <WheelHost {...gameProps} />;
      case 'mystery-scene':
        return <MysterySceneHost {...gameProps} />;
      case 'word-scramble':
        return <WordPuzzleHost {...gameProps} />;
      case 'emoji-rebus':
        return <EmojiRebusHost {...gameProps} />;
      case 'music-trivia':
        return <MusicTriviaHost {...gameProps} />;
      case 'price-year':
        return <PriceYearHost {...gameProps} />;
      case 'quick-fire':
        return <QuickFireHost {...gameProps} />;
      case 'five-second':
        return <FiveSecondHost {...gameProps} />;
      case 'charades':
        return <CharadesHost {...gameProps} />;
      case 'who-said-it':
        return <WhoSaidItHost {...gameProps} />;
      case 'scattergories':
        return <ScattergoriesHost {...gameProps} />;
      case 'two-truths':
        return <TwoTruthsHost {...gameProps} />;
      case 'kids-corner':
        return <KidsCornerHost {...gameProps} />;
      case 'lobby':
      default:
        return (
          <div className="space-y-6">
            {/* Welcome Card */}
            <div className="glass-panel gold-border-glow rounded-3xl p-6 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5C542]/15 px-3 py-1 text-xs font-black tracking-widest text-[#F5C542] uppercase">
                    <Sparkles className="h-3.5 w-3.5" />
                    Host Command Deck • 15 Games
                  </span>
                  <h1 className="font-display mt-3 text-3xl font-black text-white sm:text-4xl">
                    Ready to Host Christmas 2026?
                  </h1>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
                    Launch the clean TV Broadcast window and drag it onto your living room
                    TV, or toggle <strong className="text-rose-300">Single-Screen Mirror Mode</strong>{' '}
                    if you&apos;re mirroring one laptop. Guests can scan the QR code to buzz in
                    from their phones!
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleLaunchTV}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#25A168] to-[#1B7A4E] px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#1B7A4E]/30 transition hover:brightness-110 active:scale-95"
                  >
                    <Tv className="h-4 w-4" />
                    Launch TV Display
                    <ExternalLink className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrOpen(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#F5C542]/40 bg-[#F5C542]/15 px-4 py-2.5 text-sm font-bold text-[#F5C542] transition hover:bg-[#F5C542]/25"
                  >
                    <QrCode className="h-4 w-4" />
                    Show Buzzer QR
                  </button>
                  {Array.isArray(state.gameData?.completedGames) &&
                    state.gameData.completedGames.length > 0 && (
                      <button
                        type="button"
                        onClick={() => updateGameData({ completedGames: [] })}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5C542]/40 bg-[#F5C542]/10 px-3 py-2 text-xs font-bold text-[#FFE28A] transition hover:bg-[#F5C542]/20"
                      >
                        Clear Played ({state.gameData.completedGames.length})
                      </button>
                    )}
                </div>
              </div>
            </div>

            {/* Categorized 15-Game Quick-Launch Dashboard */}
            <div className="space-y-5">
              {GAME_GROUPS.map((group) => {
                const items = GAME_NAV_ITEMS.filter((g) => g.group === group.id);
                const completedGames: GameId[] = Array.isArray(state.gameData?.completedGames)
                  ? state.gameData.completedGames
                  : [];
                return (
                  <div key={group.id}>
                    <h2
                      className={`mb-2.5 text-xs font-black tracking-[0.2em] uppercase ${group.badgeClass}`}
                    >
                      {group.title}
                    </h2>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
                      {items.map((g) => {
                        const Icon = g.icon;
                        const isPlayed = completedGames.includes(g.id);
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => handleSwitchGame(g.id)}
                            className={`glass-card group flex items-start gap-3 rounded-2xl p-3.5 text-left transition duration-200 hover:-translate-y-0.5 ${
                              isPlayed
                                ? 'border-[#F5C542] bg-[#F5C542]/20 ring-1 ring-[#F5C542]/50 hover:bg-[#F5C542]/30'
                                : 'hover:border-[#F5C542]/50 hover:bg-[#141C3A]/90'
                            }`}
                          >
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition ${
                                isPlayed
                                  ? 'bg-[#F5C542]/25'
                                  : 'bg-white/5 group-hover:bg-[#F5C542]/15'
                              }`}
                            >
                              <Icon className={`h-5 w-5 ${isPlayed ? 'text-[#FFE28A]' : g.accent}`} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <div
                                  className={`font-display text-base font-bold ${
                                    isPlayed
                                      ? 'text-[#FFE28A]'
                                      : 'text-white group-hover:text-[#F5C542]'
                                  }`}
                                >
                                  {g.label}
                                </div>
                                {isPlayed && (
                                  <span className="shrink-0 rounded-full bg-[#F5C542] px-2 py-0.5 text-[10px] font-black text-[#0B1026] uppercase">
                                    ✓ Played
                                  </span>
                                )}
                              </div>
                              <p
                                className={`mt-0.5 text-xs ${
                                  isPlayed ? 'text-amber-100/80' : 'text-slate-400'
                                }`}
                              >
                                {g.shortDesc}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
    }
  };

  return (
    <StudioLayout
      snowEnabled={state.snowEnabled && state.mirrorMode}
      className="lg:!min-h-0 lg:h-dvh lg:max-h-dvh lg:overflow-hidden"
    >
      <ConfettiBurst trigger={localConfetti} />

      <div className="flex min-h-screen flex-col lg:h-dvh lg:max-h-dvh lg:min-h-0 lg:overflow-hidden">
        {/* TOP CONTROL BAR (Single Clean Row) */}
        <header className="sticky top-0 z-30 shrink-0 border-b border-white/10 bg-[#070A1A]/90 px-3 py-2.5 backdrop-blur-xl sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Left: Lobby + Scoreboard + Launch TV */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleSwitchGame('lobby')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black uppercase transition ${
                  state.activeGame === 'lobby'
                    ? 'border-[#F5C542] bg-[#F5C542] text-[#0B1026]'
                    : 'border-white/15 bg-white/5 text-slate-200 hover:border-white/30 hover:text-white'
                }`}
              >
                <Home className="h-3.5 w-3.5" />
                <span>Lobby</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  updateState({ activeGame: 'scoreboard', showNightLeaderboard: false });
                  handlePlaySfx('fanfare');
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-black uppercase transition ${
                  state.activeGame === 'scoreboard'
                    ? 'border-[#F5C542] bg-[#F5C542] text-[#0B1026]'
                    : 'border-[#F5C542]/40 bg-[#F5C542]/15 text-[#F5C542] hover:bg-[#F5C542]/25'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>Scoreboard</span>
              </button>

              <button
                type="button"
                onClick={handleLaunchTV}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#25A168] to-[#1B7A4E] px-3 py-1.5 text-xs font-bold text-white shadow-md transition hover:brightness-110 active:scale-95"
              >
                <Tv className="h-3.5 w-3.5" />
                <span>Launch TV</span>
                <ExternalLink className="h-3 w-3 opacity-80" />
              </button>

              <button
                type="button"
                onClick={() => updateState({ showScoreboard: !state.showScoreboard })}
                title="Show or hide the compact bottom scoreboard strip across all games"
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition active:scale-95 ${
                  state.showScoreboard
                    ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#F5C542]'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:border-[#F5C542]/50 hover:text-[#F5C542]'
                }`}
              >
                <Trophy className="h-3.5 w-3.5" />
                <span>{state.showScoreboard ? 'Scores: On' : 'Scores: Off'}</span>
              </button>
            </div>

            {/* Center: Live Countdown Timer Pill on Host Bar (whenever timer is visible/running/expired) */}
            {(state.timer.visible || state.timer.running || state.timer.expired) &&
              (() => {
                const total = state.timer.totalSeconds || 1;
                const sec = Math.max(0, state.timer.secondsLeft);
                const isExpired = Boolean(state.timer.expired) && sec === 0;
                const isUrgent = !isExpired && sec <= 3 && state.timer.running;
                const isWarning = !isExpired && sec <= 5 && sec > 3 && state.timer.running;
                const radius = 9;
                const circumference = 2 * Math.PI * radius;
                const progress = Math.max(0, Math.min(1, sec / total));
                const dashOffset = circumference * (1 - progress);
                const mins = Math.floor(sec / 60);
                const rem = sec % 60;
                const label =
                  mins > 0 ? `${mins}:${String(rem).padStart(2, '0')}` : `${sec}s`;

                return (
                  <div
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 shadow-md transition-colors ${
                      isExpired
                        ? 'animate-pulse border-rose-400 bg-[#C81D25] text-white'
                        : isUrgent
                        ? 'animate-pulse border-rose-500 bg-rose-600/30 text-rose-200'
                        : isWarning
                        ? 'border-amber-400/80 bg-amber-500/20 text-amber-200'
                        : 'border-[#F5C542]/50 bg-[#141C3A] text-[#F5C542]'
                    }`}
                  >
                    {isExpired ? (
                      <span className="font-mono-score text-xs font-black tracking-wider uppercase">
                        ⏰ TIME&apos;S UP!
                      </span>
                    ) : (
                      <>
                        <svg className="h-5 w-5 -rotate-90" viewBox="0 0 24 24">
                          <circle
                            cx="12"
                            cy="12"
                            r={radius}
                            fill="none"
                            stroke="rgba(255,255,255,0.18)"
                            strokeWidth="2.5"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r={radius}
                            fill="none"
                            stroke={
                              isUrgent ? '#FB7185' : isWarning ? '#FBBF24' : '#F5C542'
                            }
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={dashOffset}
                            className="transition-all duration-300"
                          />
                        </svg>
                        <span className="font-mono-score text-sm font-black tracking-tight">
                          {label}
                        </span>
                      </>
                    )}

                    <div className="flex items-center gap-1 border-l border-white/15 pl-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          unlockAudio();
                          if (state.timer.running) {
                            handleUpdateTimer({ ...state.timer, running: false });
                          } else {
                            const base =
                              state.timer.totalSeconds > 0 ? state.timer.totalSeconds : 15;
                            const nextLeft =
                              state.timer.secondsLeft > 0 ? state.timer.secondsLeft : base;
                            handleUpdateTimer({
                              running: true,
                              secondsLeft: nextLeft,
                              totalSeconds: Math.max(base, nextLeft),
                              visible: true,
                              expired: false,
                            });
                          }
                        }}
                        title={state.timer.running ? 'Pause timer' : 'Resume timer'}
                        className="rounded-full p-1 transition hover:bg-white/15"
                      >
                        {state.timer.running ? (
                          <Pause className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const base =
                            state.timer.totalSeconds > 0 ? state.timer.totalSeconds : 15;
                          handleUpdateTimer({
                            running: false,
                            secondsLeft: base,
                            totalSeconds: base,
                            visible: true,
                            expired: false,
                          });
                        }}
                        title="Reset timer"
                        className="rounded-full p-1 transition hover:bg-white/15"
                      >
                        <RotateCcw className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                );
              })()}

            {/* Right: Confetti + Settings + Sidebar Toggle */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Confetti Blast */}
              <button
                type="button"
                onClick={handleTriggerConfetti}
                title="Fire confetti blast on TV"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-3 py-1.5 text-xs font-black text-[#0B1026] shadow-md transition hover:brightness-110 active:scale-95"
              >
                <PartyPopper className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Confetti</span>
              </button>

              {/* Settings Dropdown (Buzzer QR, Fun Only, Audio, Full Screen, Safe Area, Snow) */}
              <div ref={settingsRef} className="relative">
                <button
                  type="button"
                  onClick={() => setSettingsOpen((o) => !o)}
                  title="Settings (Buzzer QR, Fun Only, Audio, Full Screen, Safe Area, Snow)"
                  className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold transition ${
                    settingsOpen
                      ? 'border-[#F5C542]/60 bg-[#F5C542]/15 text-[#F5C542]'
                      : state.funOnly || state.soundMuted
                      ? 'border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/20'
                      : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Settings className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Settings</span>
                  <ChevronDown className="h-3 w-3 opacity-75" />
                </button>

                {settingsOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-56 rounded-2xl border border-white/15 bg-[#0B1026]/95 p-2 shadow-2xl backdrop-blur-xl">
                    <div className="mb-1 flex items-center justify-between rounded-xl border border-[#F5C542]/25 bg-[#141C3A] px-3 py-2">
                      <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                        Room
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono-score text-xs font-black tracking-[0.18em] text-[#F5C542]">
                          {roomCode}
                        </span>
                        {connected ? (
                          <span title="Connected to Live Studio Server">
                            <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                          </span>
                        ) : (
                          <span title="Same-Browser Sync Mode">
                            <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSettingsOpen(false);
                        setQrOpen(true);
                      }}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2">
                        <QrCode className="h-3.5 w-3.5 text-[#F5C542]" />
                        Buzzer QR
                      </span>
                      <span className="rounded-full bg-[#F5C542]/15 px-2 py-0.5 text-[10px] font-black text-[#F5C542] uppercase">
                        Open
                      </span>
                    </button>

                    <div className="my-1 border-t border-white/10" />

                    <button
                      type="button"
                      onClick={() => updateState({ funOnly: !state.funOnly })}
                      title="Play any game for laughs without changing anyone's Night Points"
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2">
                        <PartyPopper
                          className={`h-3.5 w-3.5 ${
                            state.funOnly ? 'text-amber-300' : 'text-slate-400'
                          }`}
                        />
                        Fun Only
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          state.funOnly
                            ? 'bg-amber-500/25 text-amber-300'
                            : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        {state.funOnly ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateState({ soundMuted: !state.soundMuted })}
                      title="Mute or unmute TV audio"
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2">
                        {state.soundMuted ? (
                          <VolumeX className="h-3.5 w-3.5 text-rose-400" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                        )}
                        Audio
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          state.soundMuted
                            ? 'bg-rose-500/25 text-rose-300'
                            : 'bg-emerald-500/25 text-emerald-300'
                        }`}
                      >
                        {state.soundMuted ? 'MUTED' : 'ON'}
                      </span>
                    </button>

                    <div className="my-1 border-t border-white/10" />

                    {fullscreenSupported && (
                      <button
                        type="button"
                        onClick={toggleFullscreen}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10"
                      >
                        <span className="flex items-center gap-2">
                          {isFullscreen ? (
                            <Minimize className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Maximize className="h-3.5 w-3.5 text-slate-400" />
                          )}
                          Full Screen
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                            isFullscreen
                              ? 'bg-emerald-500/25 text-emerald-300'
                              : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {isFullscreen ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        updateGameData({ tvSafeArea: !state.gameData?.tvSafeArea })
                      }
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2">
                        {state.gameData?.tvSafeArea ? (
                          <Minimize2 className="h-3.5 w-3.5 text-[#F5C542]" />
                        ) : (
                          <Maximize2 className="h-3.5 w-3.5 text-slate-400" />
                        )}
                        Safe Area
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          state.gameData?.tvSafeArea
                            ? 'bg-[#F5C542]/25 text-[#F5C542]'
                            : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        {state.gameData?.tvSafeArea ? 'ON' : 'OFF'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateState({ snowEnabled: !state.snowEnabled })}
                      className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10"
                    >
                      <span className="flex items-center gap-2">
                        <Snowflake
                          className={`h-3.5 w-3.5 ${
                            state.snowEnabled ? 'text-sky-400' : 'text-slate-400'
                          }`}
                        />
                        Snow
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          state.snowEnabled
                            ? 'bg-sky-500/25 text-sky-300'
                            : 'bg-white/10 text-slate-400'
                        }`}
                      >
                        {state.snowEnabled ? 'ON' : 'OFF'}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              {/* Right Sidebar Toggle */}
              <button
                type="button"
                onClick={() => setSidebarOpen((o) => !o)}
                title={sidebarOpen ? 'Hide right sidebar' : 'Show right sidebar'}
                className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
              >
                {sidebarOpen ? (
                  <PanelRightClose className="h-4 w-4" />
                ) : (
                  <PanelRightOpen className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </header>

        {/* BODY: MAIN WORKSPACE + RIGHT SIDEBAR */}
        <div className="flex flex-1 flex-col lg:min-h-0 lg:flex-row lg:overflow-hidden">
          {/* MAIN GAME CONTROL AREA */}
          <main className="min-w-0 flex-1 p-4 sm:p-5 lg:h-full lg:overflow-y-auto lg:overscroll-contain lg:pb-8">
            {/* Universal "Get Ready" Standby Banner (only shown for games without their own Setup screen) */}
            {isInGame &&
              !gameStarted &&
              !isUniversalMatchGame(state.activeGame) &&
              state.activeGame !== 'family-feud' &&
              state.activeGame !== 'jeopardy' &&
              state.activeGame !== 'wheel' &&
              state.activeGame !== 'word-scramble' && (
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-emerald-400/70 bg-gradient-to-r from-emerald-500/20 to-[#F5C542]/20 px-4 py-3 shadow-lg shadow-emerald-500/20">
                  <div className="flex items-center gap-2 text-sm font-black text-emerald-100">
                    <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-300" />
                    <span>
                      TV is in &quot;Get Ready&quot; standby — viewers cannot see the game yet
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleStartGame}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-5 py-2 text-sm font-black text-[#0B1026] shadow-lg transition hover:brightness-110 active:scale-95"
                  >
                    ▶ Start Game
                  </button>
                </div>
              )}
            {isInGame &&
              gameStarted &&
              !isUniversalMatchGame(state.activeGame) &&
              state.activeGame !== 'family-feud' &&
              state.activeGame !== 'jeopardy' &&
              state.activeGame !== 'wheel' &&
              state.activeGame !== 'word-scramble' && (
                <div className="mb-3 flex justify-end">
                  <button
                    type="button"
                    onClick={handleReturnToStandby}
                    title="Put the TV back into GET READY standby between rounds"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-bold text-slate-300 transition hover:border-emerald-400/50 hover:text-emerald-200"
                  >
                    ⏸ Setup / Standby
                  </button>
                </div>
              )}
            {/* Mirror Mode Banner & View Switcher */}
            {state.mirrorMode && (
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/40 bg-rose-950/40 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-rose-200">
                  <MonitorPlay className="h-4 w-4 shrink-0 text-rose-400" />
                  <span>
                    Single-Screen Mirror Mode Active — Secret answers are masked until you press
                    Reveal.
                  </span>
                </div>
                <div className="flex items-center gap-1 rounded-xl bg-[#0B1026]/80 p-1 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setMirrorView('controls')}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      mirrorView === 'controls'
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Host Only
                  </button>
                  <button
                    type="button"
                    onClick={() => setMirrorView('split')}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      mirrorView === 'split'
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Split Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => setMirrorView('tv')}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      mirrorView === 'tv'
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Full TV View
                  </button>
                </div>
              </div>
            )}

            {/* Compact / Full TV Preview when Mirror Mode is ON */}
            {state.mirrorMode && (mirrorView === 'split' || mirrorView === 'tv') && (
              <div className="mb-5 space-y-3 rounded-3xl border border-[#F5C542]/30 bg-[#070A1A]/75 p-4 shadow-2xl">
                <div className="flex items-center justify-between text-[11px] font-black tracking-widest text-[#F5C542] uppercase">
                  <span>Live TV Stage Preview</span>
                  <div className="flex items-center gap-2">
                    {state.funOnly && (
                      <span className="rounded-full border border-amber-300/60 bg-gradient-to-r from-emerald-500/30 to-amber-500/30 px-2.5 py-0.5 text-[10px] font-black text-amber-200">
                        🎉 FUN ONLY
                      </span>
                    )}
                    {state.timer.visible && (
                      <span
                        className={`font-mono-score rounded-full px-2.5 py-0.5 text-xs font-black ${
                          state.timer.expired && state.timer.secondsLeft === 0
                            ? 'animate-pulse bg-[#C81D25] text-white'
                            : state.timer.secondsLeft <= 3 && state.timer.running
                            ? 'bg-rose-600/30 text-rose-200'
                            : 'bg-[#F5C542]/20 text-[#F5C542]'
                        }`}
                      >
                        {state.timer.expired && state.timer.secondsLeft === 0
                          ? "⏰ TIME'S UP!"
                          : `⏱ ${state.timer.secondsLeft}s`}
                      </span>
                    )}
                    <span>Room {roomCode}</span>
                  </div>
                </div>
                <div className={mirrorView === 'split' ? 'max-h-[46vh] overflow-y-auto pr-1' : ''}>
                  {isInGame && !gameStarted ? (
                    <GetReadyCurtain
                      title={activeNavMeta?.label || 'Next Game'}
                      subtitle={activeNavMeta?.shortDesc}
                    />
                  ) : (
                    <>
                      {isUniversalMatchGame(state.activeGame) && (
                        <UniversalMatchTVStrip state={state} />
                      )}
                      {renderTVPreview()}
                    </>
                  )}
                </div>
                {state.showScoreboard && (
                  <ScoreboardBar
                    contestants={state.contestants}
                    activeBuzzer={state.activeBuzzer}
                    compact={mirrorView === 'split'}
                    scoreDisplayMode={state.scoreDisplayMode || 'both'}
                  />
                )}
              </div>
            )}

            {/* Active Game Host Controls (or Inline Live TV Overlay Preview so sidebar & top controls stay usable!) */}
            {(!state.mirrorMode || mirrorView !== 'tv') && (
              state.showTeamRoster ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5">
                    <div className="flex items-center gap-2 text-xs font-black tracking-wider text-emerald-200 uppercase">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
                      Showing Current Teams &amp; Couples Roster on TV
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleTeamRoster}
                      className="rounded-xl bg-emerald-400 px-3 py-1.5 text-xs font-black text-[#0B1026] transition hover:brightness-110"
                    >
                      Hide from TV &amp; Return to Game
                    </button>
                  </div>
                  <TeamRosterModal
                    isOpen={true}
                    inline={true}
                    contestants={state.contestants}
                    customTeams={state.customTeams || []}
                    activePack={state.activePack ?? null}
                    onClose={handleToggleTeamRoster}
                  />
                </div>
              ) : state.showNightLeaderboard ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#F5C542]/40 bg-[#F5C542]/10 px-4 py-2.5">
                    <div className="flex items-center gap-2 text-xs font-black tracking-wider text-[#F5C542] uppercase">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-[#F5C542]" />
                      Showing Night Leaderboard on TV (click any pill below to switch TV live!)
                    </div>
                    <button
                      type="button"
                      onClick={handleToggleNightLeaderboard}
                      className="rounded-xl bg-[#F5C542] px-3 py-1.5 text-xs font-black text-[#0B1026] transition hover:brightness-110"
                    >
                      Hide from TV &amp; Return to Game
                    </button>
                  </div>
                  <FullScoreboardView
                    contestants={state.contestants}
                    gameHistory={state.gameHistory || []}
                    activePack={state.activePack ?? null}
                    completedPacks={state.completedPacks || []}
                    customTeams={state.customTeams || []}
                    activeTab={state.scoreboardTab || 'championship'}
                    championshipSort={state.championshipSort || 'points'}
                    onSelectTab={handleSelectScoreboardTab}
                    onSelectSort={handleSelectChampionshipSort}
                    onLaunchGame={(gameId) => {
                      updateState({ showNightLeaderboard: false });
                      handleSwitchGame(gameId);
                    }}
                    interactive={true}
                  />
                </div>
              ) : (
                <>
                  {isUniversalMatchGame(state.activeGame) && (
                    <UniversalMatchHostBar {...gameProps} />
                  )}
                  {(!isUniversalMatchGame(state.activeGame) || gameStarted) &&
                    renderHostGame()}
                  {gameStarted &&
                    state.activeGame !== 'lobby' &&
                    state.activeGame !== 'scoreboard' && (
                      <HostPlayByPlayBar state={state} />
                    )}
                </>
              )
            )}
          </main>

          {/* RIGHT STUDIO SIDEBAR */}
          {sidebarOpen && (
            <aside className="w-full shrink-0 space-y-4 border-t border-white/10 bg-[#070A1A]/55 p-4 pb-6 lg:h-full lg:w-80 lg:overflow-y-auto lg:overscroll-contain lg:border-l lg:border-t-0 lg:pb-8 xl:w-96">
              {/* 1. Live Phone Buzzer Status Card */}
              <section
                className={`glass-card rounded-2xl p-4 transition ${
                  state.activeBuzzer
                    ? 'border-2 border-[#F5C542] shadow-lg shadow-[#F5C542]/20'
                    : ''
                }`}
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Bell
                      className={`h-4 w-4 ${
                        state.activeBuzzer
                          ? 'animate-bounce text-[#F5C542]'
                          : 'text-[#F5C542]'
                      }`}
                    />
                    <h3 className="text-xs font-black tracking-[0.18em] text-slate-200 uppercase">
                      Phone Buzzer
                    </h3>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                      state.activeBuzzer
                        ? 'bg-[#C81D25] text-white'
                        : 'bg-emerald-500/20 text-emerald-300'
                    }`}
                  >
                    {state.activeBuzzer ? 'LOCKED' : 'ARMED'}
                  </span>
                </div>

                {state.activeBuzzer ? (
                  <div className="space-y-3">
                    <div
                      className="rounded-xl border-2 p-3 text-center"
                      style={{
                        borderColor: state.activeBuzzer.color,
                        backgroundColor: `${state.activeBuzzer.color}22`,
                      }}
                    >
                      <div className="text-[10px] font-black tracking-widest text-slate-300 uppercase">
                        1st to Buzz In
                      </div>
                      <div className="font-display mt-0.5 text-xl font-black text-white">
                        🔔 {state.activeBuzzer.contestantName}
                      </div>
                    </div>

                    {state.buzzerQueue.length > 1 && (
                      <div className="space-y-1">
                        <div className="text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                          Queue
                        </div>
                        {state.buzzerQueue.slice(1, 4).map((b, idx) => (
                          <div
                            key={`${b.contestantId}-${idx}`}
                            className="flex items-center justify-between rounded-lg bg-white/5 px-2.5 py-1 text-xs text-slate-300"
                          >
                            <span className="flex items-center gap-1.5 font-semibold">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: b.color }}
                              />
                              #{idx + 2} {b.contestantName}
                            </span>
                            <span className="font-mono-score text-[11px] text-slate-400">
                              +
                              {(
                                Math.max(0, b.timestamp - state.activeBuzzer!.timestamp) / 1000
                              ).toFixed(2)}
                              s
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={resetBuzzer}
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-bold text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Manual Reset
                    </button>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-white/15 bg-[#0B1026]/65 px-3 py-3 text-center text-xs font-bold text-slate-300">
                    {state.buzzerRestrictionLabel || 'Waiting for guests to buzz in on their phones...'}
                  </div>
                )}
              </section>

              {/* 2. Contestant & Score Manager */}
              <ContestantManager
                contestants={state.contestants}
                onChange={(next) => updateState({ contestants: next })}
                onAwardPoints={(id, delta) => awardNightPoints([id], delta, { force: true })}
                playSfx={handlePlaySfx}
                activeBuzzer={state.activeBuzzer}
                gameHistoryCount={(state.gameHistory || []).length}
                showNightLeaderboard={Boolean(state.showNightLeaderboard)}
                showTeamRoster={Boolean(state.showTeamRoster)}
                scoreDisplayMode={state.scoreDisplayMode || 'both'}
                hasActivePack={Boolean(state.activePack && !state.activePack.completed)}
                funOnly={Boolean(state.funOnly)}
                customTeams={state.customTeams || []}
                onSaveGameAndNext={handleSaveGameAndNext}
                onToggleNightLeaderboard={handleToggleNightLeaderboard}
                onToggleTeamRoster={handleToggleTeamRoster}
                onCycleScoreDisplayMode={handleCycleScoreDisplayMode}
                onResetCurrentGame={handleResetCurrentGame}
                onResetEntireNight={handleResetEntireNight}
              />

              {/* 3. Tabbed Studio Tools (Timer, Sound, Pack, Teams) */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-[#0B1026]/80 p-1">
                  {([
                    { id: 'timer', label: 'Timer' },
                    { id: 'sound', label: 'Sound' },
                    { id: 'pack', label: 'Pack' },
                    { id: 'teams', label: 'Teams' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSidebarTab(tab.id)}
                      className={`rounded-lg py-1.5 text-[11px] font-black transition ${
                        sidebarTab === tab.id
                          ? 'bg-[#F5C542] text-[#0B1026] shadow-sm'
                          : 'text-slate-400 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {sidebarTab === 'timer' && (
                  <StudioTimerControl
                    timer={state.timer}
                    onUpdateTimer={handleUpdateTimer}
                    playSfx={handlePlaySfx}
                  />
                )}

                {sidebarTab === 'sound' && (
                  <SoundboardPanel
                    onPlay={handlePlaySfx}
                    muted={state.soundMuted}
                    onToggleMute={() => updateState({ soundMuted: !state.soundMuted })}
                    selectedBuzzUrl={state.buzzInSoundUrl}
                    onSelectBuzzSound={(url) => updateState({ buzzInSoundUrl: url })}
                  />
                )}

                {sidebarTab === 'pack' && (
                  <MiniSessionControl
                    activePack={state.activePack ?? null}
                    onStartPack={handleStartPack}
                    onFinishGameInPack={handleSaveGameAndNext}
                    onEndPack={handleEndPack}
                    onLaunchGame={handleSwitchGame}
                  />
                )}

                {sidebarTab === 'teams' && (
                  <TeamBuilderPanel
                    contestants={state.contestants}
                    customTeams={state.customTeams || []}
                    showTeamRoster={Boolean(state.showTeamRoster)}
                    onChangeContestants={(next) => updateState({ contestants: next })}
                    onChangeCustomTeams={handleChangeCustomTeams}
                    onAwardTeamBonus={handleAwardTeamBonus}
                    onToggleTeamRoster={handleToggleTeamRoster}
                    onShowTeamsOnTV={() =>
                      updateState({
                        activeGame: 'scoreboard',
                        scoreboardTab: 'teams',
                        showNightLeaderboard: false,
                        showTeamRoster: false,
                      })
                    }
                  />
                )}
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* QR Code Modal */}
      <QRCodeModal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        roomCode={roomCode}
        showOnTV={state.showQR}
        onToggleShowOnTV={() => updateState({ showQR: !state.showQR })}
      />

      {/* Host Rules & How to Play Modal */}
      <RulesModal
        isOpen={rulesOpen}
        mode="host"
        activeGame={state.activeGame}
        selectedGameId={(state.gameData?.rulesGameId as GameId) || state.activeGame}
        onSelectGame={(nextId) => updateGameData({ rulesGameId: nextId })}
        showRulesOnTV={Boolean(state.showRules)}
        onToggleShowRulesOnTV={() => updateState({ showRules: !state.showRules })}
        onClose={() => {
          setRulesOpen(false);
          if (stateRef.current.showRules) {
            updateState({ showRules: false });
          }
        }}
      />

      {/* In Full TV Mirror View, show full-screen Night Leaderboard, Team Roster, TV Rules & Buzzer Alert overlays */}
      {state.mirrorMode && mirrorView === 'tv' && (
        <>
          <NightLeaderboardModal
            isOpen={Boolean(state.showNightLeaderboard)}
            contestants={state.contestants}
            gameHistory={state.gameHistory || []}
            activePack={state.activePack ?? null}
            completedPacks={state.completedPacks || []}
            customTeams={state.customTeams || []}
            activeTab={state.scoreboardTab || 'championship'}
            championshipSort={state.championshipSort || 'points'}
            onSelectTab={handleSelectScoreboardTab}
            onSelectSort={handleSelectChampionshipSort}
            onLaunchGame={handleSwitchGame}
            onClose={handleToggleNightLeaderboard}
          />
          <TeamRosterModal
            isOpen={Boolean(state.showTeamRoster)}
            contestants={state.contestants}
            customTeams={state.customTeams || []}
            activePack={state.activePack ?? null}
            onClose={handleToggleTeamRoster}
          />
          <RulesModal
            isOpen={Boolean(state.showRules)}
            mode="tv"
            activeGame={state.activeGame}
            selectedGameId={(state.gameData?.rulesGameId as GameId) || state.activeGame}
            onClose={() => updateState({ showRules: false })}
          />
          <BuzzerAlertModal
            activeBuzzer={state.activeBuzzer}
            buzzerQueue={state.buzzerQueue}
            contestants={state.contestants}
            showDismissButton={true}
            onDismiss={resetBuzzer}
          />
        </>
      )}
    </StudioLayout>
  );
};

export default HostPage;
