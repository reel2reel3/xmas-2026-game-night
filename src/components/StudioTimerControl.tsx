import React, { useState } from 'react';
import { Eye, EyeOff, Pause, Play, Plus, RotateCcw, Timer } from 'lucide-react';
import { SoundEffect, TimerState } from '../types/game';
import { unlockAudio } from '../lib/soundEngine';

const PRESET_SECONDS = [5, 10, 15, 30, 45, 60] as const;

interface StudioTimerControlProps {
  timer: TimerState;
  onUpdateTimer: (next: TimerState) => void;
  playSfx: (sfx: SoundEffect) => void;
}

export const StudioTimerControl: React.FC<StudioTimerControlProps> = ({
  timer,
  onUpdateTimer,
  playSfx,
}) => {
  const [customSec, setCustomSec] = useState<string>('');
  const isVisible = Boolean(timer.visible);
  const isExpired = Boolean(timer.expired) && timer.secondsLeft === 0;
  const total = timer.totalSeconds || 0;
  const pct = total > 0 ? Math.max(0, Math.min(100, (timer.secondsLeft / total) * 100)) : 0;

  const startPreset = (seconds: number) => {
    unlockAudio();
    onUpdateTimer({
      running: true,
      secondsLeft: seconds,
      totalSeconds: seconds,
      visible: true,
      expired: false,
    });
    playSfx('pop');
  };

  const startCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customSec);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    const clamped = Math.max(1, Math.min(600, Math.round(parsed)));
    startPreset(clamped);
    setCustomSec('');
  };

  const toggleRun = () => {
    unlockAudio();
    if (timer.running) {
      onUpdateTimer({ ...timer, running: false });
      return;
    }
    const base = timer.totalSeconds > 0 ? timer.totalSeconds : 15;
    const nextLeft = timer.secondsLeft > 0 ? timer.secondsLeft : base;
    onUpdateTimer({
      running: true,
      secondsLeft: nextLeft,
      totalSeconds: Math.max(base, nextLeft),
      visible: true,
      expired: false,
    });
  };

  const addTenSeconds = () => {
    const nextLeft = timer.secondsLeft + 10;
    const nextTotal = Math.max(timer.totalSeconds + 10, nextLeft);
    onUpdateTimer({
      ...timer,
      secondsLeft: nextLeft,
      totalSeconds: nextTotal,
      visible: true,
      expired: false,
    });
  };

  const resetTimer = () => {
    const base = timer.totalSeconds > 0 ? timer.totalSeconds : 15;
    onUpdateTimer({
      running: false,
      secondsLeft: base,
      totalSeconds: base,
      visible: true,
      expired: false,
    });
  };

  const toggleVisibility = () => {
    if (isVisible) {
      onUpdateTimer({
        ...timer,
        running: false,
        visible: false,
        expired: false,
      });
    } else {
      const base = timer.totalSeconds > 0 ? timer.totalSeconds : 15;
      onUpdateTimer({
        ...timer,
        secondsLeft: timer.secondsLeft > 0 ? timer.secondsLeft : base,
        totalSeconds: base,
        visible: true,
        expired: false,
      });
    }
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m}:${String(s).padStart(2, '0')}` : `${s}s`;
  };

  return (
    <section
      className={`glass-card rounded-2xl p-4 transition ${
        isExpired
          ? 'border-2 border-rose-500 shadow-lg shadow-rose-500/25'
          : timer.running && timer.secondsLeft <= 5
          ? 'border border-amber-400/70'
          : ''
      }`}
    >
      {/* Header */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Timer className="h-4 w-4 text-[#F5C542]" />
          <h3 className="text-xs font-black tracking-[0.18em] text-slate-200 uppercase">
            Answer Timer
          </h3>
        </div>
        <button
          type="button"
          onClick={toggleVisibility}
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
            isVisible
              ? 'bg-[#F5C542]/20 text-[#F5C542] hover:bg-[#F5C542]/30'
              : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
          }`}
        >
          {isVisible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          {isVisible ? 'On TV' : 'Hidden'}
        </button>
      </div>

      {/* Live Readout + Progress Bar */}
      <div className="mb-2.5 rounded-xl border border-white/10 bg-[#0B1026]/85 px-3 py-2">
        <div className="flex items-center justify-between">
          <span
            className={`font-mono-score text-2xl font-black tracking-tight ${
              isExpired
                ? 'animate-pulse text-rose-400'
                : timer.secondsLeft <= 3 && timer.running
                ? 'text-rose-400'
                : timer.secondsLeft <= 5 && timer.running
                ? 'text-amber-300'
                : 'text-white'
            }`}
          >
            {isExpired ? "TIME'S UP!" : formatTime(timer.secondsLeft)}
          </span>
          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            {timer.running ? 'Running' : isExpired ? 'Expired' : isVisible ? 'Paused' : 'Standby'}
          </span>
        </div>
        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-500 ${
              isExpired || (timer.running && timer.secondsLeft <= 3)
                ? 'bg-rose-500'
                : timer.running && timer.secondsLeft <= 5
                ? 'bg-amber-400'
                : 'bg-[#F5C542]'
            }`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>

      {/* 1-Click Presets (Set & Start Immediately) */}
      <div className="mb-2.5 grid grid-cols-6 gap-1">
        {PRESET_SECONDS.map((sec) => (
          <button
            key={sec}
            type="button"
            onClick={() => startPreset(sec)}
            className={`font-mono-score rounded-lg border py-1.5 text-[11px] font-black transition active:scale-95 ${
              timer.running && timer.totalSeconds === sec
                ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#F5C542]'
                : 'border-white/10 bg-[#0B1026]/80 text-slate-200 hover:border-[#F5C542]/60 hover:text-[#F5C542]'
            }`}
          >
            {sec}s
          </button>
        ))}
      </div>

      {/* Custom Duration Input */}
      <form onSubmit={startCustom} className="mb-2.5 flex items-center gap-1.5">
        <input
          type="number"
          min={1}
          max={600}
          value={customSec}
          onChange={(e) => setCustomSec(e.target.value)}
          aria-label="Custom answer timer seconds"
          placeholder="Custom sec (e.g. 20)"
          className="font-mono-score min-w-0 flex-1 rounded-lg border border-white/10 bg-[#0B1026]/85 px-2.5 py-1.5 text-xs font-bold text-white placeholder:font-sans placeholder:font-medium placeholder:text-slate-500 outline-none focus:border-[#F5C542]"
        />
        <button
          type="submit"
          className="shrink-0 rounded-lg border border-[#F5C542]/45 bg-[#F5C542]/15 px-3 py-1.5 text-[11px] font-black text-[#FFE28A] transition hover:bg-[#F5C542]/25 active:scale-95"
        >
          Go
        </button>
      </form>

      {/* Action Controls */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={toggleRun}
          className={`inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-black transition active:scale-95 ${
            timer.running
              ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30'
              : 'bg-emerald-600 text-white hover:brightness-110'
          }`}
        >
          {timer.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          {timer.running ? 'Pause' : 'Start'}
        </button>

        <button
          type="button"
          onClick={addTenSeconds}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-bold text-slate-200 transition hover:bg-white/10 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          10s
        </button>

        <button
          type="button"
          onClick={resetTimer}
          className="inline-flex items-center justify-center gap-1 rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-xs font-bold text-slate-300 transition hover:bg-white/10 hover:text-white active:scale-95"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>
    </section>
  );
};

export default StudioTimerControl;
