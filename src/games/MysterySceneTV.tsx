import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Eye,
  Lightbulb,
  Lock,
  Snowflake,
  Sparkles,
  Trophy,
  XCircle,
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
      playerName: found ? `${found.avatar} ${found.name}` : teamLabel,
      teamKey,
      teamLabel,
    };
  }

  const activeList = contestants.filter((c) => c.active !== false);
  const pool = activeList.length > 0 ? activeList : contestants;
  if (pool.length === 0) {
    return { playerId: null, playerName: '', teamKey: null, teamLabel: null };
  }
  const idx = (data.soloPickIdx ?? 0) % pool.length;
  const found = pool[idx];
  return {
    playerId: found.id,
    playerName: `${found.avatar} ${found.name}`,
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
  const pool = activeList.length > 0 ? activeList : contestants;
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

function renderWinPips(wins: number, total = 3): string {
  const filled = Math.min(total, Math.max(0, wins));
  return `${'★'.repeat(filled)}${'☆'.repeat(total - filled)}`;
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
  const lockedSet = useMemo(
    () => new Set<string>(data.lockedOutTeamIds ?? []),
    [data.lockedOutTeamIds]
  );

  const isTeamMode = data.playerMode === 'teams';
  const isMatch3 = data.scoringMode !== 'quick-single';

  const buzzedEntityKey = useMemo(() => {
    const activeId = state.activeBuzzer?.contestantId;
    if (!activeId) return null;
    if (isTeamMode) {
      if (data.team1Ids.includes(activeId)) return 'team1';
      if (data.team2Ids.includes(activeId)) return 'team2';
      return null;
    }
    return activeId;
  }, [state.activeBuzzer, isTeamMode, data.team1Ids, data.team2Ids]);

  const getEntityName = (key: string | null): string => {
    if (!key) return '';
    if (key === 'team1') return data.team1Name || 'Team One';
    if (key === 'team2') return data.team2Name || 'Team Two';
    if (key === 'tie') return 'Tie Game';
    const found = state.contestants.find((c) => c.id === key);
    return found ? `${found.avatar} ${found.name}` : key;
  };

  if (!currentScene) return null;

  const revealedCount = data.fullRevealed ? 16 : revealedSet.size;
  const currentWorth = computeMysteryScenePoints(revealedSet.size);
  const currentSceneNumber = Math.min(
    3,
    data.scenesCompleted + (data.winnerTeamId ? 0 : 1)
  );

  const winnerLabel = getEntityName(data.winnerTeamId);
  const matchChampionLabel = getEntityName(data.matchWinnerKey);
  const activePicker = useMemo(
    () => getActiveMysteryPicker(data, state.contestants),
    [data, state.contestants]
  );

  const frameWidthClass = 'w-full max-w-[min(1280px,94vw,calc((100dvh-235px)*16/9))]';

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-1.5 px-3 py-0.5 text-white">
      {/* Compact Single-Line Header Strip */}
      <div className={`flex ${frameWidthClass} items-center justify-between gap-2`}>
        <div className="flex min-w-0 items-center gap-1.5 overflow-hidden">
          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-2.5 py-0.5 text-[11px] font-bold tracking-widest text-[#FFE28A] uppercase shadow-[0_0_16px_rgba(245,197,66,0.2)]">
            <Sparkles className="h-3 w-3 text-[#F5C542]" />
            Hidden Scene
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-400/45 bg-[#1B7A4E]/30 px-2.5 py-0.5 font-mono-score text-[11px] font-extrabold tracking-wide text-emerald-200 uppercase">
            {isMatch3
              ? `SCENE ${currentSceneNumber}/3 • +5 NIGHT PTS`
              : 'QUICK SCENE • +2 PTS'}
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
          {!data.fullRevealed &&
            data.phonePickEnabled !== false &&
            activePicker.playerId && (
              <span className="inline-flex max-w-[230px] items-center gap-1 truncate rounded-full border border-[#F5C542]/60 bg-gradient-to-r from-[#F5C542]/20 to-amber-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-[#FFE28A] shadow-[0_0_12px_rgba(245,197,66,0.2)]">
                🎯 {activePicker.playerName}&apos;s Pick
              </span>
            )}
          <span className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#141C3A]/85 px-2.5 py-0.5 font-mono-score text-xs font-bold text-slate-200">
            <Eye className="h-3.5 w-3.5 text-[#F5C542]" />
            {revealedCount}/16
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-2.5 py-0.5 font-mono-score text-xs font-extrabold text-[#FFE28A]">
            <Trophy className="h-3 w-3 text-[#F5C542]" />
            {isMatch3 ? `Speed +${data.awardedPoints ?? currentWorth}` : '+2 Night'}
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

      {/* Compact Single-Line Bottom Status Strip ("1 GUESS PER TEAM" + Match Pips) */}
      <div
        className={`glass-card flex ${frameWidthClass} items-center justify-between gap-2 rounded-xl px-3 py-1`}
      >
        <div className="flex shrink-0 items-center gap-1.5 text-[11px] font-extrabold tracking-wider text-[#FFE28A] uppercase">
          <Lock className="h-3.5 w-3.5 text-[#F5C542]" />
          <span>{isTeamMode ? '1 Guess Per Team' : '1 Guess Per Player'}</span>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-1.5">
          {isTeamMode
            ? (
                [
                  {
                    key: 'team1',
                    name: data.team1Name || 'Team One',
                    accent: '🔴',
                  },
                  {
                    key: 'team2',
                    name: data.team2Name || 'Team Two',
                    accent: '🟢',
                  },
                ] as const
              ).map((team) => {
                const isWinner =
                  data.winnerTeamId === team.key || data.matchWinnerKey === team.key;
                const isOut = lockedSet.has(team.key);
                const isBuzzed = buzzedEntityKey === team.key && !isWinner;
                const wins = data.sceneWins?.[team.key] ?? 0;

                return (
                  <div
                    key={team.key}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                      isBuzzed
                        ? 'border-[#F5C542] bg-[#F5C542]/25 text-[#FFE28A] ring-2 ring-[#F5C542]/80 shadow-[0_0_16px_rgba(245,197,66,0.5)] animate-pulse'
                        : isWinner
                        ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A] shadow-[0_0_12px_rgba(245,197,66,0.35)]'
                        : isOut
                        ? 'border-[#C81D25]/60 bg-[#C81D25]/20 text-rose-200/80'
                        : 'border-emerald-400/40 bg-[#1B7A4E]/25 text-emerald-100'
                    }`}
                  >
                    <span>{isBuzzed ? '🔔' : team.accent}</span>
                    <span className={isOut && !isWinner ? 'line-through opacity-75' : ''}>
                      {team.name}
                    </span>
                    {isMatch3 && (
                      <span className="font-mono-score text-[11px] tracking-widest text-[#F5C542]">
                        {renderWinPips(wins)}
                      </span>
                    )}
                    {isWinner ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F5C542] px-1.5 text-[10px] font-black text-[#0B1026]">
                        <Trophy className="h-2.5 w-2.5" />
                        WON
                      </span>
                    ) : isOut ? (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C81D25] px-1.5 text-[10px] font-black text-white">
                        <XCircle className="h-2.5 w-2.5" />
                        OUT
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/90 px-1.5 text-[10px] font-black text-[#071A10]">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        READY
                      </span>
                    )}
                  </div>
                );
              })
            : state.contestants.map((team) => {
                const isWinner =
                  data.winnerTeamId === team.id || data.matchWinnerKey === team.id;
                const isOut = lockedSet.has(team.id);
                const isBuzzed = buzzedEntityKey === team.id && !isWinner;
                const wins = data.sceneWins?.[team.id] ?? 0;

                if (isBuzzed) {
                  return (
                    <div
                      key={team.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542] bg-[#F5C542]/25 px-2.5 py-0.5 text-xs font-bold text-[#FFE28A] ring-2 ring-[#F5C542]/80 shadow-[0_0_16px_rgba(245,197,66,0.5)] animate-pulse"
                    >
                      <span>🔔</span>
                      <span>{team.name}</span>
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F5C542] px-1.5 text-[10px] font-black text-[#0B1026]">
                        BUZZED
                      </span>
                    </div>
                  );
                }

                if (isWinner) {
                  return (
                    <div
                      key={team.id}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542] bg-[#F5C542]/20 px-2.5 py-0.5 text-xs font-bold text-[#FFE28A] shadow-[0_0_12px_rgba(245,197,66,0.35)]"
                    >
                      <span>{team.avatar}</span>
                      <span>{team.name}</span>
                      {isMatch3 && wins > 0 && (
                        <span className="font-mono-score text-[10px] text-[#F5C542]">
                          ★{wins}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F5C542] px-1.5 text-[10px] font-black text-[#0B1026]">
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
                      {isMatch3 && wins > 0 && (
                        <span className="font-mono-score text-[10px] text-[#F5C542]">
                          ★{wins}
                        </span>
                      )}
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#C81D25] px-1.5 text-[10px] font-black text-white">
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
                    {isMatch3 && wins > 0 && (
                      <span className="font-mono-score text-[10px] text-[#F5C542]">
                        ★{wins}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/90 px-1.5 text-[10px] font-black text-[#071A10]">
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
