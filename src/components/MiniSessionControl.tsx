import React, { useState } from 'react';
import { CheckCircle2, Layers, Play, Plus, Sparkles, Trophy, X } from 'lucide-react';
import { GameId, MiniSessionPack } from '../types/game';

interface MiniSessionControlProps {
  activePack: MiniSessionPack | null;
  onStartPack: (name: string, targetGames: number, playlist: GameId[]) => void;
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
  const [packSize, setPackSize] = useState<number>(3);
  const [packName, setPackName] = useState('Christmas Eve 3-Pack');
  const [playlist, setPlaylist] = useState<GameId[]>([]);

  const handleSelectSize = (size: number) => {
    setPackSize(size);
    setPackName(size === 0 ? 'Open Mini-Session' : `Christmas Eve ${size}-Pack`);
    if (size > 0 && playlist.length > size) {
      setPlaylist((prev) => prev.slice(0, size));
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
    const cleanName = packName.trim() || (packSize > 0 ? `${packSize}-Game Pack` : 'Mini-Session');
    onStartPack(cleanName, packSize, playlist);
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
            <span className="truncate text-xs font-black text-white">{activePack.name}</span>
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
            Run a quick <strong>3-Pack</strong> or <strong>4-Pack</strong> so guests can drop in &amp; out all night while keeping Night Totals!
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {[3, 4, 5].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => {
                  handleSelectSize(size);
                  setBuilderOpen(true);
                }}
                className="rounded-xl border border-white/10 bg-white/5 py-1.5 text-xs font-black text-[#F5C542] transition hover:border-[#F5C542]/50 hover:bg-[#F5C542]/15"
              >
                {size}-Pack
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Pack Builder */}
      {builderOpen && (
        <div className="space-y-2.5 rounded-xl border border-white/10 bg-[#0B1026]/80 p-3">
          <div className="grid grid-cols-4 gap-1">
            {[3, 4, 5, 0].map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => handleSelectSize(size)}
                className={`rounded-lg py-1 text-[11px] font-black transition ${
                  packSize === size
                    ? 'bg-[#F5C542] text-[#0B1026]'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                {size === 0 ? 'Open' : `${size}-Pack`}
              </button>
            ))}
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
