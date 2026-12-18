import React, { useMemo } from 'react';
import { CheckCircle2, Eye, Lightbulb, Lock, Snowflake, Sparkles, Trophy, XCircle } from 'lucide-react';
import type { Difficulty, GameState, SoundEffect, ThemeFilter } from '../types/game';
import { MYSTERY_SCENES, type MysterySceneItem } from '../data/mysteryScenes';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export interface MysterySceneData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  currentId: string;
  revealedTiles: number[]; // 1..16
  fullRevealed: boolean;
  showHint: boolean;
  lockedOutTeamIds: string[];
  winnerTeamId: string | null;
  awardedPoints: number | null;
}

export const DEFAULT_MYSTERY_SCENE_DATA: MysterySceneData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  currentId: MYSTERY_SCENES[0]?.id ?? 'ms-1',
  revealedTiles: [],
  fullRevealed: false,
  showHint: false,
  lockedOutTeamIds: [],
  winnerTeamId: null,
  awardedPoints: null,
};

export function computeMysteryScenePoints(revealedCount: number): number {
  return Math.max(100, 300 - revealedCount * 10);
}

const TILE_NUMBERS = Array.from({ length: 16 }, (_, idx) => idx + 1);

function getTileWrapStyle(tileNum: number): {
  bg: string;
  ribbon: string;
  badge: string;
} {
  const row = Math.floor((tileNum - 1) / 4);
  const col = (tileNum - 1) % 4;
  const variant = (row + col) % 3;

  if (variant === 0) {
    return {
      bg: 'from-[#8F151D] via-[#B41E28] to-[#741016]',
      ribbon: 'bg-[#F5C542]/45',
      badge: 'border-[#F5C542]/70 bg-[#0B1026]/80 text-[#FFE28A]',
    };
  }
  if (variant === 1) {
    return {
      bg: 'from-[#115538] via-[#1B7A4E] to-[#0D412B]',
      ribbon: 'bg-[#F5C542]/40',
      badge: 'border-[#F5C542]/65 bg-[#0B1026]/80 text-[#FFE28A]',
    };
  }
  return {
    bg: 'from-[#162147] via-[#1F2E60] to-[#101836]',
    ribbon: 'bg-[#F5C542]/35',
    badge: 'border-[#F5C542]/60 bg-[#0B1026]/85 text-[#FFE28A]',
  };
}

function getDifficultyColor(diff: string): string {
  switch (diff) {
    case 'easy':
      return 'bg-[#1B7A4E]/30 text-emerald-300 border-emerald-400/40';
    case 'medium':
      return 'bg-[#F5C542]/20 text-[#FFE28A] border-[#F5C542]/40';
    case 'hard':
      return 'bg-[#C81D25]/30 text-rose-300 border-rose-400/40';
    default:
      return 'bg-slate-700/40 text-slate-200 border-slate-500/40';
  }
}

export const MysterySceneTV: React.FC<GameViewProps> = ({ state }) => {
  const data: MysterySceneData = {
    ...DEFAULT_MYSTERY_SCENE_DATA,
    ...(state.gameData?.mysteryScene || {}),
  };

  const currentScene: MysterySceneItem | undefined = useMemo(() => {
    return MYSTERY_SCENES.find((s) => s.id === data.currentId) ?? MYSTERY_SCENES[0];
  }, [data.currentId]);

  if (!currentScene) return null;

  const revealedSet = useMemo(() => new Set<number>(data.revealedTiles ?? []), [data.revealedTiles]);
  const revealedCount = data.fullRevealed ? 16 : revealedSet.size;
  const currentWorth = computeMysteryScenePoints(revealedSet.size);
  const lockedSet = useMemo(() => new Set<string>(data.lockedOutTeamIds ?? []), [data.lockedOutTeamIds]);

  const winnerTeam = useMemo(
    () => state.contestants.find((c) => c.id === data.winnerTeamId) ?? null,
    [state.contestants, data.winnerTeamId]
  );

  const frameWidthClass = 'w-full max-w-[min(1280px,94vw,calc((100dvh-235px)*16/9))]';

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-1.5 px-3 py-0.5 text-white">
      {/* Compact Single-Line Header Strip */}
      <div className={`flex ${frameWidthClass} items-center justify-between gap-2`}>
        <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-2.5 py-0.5 text-[11px] font-bold tracking-widest text-[#FFE28A] uppercase shadow-[0_0_16px_rgba(245,197,66,0.2)]">
            <Sparkles className="h-3 w-3 text-[#F5C542]" />
            Hidden Scene Reveal
          </span>
          <span className="truncate rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-slate-100">
            {currentScene.category}
          </span>
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${getDifficultyColor(
              currentScene.difficulty
            )}`}
          >
            {currentScene.difficulty}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#141C3A]/85 px-2.5 py-0.5 font-mono-score text-xs font-bold text-slate-200">
            <Eye className="h-3.5 w-3.5 text-[#F5C542]" />
            {revealedCount}/16
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-0.5 font-mono-score text-xs font-extrabold text-[#FFE28A]">
            <Trophy className="h-3 w-3 text-[#F5C542]" />+{data.awardedPoints ?? currentWorth} pts
          </span>
        </div>
      </div>

      {/* Giant 16:9 Mystery Scene Stage with 4x4 Festive Tile Grid */}
      <div
        className={`gold-border-glow relative aspect-video ${frameWidthClass} overflow-hidden rounded-2xl bg-[#090E22] shadow-[0_18px_54px_rgba(0,0,0,0.7)]`}
      >
        {/* Underlying 16:9 Illustration */}
        <img
          src={currentScene.imageUrl}
          alt={data.fullRevealed ? currentScene.title : 'Mystery holiday scene'}
          className="h-full w-full select-none object-cover pointer-events-none"
          draggable={false}
        />

        {/* 4x4 Festive Gift-Wrap & Snowflake Tiles */}
        <div className="perspective-1000 absolute inset-0 grid grid-cols-4 grid-rows-4">
          {TILE_NUMBERS.map((tileNum) => {
            const isRevealed = data.fullRevealed || revealedSet.has(tileNum);
            const style = getTileWrapStyle(tileNum);

            return (
              <div
                key={tileNum}
                className={`relative flex items-center justify-center overflow-hidden border border-[#F5C542]/30 bg-gradient-to-br ${style.bg} transition-all duration-500 ease-out ${
                  isRevealed
                    ? 'pointer-events-none scale-75 opacity-0'
                    : 'scale-100 opacity-100'
                }`}
                style={{
                  transform: isRevealed ? 'perspective(700px) rotateY(90deg) scale(0.85)' : 'none',
                }}
              >
                {/* Gift-wrap cross ribbons */}
                <div
                  className={`pointer-events-none absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 xl:w-3.5 ${style.ribbon}`}
                />
                <div
                  className={`pointer-events-none absolute inset-x-0 top-1/2 h-3 -translate-y-1/2 xl:h-3.5 ${style.ribbon}`}
                />

                {/* Subtle corner snowflakes */}
                <Snowflake className="pointer-events-none absolute top-2 left-2 h-4 w-4 text-white/25 xl:h-5 xl:w-5" />
                <Snowflake className="pointer-events-none absolute right-2 bottom-2 h-4 w-4 text-white/25 xl:h-5 xl:w-5" />

                {/* Numbered Medallion */}
                <div
                  className={`relative z-10 flex h-12 w-12 items-center justify-center rounded-full border-2 font-mono-score text-xl font-extrabold shadow-[0_6px_18px_rgba(0,0,0,0.5)] md:h-14 md:w-14 md:text-2xl xl:h-16 xl:w-16 xl:text-3xl ${style.badge}`}
                >
                  {tileNum}
                </div>
              </div>
            );
          })}
        </div>

        {/* Floating Hint Banner (when enabled and not yet full-revealed) */}
        {data.showHint && !data.fullRevealed && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex justify-center">
            <div className="inline-flex items-center gap-2 rounded-xl border border-[#F5C542]/60 bg-[#0B1026]/92 px-4 py-2 text-sm font-semibold text-[#FFE28A] shadow-[0_8px_28px_rgba(0,0,0,0.65)] backdrop-blur-md md:text-base">
              <Lightbulb className="h-4 w-4 shrink-0 text-[#F5C542] md:h-5 md:w-5" />
              <span>Hint: {currentScene.hint}</span>
            </div>
          </div>
        )}

        {/* Full Reveal Answer Banner */}
        {data.fullRevealed && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#070A1A]/95 via-[#0B1026]/85 to-transparent px-6 pt-10 pb-4 text-center">
            <div className="font-display text-2xl font-extrabold tracking-tight text-[#FFE28A] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] md:text-3xl xl:text-4xl">
              {currentScene.title}
            </div>
            {winnerTeam && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#1B7A4E]/85 px-3.5 py-1 text-xs font-bold text-white shadow md:text-sm">
                <Trophy className="h-3.5 w-3.5 text-[#F5C542] md:h-4 md:w-4" />
                <span>
                  {winnerTeam.avatar} {winnerTeam.name} nailed it for +{data.awardedPoints ?? currentWorth} pts!
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Single-Line "1 GUESS PER TEAM" Status Strip */}
      <div className={`glass-card flex ${frameWidthClass} items-center justify-between gap-2 rounded-xl px-3 py-1`}>
        <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#FFE28A] uppercase">
          <Lock className="h-3.5 w-3.5 text-[#F5C542]" />
          <span>1 Guess Per Team</span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {state.contestants.map((team) => {
            const isWinner = data.winnerTeamId === team.id;
            const isOut = lockedSet.has(team.id);

            if (isWinner) {
              return (
                <div
                  key={team.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542] bg-[#F5C542]/20 px-2.5 py-0.5 text-xs font-bold text-[#FFE28A] shadow-[0_0_12px_rgba(245,197,66,0.35)]"
                >
                  <span>{team.avatar}</span>
                  <span>{team.name}</span>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F5C542] px-1.5 py-0.2 text-[10px] font-black text-[#0B1026]">
                    <Trophy className="h-2.5 w-2.5" />
                    WON
                  </span>
                </div>
              );
            }

            if (isOut) {
              return (
                <div
                  key={team.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C81D25]/60 bg-[#C81D25]/20 px-2.5 py-0.5 text-xs font-semibold text-rose-200/80"
                >
                  <span className="opacity-60">{team.avatar}</span>
                  <span className="line-through opacity-75">{team.name}</span>
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C81D25] px-1.5 py-0.2 text-[10px] font-black text-white">
                    <XCircle className="h-2.5 w-2.5" />
                    OUT
                  </span>
                </div>
              );
            }

            return (
              <div
                key={team.id}
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-[#1B7A4E]/25 px-2.5 py-0.5 text-xs font-semibold text-emerald-100"
              >
                <span>{team.avatar}</span>
                <span>{team.name}</span>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/90 px-1.5 py-0.2 text-[10px] font-black text-[#071A10]">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  READY
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
