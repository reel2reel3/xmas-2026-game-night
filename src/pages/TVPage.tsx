import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  Radio,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Smartphone,
  Trophy,
  Tv,
  Music,
  Zap,
  Disc3,
  Grid3X3,
  MessageSquareText,
  DollarSign,
  Maximize,
  Maximize2,
  Minimize,
  Minimize2,
  Image,
  Smile,
  Timer,
  Theater,
  Quote,
  ListChecks,
  Scale,
  Baby,
} from 'lucide-react';
import { StudioLayout } from '../components/StudioLayout';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { ScoreboardBar } from '../components/ScoreboardBar';
import { BuzzerAlertModal } from '../components/BuzzerAlertModal';
import { NightLeaderboardModal } from '../components/NightLeaderboardModal';
import { FullScoreboardView } from '../components/FullScoreboardView';
import { TeamRosterModal } from '../components/TeamRosterModal';
import { RulesModal } from '../components/RulesModal';
import { isUniversalMatchGame } from '../components/UniversalMatchHostBar';
import { UniversalMatchTVStrip } from '../components/UniversalMatchTVStrip';
import { GetReadyCurtain } from '../components/GetReadyCurtain';
import { WinnerTrophyOverlay } from '../components/WinnerTrophyOverlay';
import { QUICK_RULES } from '../components/SetupRulesButton';
import { normalizeRoomCode, useRoomSync } from '../lib/socket';
import { useFullscreen } from '../lib/useFullscreen';
import { playSound, setActiveBuzzInSound, setSoundMuted, unlockAudio } from '../lib/soundEngine';
import { GameId, SoundEffect } from '../types/game';

import { FamilyFeudTV } from '../games/FamilyFeudTV';
import { JeopardyTV } from '../games/JeopardyTV';
import { WheelTV } from '../games/WheelTV';
import { MysterySceneTV } from '../games/MysterySceneTV';
import { WordPuzzleTV } from '../games/WordPuzzleTV';
import { EmojiRebusTV } from '../games/EmojiRebusTV';
import { MusicTriviaTV } from '../games/MusicTriviaTV';
import { PriceYearTV } from '../games/PriceYearTV';
import { QuickFireTV } from '../games/QuickFireTV';
import { FiveSecondTV } from '../games/FiveSecondTV';
import { CharadesTV } from '../games/CharadesTV';
import { WhoSaidItTV } from '../games/WhoSaidItTV';
import { ScattergoriesTV } from '../games/ScattergoriesTV';
import { TwoTruthsTV } from '../games/TwoTruthsTV';
import { KidsCornerTV } from '../games/KidsCornerTV';

const GAME_TITLES: Record<GameId, { title: string; subtitle: string }> = {
  lobby: { title: 'Holiday Showtime', subtitle: 'Christmas 2026 Studio Lobby' },
  scoreboard: { title: 'Full Scoreboard', subtitle: 'Christmas Eve Championship Standings' },
  'family-feud': { title: 'Family Feud', subtitle: 'Survey Says!' },
  jeopardy: { title: 'Jeopardy!', subtitle: 'Holiday & Classic Trivia Board' },
  wheel: { title: 'Wheel of Fortune', subtitle: 'Spin & Solve the Phrase' },
  'mystery-scene': { title: 'Hidden Scene', subtitle: 'Reveal Tiles & Guess the Picture' },
  'word-scramble': { title: 'Word Scramble', subtitle: 'Unscramble Before Time Runs Out' },
  'emoji-rebus': { title: 'Emoji Rebus', subtitle: 'Decode the Festive Emoji Clue' },
  'music-trivia': { title: 'Music Trivia', subtitle: 'Name That Tune & Finish the Lyric' },
  'price-year': { title: 'Price / Year', subtitle: 'Closest Guess Wins!' },
  'quick-fire': { title: 'Quick-Fire Showdown', subtitle: 'Rapid-Fire Trivia Blitz' },
  'five-second': { title: '5-Second Rule', subtitle: 'Name 3 Things in 5 Seconds!' },
  charades: { title: 'Charades', subtitle: 'Act It Out!' },
  'who-said-it': { title: 'Who Said It?', subtitle: 'Iconic Movie & Song Quotes' },
  scattergories: { title: 'Scattergories', subtitle: 'Fast Categories Challenge' },
  'two-truths': { title: 'Two Truths & a Lie', subtitle: 'Spot the Holiday Fake!' },
  'kids-corner': { title: 'Kids Corner', subtitle: 'Little Elves (2) • Junior (6) • Teen (13)' },
};

const LOBBY_SHOWCASE = [
  { id: 'mystery-scene', name: 'Hidden Scene', icon: Image, color: 'text-amber-300' },
  { id: 'family-feud', name: 'Family Feud', icon: MessageSquareText, color: 'text-amber-300' },
  { id: 'jeopardy', name: 'Jeopardy!', icon: Grid3X3, color: 'text-sky-300' },
  { id: 'wheel', name: 'Wheel of Fortune', icon: Disc3, color: 'text-emerald-300' },
  { id: 'word-scramble', name: 'Word Scramble', icon: Sparkles, color: 'text-purple-300' },
  { id: 'emoji-rebus', name: 'Emoji Rebus', icon: Smile, color: 'text-pink-300' },
  { id: 'music-trivia', name: 'Music Trivia', icon: Music, color: 'text-rose-300' },
  { id: 'price-year', name: 'Price / Year', icon: DollarSign, color: 'text-amber-400' },
  { id: 'quick-fire', name: 'Quick-Fire', icon: Zap, color: 'text-yellow-300' },
  { id: 'five-second', name: '5-Second Rule', icon: Timer, color: 'text-red-300' },
  { id: 'charades', name: 'Charades', icon: Theater, color: 'text-indigo-300' },
  { id: 'who-said-it', name: 'Who Said It?', icon: Quote, color: 'text-cyan-300' },
  { id: 'scattergories', name: 'Scattergories', icon: ListChecks, color: 'text-teal-300' },
  { id: 'two-truths', name: 'Two Truths & Lie', icon: Scale, color: 'text-orange-300' },
  { id: 'kids-corner', name: 'Kids Corner', icon: Baby, color: 'text-lime-300' },
];

export const TVPage: React.FC = () => {
  const { roomCode: rawParam } = useParams<{ roomCode?: string }>();
  const roomCode = normalizeRoomCode(rawParam || 'XMAS');

  const [confettiCount, setConfettiCount] = useState(0);
  const [, setAudioUnlocked] = useState(true);
  const [stageScale, setStageScale] = useState(1);
  const [stageWidth, setStageWidth] = useState<number | null>(null);
  const { isFullscreen, isSupported: fullscreenSupported, toggleFullscreen } = useFullscreen();

  const stageOuterRef = useRef<HTMLElement | null>(null);
  const stageInnerRef = useRef<HTMLDivElement | null>(null);
  const mutedRef = useRef(false);

  const handleIncomingSfx = useCallback((sfx: SoundEffect) => {
    if (!mutedRef.current) {
      playSound(sfx);
    }
  }, []);

  const handleIncomingConfetti = useCallback(() => {
    setConfettiCount((c) => c + 1);
  }, []);

  const {
    state,
    connected,
    updateState,
    playSfx,
    triggerConfetti,
  } = useRoomSync(roomCode, 'tv', {
    onSfx: handleIncomingSfx,
    onConfetti: handleIncomingConfetti,
  });

  const stateRef = useRef(state);
  stateRef.current = state;

  const tvSafeArea = Boolean(state.gameData?.tvSafeArea);

  useEffect(() => {
    mutedRef.current = state.soundMuted;
    setSoundMuted(state.soundMuted);
  }, [state.soundMuted]);

  useEffect(() => {
    if (state.buzzInSoundUrl) {
      setActiveBuzzInSound(state.buzzInSoundUrl);
    }
  }, [state.buzzInSoundUrl]);

  // Attempt to start TV audio automatically on load; silently resume on first interaction if browser suspends it
  useEffect(() => {
    unlockAudio();
    const handleUnlock = () => {
      unlockAudio();
      setAudioUnlocked(true);
    };
    window.addEventListener('pointerdown', handleUnlock, { once: true });
    window.addEventListener('keydown', handleUnlock, { once: true });
    return () => {
      window.removeEventListener('pointerdown', handleUnlock);
      window.removeEventListener('keydown', handleUnlock);
    };
  }, []);

  const updateGameData = useCallback(
    (patch: Record<string, any>) => {
      const nextGameData = { ...(stateRef.current.gameData || {}), ...patch };
      updateState({ gameData: nextGameData });
    },
    [updateState]
  );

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

  const toggleSafeArea = useCallback(() => {
    updateGameData({ tvSafeArea: !stateRef.current.gameData?.tvSafeArea });
  }, [updateGameData]);

  // Auto-fit stage scaler: guarantees 100% visibility with zero vertical/horizontal clipping
  const measureStage = useCallback(() => {
    const outer = stageOuterRef.current;
    const inner = stageInnerRef.current;
    if (!outer || !inner) return;

    const availW = outer.clientWidth;
    const availH = outer.clientHeight;
    if (availW <= 0 || availH <= 0) return;

    const targetNaturalW = Math.min(1360, availW);
    setStageWidth((prev) => (prev !== targetNaturalW ? targetNaturalW : prev));

    const contentW = Math.max(inner.offsetWidth, inner.scrollWidth);
    const contentH = Math.max(inner.offsetHeight, inner.scrollHeight);
    if (contentW <= 0 || contentH <= 0) return;

    const rawScale = Math.min(1, availW / contentW, availH / contentH);
    const safeScale =
      rawScale < 0.999 ? Math.max(0.25, Math.min(1, rawScale * 0.992)) : 1;

    setStageScale((prev) => (Math.abs(prev - safeScale) > 0.004 ? safeScale : prev));
  }, []);

  useLayoutEffect(() => {
    const outer = stageOuterRef.current;
    const inner = stageInnerRef.current;
    if (!outer || !inner) return;

    measureStage();
    const rafId = window.requestAnimationFrame(measureStage);

    const ro = new ResizeObserver(() => {
      window.requestAnimationFrame(measureStage);
    });
    ro.observe(outer);
    ro.observe(inner);

    const handleResize = () => window.requestAnimationFrame(measureStage);
    window.addEventListener('resize', handleResize);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener('resize', handleResize);
    };
  }, [measureStage]);

  useEffect(() => {
    const raf1 = window.requestAnimationFrame(measureStage);
    const timer = window.setTimeout(measureStage, 120);
    return () => {
      window.cancelAnimationFrame(raf1);
      window.clearTimeout(timer);
    };
  }, [state.activeGame, state.gameData, state.contestants.length, tvSafeArea, measureStage]);

  const buzzerUrl = useMemo(() => {
    if (typeof window === 'undefined') return `/buzzer/${roomCode}`;
    return `${window.location.origin}/buzzer/${roomCode}`;
  }, [roomCode]);

  const gameProps = {
    state,
    updateState,
    updateGameData,
    playSfx,
    triggerConfetti,
    awardPoints,
  };

  const activeMeta = GAME_TITLES[state.activeGame] || GAME_TITLES.lobby;
  const combinedConfetti = confettiCount + (state.confettiTrigger || 0);

  const renderStage = () => {
    switch (state.activeGame) {
      case 'scoreboard':
        return (
          <FullScoreboardView
            contestants={state.contestants}
            gameHistory={state.gameHistory || []}
            activePack={state.activePack ?? null}
            completedPacks={state.completedPacks || []}
            customTeams={state.customTeams || []}
            activeTab={state.scoreboardTab || 'championship'}
            championshipSort={state.championshipSort || 'points'}
          />
        );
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
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-center gap-4 py-1">
            {/* Hero Title */}
            <div className="text-center">
              <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/10 px-4 py-1 text-xs font-black tracking-[0.24em] text-[#F5C542] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Live Studio Broadcast • Christmas 2026
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <h1 className="font-display text-gold-gradient text-4xl font-black tracking-tight sm:text-6xl">
                Holiday Showtime
              </h1>
              <p className="mt-1.5 text-sm text-slate-300 sm:text-base">
                15 Festive Game Shows — including Hidden Scene Reveal &amp; Kids Corner for all ages!
              </p>
            </div>

            {/* Center Lobby Grid: QR Card + 15-Game Lineup */}
            <div className="grid w-full grid-cols-1 items-stretch gap-4 lg:grid-cols-12">
              {/* Left: Scan to Join QR Card */}
              <div className="glass-panel gold-border-glow flex flex-col items-center justify-center rounded-3xl p-4 text-center lg:col-span-4">
                <div className="mb-1 inline-flex items-center gap-1.5 text-xs font-black tracking-[0.2em] text-[#F5C542] uppercase">
                  <Smartphone className="h-4 w-4" />
                  Join Live Phone Buzzer
                </div>
                <div className="my-2.5 rounded-2xl border-4 border-[#F5C542] bg-white p-2.5 shadow-2xl">
                  <QRCodeSVG
                    value={buzzerUrl}
                    size={156}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#0B1026"
                  />
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-300">
                  <span>Room Code:</span>
                  <span className="font-mono-score rounded-lg bg-[#F5C542]/15 px-3 py-0.5 text-lg font-black tracking-[0.2em] text-[#F5C542]">
                    {roomCode}
                  </span>
                </div>
              </div>

              {/* Right: Tonight's 15-Game Lineup */}
              <div className="glass-panel flex flex-col justify-between rounded-3xl p-4 lg:col-span-8">
                <div>
                  <div className="mb-2.5 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-black tracking-[0.2em] text-[#F5C542] uppercase">
                      <Trophy className="h-4 w-4" />
                      Tonight&apos;s Studio Lineup
                    </div>
                    <span className="rounded-full bg-[#F5C542]/15 px-3 py-0.5 text-xs font-bold text-[#F5C542]">
                      15 Games Ready
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {LOBBY_SHOWCASE.map((g) => {
                      const Icon = g.icon;
                      return (
                        <div
                          key={g.id}
                          className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#0B1026]/70 px-2.5 py-2"
                        >
                          <Icon className={`h-4 w-4 shrink-0 ${g.color}`} />
                          <span className="truncate text-xs font-bold text-white">
                            {g.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2 text-xs text-emerald-200 sm:text-sm">
                  <div className="flex items-center gap-2 font-semibold">
                    <Tv className="h-4 w-4 text-emerald-400" />
                    <span>Waiting for Host to launch the first game...</span>
                  </div>
                  <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-400" />
                </div>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <StudioLayout
      snowEnabled={state.snowEnabled}
      className="!min-h-0 h-dvh max-h-dvh w-screen overflow-hidden"
    >
      <ConfettiBurst trigger={combinedConfetti} />

      {/* Viewport-Locked Broadcast Frame (optional 4% HDMI overscan Safe Area padding) */}
      <div
        className={`mx-auto flex h-dvh max-h-dvh w-full max-w-[1680px] flex-col overflow-hidden transition-all duration-300 ${
          tvSafeArea ? 'px-[4vw] py-[3.5vh]' : 'px-3 py-2 sm:px-5 sm:py-2.5'
        }`}
      >
        {/* Top Broadcast Header (compact & pinned) */}
        <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 pb-1.5">
          {/* Left: Studio Brand + Current Game */}
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5 rounded-full border border-[#C81D25]/50 bg-[#C81D25]/20 px-2.5 py-0.5 text-[11px] font-black tracking-widest text-rose-300 uppercase">
              <Radio className="h-3 w-3 animate-pulse text-rose-400" />
              ON AIR
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-gold-gradient text-lg font-black sm:text-2xl">
                {activeMeta.title}
              </span>
              <span className="hidden text-xs font-medium text-slate-400 md:inline">
                {activeMeta.subtitle}
              </span>
            </div>
          </div>

          {/* Center/Right: Universal Studio Answer Timer Pill (when visible) */}
          {state.timer?.visible && (() => {
            const total = state.timer.totalSeconds || 1;
            const sec = Math.max(0, state.timer.secondsLeft);
            const isExpired = Boolean(state.timer.expired) && sec === 0;
            const isUrgent = !isExpired && sec <= 3 && state.timer.running;
            const isWarning = !isExpired && sec <= 5 && sec > 3 && state.timer.running;
            const radius = 11;
            const circumference = 2 * Math.PI * radius;
            const progress = Math.max(0, Math.min(1, sec / total));
            const dashOffset = circumference * (1 - progress);
            const mins = Math.floor(sec / 60);
            const rem = sec % 60;
            const label = mins > 0 ? `${mins}:${String(rem).padStart(2, '0')}` : `${sec}s`;

            return (
              <div
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 shadow-lg transition-colors ${
                  isExpired
                    ? 'animate-pulse border-rose-400 bg-[#C81D25] text-white shadow-rose-500/40'
                    : isUrgent
                    ? 'animate-pulse border-rose-500 bg-rose-600/30 text-rose-200 shadow-rose-500/30'
                    : isWarning
                    ? 'border-amber-400/80 bg-amber-500/20 text-amber-200'
                    : 'border-[#F5C542]/50 bg-[#141C3A]/90 text-[#F5C542]'
                }`}
              >
                {isExpired ? (
                  <span className="font-mono-score text-xs font-black tracking-wider uppercase sm:text-sm">
                    ⏰ TIME&apos;S UP!
                  </span>
                ) : (
                  <>
                    <svg className="h-6 w-6 -rotate-90" viewBox="0 0 28 28">
                      <circle
                        cx="14"
                        cy="14"
                        r={radius}
                        fill="none"
                        stroke="rgba(255,255,255,0.16)"
                        strokeWidth="3"
                      />
                      <circle
                        cx="14"
                        cy="14"
                        r={radius}
                        fill="none"
                        stroke={isUrgent ? '#FB7185' : isWarning ? '#FBBF24' : '#F5C542'}
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        className="transition-all duration-300"
                      />
                    </svg>
                    <span className="font-mono-score text-base font-black tracking-tight sm:text-lg">
                      {label}
                    </span>
                  </>
                )}
              </div>
            );
          })()}

          {/* Right: Fullscreen + Safe Area + Audio Status + Room Code + Connection */}
          <div className="flex items-center gap-2">
            {fullscreenSupported && (
              <button
                type="button"
                onClick={toggleFullscreen}
                title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Enter fullscreen (F11)'}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                  isFullscreen
                    ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-300'
                    : 'border-white/10 bg-[#141C3A]/70 text-slate-300 hover:border-[#F5C542]/40 hover:text-[#F5C542]'
                }`}
              >
                {isFullscreen ? (
                  <Minimize className="h-3 w-3" />
                ) : (
                  <Maximize className="h-3 w-3" />
                )}
                <span className="hidden sm:inline">
                  {isFullscreen ? 'Exit Full' : 'Fullscreen'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleSafeArea}
              title="Toggle 4% TV overscan safe-area margin"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                tvSafeArea
                  ? 'border-[#F5C542]/60 bg-[#F5C542]/20 text-[#F5C542]'
                  : 'border-white/10 bg-[#141C3A]/70 text-slate-400 hover:border-white/25 hover:text-slate-200'
              }`}
            >
              {tvSafeArea ? (
                <Minimize2 className="h-3 w-3" />
              ) : (
                <Maximize2 className="h-3 w-3" />
              )}
              <span className="hidden sm:inline">Safe Area</span>
            </button>

            {state.funOnly && (
              <div className="inline-flex items-center gap-1 rounded-full border border-amber-300/60 bg-gradient-to-r from-emerald-500/25 to-amber-500/25 px-3 py-1 text-[11px] font-black tracking-wider text-amber-200 uppercase shadow-md">
                <span>🎉</span>
                <span>FUN ONLY</span>
              </div>
            )}

            {state.soundMuted && (
              <div className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-bold text-rose-300">
                <VolumeX className="h-3 w-3" />
                Muted
              </div>
            )}

            <div className="flex items-center gap-2 rounded-full border border-[#F5C542]/30 bg-[#141C3A]/85 px-3 py-1">
              <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
                Room
              </span>
              <span className="font-mono-score text-xs font-black tracking-[0.2em] text-[#F5C542] sm:text-sm">
                {roomCode}
              </span>
              {connected ? (
                <Wifi className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 text-amber-400" />
              )}
            </div>
          </div>
        </header>

        {/* Subtle Floating QR Corner Card when state.showQR is ON (and not in lobby) */}
        {state.showQR && state.activeGame !== 'lobby' && (
          <div className="glass-panel gold-border-glow fixed right-5 top-14 z-30 flex flex-col items-center rounded-2xl p-2 text-center shadow-2xl">
            <div className="rounded-xl bg-white p-1.5">
              <QRCodeSVG
                value={buzzerUrl}
                size={88}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#0B1026"
              />
            </div>
            <span className="mt-1 text-[10px] font-black tracking-widest text-[#F5C542] uppercase">
              Buzz In • {roomCode}
            </span>
          </div>
        )}

        {/* Middle Auto-Fit Game Stage: guaranteed to fit 100% inside available height & width */}
        <main
          ref={stageOuterRef}
          className="relative flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden"
        >
          <div
            ref={stageInnerRef}
            style={{
              width: stageWidth ? `${stageWidth}px` : '100%',
              transform: stageScale < 1 ? `scale(${stageScale})` : undefined,
              transformOrigin: 'center center',
            }}
            className="absolute max-w-[1360px] transition-transform duration-150 ease-out will-change-transform"
          >
            {state.gameData?.showQuickRulesFullScreenOnTV &&
              QUICK_RULES[state.activeGame] &&
              typeof document !== 'undefined' &&
              createPortal(
                <div className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-[#070B1E] via-[#141C3A] to-[#0B1026] p-8 text-center text-white md:p-14">
                  <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(245,197,66,0.2),transparent_60%)]" />
                  <div className="relative z-10 flex max-w-5xl flex-col items-center gap-6">
                    <span className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/60 bg-[#F5C542]/20 px-5 py-1.5 text-sm font-black tracking-[0.22em] text-[#FFE28A] uppercase">
                      📺 Quick Rules
                    </span>
                    <h2 className="font-display text-gold-gradient text-4xl font-black tracking-tight sm:text-6xl">
                      {activeMeta.title}
                    </h2>
                    <div className="rounded-3xl border-2 border-[#F5C542]/60 bg-[#070A1A]/85 px-8 py-8 shadow-[0_0_50px_rgba(245,197,66,0.25)]">
                      <p className="text-2xl leading-relaxed font-bold text-white sm:text-3xl md:text-4xl">
                        {QUICK_RULES[state.activeGame]}
                      </p>
                    </div>
                  </div>
                </div>,
                document.body
              )}

            {state.gameData?.showQuickRulesOnTV !== false && QUICK_RULES[state.activeGame] && (
              <div className="mx-auto mb-3 max-w-4xl rounded-2xl border-2 border-[#F5C542]/70 bg-[#0B1026]/95 px-5 py-3 text-center shadow-[0_0_30px_rgba(245,197,66,0.25)]">
                <span className="mr-2 text-xs font-black tracking-widest text-[#F5C542] uppercase">
                  Quick Rules:
                </span>
                <span className="text-sm font-bold text-white sm:text-base">
                  {QUICK_RULES[state.activeGame]}
                </span>
              </div>
            )}

            {state.gameData?.showTeamOptionRulesOnTV &&
              typeof document !== 'undefined' &&
              (() => {
                const TEAM_TURN_DATA_KEY: Record<string, string> = {
                  'five-second': 'fiveSecond',
                  charades: 'charades',
                  'who-said-it': 'whoSaidIt',
                  'price-year': 'priceYear',
                  'quick-fire': 'quickFire',
                  'two-truths': 'twoTruths',
                };
                const dataKey = TEAM_TURN_DATA_KEY[state.activeGame];
                const hasTeamToggles = Boolean(dataKey);
                const isCharades = state.activeGame === 'charades';
                const gData = dataKey
                  ? (state.gameData?.[dataKey] as Record<string, any> | undefined) || {}
                  : {};
                const matchData =
                  state.gameData?.universalMatch?.[state.activeGame] || {};
                const team1Name = matchData.team1Name || 'Team One';
                const team2Name = matchData.team2Name || 'Team Two';
                const alternateOn = Boolean(gData.teamTurnMode);
                const rotateOn = hasTeamToggles ? gData.rotateTeamPlayers !== false : false;
                const isRegularHeadToHead = !alternateOn && !rotateOn;

                return createPortal(
                  <div className="fixed inset-0 z-50 flex h-dvh w-screen flex-col items-center justify-between overflow-hidden bg-gradient-to-br from-[#070B1E] via-[#141C3A] to-[#0B1026] p-6 text-white md:p-10">
                    <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(245,197,66,0.18),transparent_60%)]" />

                    {/* Top Header */}
                    <div className="relative z-10 flex w-full max-w-6xl flex-col items-center text-center">
                      <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/60 bg-[#F5C542]/20 px-4 py-1 text-xs font-black tracking-[0.22em] text-[#FFE28A] uppercase">
                        📺 {activeMeta.title} · Team Mode Rules
                      </span>
                      <h2 className="font-display text-3xl font-black text-white sm:text-5xl">
                        How Teams Work This Round
                      </h2>
                      <p className="mt-2 text-sm font-semibold text-slate-300 sm:text-base">
                        <span className="font-black text-rose-300">{team1Name}</span> vs.{' '}
                        <span className="font-black text-emerald-300">{team2Name}</span> — all points roll up to your team&apos;s total!
                      </p>
                    </div>

                    {/* Team Option Cards */}
                    <div
                      className={`relative z-10 my-6 grid w-full max-w-6xl flex-1 grid-cols-1 items-stretch gap-5 ${
                        hasTeamToggles ? 'md:grid-cols-3' : 'max-w-3xl md:grid-cols-1'
                      }`}
                    >
                      {/* 1. Regular Team Rules */}
                      <div
                        className={`flex flex-col justify-between rounded-3xl border-2 p-6 transition ${
                          isRegularHeadToHead
                            ? 'border-[#F5C542] bg-[#F5C542]/15 shadow-[0_0_32px_rgba(245,197,66,0.28)]'
                            : 'border-white/15 bg-[#070A1A]/75'
                        }`}
                      >
                        <div>
                          <div className="mb-3 flex items-center justify-between gap-2">
                            <span className="rounded-xl bg-white/10 px-3 py-1 text-xs font-black tracking-wider text-[#FFE28A] uppercase">
                              {hasTeamToggles ? 'Option 1' : 'Regular Team Mode'}
                            </span>
                            {isRegularHeadToHead && (
                              <span className="rounded-full bg-[#F5C542] px-3 py-0.5 text-xs font-black text-[#0B1026] uppercase">
                                Active
                              </span>
                            )}
                          </div>
                          <h3 className="text-2xl font-black text-white">
                            Regular Team Mode
                          </h3>
                          <p className="mt-3 text-base leading-relaxed font-medium text-slate-200">
                            {hasTeamToggles
                              ? 'Both teams play the same prompt at the same time, and everyone on both teams answers from their phones. Every point earned adds to your team total!'
                              : 'Both teams compete head-to-head on the same round! Every point scored by any teammate adds to your team total, and the winning team earns the Night Points.'}
                          </p>
                        </div>
                        <div className="mt-4 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2 text-xs font-bold text-slate-300">
                          {hasTeamToggles
                            ? 'Active when both toggles are OFF'
                            : 'Currently Active — Head-to-Head Team Scoring'}
                        </div>
                      </div>

                      {hasTeamToggles && (
                        <>
                          {/* 2. Alternate Team Turns */}
                          <div
                            className={`flex flex-col justify-between rounded-3xl border-2 p-6 transition ${
                              alternateOn
                                ? 'border-[#F5C542] bg-[#F5C542]/15 shadow-[0_0_32px_rgba(245,197,66,0.28)]'
                                : 'border-white/15 bg-[#070A1A]/75'
                            }`}
                          >
                            <div>
                              <div className="mb-3 flex items-center justify-between gap-2">
                                <span className="rounded-xl bg-[#F5C542]/20 px-3 py-1 text-xs font-black tracking-wider text-[#FFE28A] uppercase">
                                  Option 2
                                </span>
                                <span
                                  className={`rounded-full px-3 py-0.5 text-xs font-black uppercase ${
                                    alternateOn
                                      ? 'bg-[#F5C542] text-[#0B1026]'
                                      : 'bg-white/10 text-slate-400'
                                  }`}
                                >
                                  {alternateOn ? 'ON' : 'OFF'}
                                </span>
                              </div>
                              <h3 className="text-2xl font-black text-[#FFE28A]">
                                Alternate Team Turns
                              </h3>
                              <p className="mt-3 text-base leading-relaxed font-medium text-slate-200">
                                {isCharades
                                  ? 'Teams take turns on separate charades: Team 1 gets a charade, then Team 2 gets a different charade, and so on.'
                                  : 'Teams take turns on separate prompts: Team 1 gets a question/prompt, then Team 2 gets a different one, and so on.'}
                              </p>
                            </div>
                            <div className="mt-4 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2 text-xs font-bold text-slate-300">
                              {alternateOn
                                ? 'Currently ON — each team gets their own prompt'
                                : 'Currently OFF — both teams play the same prompt'}
                            </div>
                          </div>

                          {/* 3. Rotate One Player / Actor Per Team */}
                          <div
                            className={`flex flex-col justify-between rounded-3xl border-2 p-6 transition ${
                              rotateOn
                                ? 'border-emerald-400 bg-emerald-500/15 shadow-[0_0_32px_rgba(16,185,129,0.28)]'
                                : 'border-white/15 bg-[#070A1A]/75'
                            }`}
                          >
                            <div>
                              <div className="mb-3 flex items-center justify-between gap-2">
                                <span className="rounded-xl bg-emerald-500/20 px-3 py-1 text-xs font-black tracking-wider text-emerald-200 uppercase">
                                  Option 3
                                </span>
                                <span
                                  className={`rounded-full px-3 py-0.5 text-xs font-black uppercase ${
                                    rotateOn
                                      ? 'bg-emerald-500 text-[#0B1026]'
                                      : 'bg-white/10 text-slate-400'
                                  }`}
                                >
                                  {rotateOn ? 'ON' : 'OFF'}
                                </span>
                              </div>
                              <h3 className="text-2xl font-black text-emerald-200">
                                {isCharades
                                  ? 'Rotate One Actor Per Team'
                                  : 'Rotate One Player Per Team'}
                              </h3>
                              <p className="mt-3 text-base leading-relaxed font-medium text-slate-200">
                                {isCharades
                                  ? 'One player per team is chosen as the Actor (they see the secret prompt on their phone) while their teammates guess.'
                                  : 'Instead of the whole team answering, only one player per team is up each round—rotating through teammates automatically.'}
                              </p>
                            </div>
                            <div className="mt-4 rounded-xl border border-white/10 bg-black/25 px-3.5 py-2 text-xs font-bold text-slate-300">
                              {rotateOn
                                ? 'Currently ON — 1 player per team rotates each round'
                                : 'Currently OFF — everyone on the team plays'}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="relative z-10 text-center text-sm font-bold text-slate-400">
                      Host: click <span className="text-[#FFE28A]">Start Match</span> when everyone is ready!
                    </div>
                  </div>,
                  document.body
                );
              })()}

            {state.activeGame !== 'lobby' &&
            state.activeGame !== 'scoreboard' &&
            state.gameData?.gameStarted !== true ? (
              <GetReadyCurtain title={activeMeta.title} subtitle={activeMeta.subtitle} />
            ) : (
              <>
                {isUniversalMatchGame(state.activeGame) && (
                  <UniversalMatchTVStrip state={state} />
                )}
                {renderStage()}
              </>
            )}
          </div>
        </main>

        {/* Optional Compact Bottom Scoreboard Bar */}
        {state.showScoreboard && (
          <footer className="shrink-0 pt-1.5">
            <ScoreboardBar
              contestants={state.contestants}
              activeBuzzer={state.activeBuzzer}
              scoreDisplayMode={state.scoreDisplayMode || 'both'}
            />
          </footer>
        )}
      </div>

      {/* Universal Winner Trophy Graphic Overlay */}
      <WinnerTrophyOverlay state={state} />

      {/* Full-Screen Christmas Eve Grand Night Leaderboard */}
      <NightLeaderboardModal
        isOpen={Boolean(state.showNightLeaderboard)}
        contestants={state.contestants}
        gameHistory={state.gameHistory || []}
        activePack={state.activePack ?? null}
        completedPacks={state.completedPacks || []}
        customTeams={state.customTeams || []}
        activeTab={state.scoreboardTab || 'championship'}
        championshipSort={state.championshipSort || 'points'}
      />

      {/* Full-Screen Tonight's Teams, Couples & Active Roster */}
      <TeamRosterModal
        isOpen={Boolean(state.showTeamRoster)}
        contestants={state.contestants}
        customTeams={state.customTeams || []}
        activePack={state.activePack ?? null}
      />

      {/* Full-Screen How to Play / Rules Overlay */}
      <RulesModal
        isOpen={Boolean(state.showRules)}
        mode="tv"
        activeGame={state.activeGame}
        selectedGameId={(state.gameData?.rulesGameId as GameId) || state.activeGame}
        onClose={() => updateState({ showRules: false })}
      />

      {/* Full-Screen Live Phone Buzzer Alert */}
      <BuzzerAlertModal
        activeBuzzer={state.activeBuzzer}
        buzzerQueue={state.buzzerQueue}
        contestants={state.contestants}
      />
    </StudioLayout>
  );
};

export default TVPage;
