import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Crown, Flame, Mic, Sparkles, Star, Trophy, Zap } from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
import { JEOPARDY_BOARDS, type JeopardyBoard } from '../data/jeopardy';
import {
  pauseSongPreview,
  playSongPreview,
  resumeSongPreview,
  stopSongPreview,
} from '../lib/audioPreview';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export type JeopardyBuzzerMode = 'strict-podium' | 'open-team';
export type JeopardyPlayMode = 'teams' | 'singles';

export const MAX_SINGLE_PLAYERS = 5;

export interface ActiveJeopardyClue {
  catIndex: number;
  clueIndex: number;
  revealed: boolean;
  buzzersArmed: boolean;
  buzzedTeam: 1 | 2 | null;
  buzzedPlayerId: string | null;
  lockedOutTeams: (1 | 2)[];
  lockedOutPlayerIds: string[];
  isRebound: boolean;
  dailyDoubleWager: number | null;
  dailyDoubleRevealed: boolean;
  resultBanner: string | null;
  audioPlaying?: boolean;
  audioPlayId?: number;
  audioMode?: 'play' | 'resume' | 'pause' | 'stop';
  videoPlaying?: boolean;
  videoPlayId?: number;
}

export interface FinalJeopardyState {
  active: boolean;
  stage: 'category' | 'clue' | 'answer';
  team1Wager: number;
  team2Wager: number;
  team1Graded: 'correct' | 'wrong' | null;
  team2Graded: 'correct' | 'wrong' | null;
  singleWagers: Record<string, number>;
  singleGraded: Record<string, 'correct' | 'wrong' | null>;
}

export interface JeopardyGameData {
  playMode: JeopardyPlayMode;
  boardId: string;
  boardCols?: number;
  boardRows?: number;
  team1Name: string;
  team2Name: string;
  team1Ids: string[];
  team2Ids: string[];
  team1Score: number;
  team2Score: number;
  boardControl: 1 | 2;
  team1TurnIdx: number;
  team2TurnIdx: number;
  singlePlayerIds: string[];
  singleScores: Record<string, number>;
  boardControlPlayerId: string | null;
  buzzerMode: JeopardyBuzzerMode;
  answeredKeys: string[];
  activeClue: ActiveJeopardyClue | null;
  finalJeopardy: FinalJeopardyState;
  nightPointsWorth?: number;
  matchFinished: boolean;
  winnerBanner: string | null;
  nightPointsAwarded: boolean;
}

export function createDefaultJeopardyData(): JeopardyGameData {
  return {
    playMode: 'teams',
    boardId: JEOPARDY_BOARDS[0].id,
    boardCols: 6,
    boardRows: 5,
    team1Name: 'Team One',
    team2Name: 'Team Two',
    team1Ids: [],
    team2Ids: [],
    team1Score: 0,
    team2Score: 0,
    boardControl: 1,
    team1TurnIdx: 0,
    team2TurnIdx: 0,
    singlePlayerIds: [],
    singleScores: {},
    boardControlPlayerId: null,
    buzzerMode: 'strict-podium',
    answeredKeys: [],
    activeClue: null,
    finalJeopardy: {
      active: false,
      stage: 'category',
      team1Wager: 500,
      team2Wager: 500,
      team1Graded: null,
      team2Graded: null,
      singleWagers: {},
      singleGraded: {},
    },
    matchFinished: false,
    winnerBanner: null,
    nightPointsAwarded: false,
  };
}

export function getJeopardyData(gameData: Record<string, any>): JeopardyGameData {
  const defaults = createDefaultJeopardyData();
  const raw = gameData?.jeopardy;
  if (!raw) return defaults;
  return {
    ...defaults,
    ...raw,
    playMode: raw.playMode === 'singles' ? 'singles' : 'teams',
    team1Ids: Array.isArray(raw.team1Ids) ? raw.team1Ids : [],
    team2Ids: Array.isArray(raw.team2Ids) ? raw.team2Ids : [],
    singlePlayerIds: Array.isArray(raw.singlePlayerIds) ? raw.singlePlayerIds : [],
    singleScores: raw.singleScores && typeof raw.singleScores === 'object' ? raw.singleScores : {},
    boardControlPlayerId: typeof raw.boardControlPlayerId === 'string' ? raw.boardControlPlayerId : null,
    answeredKeys: Array.isArray(raw.answeredKeys) ? raw.answeredKeys : [],
    activeClue: raw.activeClue
      ? {
          buzzersArmed: false,
          buzzedTeam: null,
          buzzedPlayerId: null,
          lockedOutTeams: [],
          isRebound: false,
          resultBanner: null,
          ...raw.activeClue,
          lockedOutPlayerIds: Array.isArray(raw.activeClue.lockedOutPlayerIds)
            ? raw.activeClue.lockedOutPlayerIds
            : [],
        }
      : null,
    finalJeopardy: {
      ...defaults.finalJeopardy,
      ...(raw.finalJeopardy ?? {}),
      singleWagers:
        raw.finalJeopardy?.singleWagers && typeof raw.finalJeopardy.singleWagers === 'object'
          ? raw.finalJeopardy.singleWagers
          : {},
      singleGraded:
        raw.finalJeopardy?.singleGraded && typeof raw.finalJeopardy.singleGraded === 'object'
          ? raw.finalJeopardy.singleGraded
          : {},
    },
  };
}

export function clueKey(catIndex: number, clueIndex: number): string {
  return `${catIndex}-${clueIndex}`;
}

export function formatDollar(amount: number): string {
  return amount < 0 ? `-$${Math.abs(amount)}` : `$${amount}`;
}

export const JeopardyTV: React.FC<GameViewProps> = ({ state }) => {
  const jeopardy = useMemo(() => getJeopardyData(state.gameData), [state.gameData]);

  const board: JeopardyBoard = useMemo(
    () => JEOPARDY_BOARDS.find((b) => b.id === jeopardy.boardId) ?? JEOPARDY_BOARDS[0],
    [jeopardy.boardId]
  );

  const visibleCols = board.categories.length;
  const visibleRows = board.categories[0]?.clues.length ?? 5;
  const visibleCategories = useMemo(
    () => board.categories.slice(0, visibleCols),
    [board.categories, visibleCols]
  );
  const visibleRowIndices = useMemo(
    () => Array.from({ length: visibleRows }, (_, i) => i),
    [visibleRows]
  );
  const totalClues = visibleCols * visibleRows;
  const remainingClues = Math.max(
    0,
    totalClues -
      jeopardy.answeredKeys.filter((k) => {
        const [c, r] = k.split('-').map(Number);
        return c < visibleCols && r < visibleRows;
      }).length
  );

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  const activeT1Player = useMemo(() => {
    if (jeopardy.team1Ids.length === 0) return null;
    const id = jeopardy.team1Ids[jeopardy.team1TurnIdx % jeopardy.team1Ids.length];
    return contestantById.get(id) ?? null;
  }, [jeopardy.team1Ids, jeopardy.team1TurnIdx, contestantById]);

  const activeT2Player = useMemo(() => {
    if (jeopardy.team2Ids.length === 0) return null;
    const id = jeopardy.team2Ids[jeopardy.team2TurnIdx % jeopardy.team2Ids.length];
    return contestantById.get(id) ?? null;
  }, [jeopardy.team2Ids, jeopardy.team2TurnIdx, contestantById]);

  const activeCategory =
    jeopardy.activeClue !== null ? board.categories[jeopardy.activeClue.catIndex] : null;
  const activeClueObj =
    jeopardy.activeClue !== null && activeCategory
      ? activeCategory.clues[jeopardy.activeClue.clueIndex]
      : null;

  // Immediately pause audio & video on the TV the instant anyone buzzes in
  const someoneBuzzedIn = Boolean(
    state.activeBuzzer ||
      jeopardy.activeClue?.buzzedTeam ||
      jeopardy.activeClue?.buzzedPlayerId
  );

  // Play / pause / resume / stop song preview on the viewer TV screen only
  const audioPlaying = Boolean(jeopardy.activeClue?.audioPlaying) && !someoneBuzzedIn;
  const audioPlayId = jeopardy.activeClue?.audioPlayId ?? 0;
  const audioMode = someoneBuzzedIn ? 'pause' : jeopardy.activeClue?.audioMode ?? 'play';
  const audioQuery = activeClueObj?.isAudioClue ? activeClueObj.audioQuery ?? '' : '';

  const videoPlaying = Boolean(jeopardy.activeClue?.videoPlaying) && !someoneBuzzedIn;
  const videoPlayId = jeopardy.activeClue?.videoPlayId ?? 0;
  const videoPlayingRef = useRef(videoPlaying);
  videoPlayingRef.current = videoPlaying;
  const [videoCurtainActive, setVideoCurtainActive] = useState(false);
  const [videoAutoPausedAtEnd, setVideoAutoPausedAtEnd] = useState(false);
  const videoHostRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<any>(null);
  const ytReadyRef = useRef<boolean>(false);
  const allowPastEndRef = useRef<boolean>(false);
  const initialVideoPlayIdRef = useRef<number>(videoPlayId);
  const videoClueInstanceKey =
    jeopardy.activeClue && activeClueObj?.isVideoClue && activeClueObj.youtubeId
      ? `${jeopardy.boardId}-${jeopardy.activeClue.catIndex}-${jeopardy.activeClue.clueIndex}-${activeClueObj.youtubeId}`
      : '';

  useEffect(() => {
    if (!videoClueInstanceKey) {
      setVideoCurtainActive(false);
      setVideoAutoPausedAtEnd(false);
      allowPastEndRef.current = false;
      return;
    }
    initialVideoPlayIdRef.current = videoPlayId;
    allowPastEndRef.current = false;
    setVideoAutoPausedAtEnd(false);
    setVideoCurtainActive(true);
    const timer = window.setTimeout(() => {
      setVideoCurtainActive(false);
    }, 2800);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoClueInstanceKey]);

  // Mount official YouTube IFrame Player API so pauseVideo() / playVideo() resume at exact timestamp
  useEffect(() => {
    if (!videoClueInstanceKey || !activeClueObj?.youtubeId || !videoHostRef.current) {
      return;
    }

    let cancelled = false;
    ytReadyRef.current = false;

    const mountTarget = document.createElement('div');
    mountTarget.className = 'h-full w-full';
    videoHostRef.current.innerHTML = '';
    videoHostRef.current.appendChild(mountTarget);

    const startSec =
      typeof activeClueObj.startSeconds === 'number' && activeClueObj.startSeconds >= 0
        ? Math.floor(activeClueObj.startSeconds)
        : 0;
    const endSec =
      typeof activeClueObj.endSeconds === 'number' && activeClueObj.endSeconds > startSec
        ? Math.floor(activeClueObj.endSeconds)
        : undefined;

    const createPlayer = () => {
      if (cancelled) return;
      const YTGlobal = (window as unknown as { YT?: any }).YT;
      if (!YTGlobal?.Player) return;

      ytPlayerRef.current = new YTGlobal.Player(mountTarget, {
        videoId: activeClueObj.youtubeId,
        width: '100%',
        height: '100%',
        playerVars: {
          autoplay: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          enablejsapi: 1,
          origin: window.location.origin,
          start: startSec,
        },
        events: {
          onReady: (event: any) => {
            if (cancelled) return;
            ytReadyRef.current = true;
            try {
              const iframe = event.target.getIframe?.();
              if (iframe) {
                iframe.style.width = '100%';
                iframe.style.height = '100%';
              }
              if (videoPlayingRef.current) {
                event.target.playVideo?.();
              } else {
                event.target.pauseVideo?.();
              }
            } catch {
              // ignore
            }
          },
        },
      });
    };

    const win = window as unknown as {
      YT?: any;
      onYouTubeIframeAPIReady?: () => void;
    };

    if (win.YT?.Player) {
      createPlayer();
    } else {
      const prevReady = win.onYouTubeIframeAPIReady;
      win.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        createPlayer();
      };
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
    }

    // Auto-pause cleanly at endSeconds on initial play; Resume play allows continuing past it
    const endCheckInterval = endSec
      ? window.setInterval(() => {
          if (cancelled || !ytReadyRef.current || !ytPlayerRef.current) return;
          if (allowPastEndRef.current || !videoPlayingRef.current) return;
          try {
            const cur = ytPlayerRef.current.getCurrentTime?.();
            if (typeof cur === 'number' && cur >= endSec) {
              allowPastEndRef.current = true;
              setVideoAutoPausedAtEnd(true);
              ytPlayerRef.current.pauseVideo?.();
            }
          } catch {
            // ignore
          }
        }, 250)
      : null;

    return () => {
      cancelled = true;
      ytReadyRef.current = false;
      if (endCheckInterval !== null) {
        window.clearInterval(endCheckInterval);
      }
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
      if (videoHostRef.current) {
        videoHostRef.current.innerHTML = '';
      }
    };
  }, [
    videoClueInstanceKey,
    activeClueObj?.youtubeId,
    activeClueObj?.startSeconds,
    activeClueObj?.endSeconds,
  ]);

  useEffect(() => {
    if (!videoClueInstanceKey || !ytReadyRef.current || !ytPlayerRef.current) return;
    try {
      if (videoPlaying) {
        if (videoPlayId !== initialVideoPlayIdRef.current) {
          allowPastEndRef.current = true;
          setVideoAutoPausedAtEnd(false);
        }
        ytPlayerRef.current.playVideo?.();
      } else {
        ytPlayerRef.current.pauseVideo?.();
      }
    } catch {
      // ignore
    }
  }, [videoPlaying, videoPlayId, videoClueInstanceKey]);

  useEffect(() => {
    if (someoneBuzzedIn) {
      pauseSongPreview();
      return;
    }
    if (audioPlaying && audioQuery) {
      if (audioMode === 'resume') {
        void resumeSongPreview(audioQuery);
      } else {
        void playSongPreview(audioQuery, undefined, 15);
      }
    } else if (audioMode === 'pause') {
      pauseSongPreview();
    } else {
      stopSongPreview();
    }
  }, [someoneBuzzedIn, audioPlaying, audioPlayId, audioMode, audioQuery]);

  // Always stop & reset audio when switching clues or leaving the game
  useEffect(() => {
    return () => {
      stopSongPreview();
    };
  }, [audioQuery]);

  const isDailyDoubleSplash =
    Boolean(activeClueObj?.isDailyDouble) && !jeopardy.activeClue?.dailyDoubleRevealed;

  const buzzedPlayer =
    jeopardy.activeClue?.buzzedPlayerId
      ? contestantById.get(jeopardy.activeClue.buzzedPlayerId) ?? null
      : null;

  const isSingles = jeopardy.playMode === 'singles';

  const singlePlayers = useMemo(
    () =>
      jeopardy.singlePlayerIds
        .map((id) => contestantById.get(id))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
    [jeopardy.singlePlayerIds, contestantById]
  );

  const activeControlPlayerId =
    jeopardy.boardControlPlayerId && jeopardy.singlePlayerIds.includes(jeopardy.boardControlPlayerId)
      ? jeopardy.boardControlPlayerId
      : jeopardy.singlePlayerIds[0] ?? null;

  const activeControlPlayer = activeControlPlayerId
    ? contestantById.get(activeControlPlayerId) ?? null
    : null;

  const reboundTeamNum: 1 | 2 | null =
    !isSingles &&
    jeopardy.activeClue?.isRebound &&
    jeopardy.activeClue.lockedOutTeams.length === 1
      ? jeopardy.activeClue.lockedOutTeams[0] === 1
        ? 2
        : 1
      : null;

  const reboundSingleNames = useMemo(() => {
    if (!isSingles || !jeopardy.activeClue?.isRebound) return [];
    const locked = jeopardy.activeClue.lockedOutPlayerIds;
    return jeopardy.singlePlayerIds
      .filter((id) => !locked.includes(id))
      .map((id) => contestantById.get(id)?.name ?? id);
  }, [isSingles, jeopardy.activeClue, jeopardy.singlePlayerIds, contestantById]);

  const singleGridClass =
    singlePlayers.length <= 1
      ? 'grid-cols-1 max-w-md'
      : singlePlayers.length === 2
      ? 'grid-cols-2 max-w-3xl'
      : singlePlayers.length === 3
      ? 'grid-cols-3 max-w-5xl'
      : singlePlayers.length === 4
      ? 'grid-cols-2 md:grid-cols-4 max-w-6xl'
      : 'grid-cols-2 md:grid-cols-5 max-w-7xl';

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-2 px-4 py-1 select-none">
      {/* === SCOREBOARD HEADER: SINGLE PLAYERS (1-5) OR TEAM ONE VS. TEAM TWO === */}
      {isSingles ? (
        <div className="flex w-full max-w-7xl flex-col items-center gap-1.5">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <Crown className="h-4 w-4 text-[#F5C542]" />
              <h1 className="font-display text-lg font-black tracking-wide text-gold-gradient xl:text-2xl">
                JEOPARDY!
              </h1>
            </div>
            <p className="text-[10px] font-bold tracking-widest text-slate-300 uppercase">
              {board.title} • {remainingClues} Left
            </p>
          </div>

          <div className={`grid w-full gap-2 ${singleGridClass}`}>
            {singlePlayers.length === 0 ? (
              <div className="rounded-2xl border border-white/15 bg-[#070A1A]/85 px-4 py-2 text-center text-xs font-bold text-slate-400">
                No single players selected yet
              </div>
            ) : (
              singlePlayers.map((player) => {
                const score = jeopardy.singleScores[player.id] ?? 0;
                const hasControl = activeControlPlayerId === player.id;
                return (
                  <div
                    key={player.id}
                    className={`rounded-2xl border-2 px-3 py-1.5 transition-all duration-300 ${
                      hasControl
                        ? 'border-[#FFE28A] bg-gradient-to-b from-[#1A3594]/90 to-[#070A1A]/95 shadow-[0_0_24px_rgba(245,197,66,0.35)]'
                        : 'border-white/20 bg-[#070A1A]/85'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-black tracking-wide text-white uppercase md:text-sm">
                            {player.avatar} {player.name}
                          </span>
                        </div>
                        {hasControl && (
                          <span className="mt-0.5 inline-block rounded bg-[#F5C542] px-1.5 py-0.5 text-[8px] font-black tracking-wider text-[#0B1026] uppercase">
                            CONTROL
                          </span>
                        )}
                      </div>
                      <span
                        className={`font-mono-score shrink-0 text-xl font-black xl:text-2xl ${
                          score < 0 ? 'text-red-400' : 'text-[#F5C542]'
                        }`}
                      >
                        {formatDollar(score)}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="grid w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3">
          {/* Team One Card */}
          <div
            className={`rounded-2xl border-2 px-4 py-1.5 transition-all duration-300 ${
              jeopardy.boardControl === 1
                ? 'border-[#FFE28A] bg-gradient-to-r from-[#C81D25]/45 via-[#142568]/90 to-[#070A1A]/95 shadow-[0_0_24px_rgba(245,197,66,0.35)]'
                : 'border-[#C81D25]/45 bg-[#070A1A]/85'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-black tracking-wide text-white uppercase md:text-base">
                    🔴 {jeopardy.team1Name}
                  </span>
                  {jeopardy.boardControl === 1 && (
                    <span className="shrink-0 rounded bg-[#F5C542] px-1.5 py-0.5 text-[9px] font-black tracking-wider text-[#0B1026] uppercase">
                      BOARD CONTROL
                    </span>
                  )}
                </div>
                {activeT1Player && (
                  <p className="mt-0.5 truncate text-[11px] font-bold text-[#FFE28A]">
                    Up: {activeT1Player.name}
                  </p>
                )}
              </div>
              <span
                className={`font-mono-score text-2xl font-black xl:text-3xl ${
                  jeopardy.team1Score < 0 ? 'text-red-400' : 'text-[#F5C542]'
                }`}
              >
                {formatDollar(jeopardy.team1Score)}
              </span>
            </div>
          </div>

          {/* Center Title & Remaining Clues */}
          <div className="flex flex-col items-center text-center">
            <div className="flex items-center gap-1.5">
              <Crown className="h-4 w-4 text-[#F5C542]" />
              <h1 className="font-display text-lg font-black tracking-wide text-gold-gradient xl:text-2xl">
                JEOPARDY!
              </h1>
            </div>
            <p className="text-[10px] font-bold tracking-widest text-slate-300 uppercase">
              {board.title} • {remainingClues} Left
            </p>
          </div>

          {/* Team Two Card */}
          <div
            className={`rounded-2xl border-2 px-4 py-1.5 transition-all duration-300 ${
              jeopardy.boardControl === 2
                ? 'border-[#FFE28A] bg-gradient-to-l from-[#1B7A4E]/45 via-[#142568]/90 to-[#070A1A]/95 shadow-[0_0_24px_rgba(245,197,66,0.35)]'
                : 'border-[#1B7A4E]/45 bg-[#070A1A]/85'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`font-mono-score text-2xl font-black xl:text-3xl ${
                  jeopardy.team2Score < 0 ? 'text-red-400' : 'text-[#F5C542]'
                }`}
              >
                {formatDollar(jeopardy.team2Score)}
              </span>
              <div className="min-w-0 text-right">
                <div className="flex items-center justify-end gap-2">
                  {jeopardy.boardControl === 2 && (
                    <span className="shrink-0 rounded bg-[#F5C542] px-1.5 py-0.5 text-[9px] font-black tracking-wider text-[#0B1026] uppercase">
                      BOARD CONTROL
                    </span>
                  )}
                  <span className="truncate text-sm font-black tracking-wide text-white uppercase md:text-base">
                    {jeopardy.team2Name} 🟢
                  </span>
                </div>
                {activeT2Player && (
                  <p className="mt-0.5 truncate text-[11px] font-bold text-emerald-300">
                    Up: {activeT2Player.name}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Match Champion Banner (when finished on main board) */}
      {jeopardy.matchFinished && jeopardy.winnerBanner && !jeopardy.finalJeopardy.active && (
        <div className="flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E] via-[#25A168] to-[#1B7A4E] px-7 py-1.5 shadow-[0_0_35px_rgba(37,161,104,0.75)] animate-strike-pop">
          <Trophy className="h-5 w-5 text-[#FFE28A]" />
          <span className="text-sm font-black tracking-wide text-white uppercase md:text-base">
            {jeopardy.winnerBanner}
          </span>
        </div>
      )}

      {/* === DYNAMIC COLUMNS × ROWS GLOWING BLUE/GOLD CLUE BOARD === */}
      <div
        className="grid w-full max-w-7xl gap-1.5 rounded-3xl border-4 border-[#F5C542]/80 bg-[#050816] p-2 shadow-[0_0_55px_rgba(37,99,235,0.28),0_0_25px_rgba(245,197,66,0.18)]"
        style={{ gridTemplateColumns: `repeat(${visibleCategories.length}, minmax(0, 1fr))` }}
      >
        {/* Category Headers */}
        {visibleCategories.map((cat, catIdx) => (
          <div
            key={`cat-${catIdx}`}
            className="flex min-h-[48px] xl:min-h-[60px] items-center justify-center rounded-xl border-2 border-[#F5C542]/60 bg-gradient-to-b from-[#1A3594] via-[#10256E] to-[#0A184C] px-2 py-1 text-center shadow-[inset_0_2px_12px_rgba(255,255,255,0.16)]"
          >
            <span className="text-[11px] font-black leading-tight tracking-wide text-white uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)] md:text-xs xl:text-base">
              {cat.title}
            </span>
          </div>
        ))}

        {/* Clue Value Rows */}
        {visibleRowIndices.map((rowIdx) =>
          visibleCategories.map((cat, catIdx) => {
            const clue = cat.clues[rowIdx];
            const key = clueKey(catIdx, rowIdx);
            const isAnswered = jeopardy.answeredKeys.includes(key);

            return (
              <div
                key={key}
                className={`flex min-h-[54px] xl:min-h-[68px] items-center justify-center rounded-xl border-2 transition-all duration-300 ${
                  isAnswered
                    ? 'border-white/5 bg-[#070C20]/70 opacity-30'
                    : 'border-[#3B82F6]/45 bg-gradient-to-b from-[#15349C] via-[#0E2475] to-[#091752] shadow-[inset_0_2px_10px_rgba(147,197,253,0.18),0_4px_14px_rgba(0,0,0,0.5)]'
                }`}
              >
                {!isAnswered && clue && (
                  <span className="font-mono-score text-2xl font-black tracking-tight text-[#F5C542] drop-shadow-[0_3px_8px_rgba(0,0,0,0.85)] md:text-3xl xl:text-4xl">
                    ${clue.value}
                  </span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* === DRAMATIC FULL-SCREEN CLUE OVERLAY === */}
      {jeopardy.activeClue && activeCategory && activeClueObj && !jeopardy.finalJeopardy.active && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#05091C]/92 p-5 backdrop-blur-md">
          {isDailyDoubleSplash ? (
            /* Daily Double Golden Spotlight Animation */
            <div className="relative flex w-full max-w-4xl flex-col items-center justify-center overflow-hidden rounded-[2.5rem] border-4 border-[#FFE28A] bg-gradient-to-br from-[#1C2A6B] via-[#0B1026] to-[#3A1E08] px-10 py-14 text-center shadow-[0_0_120px_rgba(245,197,66,0.65)] animate-strike-pop">
              <div className="spotlight-beam spotlight-sweep absolute inset-0" />
              <div className="relative z-10 flex flex-col items-center gap-5">
                <div className="flex items-center gap-3 text-[#FFE28A]">
                  <Star className="h-9 w-9 fill-current animate-spin" style={{ animationDuration: '6s' }} />
                  <Sparkles className="h-11 w-11 animate-pulse" />
                  <Star className="h-9 w-9 fill-current animate-spin" style={{ animationDuration: '6s' }} />
                </div>
                <p className="text-base font-extrabold tracking-[0.35em] text-[#FFE28A] uppercase">
                  {activeCategory.title} •{' '}
                  {isSingles
                    ? activeControlPlayer?.name ?? 'Player'
                    : jeopardy.boardControl === 1
                    ? jeopardy.team1Name
                    : jeopardy.team2Name}
                </p>
                <h2 className="font-display text-6xl font-black tracking-wider text-gold-gradient drop-shadow-[0_6px_24px_rgba(245,197,66,0.5)] md:text-7xl">
                  DAILY DOUBLE!
                </h2>
                <div className="rounded-2xl border-2 border-[#F5C542]/70 bg-[#070A1A]/85 px-8 py-3">
                  <span className="text-sm font-bold tracking-[0.2em] text-slate-300 uppercase">
                    Wager:{' '}
                  </span>
                  <span className="font-mono-score text-3xl font-black text-[#F5C542]">
                    ${jeopardy.activeClue.dailyDoubleWager ?? activeClueObj.value}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            /* Standard / Rebound / Daily Double Clue Stage */
            <div
              className={`relative flex max-h-[90dvh] w-full max-w-5xl flex-col items-center justify-between overflow-y-auto rounded-[2.25rem] border-4 px-8 py-7 text-center shadow-[0_0_100px_rgba(29,78,216,0.55)] animate-strike-pop xl:px-10 xl:py-9 ${
                activeClueObj.isDailyDouble
                  ? 'border-[#FFE28A] bg-gradient-to-b from-[#1A2F7A] via-[#0F1E57] to-[#081036]'
                  : jeopardy.activeClue.isRebound
                  ? 'border-[#E62E38] bg-gradient-to-b from-[#2B1554] via-[#131E63] to-[#08123F]'
                  : 'border-[#F5C542] bg-gradient-to-b from-[#1636A8] via-[#0D2375] to-[#08164F]'
              }`}
            >
              {/* Category & Dollar Value Pill */}
              <div className="mb-3 flex flex-wrap items-center justify-center gap-3">
                <span className="rounded-full border border-[#F5C542]/60 bg-[#070A1A]/75 px-5 py-1.5 text-sm font-extrabold tracking-[0.2em] text-[#FFE28A] uppercase md:text-base">
                  {activeCategory.title}
                </span>
                <span className="rounded-full bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-5 py-1.5 font-mono-score text-lg font-black text-[#0B1026] shadow-lg md:text-xl">
                  {activeClueObj.isDailyDouble
                    ? `DAILY DOUBLE • $${jeopardy.activeClue.dailyDoubleWager ?? activeClueObj.value}`
                    : `$${activeClueObj.value}`}
                </span>
                {activeClueObj.isAudioClue && (
                  <span
                    className={`rounded-full border px-4 py-1.5 text-xs font-black tracking-[0.2em] uppercase ${
                      audioPlaying
                        ? 'animate-pulse border-emerald-300 bg-emerald-500/30 text-emerald-100'
                        : 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                    }`}
                  >
                    {audioPlaying ? '🎵 Now Playing...' : '🎵 Audio Clue'}
                  </span>
                )}
                {activeClueObj.isVideoClue && (
                  <span
                    className={`rounded-full border px-4 py-1.5 text-xs font-black tracking-[0.2em] uppercase ${
                      videoPlaying
                        ? 'animate-pulse border-rose-300 bg-rose-500/30 text-rose-100'
                        : 'border-rose-400/60 bg-rose-500/20 text-rose-200'
                    }`}
                  >
                    {videoPlaying ? '🎬 Clip Playing...' : '🎬 Video Clue'}
                  </span>
                )}
              </div>

              {/* Live Buzzer / Rebound / Result Status Banner */}
              {!jeopardy.activeClue.revealed && (
                <div className="mb-3">
                  {jeopardy.activeClue.buzzedTeam || (isSingles && jeopardy.activeClue.buzzedPlayerId) ? (
                    <div className="inline-flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-6 py-1.5 text-[#0B1026] shadow-lg animate-pulse">
                      <Zap className="h-5 w-5 fill-current" />
                      <span className="text-sm font-black tracking-wider uppercase md:text-base">
                        {isSingles
                          ? `${buzzedPlayer?.avatar ?? '⚡'} ${buzzedPlayer?.name ?? 'PLAYER'} BUZZED IN!`
                          : `${
                              jeopardy.activeClue.buzzedTeam === 1
                                ? `🔴 ${jeopardy.team1Name}`
                                : `🟢 ${jeopardy.team2Name}`
                            }${buzzedPlayer ? ` (${buzzedPlayer.name})` : ''} BUZZED IN!`}
                      </span>
                    </div>
                  ) : jeopardy.activeClue.isRebound && (reboundTeamNum || (isSingles && reboundSingleNames.length > 0)) ? (
                    <div className="inline-flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#C81D25] via-[#E62E38] to-[#C81D25] px-6 py-1.5 text-white shadow-[0_0_30px_rgba(230,46,56,0.85)] animate-pulse">
                      <Flame className="h-5 w-5 text-[#FFE28A]" />
                      <span className="text-sm font-black tracking-wider uppercase md:text-base">
                        {isSingles
                          ? `⚡ REBOUND! ${
                              reboundSingleNames.length === 1
                                ? reboundSingleNames[0]
                                : `${reboundSingleNames.length} PLAYERS`
                            } CAN STEAL FOR $${activeClueObj.value}!`
                          : `⚡ REBOUND! ${reboundTeamNum === 1 ? jeopardy.team1Name : jeopardy.team2Name} CAN STEAL FOR $${activeClueObj.value}!`}
                      </span>
                    </div>
                  ) : activeClueObj.isDailyDouble ? (
                    <div className="inline-flex items-center gap-2 rounded-full border border-[#FFE28A]/60 bg-[#070A1A]/80 px-5 py-1 text-xs font-extrabold tracking-widest text-[#FFE28A] uppercase">
                      <Star className="h-4 w-4 fill-current" />
                      {isSingles
                        ? activeControlPlayer?.name ?? 'Player'
                        : jeopardy.boardControl === 1
                        ? jeopardy.team1Name
                        : jeopardy.team2Name}{' '}
                      — Daily Double Attempt
                    </div>
                  ) : jeopardy.buzzerMode === 'strict-podium' && !jeopardy.activeClue.buzzersArmed ? (
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#070A1A]/75 px-5 py-1 text-xs font-bold tracking-widest text-blue-200 uppercase">
                      <Mic className="h-4 w-4 text-[#F5C542]" />
                      Listen to the clue — Waiting for Host to Arm Buzzers...
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-full border-2 border-[#25A168] bg-[#1B7A4E]/35 px-6 py-1 text-xs font-black tracking-[0.2em] text-emerald-200 uppercase animate-pulse">
                      <Zap className="h-4 w-4 text-[#F5C542]" />
                      BUZZERS ARMED — BUZZ IN NOW!
                    </div>
                  )}
                </div>
              )}

              {/* Embedded YouTube Clip Player (official YT.Player API so Resume play continues seamlessly) */}
              {activeClueObj.isVideoClue && activeClueObj.youtubeId && (
                <div className="my-2 w-full max-w-3xl overflow-hidden rounded-2xl border-2 border-[#F5C542]/70 bg-black shadow-[0_0_50px_rgba(0,0,0,0.7)]">
                  <div className="relative aspect-video w-full overflow-hidden bg-black">
                    <div ref={videoHostRef} className="h-full w-full" />
                    {/* Permanent top spoiler shield: always hides YouTube's title bar */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-[17%] items-center justify-center bg-gradient-to-b from-[#040717] via-[#040717] to-[#040717]/0">
                      <span className="rounded-full border border-[#F5C542]/45 bg-[#040717]/90 px-4 py-1 text-[11px] font-black tracking-[0.22em] text-[#FFE28A] uppercase shadow">
                        🎬 Name That Movie
                      </span>
                    </div>
                    {/* Paused overlay (iframe stays mounted underneath to preserve playback timestamp) */}
                    {(!videoPlaying || videoAutoPausedAtEnd) && (
                      <div className="pointer-events-none absolute inset-0 z-15 flex flex-col items-center justify-center gap-2 bg-[#040717]/80 backdrop-blur-[2px]">
                        <span className="text-4xl">⏸️</span>
                        <p className="text-sm font-black tracking-[0.2em] text-[#FFE28A] uppercase">
                          Video Paused
                        </p>
                        <p className="text-xs text-slate-300">
                          Click Resume play on Host to continue
                        </p>
                      </div>
                    )}
                    {/* Brief loading curtain: hides initial thumbnail/title flash while buffering */}
                    <div
                      className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-gradient-to-b from-[#081036] via-[#060C28] to-[#040717] transition-opacity duration-500 ${
                        videoCurtainActive ? 'opacity-100' : 'opacity-0'
                      }`}
                    >
                      <span className="text-4xl animate-pulse">🎬</span>
                      <p className="text-sm font-black tracking-[0.22em] text-[#FFE28A] uppercase">
                        Starting Mystery Clip...
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Giant Legible Clue Text */}
              <p
                className={`my-2 max-w-4xl font-display font-bold leading-snug text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.65)] ${
                  activeClueObj.isVideoClue
                    ? 'text-xl md:text-2xl xl:text-3xl'
                    : 'my-3 text-2xl md:text-4xl xl:text-5xl'
                }`}
              >
                {activeClueObj.clue}
              </p>

              {/* Dramatic Answer Revealed Banner */}
              {jeopardy.activeClue.revealed && (
                <div className="mt-4 w-full max-w-3xl rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E] via-[#25A168] to-[#1B7A4E] px-6 py-4 shadow-[0_0_45px_rgba(37,161,104,0.65)] animate-strike-pop">
                  <p className="text-xs font-extrabold tracking-[0.28em] text-[#FFE28A] uppercase">
                    {jeopardy.activeClue.resultBanner || 'CORRECT RESPONSE'}
                  </p>
                  <p className="mt-1 text-xl font-black text-white md:text-3xl">
                    {activeClueObj.answer}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* === FINAL JEOPARDY FULL-SCREEN STAGE === */}
      {jeopardy.finalJeopardy.active && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#040717]/95 p-5 backdrop-blur-lg">
          <div className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col items-center justify-center overflow-y-auto rounded-[2.25rem] border-4 border-[#FFE28A] bg-gradient-to-b from-[#162C85] via-[#0B1854] to-[#060C2E] px-8 py-9 text-center shadow-[0_0_120px_rgba(245,197,66,0.45)] animate-strike-pop">
            <div className="spotlight-beam spotlight-sweep absolute inset-0" />
            <div className="relative z-10 flex w-full flex-col items-center">
              <div className="mb-3 flex items-center gap-2 rounded-full border border-[#F5C542] bg-[#070A1A]/80 px-5 py-1.5">
                <Crown className="h-5 w-5 text-[#F5C542]" />
                <span className="text-xs font-black tracking-[0.3em] text-[#FFE28A] uppercase">
                  FINAL JEOPARDY!
                </span>
              </div>

              <h2 className="font-display text-3xl font-black tracking-wide text-gold-gradient md:text-5xl">
                {board.finalJeopardy.category}
              </h2>

              {jeopardy.finalJeopardy.stage === 'category' && (
                <p className="mt-6 text-xl font-semibold tracking-wider text-blue-100/80 uppercase">
                  {isSingles
                    ? 'Players: Lock in your Final Jeopardy wagers now!'
                    : 'Teams: Lock in your Final Jeopardy wagers now!'}
                </p>
              )}

              {(jeopardy.finalJeopardy.stage === 'clue' ||
                jeopardy.finalJeopardy.stage === 'answer') && (
                <p className="mt-5 max-w-4xl font-display text-2xl font-bold leading-snug text-white drop-shadow md:text-4xl">
                  {board.finalJeopardy.clue}
                </p>
              )}

              {jeopardy.finalJeopardy.stage === 'answer' && (
                <div className="mt-5 w-full max-w-3xl rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E] via-[#25A168] to-[#1B7A4E] px-6 py-4 shadow-[0_0_45px_rgba(37,161,104,0.7)] animate-strike-pop">
                  <p className="text-xs font-extrabold tracking-[0.28em] text-[#FFE28A] uppercase">
                    FINAL JEOPARDY ANSWER
                  </p>
                  <p className="mt-1 text-xl font-black text-white md:text-3xl">
                    {board.finalJeopardy.answer}
                  </p>
                </div>
              )}

              {/* Live Final Jeopardy Score Comparison */}
              {isSingles ? (
                <div className={`mt-5 grid w-full gap-3 ${singleGridClass}`}>
                  {singlePlayers.map((player) => {
                    const score = jeopardy.singleScores[player.id] ?? 0;
                    const wager = jeopardy.finalJeopardy.singleWagers[player.id] ?? 0;
                    const graded = jeopardy.finalJeopardy.singleGraded[player.id] ?? null;
                    return (
                      <div
                        key={player.id}
                        className="rounded-2xl border border-[#F5C542]/45 bg-[#070A1A]/85 px-4 py-3"
                      >
                        <p className="truncate text-xs font-black text-blue-200 uppercase">
                          {player.avatar} {player.name}
                        </p>
                        <p className="font-mono-score text-3xl font-black text-[#F5C542]">
                          {formatDollar(score)}
                        </p>
                        {graded && (
                          <p
                            className={`mt-1 text-xs font-black uppercase ${
                              graded === 'correct' ? 'text-emerald-400' : 'text-red-400'
                            }`}
                          >
                            {graded === 'correct' ? `✅ +$${wager}` : `❌ -$${wager}`}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 grid w-full max-w-3xl grid-cols-2 gap-4">
                  <div className="rounded-2xl border border-[#C81D25]/60 bg-[#070A1A]/85 px-4 py-3">
                    <p className="text-xs font-black text-red-300 uppercase">🔴 {jeopardy.team1Name}</p>
                    <p className="font-mono-score text-3xl font-black text-[#F5C542]">
                      {formatDollar(jeopardy.team1Score)}
                    </p>
                    {jeopardy.finalJeopardy.team1Graded && (
                      <p
                        className={`mt-1 text-xs font-black uppercase ${
                          jeopardy.finalJeopardy.team1Graded === 'correct'
                            ? 'text-emerald-400'
                            : 'text-red-400'
                        }`}
                      >
                        {jeopardy.finalJeopardy.team1Graded === 'correct'
                          ? `✅ +$${jeopardy.finalJeopardy.team1Wager}`
                          : `❌ -$${jeopardy.finalJeopardy.team1Wager}`}
                      </p>
                    )}
                  </div>
                  <div className="rounded-2xl border border-[#1B7A4E]/60 bg-[#070A1A]/85 px-4 py-3">
                    <p className="text-xs font-black text-emerald-300 uppercase">🟢 {jeopardy.team2Name}</p>
                    <p className="font-mono-score text-3xl font-black text-[#F5C542]">
                      {formatDollar(jeopardy.team2Score)}
                    </p>
                    {jeopardy.finalJeopardy.team2Graded && (
                      <p
                        className={`mt-1 text-xs font-black uppercase ${
                          jeopardy.finalJeopardy.team2Graded === 'correct'
                            ? 'text-emerald-400'
                            : 'text-red-400'
                        }`}
                      >
                        {jeopardy.finalJeopardy.team2Graded === 'correct'
                          ? `✅ +$${jeopardy.finalJeopardy.team2Wager}`
                          : `❌ -$${jeopardy.finalJeopardy.team2Wager}`}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Automatic +5 Night Total Champion Banner */}
              {jeopardy.matchFinished && jeopardy.winnerBanner && (
                <div className="mt-5 flex items-center gap-3 rounded-2xl border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-3 text-[#0B1026] shadow-[0_0_40px_rgba(245,197,66,0.7)] animate-strike-pop">
                  <Trophy className="h-7 w-7 shrink-0" />
                  <span className="text-base font-black tracking-wide uppercase md:text-lg">
                    {jeopardy.winnerBanner}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
