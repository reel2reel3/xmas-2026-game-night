import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dices,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { SCATTERGORIES_LISTS } from '../data/partyExtras';
import {
  DEFAULT_SCATTERGORIES_DATA,
  SCATTERGORIES_LETTERS,
  type GameViewProps,
  type ScattergoriesData,
} from './ScattergoriesTV';

export const ScattergoriesHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: ScattergoriesData = {
    ...DEFAULT_SCATTERGORIES_DATA,
    ...(state.gameData?.scattergories || {}),
  };

  const patchData = (patch: Partial<ScattergoriesData>) => {
    updateGameData({
      scattergories: {
        ...data,
        ...patch,
      },
    });
  };

  const currentList = useMemo(() => {
    return (
      SCATTERGORIES_LISTS.find((l) => l.id === data.listId) ?? SCATTERGORIES_LISTS[0]
    );
  }, [data.listId]);

  // Countdown tick & buzzer SFX
  const [now, setNow] = useState(() => Date.now());
  const lastTickSecRef = useRef<number | null>(null);
  const spinTimeoutsRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      spinTimeoutsRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (!data.timerEndAt) {
      lastTickSecRef.current = null;
      return;
    }
    setNow(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const left = Math.max(0, Math.ceil((data.timerEndAt! - t) / 1000));
      if (left !== lastTickSecRef.current) {
        lastTickSecRef.current = left;
        if (left > 10) {
          playSfx('tick');
        } else if (left > 0) {
          playSfx('tick-fast');
        } else if (left === 0) {
          playSfx('buzzer');
        }
      }
    }, 150);
    return () => window.clearInterval(id);
  }, [data.timerEndAt, playSfx]);

  const secondsLeft = useMemo(() => {
    if (data.timerEndAt) {
      return Math.max(0, Math.ceil((data.timerEndAt - now) / 1000));
    }
    if (data.timerPausedLeft !== null) {
      return Math.max(0, Math.ceil(data.timerPausedLeft));
    }
    return data.timerTotal;
  }, [data.timerEndAt, data.timerPausedLeft, data.timerTotal, now]);

  const handleSpinLetter = () => {
    if (data.spinning) return;

    spinTimeoutsRef.current.forEach((t) => window.clearTimeout(t));
    spinTimeoutsRef.current = [];

    const others = SCATTERGORIES_LETTERS.filter((l) => l !== data.letter);
    const chosen = others[Math.floor(Math.random() * others.length)] ?? 'S';
    const nextNonce = (data.spinNonce ?? 0) + 1;

    patchData({
      spinning: true,
      spinNonce: nextNonce,
    });

    // Play rhythmic wheel-tick SFX during spin
    const tickDelays = [0, 120, 250, 400, 580, 780];
    tickDelays.forEach((delay) => {
      const id = window.setTimeout(() => {
        playSfx('wheel-tick');
      }, delay);
      spinTimeoutsRef.current.push(id);
    });

    const settleId = window.setTimeout(() => {
      updateGameData({
        scattergories: {
          ...data,
          letter: chosen,
          spinning: false,
          spinNonce: nextNonce,
        },
      });
      playSfx('ding');
    }, 1050);
    spinTimeoutsRef.current.push(settleId);
  };

  const handleStartPauseTimer = () => {
    if (data.timerEndAt) {
      const left = Math.max(0, (data.timerEndAt - Date.now()) / 1000);
      patchData({ timerEndAt: null, timerPausedLeft: left });
    } else {
      const dur =
        data.timerPausedLeft !== null && data.timerPausedLeft > 0
          ? data.timerPausedLeft
          : 60;
      patchData({
        timerTotal: 60,
        timerEndAt: Date.now() + dur * 1000,
        timerPausedLeft: null,
      });
    }
  };

  const handleResetTimer = () => {
    patchData({
      timerTotal: 60,
      timerEndAt: null,
      timerPausedLeft: null,
    });
  };

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Letter Spinner & Timer Controls */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-br from-[#F5C542] to-[#D99B1E] font-display text-4xl font-black text-[#0B1026] shadow-[0_0_24px_rgba(245,197,66,0.4)]">
              {data.spinning ? '?' : data.letter}
            </div>
            <div>
              <div className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                Current Letter
              </div>
              <div className="text-lg font-extrabold text-white">
                {currentList?.title}
              </div>
            </div>
          </div>

          <button
            onClick={handleSpinLetter}
            disabled={data.spinning}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-4 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_25px_rgba(245,197,66,0.4)] transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            <Dices className="h-5 w-5" />
            {data.spinning ? 'SPINNING...' : 'SPIN RANDOM LETTER'}
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            onClick={handleStartPauseTimer}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-sm font-extrabold transition ${
              data.timerEndAt
                ? 'bg-amber-500 text-[#0B1026] hover:bg-amber-400'
                : 'bg-[#1B7A4E] text-white hover:bg-[#25A168]'
            }`}
          >
            {data.timerEndAt ? (
              <>
                <Pause className="h-4 w-4" /> Pause 60s Timer ({secondsLeft}s)
              </>
            ) : (
              <>
                <Play className="h-4 w-4" /> Start 60s Timer ({secondsLeft}s)
              </>
            )}
          </button>

          <button
            onClick={handleResetTimer}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-3.5 text-sm font-bold text-slate-200 transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" /> Reset 60s Timer
          </button>
        </div>
      </div>

      {/* 8 Themed List Selector */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
          <ListChecks className="h-4 w-4" /> Choose Category List (8 Themed Lists)
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {SCATTERGORIES_LISTS.map((list, idx) => {
            const isActive = list.id === data.listId;
            return (
              <button
                key={list.id}
                onClick={() => {
                  patchData({
                    listId: list.id,
                    timerEndAt: null,
                    timerPausedLeft: null,
                  });
                  playSfx('pop');
                }}
                className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
                  isActive
                    ? 'border-[#FFE28A] bg-[#F5C542]/20 text-white shadow-[0_0_20px_rgba(245,197,66,0.2)]'
                    : 'border-white/10 bg-[#070A1A]/70 text-slate-300 hover:border-white/25 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono-score text-xs font-black ${
                      isActive
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <div className="text-sm font-bold">{list.title}</div>
                    <div className="text-[11px] text-slate-400">
                      {list.theme === 'christmas' ? '🎄 Christmas' : '✨ General'} · 6 categories
                    </div>
                  </div>
                </div>
                {isActive && (
                  <span className="rounded-full bg-[#1B7A4E] px-2 py-0.5 text-[10px] font-black text-white uppercase">
                    Active
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quick +100 pt Contestant Awards */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            <Trophy className="h-4 w-4" /> Award +100 pts per Round Winner
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                awardPoints(c.id, 100);
                playSfx('ding');
                triggerConfetti();
              }}
              className="flex items-center justify-between rounded-xl border border-white/15 bg-[#070A1A]/75 px-3.5 py-3 text-left transition hover:border-[#F5C542]/60 hover:bg-[#1B7A4E]/30 active:scale-[0.98]"
            >
              <div className="flex items-center gap-2.5">
                <span className="text-2xl">{c.avatar}</span>
                <div>
                  <div className="text-sm font-bold text-white">{c.name}</div>
                  <div className="font-mono-score text-xs text-slate-400">
                    {c.score.toLocaleString()} pts
                  </div>
                </div>
              </div>
              <span className="rounded-lg bg-[#1B7A4E] px-2.5 py-1 text-xs font-black text-white">
                +100
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ScattergoriesHost;
