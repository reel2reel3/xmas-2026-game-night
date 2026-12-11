import React, { useEffect, useRef, useState } from 'react';
import { Crown, Flame, Bell } from 'lucide-react';
import { BuzzerEvent, Contestant } from '../types/game';

interface AnimatedScoreProps {
  value: number;
  className?: string;
}

const AnimatedScore: React.FC<AnimatedScoreProps> = ({ value, className = '' }) => {
  const [display, setDisplay] = useState<number>(value);
  const [flash, setFlash] = useState<'up' | 'down' | null>(null);
  const prevRef = useRef<number>(value);

  useEffect(() => {
    const startVal = prevRef.current;
    const endVal = value;
    if (startVal === endVal) return;

    setFlash(endVal > startVal ? 'up' : 'down');
    const duration = 420;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (endVal - startVal) * eased);
      setDisplay(current);

      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      } else {
        prevRef.current = endVal;
      }
    };

    rafId = window.requestAnimationFrame(step);
    const clearFlash = window.setTimeout(() => setFlash(null), 650);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(clearFlash);
      prevRef.current = endVal;
    };
  }, [value]);

  const flashClass =
    flash === 'up'
      ? 'scale-110 text-emerald-300'
      : flash === 'down'
      ? 'scale-95 text-rose-400'
      : '';

  return (
    <span className={`font-mono-score inline-block transition-transform duration-200 ${flashClass} ${className}`}>
      {display.toLocaleString()}
    </span>
  );
};

interface ScoreboardBarProps {
  contestants: Contestant[];
  activeBuzzer?: BuzzerEvent | null;
  compact?: boolean;
  sortByScore?: boolean;
  scoreDisplayMode?: 'both' | 'game' | 'pack' | 'night';
}

export const ScoreboardBar: React.FC<ScoreboardBarProps> = ({
  contestants,
  activeBuzzer = null,
  compact = false,
  sortByScore = false,
  scoreDisplayMode = 'both',
}) => {
  if (!contestants || contestants.length === 0) {
    return (
      <div className="glass-panel mx-auto w-full max-w-6xl rounded-2xl px-6 py-3 text-center text-sm text-slate-400">
        No teams yet — add contestants in the Host Console or scan the QR code to join!
      </div>
    );
  }

  const activeList = contestants.filter((c) => c.active !== false);
  const visibleContestants = activeList.length > 0 ? activeList : contestants;

  const getPrimaryScore = (c: Contestant) => {
    if (scoreDisplayMode === 'night') return c.nightTotal ?? 0;
    if (scoreDisplayMode === 'pack') return c.packScore ?? 0;
    return c.score;
  };

  const maxScore = Math.max(...visibleContestants.map(getPrimaryScore));
  const hasLeader = maxScore > 0;

  const list = sortByScore
    ? [...visibleContestants].sort((a, b) => getPrimaryScore(b) - getPrimaryScore(a))
    : visibleContestants;

  return (
    <div
      className={`glass-panel w-full rounded-2xl border border-[#F5C542]/25 ${
        compact ? 'px-3 py-1.5' : 'px-3 py-2 sm:px-5'
      }`}
    >
      <div className="flex flex-wrap items-stretch justify-center gap-2.5">
        {list.map((c) => {
          const primaryVal = getPrimaryScore(c);
          const isLeader = hasLeader && primaryVal === maxScore;
          const isBuzzed = activeBuzzer?.contestantId === c.id;
          const nightVal = c.nightTotal ?? 0;

          return (
            <div
              key={c.id}
              style={{
                borderColor: isBuzzed
                  ? c.color
                  : isLeader
                  ? 'rgba(245, 197, 66, 0.7)'
                  : 'rgba(255, 255, 255, 0.12)',
                boxShadow: isBuzzed
                  ? `0 0 24px ${c.color}80`
                  : isLeader
                  ? '0 0 20px rgba(245, 197, 66, 0.25)'
                  : undefined,
              }}
              className={`relative flex min-w-[155px] flex-1 items-center justify-between gap-2.5 rounded-xl border bg-[#0B1026]/80 transition-all duration-300 ${
                compact ? 'max-w-[235px] px-3 py-1.5' : 'max-w-[300px] px-3.5 py-2'
              } ${isBuzzed ? 'scale-[1.03]' : ''}`}
            >
              {/* Team Color Accent Strip */}
              <span
                aria-hidden="true"
                className="absolute inset-y-1.5 left-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: c.color }}
              />

              {/* Leader Crown Badge */}
              {isLeader && (
                <div
                  title="Current Leader"
                  className="absolute -top-2.5 left-4 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#F5C542] to-[#FFE28A] px-2 py-0.5 text-[10px] font-black tracking-wider text-[#0B1026] uppercase shadow-md"
                >
                  <Crown className="h-3 w-3" />
                  Leader
                </div>
              )}

              {/* Avatar + Name */}
              <div className="flex min-w-0 items-center gap-2 pl-2.5">
                <span
                  className={`flex shrink-0 items-center justify-center rounded-lg bg-white/5 ${
                    compact ? 'h-7 w-7 text-base' : 'h-9 w-9 text-xl'
                  }`}
                >
                  {c.avatar || '🎄'}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`truncate font-bold text-white ${
                        compact ? 'text-xs sm:text-sm' : 'text-sm sm:text-base'
                      }`}
                    >
                      {c.name}
                    </span>
                    {isBuzzed && (
                      <Bell className="h-3.5 w-3.5 shrink-0 animate-bounce text-[#F5C542]" />
                    )}
                  </div>
                  {c.streak >= 2 && (
                    <div className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-400">
                      <Flame className="h-3 w-3" />
                      {c.streak}x streak
                    </div>
                  )}
                </div>
              </div>

              {/* Live Score + Optional Night Total */}
              <div className="shrink-0 text-right leading-none">
                <AnimatedScore
                  value={primaryVal}
                  className={`font-black tracking-tight ${
                    isLeader ? 'text-[#F5C542]' : 'text-white'
                  } ${compact ? 'text-lg sm:text-xl' : 'text-2xl sm:text-[1.65rem]'}`}
                />
                {scoreDisplayMode === 'both' ? (
                  <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] font-bold text-amber-300/90">
                    <span>🏆</span>
                    <span className="font-mono-score">Night: {nightVal.toLocaleString()}</span>
                  </div>
                ) : (
                  <div className="mt-0.5 text-[9px] font-semibold tracking-widest text-slate-400 uppercase">
                    {scoreDisplayMode === 'night'
                      ? 'night pts'
                      : scoreDisplayMode === 'pack'
                      ? 'pack pts'
                      : 'game pts'}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ScoreboardBar;
