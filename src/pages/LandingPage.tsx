import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Tv,
  Sliders,
  MonitorPlay,
  Smartphone,
  Sparkles,
  RefreshCw,
  ArrowRight,
  Music,
  Trophy,
  Zap,
} from 'lucide-react';
import { StudioLayout } from '../components/StudioLayout';
import { generateRoomCode } from '../types/game';
import { normalizeRoomCode } from '../lib/socket';
import { playSound, unlockAudio } from '../lib/soundEngine';

const ROOM_STORAGE_KEY = 'xmas-2026-last-room';

function getInitialRoomCode(): string {
  try {
    const saved = sessionStorage.getItem(ROOM_STORAGE_KEY);
    if (saved && saved.length >= 3) return normalizeRoomCode(saved);
  } catch {
    // ignore storage errors
  }
  const fresh = generateRoomCode();
  try {
    sessionStorage.setItem(ROOM_STORAGE_KEY, fresh);
  } catch {
    // ignore
  }
  return fresh;
}

export const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const [roomCode, setRoomCode] = useState<string>(getInitialRoomCode);
  const [buzzerRoomInput, setBuzzerRoomInput] = useState<string>(roomCode);

  const handleRoomChange = (value: string) => {
    const cleaned = value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
    setRoomCode(cleaned);
    if (cleaned) {
      setBuzzerRoomInput(cleaned);
      try {
        sessionStorage.setItem(ROOM_STORAGE_KEY, cleaned);
      } catch {
        // ignore
      }
    }
  };

  const handleRegenerate = () => {
    const fresh = generateRoomCode();
    setRoomCode(fresh);
    setBuzzerRoomInput(fresh);
    try {
      sessionStorage.setItem(ROOM_STORAGE_KEY, fresh);
    } catch {
      // ignore
    }
  };

  const activeCode = normalizeRoomCode(roomCode);

  const launchRoute = (path: string, newTab = false) => {
    unlockAudio();
    playSound('jingle');
    if (newTab) {
      window.open(path, '_blank', 'noopener,noreferrer');
    } else {
      navigate(path);
    }
  };

  const handleBuzzerJoin = (e: React.FormEvent) => {
    e.preventDefault();
    const target = normalizeRoomCode(buzzerRoomInput || activeCode);
    unlockAudio();
    navigate(`/buzzer/${target}`);
  };

  return (
    <StudioLayout snowEnabled={true}>
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between px-4 py-8 sm:px-6 lg:px-8">
        {/* Top Studio Badge */}
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 rounded-full border border-[#F5C542]/30 bg-[#141C3A]/80 px-4 py-1.5 text-xs font-semibold tracking-widest text-[#F5C542] uppercase">
            <Sparkles className="h-3.5 w-3.5" />
            Live Studio Broadcast • Christmas 2026
          </div>

          {/* Room Code Pill */}
          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#141C3A]/80 px-3 py-1.5">
            <span className="text-xs font-medium tracking-wider text-slate-400 uppercase">
              Studio Room
            </span>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => handleRoomChange(e.target.value)}
              aria-label="Studio Room Code"
              maxLength={8}
              className="font-mono-score w-20 bg-transparent text-center text-sm font-extrabold tracking-[0.2em] text-[#F5C542] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleRegenerate}
              title="Generate new room code"
              className="rounded-full p-1 text-slate-400 transition hover:bg-white/10 hover:text-[#F5C542]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </header>

        {/* Hero Section */}
        <main className="my-8 flex flex-col items-center text-center">
          <p className="mb-3 text-sm font-semibold tracking-[0.28em] text-[#F5C542]/90 uppercase">
            ★ Cozy-Glam Family Game Show Night ★
          </p>
          <h1 className="font-display text-gold-gradient text-5xl font-black tracking-tight sm:text-6xl lg:text-7xl">
            Holiday Showtime
          </h1>
          <p className="mt-4 max-w-2xl text-base text-slate-300 sm:text-lg">
            Turn your living room TV into a prime-time game show studio. Run Family Feud,
            Jeopardy!, Wheel of Fortune, Name That Tune &amp; more from your laptop while
            guests buzz in live from their phones.
          </p>

          {/* Primary Launch Cards */}
          <div className="mt-10 grid w-full grid-cols-1 gap-5 md:grid-cols-3">
            {/* 1. Host Console */}
            <button
              type="button"
              onClick={() => launchRoute(`/host/${activeCode}`)}
              className="glass-panel gold-border-glow group flex flex-col justify-between rounded-2xl p-6 text-left transition duration-300 hover:-translate-y-1 hover:border-[#F5C542]/80"
            >
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-lg shadow-[#F5C542]/25">
                  <Sliders className="h-6 w-6" />
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Open Host Console
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Your private laptop command deck. See answers, control the board, play
                  sound effects, and award points.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between text-sm font-bold text-[#F5C542]">
                <span>Laptop / Host View</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* 2. TV Broadcast Screen */}
            <button
              type="button"
              onClick={() => launchRoute(`/tv/${activeCode}`)}
              className="glass-panel group flex flex-col justify-between rounded-2xl p-6 text-left transition duration-300 hover:-translate-y-1 hover:border-[#1B7A4E]/80"
            >
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#25A168] to-[#1B7A4E] text-white shadow-lg shadow-[#1B7A4E]/30">
                  <Tv className="h-6 w-6" />
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Launch TV Broadcast
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Clean, zero-spoiler big-screen display for your living room TV or
                  projector with full studio audio &amp; confetti.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between text-sm font-bold text-emerald-400">
                <span>Big Screen / Living Room</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>

            {/* 3. Single-Screen Mirror Mode */}
            <button
              type="button"
              onClick={() => launchRoute(`/host/${activeCode}?mirror=1`)}
              className="glass-panel group flex flex-col justify-between rounded-2xl p-6 text-left transition duration-300 hover:-translate-y-1 hover:border-[#C81D25]/80"
            >
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-[#E62E38] to-[#C81D25] text-white shadow-lg shadow-[#C81D25]/30">
                  <MonitorPlay className="h-6 w-6" />
                </div>
                <h2 className="font-display text-2xl font-bold text-white">
                  Single-Screen Mirror
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Screen-mirroring one laptop directly to the TV? Play in spoiler-safe
                  single-screen mode with quick reveal controls.
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between text-sm font-bold text-rose-400">
                <span>One-Device Mode</span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </div>
            </button>
          </div>

          {/* Phone Buzzer Join Strip */}
          <form
            onSubmit={handleBuzzerJoin}
            className="glass-card mt-8 flex w-full max-w-2xl flex-col items-center justify-between gap-4 rounded-2xl p-5 sm:flex-row"
          >
            <div className="flex items-center gap-3 text-left">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F5C542]/15 text-[#F5C542]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Joining as a Guest?</h3>
                <p className="text-xs text-slate-400">
                  Enter the 4-letter Room Code shown on the TV to turn your phone into a live
                  buzzer.
                </p>
              </div>
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <input
                type="text"
                value={buzzerRoomInput}
                onChange={(e) =>
                  setBuzzerRoomInput(
                    e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
                  )
                }
                placeholder="CODE"
                className="font-mono-score w-full rounded-xl border border-white/15 bg-[#0B1026]/80 px-4 py-2.5 text-center text-base font-extrabold tracking-[0.2em] text-[#F5C542] placeholder:text-slate-600 focus:border-[#F5C542] focus:outline-none sm:w-32"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-gradient-to-r from-[#C81D25] to-[#E62E38] px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-[#C81D25]/30 transition hover:brightness-110 active:scale-95"
              >
                Join Buzzer
                <Zap className="h-4 w-4" />
              </button>
            </div>
          </form>
        </main>

        {/* Bottom Feature Highlights */}
        <footer className="mt-6 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 text-xs text-slate-400 sm:grid-cols-3">
          <div className="flex items-center justify-center gap-2 sm:justify-start">
            <Trophy className="h-4 w-4 text-[#F5C542]" />
            <span>7 Classic Game Shows + Live Leaderboard</span>
          </div>
          <div className="flex items-center justify-center gap-2">
            <Music className="h-4 w-4 text-emerald-400" />
            <span>Built-In Web Audio SFX &amp; Playable Melodies</span>
          </div>
          <div className="flex items-center justify-center gap-2 sm:justify-end">
            <Smartphone className="h-4 w-4 text-rose-400" />
            <span>Zero-Install QR Phone Buzzers</span>
          </div>
        </footer>
      </div>
    </StudioLayout>
  );
};

export default LandingPage;
