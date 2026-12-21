import React, { useState } from 'react';
import { CheckCircle2, Layers, Play, Plus, Sparkles, Trophy, X } from 'lucide-react';
import { GameId, MiniSessionPack } from '../types/game';

interface MiniSessionControlProps {
  activePack: MiniSessionPack | null;
  onStartPack: (
    name: string,
    targetGames: number,
    playlist: GameId[],
    nightPointsWorth: number
  ) => void;
  onFinishGameInPack: () => void;
  onEndPack: () => void;
  onLaunchGame: (gameId: GameId) => void;
}

const PLAYLIST_GAMES: { id: GameId; label: string }[] = [
  { id: 'mystery-scene', label: 'Hidden Scene' },
  { id: 'family-feud', label: 'Family Feud' },
  { id: 'jeopardy', label: 'Jeopardy!' },
  { id: 'wheel', label: 'Wheel' },
  { id: 'word-scramble', label: 'Word Scramble' },
  { id: 'emoji-rebus', label: 'Emoji Rebus' },
  { id: 'music-trivia', label: 'Music Trivia' },
  { id: 'price-year', label: 'Price / Year' },
  { id: 'quick-fire', label: 'Quick-Fire' },
  { id: 'five-second', label: '5-Sec Rule' },
  { id: 'charades', label: 'Charades' },
  { id: 'who-said-it', label: 'Who Said It?' },
  { id: 'scattergories', label: 'Scattergories' },
  { id: 'two-truths', label: 'Two Truths' },
  { id: 'kids-corner', label: 'Kids Corner' },
];

export const MiniSessionControl: React.FC<MiniSessionControlProps> = ({
  activePack,
  onStartPack,
  onFinishGameInPack,
  onEndPack,
  onLaunchGame,
}) => {
  const [builderOpen, setBuilderOpen] = useState(false);
  const [packSize, setPackSize] = useState<number>(2);
  const [nightPointsWorth, setNightPointsWorth] = useState<number>(1);
  const [packName, setPackName] = useState('Christmas Eve 2-Pack');
  const [playlist, setPlaylist] = useState<GameId[]>([]);

  const handleSelectSize = (size: number, suggestedPts?: number) => {
    const safeSize = Math.max(1, Math.floor(size) || 1);
    setPackSize(safeSize);
    if (suggestedPts !== undefined) {
      setNightPointsWorth(suggestedPts);
    }
    setPackName(`Christmas Eve ${safeSize}-Pack`);
    if (playlist.length > safeSize) {
      setPlaylist((prev) => prev.slice(0, safeSize));
    }
  };

  const togglePlaylistGame = (id: GameId) => {
    setPlaylist((prev) => {
      if (prev.includes(id)) return prev.filter((g) => g !== id);
      if (packSize > 0 && prev.length >= packSize) return prev;
      return [...prev, id];
    });
  };

  const handleStart = () => {
    const safeSize = Math.max(1, Math.floor(packSize) || 1);
    const safePts = Math.max(0, Math.floor(nightPointsWorth) || 0);
    const cleanName = packName.trim() || `${safeSize}-Game Pack`;
    onStartPack(cleanName, safeSize, playlist, safePts);
    setBuilderOpen(false);
    if (playlist.length > 0) {
      onLaunchGame(playlist[0]);
    }
  };

  const nextQueuedGame =
    activePack && !activePack.completed ? activePack.playlist[activePack.gamesCompleted] : undefined;

  return (
    <section className="glass-card rounded-2xl p-4">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-emerald-400" />
          <h3 className="text-xs font-black tracking-[0.18em] text-slate-200 uppercase">
            Mini-Session Pack
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setBuilderOpen((o) => !o)}
          className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/40 bg-emerald-500/15 px-2 py-1 text-[10px] font-black text-emerald-300 transition hover:bg-emerald-500/25"
        >
          {builderOpen ? <X className="h-3 w-3" /> : <Plus className="h-3 w-3" />}
          {builderOpen ? 'Close' : 'New Pack'}
        </button>
      </div>

      {/* Active Pack Banner */}
      {activePack && !builderOpen && (
        <div className="space-y-2 rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="truncate text-xs font-black text-white">{activePack.name}</div>
              <div className="text-[10px] font-bold text-[#F5C542]">
                Worth +{activePack.nightPointsWorth ?? 1} Night{' '}
                {(activePack.nightPointsWorth ?? 1) === 1 ? 'Pt' : 'Pts'}
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-emerald-500/25 px-2 py-0.5 text-[10px] font-black text-emerald-200">
              {activePack.completed
                ? 'COMPLETE 🏆'
                : activePack.targetGames > 0
                ? `Game ${Math.min(activePack.gamesCompleted + 1, activePack.targetGames)}/${activePack.targetGames}`
                : `${activePack.gamesCompleted} Done`}
            </span>
          </div>

          {/* Progress Dots */}
          {activePack.targetGames > 0 && (
            <div className="flex items-center gap-1.5">
              {Array.from({ length: activePack.targetGames }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-2 flex-1 rounded-full transition ${
                    idx < activePack.gamesCompleted
                      ? 'bg-emerald-400'
                      : idx === activePack.gamesCompleted && !activePack.completed
                      ? 'bg-[#F5C542]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          )}

          {nextQueuedGame && (
            <button
              type="button"
              onClick={() => onLaunchGame(nextQueuedGame)}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#F5C542]/40 bg-[#F5C542]/15 px-2.5 py-1.5 text-[11px] font-black text-[#F5C542] transition hover:bg-[#F5C542]/25"
            >
              <Play className="h-3 w-3" />
              Launch Queued: {PLAYLIST_GAMES.find((g) => g.id === nextQueuedGame)?.label || nextQueuedGame}
            </button>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            {!activePack.completed ? (
              <button
                type="button"
                onClick={onFinishGameInPack}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-gradient-to-r from-[#25A168] to-[#1B7A4E] px-2.5 py-1.5 text-[11px] font-black text-white shadow transition hover:brightness-110"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Finish Game
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setBuilderOpen(true)}
                className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#F5C542] px-2.5 py-1.5 text-[11px] font-black text-[#0B1026]"
              >
                <Trophy className="h-3.5 w-3.5" />
                Start Next Pack
              </button>
            )}
            <button
              type="button"
              onClick={onEndPack}
              className="rounded-lg border border-white/10 bg-white/5 px-2 py-1.5 text-[11px] font-bold text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Clear Pack
            </button>
          </div>
        </div>
      )}

      {/* Empty State Prompt */}
      {!activePack && !builderOpen && (
        <div className="space-y-2">
          <p className="text-[11px] leading-relaxed text-slate-400">
            Bundle games into a Pack and set how many <strong>Night Points</strong> the winner earns!
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { size: 2, pts: 1 },
              { size: 3, pts: 2 },
              { size: 4, pts: 3 },
            ].map(({ size, pts }) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  handleSelectSize(size, pts);
                  setBuilderOpen(true);
                }}
                className="rounded-xl border border-white/10 bg-white/5 py-1.5 text-xs font-black text-[#F5C542] transition hover:border-[#F5C542]/50 hover:bg-[#F5C542]/15"
              >
                {size}-Pack
                <span className="block text-[9px] font-semibold text-emerald-300">
                  +{pts} {pts === 1 ? 'pt' : 'pts'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pack Builder */}
      {builderOpen && (
        <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#0B1026]/80 p-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                How many Games
              </label>
              <input
                type="number"
                min={1}
                value={packSize}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isNaN(v) && v >= 1) {
                    handleSelectSize(v);
                  }
                }}
                className="font-mono-score w-full rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-center text-xs font-bold text-[#FFE28A] focus:border-[#F5C542] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                Night Pts Worth
              </label>
              <input
                type="number"
                min={0}
                value={nightPointsWorth}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  if (!Number.isNaN(v) && v >= 0) {
                    setNightPointsWorth(v);
                  }
                }}
                className="font-mono-score w-full rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-center text-xs font-bold text-emerald-300 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <input
            type="text"
            value={packName}
            onChange={(e) => setPackName(e.target.value)}
            placeholder="Session name (e.g. Before Dinner 3-Pack)"
            className="w-full rounded-lg border border-white/15 bg-[#070A1A] px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-[#F5C542] focus:outline-none"
          />

          <div>
            <div className="mb-1 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase">
              <span>Optional Game Queue ({playlist.length}{packSize > 0 ? `/${packSize}` : ''})</span>
              {playlist.length > 0 && (
                <button
                  type="button"
                  onClick={() => setPlaylist([])}
                  className="text-rose-300 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto pr-0.5">
              {PLAYLIST_GAMES.map((g) => {
                const idx = playlist.indexOf(g.id);
                const selected = idx >= 0;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => togglePlaylistGame(g.id)}
                    className={`rounded-md border px-2 py-0.5 text-[10px] font-bold transition ${
                      selected
                        ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {selected ? `${idx + 1}. ` : ''}{g.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#25A168] to-[#1B7A4E] py-2 text-xs font-black text-white shadow transition hover:brightness-110"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Start {packName || 'Mini-Session'}
          </button>
        </div>
      )}
    </section>
  );
};

export default MiniSessionControl;
