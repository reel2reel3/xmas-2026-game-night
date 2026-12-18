import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { FIVE_SECOND_PROMPTS } from '../data/partyExtras';
import {
  DEFAULT_FIVE_SECOND_DATA,
  type FiveSecondData,
  type GameViewProps,
} from './FiveSecondTV';

export const FiveSecondHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data: FiveSecondData = {
    ...DEFAULT_FIVE_SECOND_DATA,
    ...(state.gameData?.fiveSecond || {}),
  };

  const patchData = (patch: Partial<FiveSecondData>) => {
    updateGameData({
      fiveSecond: {
        ...data,
        ...patch,
      },
    });
  };

  const filteredPrompts = useMemo(() => {
    return FIVE_SECOND_PROMPTS.filter((p) => {
      const themeOk = data.themeFilter === 'all' || p.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || p.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredPrompts.findIndex((p) => p.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredPrompts, data.currentId]);

  const currentPrompt = filteredPrompts[currentIndex];

  useEffect(() => {
    if (
      filteredPrompts.length > 0 &&
      !filteredPrompts.some((p) => p.id === data.currentId)
    ) {
      patchData({
        currentId: filteredPrompts[0].id,
        timerEndAt: null,
        status: 'idle',
        showSamples: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredPrompts]);

  // Countdown tick SFX & buzzer at 0
  const [now, setNow] = useState(() => Date.now());
  const lastWholeSecRef = useRef<number | null>(null);
  const buzzedFiredRef = useRef(false);

  useEffect(() => {
    if (!data.timerEndAt || data.status !== 'running') {
      lastWholeSecRef.current = null;
      buzzedFiredRef.current = false;
      return;
    }

    setNow(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNow(t);
      const remainingMs = Math.max(0, data.timerEndAt! - t);
      const wholeSec = Math.ceil(remainingMs / 1000);

      if (wholeSec !== lastWholeSecRef.current) {
        lastWholeSecRef.current = wholeSec;
        if (wholeSec > 10) {
          playSfx('tick');
        } else if (wholeSec > 0) {
          playSfx('tick-fast');
        }
      }

      if (remainingMs === 0 && !buzzedFiredRef.current) {
        buzzedFiredRef.current = true;
        playSfx('buzzer');
        patchData({
          timerEndAt: null,
          status: 'buzzed',
        });
      }
    }, 60);

    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.timerEndAt, data.status, playSfx]);

  const secondsLeft = useMemo(() => {
    if (data.status === 'passed' || data.status === 'buzzed') return 0;
    if (data.timerEndAt) {
      return Math.max(0, (data.timerEndAt - now) / 1000);
    }
    return data.timerTotal;
  }, [data.status, data.timerEndAt, data.timerTotal, now]);

  const loadPrompt = (id: string) => {
    patchData({
      currentId: id,
      timerTotal: data.timerTotal || 5,
      timerEndAt: null,
      status: 'idle',
      showSamples: false,
    });
  };

  const handlePrev = () => {
    if (filteredPrompts.length === 0) return;
    loadPrompt(
      filteredPrompts[(currentIndex - 1 + filteredPrompts.length) % filteredPrompts.length].id
    );
  };

  const handleNext = () => {
    if (filteredPrompts.length === 0) return;
    loadPrompt(filteredPrompts[(currentIndex + 1) % filteredPrompts.length].id);
  };

  const handleRandom = () => {
    if (filteredPrompts.length <= 1) return;
    const others = filteredPrompts.filter((p) => p.id !== currentPrompt?.id);
    loadPrompt(others[Math.floor(Math.random() * others.length)].id);
  };

  const handleStartTimer = () => {
    const total = data.timerTotal || 5;
    lastWholeSecRef.current = total;
    buzzedFiredRef.current = false;
    playSfx(total > 10 ? 'tick' : 'tick-fast');
    patchData({
      timerTotal: total,
      timerEndAt: Date.now() + total * 1000,
      status: 'running',
    });
  };

  const handleResetTimer = () => {
    patchData({
      timerTotal: data.timerTotal || 5,
      timerEndAt: null,
      status: 'idle',
    });
  };

  const [customSeconds, setCustomSeconds] = useState<string>(() =>
    String(data.timerTotal || 5)
  );

  useEffect(() => {
    setCustomSeconds(String(data.timerTotal || 5));
  }, [data.timerTotal]);

  const handleSelectDuration = (seconds: number) => {
    const clamped = Math.max(1, Math.min(300, Math.round(seconds)));
    setCustomSeconds(String(clamped));
    patchData({
      timerTotal: clamped,
      timerEndAt: null,
      status: 'idle',
    });
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(customSeconds);
    if (!Number.isFinite(parsed) || parsed < 1) return;
    handleSelectDuration(parsed);
  };

  const handlePassed = () => {
    patchData({
      timerEndAt: null,
      status: 'passed',
    });
    playSfx('fanfare');
    triggerConfetti();
    if (state.activeBuzzer) {
      awardPoints(state.activeBuzzer.contestantId, 100);
    }
  };

  const handleBuzzedOut = () => {
    patchData({
      timerEndAt: null,
      status: 'buzzed',
    });
    playSfx('wrong');
  };

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Filters */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {(['all', 'christmas', 'general'] as ThemeFilter[]).map((t) => (
              <button
                key={t}
                onClick={() => patchData({ themeFilter: t })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  data.themeFilter === t
                    ? 'bg-[#C81D25] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {t === 'all' ? 'All Themes' : t === 'christmas' ? '🎄 Xmas' : '✨ General'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {(['all', 'easy', 'medium', 'hard'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => patchData({ difficultyFilter: d })}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold uppercase tracking-wider transition ${
                  data.difficultyFilter === d
                    ? 'bg-[#1B7A4E] text-white'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Prompt Navigator & Sample Reference */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <span>
              Prompt{' '}
              <span className="font-mono-score font-bold text-[#F5C542]">
                {filteredPrompts.length > 0 ? currentIndex + 1 : 0}
              </span>{' '}
              of{' '}
              <span className="font-mono-score font-bold text-white">
                {filteredPrompts.length}
              </span>
            </span>
            {currentPrompt && (
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs text-slate-200">
                {currentPrompt.category}
              </span>
            )}
            {data.status === 'idle' ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-bold text-[#FFE28A]">
                🔒 Hidden on TV until timer starts
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                📺 Live on TV
              </span>
            )}
            {state.mirrorMode && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/30 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                <EyeOff className="h-3 w-3" /> Mirror Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              onClick={handleRandom}
              className="flex items-center gap-1.5 rounded-xl border border-[#F5C542]/40 bg-[#F5C542]/15 px-3 py-2 text-sm font-semibold text-[#FFE28A] hover:bg-[#F5C542]/25"
            >
              <Shuffle className="h-4 w-4" /> Random
            </button>
            <button
              onClick={handleNext}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {currentPrompt ? (
          <div className="space-y-3">
            {state.mirrorMode && data.status === 'idle' ? (
              <div className="rounded-xl border border-amber-400/30 bg-[#070A1A]/75 p-4 text-center text-sm font-semibold text-slate-300">
                🔒 Question hidden in Mirror Mode until you click <span className="font-black text-[#FFE28A]">START {data.timerTotal}s TIMER</span>
              </div>
            ) : (
              <div className="rounded-xl border border-white/10 bg-[#070A1A]/75 p-4 text-xl font-bold text-white">
                {currentPrompt.prompt}!
              </div>
            )}

            {/* Sample Answers Reference */}
            {!state.mirrorMode || data.showSamples ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#F5C542]/25 bg-[#F5C542]/10 px-4 py-2.5 text-xs text-[#FFF4CC]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-[#F5C542]">Sample Answers:</span>
                  {currentPrompt.sampleAnswers.map((ans, idx) => (
                    <span
                      key={idx}
                      className="rounded-full bg-white/10 px-2.5 py-0.5 font-semibold text-white"
                    >
                      {ans}
                    </span>
                  ))}
                </div>
                <button
                  onClick={() => patchData({ showSamples: !data.showSamples })}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#FFE28A] hover:bg-white/20"
                >
                  {data.showSamples ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  {data.showSamples ? 'Hide on TV' : 'Show on TV'}
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-xs text-slate-400">
                <span>Sample answers hidden in Mirror Mode</span>
                <button
                  onClick={() => patchData({ showSamples: true })}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-[#FFE28A] hover:bg-white/20"
                >
                  <Eye className="h-3 w-3" /> Show Samples
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No prompts match the current filters.
          </div>
        )}
      </div>

      {/* Main Game Controls */}
      <div className="glass-panel flex flex-col gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#070A1A]/60 px-3.5 py-2">
          <span className="text-xs font-bold tracking-widest text-slate-300 uppercase">
            Clock Duration
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {([5, 10] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleSelectDuration(sec)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-black tracking-wider uppercase transition ${
                  data.timerTotal === sec
                    ? 'bg-[#F5C542] text-[#0B1026] shadow-[0_0_16px_rgba(245,197,66,0.4)]'
                    : 'bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
              >
                {sec}s
              </button>
            ))}
            <form onSubmit={handleCustomSubmit} className="flex items-center gap-1">
              <input
                type="number"
                min={1}
                max={300}
                value={customSeconds}
                onChange={(e) => setCustomSeconds(e.target.value)}
                aria-label="Custom timer seconds"
                placeholder="sec"
                className="font-mono-score w-16 rounded-lg border border-white/15 bg-[#0B1026] px-2 py-1 text-center text-xs font-bold text-white outline-none focus:border-[#F5C542]"
              />
              <button
                type="submit"
                className="rounded-lg border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-1.5 text-xs font-black text-[#FFE28A] transition hover:bg-[#F5C542]/25"
              >
                Set
              </button>
            </form>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={handleStartTimer}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-5 py-4 text-base font-black tracking-wide text-[#0B1026] shadow-[0_0_24px_rgba(245,197,66,0.35)] transition hover:brightness-110 active:scale-[0.99]"
          >
            <Play className="h-5 w-5" />
            {data.status === 'running'
              ? `RESTART ${data.timerTotal}s TIMER (${secondsLeft.toFixed(1)}s)`
              : `START ${data.timerTotal}s TIMER`}
          </button>

          <button
            onClick={handleResetTimer}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-4 text-sm font-bold text-slate-200 transition hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" /> Reset Clock ({data.timerTotal}.0s)
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button
            onClick={handlePassed}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#1B7A4E] px-5 py-4 text-base font-black tracking-wide text-white shadow-[0_0_24px_rgba(27,122,78,0.4)] transition hover:bg-[#25A168] active:scale-[0.99]"
          >
            <CheckCircle2 className="h-5 w-5 text-[#FFE28A]" />
            PASSED! (+100 &amp; Confetti)
          </button>

          <button
            onClick={handleBuzzedOut}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#C81D25] px-5 py-4 text-base font-black tracking-wide text-white shadow-[0_0_24px_rgba(200,29,37,0.4)] transition hover:bg-[#E62E38] active:scale-[0.99]"
          >
            <XCircle className="h-5 w-5" />
            BUZZED OUT!
          </button>
        </div>
      </div>

      {/* Quick +100 pt Contestant Awards */}
      <div className="glass-panel rounded-2xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <span className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
            <Trophy className="h-4 w-4" /> Award +100 pts to Contestant
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" /> Celebrates on TV
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {state.contestants.map((c) => (
            <button
              key={c.id}
              onClick={() => {
                awardPoints(c.id, 100);
                patchData({ timerEndAt: null, status: 'passed' });
                playSfx('fanfare');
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

export default FiveSecondHost;
