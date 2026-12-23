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
      className={`glass-panel w-full rounded-xl border border-[#F5C542]/20 ${
        compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-center gap-1.5">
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
                  ? '#F5C542'
                  : isLeader
                  ? 'rgba(245, 197, 66, 0.65)'
                  : 'rgba(255, 255, 255, 0.1)',
                boxShadow: isBuzzed
                  ? '0 0 14px rgba(245, 197, 66, 0.45)'
                  : undefined,
              }}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border bg-[#0B1026]/80 px-2.5 py-1 transition-all duration-200 ${
                isBuzzed ? 'scale-[1.04]' : ''
              }`}
            >
              {isLeader && (
                <Crown className="h-3 w-3 shrink-0 text-[#F5C542]" />
              )}
              <span className="max-w-[110px] truncate text-xs font-bold text-white">
                {c.name}
              </span>
              {isBuzzed && (
                <Bell className="h-3 w-3 shrink-0 animate-bounce text-[#F5C542]" />
              )}
              {c.streak >= 2 && (
                <Flame className="h-3 w-3 shrink-0 text-amber-400" />
              )}
              <AnimatedScore
                value={primaryVal}
                className={`text-sm font-black tracking-tight ${
                  isLeader ? 'text-[#F5C542]' : 'text-white'
                }`}
              />
              {scoreDisplayMode === 'both' && (
                <span className="font-mono-score text-[10px] font-bold text-amber-300/75">
                  ({nightVal.toLocaleString()})
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ScoreboardBar;
