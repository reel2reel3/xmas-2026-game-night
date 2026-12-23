import React, { useMemo } from 'react';
import {
  Lightbulb,
  Snowflake,
  Trophy,
} from 'lucide-react';
import type { Contestant, Difficulty, GameState, SoundEffect, ThemeFilter } from '../types/game';
import { MYSTERY_SCENES, type MysterySceneItem } from '../data/mysteryScenes';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
}

export type MysteryScenePlayerMode = 'individual' | 'teams';
export type MysterySceneScoringMode = 'match-3' | 'quick-single';

export interface MysterySceneData {
  themeFilter: ThemeFilter;
  difficultyFilter: Difficulty;
  categoryFilter?: string;
  currentId: string;
  revealedTiles: number[]; // 1..16
  revealedWordIndices?: number[];
  fullRevealed: boolean;
  showHint: boolean;
  lockedOutTeamIds: string[];
  winnerTeamId: string | null;
  awardedPoints: number | null;
  // Players Mode & 2-Team Roster
  playerMode: MysteryScenePlayerMode;
  team1Name: string;
  team2Name: string;
  team1Ids: string[];
  team2Ids: string[];
  participatingIds?: string[];
  // Scoring Format & 3-Scene Match State
  scoringMode: MysterySceneScoringMode;
  scenesCompleted: number;
  sceneWins: Record<string, number>;
  speedPoints: Record<string, number>;
  matchWinnerKey: string | null;
  nightPointsAwarded: boolean;
  lastNightAwardLabel: string | null;
  // Phone Tile Picker & Turn Rotation
  phonePickEnabled?: boolean;
  activePickerTeam?: 'team1' | 'team2';
  team1PickIdx?: number;
  team2PickIdx?: number;
  soloPickIdx?: number;
  lastPickedBy?: string | null;
}

export const DEFAULT_MYSTERY_SCENE_DATA: MysterySceneData = {
  themeFilter: 'all',
  difficultyFilter: 'all',
  categoryFilter: 'all',
  currentId: MYSTERY_SCENES[0]?.id ?? 'ms-1',
  revealedTiles: [],
  revealedWordIndices: [],
  fullRevealed: false,
  showHint: false,
  lockedOutTeamIds: [],
  winnerTeamId: null,
  awardedPoints: null,
  playerMode: 'individual',
  team1Name: 'Team One',
  team2Name: 'Team Two',
  team1Ids: [],
  team2Ids: [],
  participatingIds: [],
  scoringMode: 'match-3',
  scenesCompleted: 0,
  sceneWins: {},
  speedPoints: {},
  matchWinnerKey: null,
  nightPointsAwarded: false,
  lastNightAwardLabel: null,
  phonePickEnabled: true,
  activePickerTeam: 'team1',
  team1PickIdx: 0,
  team2PickIdx: 0,
  soloPickIdx: 0,
  lastPickedBy: null,
};

export interface ActiveMysteryPicker {
  playerId: string | null;
  playerName: string;
  teamKey: 'team1' | 'team2' | null;
  teamLabel: string | null;
}

export function getActiveMysteryPicker(
  data: MysterySceneData,
  contestants: Contestant[]
): ActiveMysteryPicker {
  const byId = new Map(contestants.map((c) => [c.id, c]));

  if (data.playerMode === 'teams') {
    const t1 = data.team1Ids ?? [];
    const t2 = data.team2Ids ?? [];
    if (t1.length === 0 && t2.length === 0) {
      return { playerId: null, playerName: '', teamKey: null, teamLabel: null };
    }
    let teamKey: 'team1' | 'team2' = data.activePickerTeam === 'team2' ? 'team2' : 'team1';
    if (teamKey === 'team1' && t1.length === 0) teamKey = 'team2';
    if (teamKey === 'team2' && t2.length === 0) teamKey = 'team1';

    const roster = teamKey === 'team1' ? t1 : t2;
    const rawIdx = teamKey === 'team1' ? data.team1PickIdx ?? 0 : data.team2PickIdx ?? 0;
    const playerId = roster[rawIdx % roster.length] ?? null;
    const found = playerId ? byId.get(playerId) : undefined;
    const teamLabel =
      teamKey === 'team1' ? data.team1Name || 'Team One' : data.team2Name || 'Team Two';

    return {
      playerId,
      playerName: found ? found.name : teamLabel,
      teamKey,
      teamLabel,
    };
  }

  const activeList = contestants.filter((c) => c.active !== false);
  const basePool = activeList.length > 0 ? activeList : contestants;
  const filteredPool =
    data.participatingIds && data.participatingIds.includes('__NONE__')
      ? []
      : data.participatingIds && data.participatingIds.length > 0
      ? basePool.filter((c) => data.participatingIds!.includes(c.id))
      : basePool;
  const pool =
    data.participatingIds && data.participatingIds.includes('__NONE__')
      ? []
      : filteredPool.length > 0
      ? filteredPool
      : basePool;
  if (pool.length === 0) {
    return { playerId: null, playerName: '', teamKey: null, teamLabel: null };
  }
  const idx = (data.soloPickIdx ?? 0) % pool.length;
  const found = pool[idx];
  return {
    playerId: found.id,
    playerName: found.name,
    teamKey: null,
    teamLabel: null,
  };
}

export function computeNextMysteryTurn(
  data: MysterySceneData,
  contestants: Contestant[]
): Partial<MysterySceneData> {
  if (data.playerMode === 'teams') {
    const t1 = data.team1Ids ?? [];
    const t2 = data.team2Ids ?? [];
    const curTeam: 'team1' | 'team2' = data.activePickerTeam === 'team2' ? 'team2' : 'team1';
    if (curTeam === 'team1') {
      return {
        team1PickIdx: t1.length > 0 ? ((data.team1PickIdx ?? 0) + 1) % t1.length : 0,
        activePickerTeam: t2.length > 0 ? 'team2' : 'team1',
      };
    }
    return {
      team2PickIdx: t2.length > 0 ? ((data.team2PickIdx ?? 0) + 1) % t2.length : 0,
      activePickerTeam: t1.length > 0 ? 'team1' : 'team2',
    };
  }

  const activeList = contestants.filter((c) => c.active !== false);
  const basePool = activeList.length > 0 ? activeList : contestants;
  const filteredPool =
    data.participatingIds && data.participatingIds.includes('__NONE__')
      ? []
      : data.participatingIds && data.participatingIds.length > 0
      ? basePool.filter((c) => data.participatingIds!.includes(c.id))
      : basePool;
  const pool =
    data.participatingIds && data.participatingIds.includes('__NONE__')
      ? []
      : filteredPool.length > 0
      ? filteredPool
      : basePool;
  return {
    soloPickIdx: pool.length > 0 ? ((data.soloPickIdx ?? 0) + 1) % pool.length : 0,
  };
}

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

export const MysterySceneTV: React.FC<GameViewProps> = ({ state }) => {
  const data: MysterySceneData = {
    ...DEFAULT_MYSTERY_SCENE_DATA,
    ...(state.gameData?.mysteryScene || {}),
  };

  const currentScene: MysterySceneItem | undefined = useMemo(() => {
    return MYSTERY_SCENES.find((s) => s.id === data.currentId) ?? MYSTERY_SCENES[0];
  }, [data.currentId]);

  const revealedSet = useMemo(
    () => new Set<number>(data.revealedTiles ?? []),
    [data.revealedTiles]
  );
  const revealedWordSet = useMemo(
    () => new Set<number>(data.revealedWordIndices ?? []),
    [data.revealedWordIndices]
  );
  const titleWords = useMemo(
    () => currentScene?.title.trim().split(/\s+/) ?? [],
    [currentScene?.title]
  );

  const isTeamMode = data.playerMode === 'teams';
  const isMatch3 = data.scoringMode !== 'quick-single';

  const getEntityName = (key: string | null): string => {
    if (!key) return '';
    if (key === 'team1') return data.team1Name || 'Team One';
    if (key === 'team2') return data.team2Name || 'Team Two';
    if (key === 'tie') return 'Tie Game';
    const found = state.contestants.find((c) => c.id === key);
    return found ? found.name : key;
  };

  if (!currentScene) return null;

  const currentWorth = computeMysteryScenePoints(revealedSet.size);

  const winnerLabel = getEntityName(data.winnerTeamId);
  const matchChampionLabel = getEntityName(data.matchWinnerKey);
  const activePicker = useMemo(
    () => getActiveMysteryPicker(data, state.contestants),
    [data, state.contestants]
  );

  const headerWidthClass = 'w-full max-w-[min(1680px,95vw)]';
  const frameWidthClass = 'w-full max-w-[min(1280px,94vw,calc((100dvh-215px)*16/9))]';

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-2 px-3 py-0.5 text-white">
      {/* Clean Top Bar: Category & Active Turn (centered inward) */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-6 px-4">
        <h2 className="font-display truncate text-xl font-black tracking-wide text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] md:text-2xl xl:text-3xl">
          {currentScene.category}
        </h2>

        {!data.fullRevealed &&
          data.phonePickEnabled !== false &&
          activePicker.playerId && (
            <span className="inline-flex shrink-0 items-center gap-2 rounded-full border-2 border-[#F5C542]/75 bg-gradient-to-r from-[#F5C542]/25 to-amber-500/20 px-4 py-1 text-base font-black text-[#FFE28A] shadow-[0_0_18px_rgba(245,197,66,0.28)] md:text-lg xl:text-xl">
              🎯 {activePicker.playerName}&apos;s Turn
            </span>
          )}
      </div>

      {/* Word Length & Partial Reveal Bar */}
      <div
        className={`flex ${headerWidthClass} flex-wrap items-end justify-center gap-x-6 gap-y-2 rounded-xl border border-white/10 bg-[#0B1026]/80 px-6 py-3`}
      >
        {titleWords.map((word, wIdx) => {
          const isWordRevealed = data.fullRevealed || revealedWordSet.has(wIdx);
          if (isWordRevealed) {
            return (
              <span
                key={wIdx}
                className="font-display inline-flex h-6 items-end text-lg leading-none font-black tracking-wide text-[#FFE28A] drop-shadow-[0_2px_8px_rgba(245,197,66,0.35)] md:text-xl xl:text-2xl"
              >
                {word}
              </span>
            );
          }
          return (
            <span key={wIdx} className="inline-flex h-6 items-end gap-1">
              {Array.from(word).map((ch, cIdx) =>
                /[A-Za-z0-9]/.test(ch) ? (
                  <span
                    key={cIdx}
                    className="inline-block h-6 w-3.5 border-b-[3px] border-white/80 md:w-4"
                  />
                ) : (
                  <span
                    key={cIdx}
                    className="font-display inline-flex h-6 items-start text-base leading-none font-bold text-slate-300 md:text-lg"
                  >
                    {ch}
                  </span>
                )
              )}
            </span>
          );
        })}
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
                  transform: isRevealed
                    ? 'perspective(700px) rotateY(90deg) scale(0.85)'
                    : 'none',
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

        {/* Full Reveal Answer & Champion Banner */}
        {data.fullRevealed && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#070A1A]/96 via-[#0B1026]/88 to-transparent px-6 pt-10 pb-4 text-center">
            <div className="font-display text-2xl font-extrabold tracking-tight text-[#FFE28A] drop-shadow-[0_2px_14px_rgba(0,0,0,0.9)] md:text-3xl xl:text-4xl">
              {currentScene.title}
            </div>

            {isMatch3 && data.matchWinnerKey ? (
              <div className="mt-2 inline-flex flex-wrap items-center justify-center gap-2 rounded-full border-2 border-[#F5C542] bg-gradient-to-r from-[#1B7A4E]/95 via-[#166540]/95 to-[#1B7A4E]/95 px-4 py-1 text-xs font-extrabold text-white shadow-[0_0_24px_rgba(245,197,66,0.45)] md:text-sm">
                <Trophy className="h-4 w-4 text-[#F5C542]" />
                <span>
                  🏆 {matchChampionLabel} WINS!{' '}
                  {data.lastNightAwardLabel ??
                    (state.funOnly
                      ? 'Fun Only Mode — Night Total unchanged'
                      : '+5 pts added to Game Night Total!')}
                </span>
              </div>
            ) : winnerLabel ? (
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/55 bg-[#1B7A4E]/85 px-3.5 py-1 text-xs font-bold text-white shadow md:text-sm">
                <Trophy className="h-3.5 w-3.5 text-[#F5C542] md:h-4 md:w-4" />
                <span>
                  {winnerLabel} solved it!
                  {!isMatch3
                    ? ` ${
                        data.lastNightAwardLabel ??
                        (state.funOnly
                          ? '(Fun Only)'
                          : '+2 pts added to Game Night Total!')
                      }`
                    : ` (+1 Scene Win • Speed ${data.awardedPoints ?? currentWorth})`}
                </span>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
};
