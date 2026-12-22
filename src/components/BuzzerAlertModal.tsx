import React, { useEffect, useState } from 'react';
import { Bell, RotateCcw, Sparkles } from 'lucide-react';
import { BuzzerEvent, Contestant } from '../types/game';

interface BuzzerAlertModalProps {
  activeBuzzer: BuzzerEvent | null;
  buzzerQueue?: BuzzerEvent[];
  contestants?: Contestant[];
  onDismiss?: () => void;
  showDismissButton?: boolean;
  autoHideMs?: number;
}

export const BuzzerAlertModal: React.FC<BuzzerAlertModalProps> = ({
  activeBuzzer,
  buzzerQueue = [],
  onDismiss,
  showDismissButton = false,
  autoHideMs = 3000,
}) => {
  const [visible, setVisible] = useState(false);
  const buzzerKey = activeBuzzer
    ? `${activeBuzzer.contestantId}-${activeBuzzer.timestamp}`
    : null;

  useEffect(() => {
    if (!buzzerKey) {
      setVisible(false);
      return;
    }
    setVisible(true);
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, autoHideMs);
    return () => window.clearTimeout(timer);
  }, [buzzerKey, autoHideMs]);

  if (!activeBuzzer || !visible) return null;

  const accentColor = '#F5C542';
  const runnerUps = buzzerQueue.filter((b) => b.contestantId !== activeBuzzer.contestantId);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-label={`${activeBuzzer.contestantName} buzzed in`}
      onClick={() => setVisible(false)}
      className="fixed inset-0 z-50 flex cursor-pointer items-center justify-center bg-[#070A1A]/80 p-6 backdrop-blur-md"
    >
      {/* Team Color Radial Spotlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${accentColor} 0%, transparent 62%)`,
        }}
      />

      <div
        className="animate-strike-pop relative w-full max-w-3xl overflow-hidden rounded-3xl border-2 bg-[#0B1026]/95 p-8 text-center shadow-2xl sm:p-12"
        style={{
          borderColor: accentColor,
          boxShadow: `0 0 80px ${accentColor}75, inset 0 1px 0 rgba(255,255,255,0.2)`,
        }}
      >
        {/* Top Glowing Banner Bar */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-2"
          style={{ backgroundColor: accentColor }}
        />

        {/* Pulsing Bell Medallion */}
        <div className="mb-6 flex justify-center">
          <div
            className="animate-buzzer-pulse relative flex h-24 w-24 items-center justify-center rounded-full border-4 shadow-2xl sm:h-28 sm:w-28"
            style={{
              borderColor: accentColor,
              backgroundColor: `${accentColor}26`,
            }}
          >
            <Bell className="h-12 w-12 animate-bounce text-[#F5C542]" />
          </div>
        </div>

        {/* Eyebrow */}
        <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/40 bg-[#F5C542]/15 px-4 py-1 text-xs font-black tracking-[0.25em] text-[#F5C542] uppercase">
          <Sparkles className="h-3.5 w-3.5" />
          Live Phone Buzzer
          <Sparkles className="h-3.5 w-3.5" />
        </div>

        {/* Giant Contestant Name */}
        <h2
          className="font-display mt-2 text-5xl font-black tracking-tight uppercase sm:text-7xl"
          style={{
            color: '#FFFFFF',
            textShadow: `0 0 36px ${accentColor}`,
          }}
        >
          🔔 {activeBuzzer.contestantName}
        </h2>
        <p
          className="mt-2 text-2xl font-black tracking-[0.22em] uppercase sm:text-3xl"
          style={{ color: accentColor }}
        >
          BUZZED IN!
        </p>

        {/* Runner-up Queue */}
        {runnerUps.length > 0 && (
          <div className="mt-8 border-t border-white/10 pt-5">
            <p className="mb-3 text-xs font-bold tracking-[0.2em] text-slate-400 uppercase">
              Next in Queue
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {runnerUps.slice(0, 4).map((entry, idx) => {
                const deltaMs = Math.max(0, entry.timestamp - activeBuzzer.timestamp);
                const deltaSec = (deltaMs / 1000).toFixed(2);
                return (
                  <div
                    key={`${entry.contestantId}-${idx}`}
                    className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-sm font-semibold text-slate-200"
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: entry.color }}
                    />
                    <span className="text-xs font-bold text-slate-400">#{idx + 2}</span>
                    <span>{entry.contestantName}</span>
                    <span className="font-mono-score text-xs text-slate-400">+{deltaSec}s</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Optional Dismiss / Reset Button */}
        {showDismissButton && onDismiss && (
          <div className="mt-8 flex justify-center">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-6 py-3 text-sm font-black tracking-wider text-[#0B1026] uppercase shadow-lg transition hover:brightness-110 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              Reset Buzzer
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BuzzerAlertModal;
