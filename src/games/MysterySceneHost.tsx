import React, { useEffect, useMemo } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Lock,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Unlock,
  XCircle,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { MYSTERY_SCENES, type MysterySceneItem } from '../data/mysteryScenes';
import {
  computeMysteryScenePoints,
  DEFAULT_MYSTERY_SCENE_DATA,
  type GameViewProps,
  type MysterySceneData,
} from './MysterySceneTV';

const ALL_TILES = Array.from({ length: 16 }, (_, idx) => idx + 1);

export const MysterySceneHost: React.FC<GameViewProps> = ({
  state,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
}) => {
  const data = {
    ...DEFAULT_MYSTERY_SCENE_DATA,
    ...(state.gameData?.mysteryScene || {}),
  } as MysterySceneData & { categoryFilter?: string };

  const categoryFilter = data.categoryFilter ?? 'all';

  const patchData = (patch: Partial<MysterySceneData & { categoryFilter?: string }>) => {
    updateGameData({
      mysteryScene: {
        ...data,
        ...patch,
      },
    });
  };

  const categories = useMemo(() => {
    return Array.from(new Set(MYSTERY_SCENES.map((s) => s.category)));
  }, []);

  const filteredScenes = useMemo(() => {
    return MYSTERY_SCENES.filter((scene) => {
      const themeOk = data.themeFilter === 'all' || scene.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || scene.difficulty === data.difficultyFilter;
      const catOk = categoryFilter === 'all' || scene.category === categoryFilter;
      return themeOk && diffOk && catOk;
    });
  }, [data.themeFilter, data.difficultyFilter, categoryFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredScenes.findIndex((s) => s.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredScenes, data.currentId]);

  const currentScene: MysterySceneItem | undefined =
    filteredScenes[currentIndex] ?? MYSTERY_SCENES[0];

  // Keep currentId valid when filters change
  useEffect(() => {
    if (filteredScenes.length > 0 && !filteredScenes.some((s) => s.id === data.currentId)) {
      patchData({
        currentId: filteredScenes[0].id,
        revealedTiles: [],
        fullRevealed: false,
        showHint: false,
        lockedOutTeamIds: [],
        winnerTeamId: null,
        awardedPoints: null,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredScenes]);

  const revealedSet = useMemo(
    () => new Set<number>(data.revealedTiles ?? []),
    [data.revealedTiles]
  );
  const lockedSet = useMemo(
    () => new Set<string>(data.lockedOutTeamIds ?? []),
    [data.lockedOutTeamIds]
  );

  const remainingTiles = useMemo(
    () => ALL_TILES.filter((t) => !revealedSet.has(t)),
    [revealedSet]
  );

  const currentPoints = computeMysteryScenePoints(revealedSet.size);

  const loadScene = (scene: MysterySceneItem) => {
    patchData({
      currentId: scene.id,
      revealedTiles: [],
      fullRevealed: false,
      showHint: false,
      lockedOutTeamIds: [],
      winnerTeamId: null,
      awardedPoints: null,
    });
  };

  const handlePrev = () => {
    if (filteredScenes.length === 0) return;
    const prevIdx = (currentIndex - 1 + filteredScenes.length) % filteredScenes.length;
    loadScene(filteredScenes[prevIdx]);
  };

  const handleNext = () => {
    if (filteredScenes.length === 0) return;
    const nextIdx = (currentIndex + 1) % filteredScenes.length;
    loadScene(filteredScenes[nextIdx]);
  };

  const handleRandomScene = () => {
    if (filteredScenes.length <= 1) return;
    const others = filteredScenes.filter((s) => s.id !== currentScene?.id);
    const pick = others[Math.floor(Math.random() * others.length)];
    if (pick) loadScene(pick);
  };

  const handleRevealRandomTile = () => {
    if (data.fullRevealed || remainingTiles.length === 0) return;
    const picked = remainingTiles[Math.floor(Math.random() * remainingTiles.length)];
    const nextRevealed = [...(data.revealedTiles ?? []), picked];
    playSfx('pop');
    patchData({
      revealedTiles: nextRevealed,
      fullRevealed: nextRevealed.length >= 16,
    });
  };

  const handleToggleTile = (tileNum: number) => {
    if (data.fullRevealed) return;
    if (revealedSet.has(tileNum)) {
      patchData({
        revealedTiles: (data.revealedTiles ?? []).filter((t) => t !== tileNum),
      });
    } else {
      const nextRevealed = [...(data.revealedTiles ?? []), tileNum];
      playSfx('pop');
      patchData({
        revealedTiles: nextRevealed,
        fullRevealed: nextRevealed.length >= 16,
      });
    }
  };

  const handleRevealFullScene = () => {
    playSfx('reveal');
    patchData({
      revealedTiles: ALL_TILES,
      fullRevealed: true,
    });
  };

  const handleResetRound = () => {
    patchData({
      revealedTiles: [],
      fullRevealed: false,
      showHint: false,
      lockedOutTeamIds: [],
      winnerTeamId: null,
      awardedPoints: null,
    });
  };

  const handleToggleHint = () => {
    const nextShow = !data.showHint;
    if (nextShow) playSfx('reveal');
    patchData({ showHint: nextShow });
  };

  const handleCorrectGuess = (teamId: string) => {
    const pts = data.awardedPoints ?? currentPoints;
    awardPoints(teamId, pts);
    playSfx('fanfare');
    triggerConfetti();
    patchData({
      revealedTiles: ALL_TILES,
      fullRevealed: true,
      winnerTeamId: teamId,
      awardedPoints: pts,
    });
  };

  const handleWrongGuess = (teamId: string) => {
    if (lockedSet.has(teamId)) {
      // Allow host to unlock a team if clicked accidentally
      patchData({
        lockedOutTeamIds: (data.lockedOutTeamIds ?? []).filter((id) => id !== teamId),
      });
      return;
    }
    playSfx('wrong');
    patchData({
      lockedOutTeamIds: [...(data.lockedOutTeamIds ?? []), teamId],
    });
  };

  const handleResetLockouts = () => {
    patchData({ lockedOutTeamIds: [] });
  };

  if (!currentScene) return null;

  return (
    <div className="flex flex-col gap-4 text-white">
      {/* Top Bar: Filters & Scene Navigation */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-3 py-1 text-xs font-bold text-[#FFE28A]">
            <Sparkles className="h-3.5 w-3.5 text-[#F5C542]" />
            Hidden Scene ({currentIndex + 1}/{filteredScenes.length})
          </span>

          {/* Theme Filter */}
          <select
            value={data.themeFilter}
            onChange={(e) => patchData({ themeFilter: e.target.value as ThemeFilter })}
            className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#F5C542] focus:outline-none"
          >
            <option value="all">All Themes</option>
            <option value="christmas">🎄 Christmas</option>
            <option value="general">✨ General / Retro</option>
          </select>

          {/* Topic / Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => patchData({ categoryFilter: e.target.value })}
            className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#F5C542] focus:outline-none"
          >
            <option value="all">All Topics ({MYSTERY_SCENES.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          {/* Difficulty Filter */}
          <select
            value={data.difficultyFilter}
            onChange={(e) => patchData({ difficultyFilter: e.target.value as Difficulty })}
            className="rounded-lg border border-white/15 bg-[#0B1026] px-2.5 py-1.5 text-xs font-semibold text-slate-200 focus:border-[#F5C542] focus:outline-none"
          >
            <option value="all">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        {/* Scene Switcher */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handlePrev}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/15"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <button
            type="button"
            onClick={handleRandomScene}
            className="inline-flex items-center gap-1 rounded-lg border border-[#F5C542]/40 bg-[#F5C542]/15 px-2.5 py-1.5 text-xs font-semibold text-[#FFE28A] hover:bg-[#F5C542]/25"
          >
            <Shuffle className="h-3.5 w-3.5" />
            Random
          </button>
          <button
            type="button"
            onClick={handleNext}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/15"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main 2-Column Host Workspace */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left: Interactive 4x4 Tile Thumbnail + Big Reveal Controls */}
        <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                Secret Scene Answer
              </div>
              {state.mirrorMode && !data.fullRevealed ? (
                <div className="mt-0.5 inline-flex items-center gap-1.5 text-sm font-bold text-amber-300">
                  <EyeOff className="h-4 w-4" />
                  Hidden (Mirror Mode Active)
                </div>
              ) : (
                <div className="font-display text-lg font-bold text-[#FFE28A]">
                  {currentScene.title}
                </div>
              )}
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono-score text-xs font-bold text-slate-200">
                {data.fullRevealed ? 16 : revealedSet.size}/16 Tiles
              </span>
              <span className="rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-1 font-mono-score text-xs font-extrabold text-[#FFE28A]">
                +{currentPoints} pts
              </span>
            </div>
          </div>

          {/* Interactive 16:9 Thumbnail Grid */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#F5C542]/35 bg-[#090E22]">
            <img
              src={currentScene.imageUrl}
              alt={state.mirrorMode && !data.fullRevealed ? 'Hidden scene' : currentScene.title}
              className={`h-full w-full object-cover select-none ${
                state.mirrorMode && !data.fullRevealed ? 'opacity-100' : 'opacity-95'
              }`}
              draggable={false}
            />

            <div className="absolute inset-0 grid grid-cols-4 grid-rows-4">
              {ALL_TILES.map((tileNum) => {
                const isRevealed = data.fullRevealed || revealedSet.has(tileNum);
                const maskTile = state.mirrorMode && !isRevealed;

                return (
                  <button
                    key={tileNum}
                    type="button"
                    disabled={data.fullRevealed}
                    onClick={() => handleToggleTile(tileNum)}
                    title={
                      isRevealed
                        ? `Tile #${tileNum} revealed (click to re-hide)`
                        : `Click to reveal Tile #${tileNum}`
                    }
                    className={`group relative flex items-center justify-center border border-[#F5C542]/35 font-mono-score text-base font-extrabold transition-all ${
                      isRevealed
                        ? 'bg-transparent text-white/0 hover:bg-black/35 hover:text-white/90'
                        : maskTile
                        ? 'bg-[#101836] text-[#FFE28A] hover:bg-[#1B2A5A]'
                        : 'bg-[#0B1026]/65 text-[#FFE28A] hover:bg-[#0B1026]/35'
                    }`}
                  >
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-full border ${
                        isRevealed
                          ? 'border-white/30 bg-black/50 text-xs opacity-0 group-hover:opacity-100'
                          : 'border-[#F5C542]/70 bg-[#0B1026]/85 shadow'
                      }`}
                    >
                      {tileNum}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Hint Preview */}
          <div className="rounded-xl border border-white/10 bg-[#0B1026]/70 px-3 py-2 text-xs text-slate-300">
            <span className="font-bold text-[#FFE28A]">Hint: </span>
            {state.mirrorMode && !data.showHint && !data.fullRevealed
              ? 'Hidden while Mirror Mode is on (click Show Hint to display)'
              : currentScene.hint}
          </div>

          {/* Primary Action Buttons */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={data.fullRevealed || remainingTiles.length === 0}
              onClick={handleRevealRandomTile}
              className="col-span-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-4 py-3 text-sm font-black tracking-wide text-[#0B1026] shadow-[0_6px_24px_rgba(245,197,66,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45 sm:col-span-2"
            >
              <Sparkles className="h-4 w-4" />
              REVEAL NEXT TILE (RANDOM) — {remainingTiles.length} LEFT
            </button>

            <button
              type="button"
              onClick={handleToggleHint}
              className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                data.showHint
                  ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                  : 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/15'
              }`}
            >
              <Lightbulb className="h-4 w-4" />
              {data.showHint ? 'Hide Hint on TV' : 'Show Hint on TV'}
            </button>

            <button
              type="button"
              disabled={data.fullRevealed}
              onClick={handleRevealFullScene}
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-[#1B7A4E]/35 px-3 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-[#1B7A4E]/55 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Eye className="h-4 w-4" />
              REVEAL FULL SCENE
            </button>
          </div>

          <button
            type="button"
            onClick={handleResetRound}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Current Scene Tiles &amp; Lockouts
          </button>
        </div>

        {/* Right: Per-Team Guessing & 1-Guess Lockout Controls */}
        <div className="glass-card flex flex-col gap-3 rounded-2xl p-4 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="flex items-center gap-1.5 text-sm font-extrabold tracking-wide text-[#FFE28A] uppercase">
                <Lock className="h-4 w-4 text-[#F5C542]" />
                1 Guess Per Team
              </h3>
              <p className="text-xs text-slate-400">
                Correct guess awards <span className="font-bold text-[#FFE28A]">+{currentPoints} pts</span> &amp; reveals full scene.
              </p>
            </div>

            <button
              type="button"
              disabled={(data.lockedOutTeamIds?.length ?? 0) === 0}
              onClick={handleResetLockouts}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Unlock className="h-3.5 w-3.5" />
              Reset Lockouts
            </button>
          </div>

          <div className="flex flex-col gap-2.5">
            {state.contestants.map((team) => {
              const isOut = lockedSet.has(team.id);
              const isWinner = data.winnerTeamId === team.id;

              return (
                <div
                  key={team.id}
                  className={`rounded-xl border p-3 transition ${
                    isWinner
                      ? 'border-[#F5C542] bg-[#F5C542]/15'
                      : isOut
                      ? 'border-[#C81D25]/50 bg-[#C81D25]/15'
                      : 'border-white/15 bg-[#0B1026]/60'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{team.avatar}</span>
                      <div>
                        <div
                          className={`text-sm font-bold ${
                            isOut ? 'text-rose-200/75 line-through' : 'text-white'
                          }`}
                        >
                          {team.name}
                        </div>
                        <div className="font-mono-score text-[11px] text-slate-400">
                          Score: {team.score.toLocaleString()}
                        </div>
                      </div>
                    </div>

                    {isWinner ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C542] px-2 py-0.5 text-[10px] font-black text-[#0B1026]">
                        <Trophy className="h-3 w-3" />
                        WINNER
                      </span>
                    ) : isOut ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25] px-2 py-0.5 text-[10px] font-black text-white">
                        <XCircle className="h-3 w-3" />
                        LOCKED OUT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2 py-0.5 text-[10px] font-black text-[#071A10]">
                        <CheckCircle2 className="h-3 w-3" />
                        READY
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isOut || Boolean(data.winnerTeamId)}
                      onClick={() => handleCorrectGuess(team.id)}
                      className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#1B7A4E] px-2.5 py-2 text-xs font-bold text-white transition hover:bg-[#25A168] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      ✓ Correct (+{currentPoints})
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(data.winnerTeamId)}
                      onClick={() => handleWrongGuess(team.id)}
                      className={`inline-flex items-center justify-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ${
                        isOut
                          ? 'border border-white/20 bg-white/10 text-slate-200 hover:bg-white/20'
                          : 'bg-[#C81D25] text-white hover:bg-[#E62E38]'
                      }`}
                    >
                      {isOut ? (
                        <>
                          <Unlock className="h-3.5 w-3.5" />
                          Unlock Team
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3.5 w-3.5" />
                          ✗ Wrong (Lock Out)
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick Scene Jump List */}
          <div className="mt-1 border-t border-white/10 pt-3">
            <div className="mb-1.5 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Jump to Scene ({filteredScenes.length})
            </div>
            <div className="grid max-h-36 grid-cols-2 gap-1.5 overflow-y-auto pr-1">
              {filteredScenes.map((scene, idx) => {
                const active = scene.id === currentScene.id;
                return (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => loadScene(scene)}
                    className={`truncate rounded-lg border px-2 py-1.5 text-left text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {idx + 1}. {state.mirrorMode && !active ? `Scene #${idx + 1}` : scene.title}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
