import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  Maximize2,
  Minimize2,
} from 'lucide-react';
import { StudioLayout } from '../components/StudioLayout';
import { ConfettiBurst } from '../components/ConfettiBurst';
import { ScoreboardBar } from '../components/ScoreboardBar';
import { BuzzerAlertModal } from '../components/BuzzerAlertModal';
import { normalizeRoomCode, useRoomSync } from '../lib/socket';
import { playSound, setSoundMuted, unlockAudio } from '../lib/soundEngine';
import { GameId, SoundEffect } from '../types/game';

import { FamilyFeudTV } from '../games/FamilyFeudTV';
import { JeopardyTV } from '../games/JeopardyTV';
import { WheelTV } from '../games/WheelTV';
import { WordPuzzleTV } from '../games/WordPuzzleTV';
import { MusicTriviaTV } from '../games/MusicTriviaTV';
import { PriceYearTV } from '../games/PriceYearTV';
import { QuickFireTV } from '../games/QuickFireTV';

const GAME_TITLES: Record<GameId, { title: string; subtitle: string }> = {
  lobby: { title: 'Holiday Showtime', subtitle: 'Christmas 2026 Studio Lobby' },
  'family-feud': { title: 'Family Feud', subtitle: 'Survey Says!' },
  jeopardy: { title: 'Jeopardy!', subtitle: 'Holiday & Classic Trivia Board' },
  wheel: { title: 'Wheel of Fortune', subtitle: 'Spin & Solve the Phrase' },
  'word-puzzle': { title: 'Word & Emoji Puzzles', subtitle: 'Unscramble & Decode' },
  'music-trivia': { title: 'Music Trivia', subtitle: 'Name That Tune & Finish the Lyric' },
  'price-year': { title: 'Price / Year', subtitle: 'Closest Guess Wins!' },
  'quick-fire': { title: 'Quick-Fire Showdown', subtitle: 'Rapid-Fire Trivia Blitz' },
};

const LOBBY_GAMES = [
  { id: 'family-feud', name: 'Family Feud', icon: MessageSquareText, color: 'text-amber-300' },
  { id: 'jeopardy', name: 'Jeopardy!', icon: Grid3X3, color: 'text-sky-300' },
  { id: 'wheel', name: 'Wheel of Fortune', icon: Disc3, color: 'text-emerald-300' },
  { id: 'word-puzzle', name: 'Word & Emoji', icon: Sparkles, color: 'text-purple-300' },
  { id: 'music-trivia', name: 'Music Trivia', icon: Music, color: 'text-rose-300' },
  { id: 'price-year', name: 'Price / Year', icon: DollarSign, color: 'text-amber-400' },
  { id: 'quick-fire', name: 'Quick-Fire', icon: Zap, color: 'text-yellow-300' },
];

export const TVPage: React.FC = () => {
  const { roomCode: rawParam } = useParams<{ roomCode?: string }>();
  const roomCode = normalizeRoomCode(rawParam || 'XMAS');

  const [confettiCount, setConfettiCount] = useState(0);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [stageScale, setStageScale] = useState(1);
  const [stageWidth, setStageWidth] = useState<number | null>(null);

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

  // Unlock browser AudioContext on first user interaction anywhere on TV page
  useEffect(() => {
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
      const nextContestants = stateRef.current.contestants.map((c) =>
        c.id === contestantId ? { ...c, score: c.score + delta } : c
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

    // Give inner a generous natural layout width up to 1360px (or availW on smaller viewports)
    const targetNaturalW = Math.min(1360, availW);
    setStageWidth((prev) => (prev !== targetNaturalW ? targetNaturalW : prev));

    // Read pre-transform natural dimensions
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

  // Re-measure whenever game, gameData, contestant count, or safe-area changes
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
      case 'family-feud':
        return <FamilyFeudTV {...gameProps} />;
      case 'jeopardy':
        return <JeopardyTV {...gameProps} />;
      case 'wheel':
        return <WheelTV {...gameProps} />;
      case 'word-puzzle':
        return <WordPuzzleTV {...gameProps} />;
      case 'music-trivia':
        return <MusicTriviaTV {...gameProps} />;
      case 'price-year':
        return <PriceYearTV {...gameProps} />;
      case 'quick-fire':
        return <QuickFireTV {...gameProps} />;
      case 'lobby':
      default:
        return (
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-center gap-5 py-2">
            {/* Hero Title */}
            <div className="text-center">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/10 px-4 py-1 text-xs font-black tracking-[0.26em] text-[#F5C542] uppercase">
                <Sparkles className="h-3.5 w-3.5" />
                Live Studio Broadcast • Christmas 2026
                <Sparkles className="h-3.5 w-3.5" />
              </div>
              <h1 className="font-display text-gold-gradient text-5xl font-black tracking-tight sm:text-6xl">
                Holiday Showtime
              </h1>
              <p className="mt-2 text-base text-slate-300 sm:text-lg">
                Grab a mug of cocoa, scan the QR code to join the buzzer, and get ready to play!
              </p>
            </div>

            {/* Center Lobby Grid: QR Card + Game Lineup */}
            <div className="grid w-full grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
              {/* Left: Scan to Join QR Card */}
              <div className="glass-panel gold-border-glow flex flex-col items-center justify-center rounded-3xl p-5 text-center lg:col-span-5">
                <div className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-black tracking-[0.2em] text-[#F5C542] uppercase">
                  <Smartphone className="h-4 w-4" />
                  Join Live Phone Buzzer
                </div>
                <div className="my-3 rounded-2xl border-4 border-[#F5C542] bg-white p-3 shadow-2xl">
                  <QRCodeSVG
                    value={buzzerUrl}
                    size={168}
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

              {/* Right: Tonight's 7-Game Lineup */}
              <div className="glass-panel flex flex-col justify-between rounded-3xl p-5 lg:col-span-7">
                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-black tracking-[0.2em] text-[#F5C542] uppercase">
                      <Trophy className="h-4 w-4" />
                      Tonight&apos;s Studio Lineup
                    </div>
                    <span className="rounded-full bg-white/5 px-3 py-1 text-xs font-semibold text-slate-300">
                      7 Game Shows Ready
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {LOBBY_GAMES.map((g) => {
                      const Icon = g.icon;
                      return (
                        <div
                          key={g.id}
                          className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-[#0B1026]/70 px-3 py-2.5"
                        >
                          <Icon className={`h-5 w-5 shrink-0 ${g.color}`} />
                          <span className="truncate text-sm font-bold text-white">
                            {g.name}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between rounded-2xl border border-emerald-400/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-200">
                  <div className="flex items-center gap-2 font-semibold">
                    <Tv className="h-4 w-4 text-emerald-400" />
                    <span>Waiting for Host to start the first game...</span>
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

      {/* Audio Unlock Subtle Banner */}
      {!audioUnlocked && !state.soundMuted && (
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            playSound('jingle');
            setAudioUnlocked(true);
          }}
          className="fixed left-1/2 top-2.5 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#F5C542]/60 bg-[#0B1026]/95 px-4 py-1.5 text-xs font-bold text-[#F5C542] shadow-xl backdrop-blur-md transition hover:scale-105 hover:bg-[#141C3A]"
        >
          <Volume2 className="h-3.5 w-3.5 animate-pulse" />
          Click anywhere to enable TV Studio Audio
        </button>
      )}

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

          {/* Right: Safe Area + Audio Status + Room Code + Connection */}
          <div className="flex items-center gap-2">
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
            {renderStage()}
          </div>
        </main>

        {/* Persistent Bottom Scoreboard Bar (always visible & pinned) */}
        <footer className="shrink-0 pt-2">
          <ScoreboardBar
            contestants={state.contestants}
            activeBuzzer={state.activeBuzzer}
          />
        </footer>
      </div>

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
