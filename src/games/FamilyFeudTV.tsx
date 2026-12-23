import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crown,
  Flame,
  Mic,
  Sparkles,
  Swords,
  Timer,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
import {
  FAMILY_FEUD_ROUNDS,
  FAST_MONEY_SETS,
  type FastMoneySet,
  type FeudRound,
} from '../data/familyFeud';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export type FeudPhase =
  | 'setup'
  | 'faceoff'
  | 'play-or-pass'
  | 'play'
  | 'steal'
  | 'round-end'
  | 'sudden-death'
  | 'fast-money';

export type FeudTeamKey = 'team1' | 'team2';

export type FaceOffQuestionState = 'hidden' | 'spotlight' | 'normal';

export interface FastMoneyRow {
  p1Text: string;
  p1Points: number;
  p1Revealed: boolean;
  p2Text: string;
  p2Points: number;
  p2Revealed: boolean;
}

export interface FeudGameData {
  phase: FeudPhase;
  team1Name: string;
  team2Name: string;
  team1PlayerIds: string[];
  team2PlayerIds: string[];
  team1Score: number;
  team2Score: number;
  targetScore: number;
  nightPointsWorth?: number;
  nightTotalAwarded: boolean;

  roundNumber: number;
  roundId: string;
  usedRoundIds: string[];
  multiplier: 1 | 2 | 3;
  revealedIndices: number[];
  unclaimedRevealedIndices: number[];
  roundBank: number;
  strikes: number;
  strikeOverlayId: number;
  strikeOverlayCount: number;
  roundWinnerTeam: FeudTeamKey | null;
  roundResultMessage: string;

  strictFaceOffBuzzer: boolean;
  faceOffQuestionState: FaceOffQuestionState;
  faceOffTeam1PlayerId: string | null;
  faceOffTeam2PlayerId: string | null;
  faceOffFirstTeam: FeudTeamKey | null;
  faceOffFirstRank: number | null; // 0-based index, or -1 if missed
  faceOffSecondRank: number | null; // 0-based index, or -1 if missed
  faceOffWinnerTeam: FeudTeamKey | null;

  controllingTeam: FeudTeamKey | null;
  currentTurnIndex: number;

  fastMoneySetId: string;
  fastMoneyPlayer1Id: string | null;
  fastMoneyPlayer2Id: string | null;
  fastMoneyActivePlayer: 1 | 2;
  fastMoneyHideP1: boolean;
  fastMoneyRows: FastMoneyRow[];
  fastMoneyTimerSeconds: number;
  fastMoneyTimerRunning: boolean;
  fastMoneyTimerEndsAt: number | null;
  fastMoneyGoal: number;
  fastMoneyDuplicateId: number;
}

export function getMultiplierForRound(roundNumber: number): 1 | 2 | 3 {
  if (roundNumber <= 2) return 1;
  if (roundNumber === 3) return 2;
  return 3;
}

export function createEmptyFastMoneyRows(): FastMoneyRow[] {
  return Array.from({ length: 5 }, () => ({
    p1Text: '',
    p1Points: 0,
    p1Revealed: false,
    p2Text: '',
    p2Points: 0,
    p2Revealed: false,
  }));
}

export function createDefaultFeudData(): FeudGameData {
  return {
    phase: 'setup',
    team1Name: 'Team One',
    team2Name: 'Team Two',
    team1PlayerIds: [],
    team2PlayerIds: [],
    team1Score: 0,
    team2Score: 0,
    targetScore: 300,
    nightTotalAwarded: false,

    roundNumber: 1,
    roundId: FAMILY_FEUD_ROUNDS[0].id,
    usedRoundIds: [FAMILY_FEUD_ROUNDS[0].id],
    multiplier: 1,
    revealedIndices: [],
    unclaimedRevealedIndices: [],
    roundBank: 0,
    strikes: 0,
    strikeOverlayId: 0,
    strikeOverlayCount: 0,
    roundWinnerTeam: null,
    roundResultMessage: '',

    strictFaceOffBuzzer: true,
    faceOffQuestionState: 'hidden',
    faceOffTeam1PlayerId: null,
    faceOffTeam2PlayerId: null,
    faceOffFirstTeam: null,
    faceOffFirstRank: null,
    faceOffSecondRank: null,
    faceOffWinnerTeam: null,

    controllingTeam: null,
    currentTurnIndex: 0,

    fastMoneySetId: FAST_MONEY_SETS[0].id,
    fastMoneyPlayer1Id: null,
    fastMoneyPlayer2Id: null,
    fastMoneyActivePlayer: 1,
    fastMoneyHideP1: false,
    fastMoneyRows: createEmptyFastMoneyRows(),
    fastMoneyTimerSeconds: 20,
    fastMoneyTimerRunning: false,
    fastMoneyTimerEndsAt: null,
    fastMoneyGoal: 200,
    fastMoneyDuplicateId: 0,
  };
}

export function getFeudData(gameData: Record<string, any>): FeudGameData {
  const defaults = createDefaultFeudData();
  const raw = gameData?.feud;
  if (!raw) return defaults;
  return {
    ...defaults,
    ...raw,
    team1PlayerIds: Array.isArray(raw.team1PlayerIds) ? raw.team1PlayerIds : [],
    team2PlayerIds: Array.isArray(raw.team2PlayerIds) ? raw.team2PlayerIds : [],
    usedRoundIds: Array.isArray(raw.usedRoundIds) ? raw.usedRoundIds : defaults.usedRoundIds,
    revealedIndices: Array.isArray(raw.revealedIndices) ? raw.revealedIndices : [],
    unclaimedRevealedIndices: Array.isArray(raw.unclaimedRevealedIndices)
      ? raw.unclaimedRevealedIndices
      : [],
    fastMoneyRows:
      Array.isArray(raw.fastMoneyRows) && raw.fastMoneyRows.length === 5
        ? raw.fastMoneyRows
        : defaults.fastMoneyRows,
  };
}

export const FamilyFeudTV: React.FC<GameViewProps> = ({ state }) => {
  const feud = useMemo(() => getFeudData(state.gameData), [state.gameData]);

  const currentRound: FeudRound = useMemo(
    () => FAMILY_FEUD_ROUNDS.find((r) => r.id === feud.roundId) ?? FAMILY_FEUD_ROUNDS[0],
    [feud.roundId]
  );

  const currentFastMoneySet: FastMoneySet = useMemo(
    () => FAST_MONEY_SETS.find((s) => s.id === feud.fastMoneySetId) ?? FAST_MONEY_SETS[0],
    [feud.fastMoneySetId]
  );

  const contestantById = useMemo(() => {
    const map = new Map(state.contestants.map((c) => [c.id, c]));
    return map;
  }, [state.contestants]);

  const getPlayerLabel = (id: string | null, fallback: string) => {
    if (!id) return fallback;
    const c = contestantById.get(id);
    return c ? c.name : fallback;
  };

  // Giant X / XX / XXX overlay trigger
  const [visibleStrikeCount, setVisibleStrikeCount] = useState<number>(0);

  useEffect(() => {
    if (feud.strikeOverlayId > 0 && feud.strikeOverlayCount > 0) {
      setVisibleStrikeCount(feud.strikeOverlayCount);
      const timer = window.setTimeout(() => {
        setVisibleStrikeCount(0);
      }, 1900);
      return () => window.clearTimeout(timer);
    }
  }, [feud.strikeOverlayId, feud.strikeOverlayCount]);

  // Fast Money Duplicate "UH-OH!" overlay trigger
  const [showDuplicateBanner, setShowDuplicateBanner] = useState<boolean>(false);

  useEffect(() => {
    if (feud.fastMoneyDuplicateId > 0) {
      setShowDuplicateBanner(true);
      const timer = window.setTimeout(() => {
        setShowDuplicateBanner(false);
      }, 2000);
      return () => window.clearTimeout(timer);
    }
  }, [feud.fastMoneyDuplicateId]);

  // Synced Fast Money countdown display
  const [displaySeconds, setDisplaySeconds] = useState<number>(feud.fastMoneyTimerSeconds);

  useEffect(() => {
    if (!feud.fastMoneyTimerRunning || !feud.fastMoneyTimerEndsAt) {
      setDisplaySeconds(feud.fastMoneyTimerSeconds);
      return;
    }
    const updateTick = () => {
      const remaining = Math.max(0, Math.ceil((feud.fastMoneyTimerEndsAt! - Date.now()) / 1000));
      setDisplaySeconds(remaining);
    };
    updateTick();
    const interval = window.setInterval(updateTick, 150);
    return () => window.clearInterval(interval);
  }, [feud.fastMoneyTimerRunning, feud.fastMoneyTimerEndsAt, feud.fastMoneyTimerSeconds]);

  const fastMoneyTotals = useMemo(() => {
    const p1 = feud.fastMoneyRows.reduce(
      (sum, row) => sum + (row.p1Revealed ? Number(row.p1Points) || 0 : 0),
      0
    );
    const p2 = feud.fastMoneyRows.reduce(
      (sum, row) => sum + (row.p2Revealed ? Number(row.p2Points) || 0 : 0),
      0
    );
    return { p1, p2, combined: p1 + p2 };
  }, [feud.fastMoneyRows]);

  const matchWinnerTeam: FeudTeamKey | null = useMemo(() => {
    if (feud.team1Score >= feud.targetScore && feud.team1Score > feud.team2Score) return 'team1';
    if (feud.team2Score >= feud.targetScore && feud.team2Score > feud.team1Score) return 'team2';
    return null;
  }, [feud.team1Score, feud.team2Score, feud.targetScore]);

  const activePlayerUp = useMemo(() => {
    if (feud.phase !== 'play' || !feud.controllingTeam) return null;
    const roster =
      feud.controllingTeam === 'team1' ? feud.team1PlayerIds : feud.team2PlayerIds;
    if (roster.length === 0) return null;
    const id = roster[feud.currentTurnIndex % roster.length];
    return contestantById.get(id) ?? null;
  }, [
    feud.phase,
    feud.controllingTeam,
    feud.team1PlayerIds,
    feud.team2PlayerIds,
    feud.currentTurnIndex,
    contestantById,
  ]);

  const stealingTeamKey: FeudTeamKey | null =
    feud.controllingTeam === 'team1'
      ? 'team2'
      : feud.controllingTeam === 'team2'
      ? 'team1'
      : null;

  const teamName = (key: FeudTeamKey | null) => {
    if (key === 'team1') return feud.team1Name;
    if (key === 'team2') return feud.team2Name;
    return '';
  };

  // === FAST MONEY MODE (2-PLAYER OFFICIAL BONUS ROUND) ===
  if (feud.phase === 'fast-money') {
    const goalMet = fastMoneyTotals.combined >= feud.fastMoneyGoal;
    const p1Label = getPlayerLabel(feud.fastMoneyPlayer1Id, 'Player 1');
    const p2Label = getPlayerLabel(feud.fastMoneyPlayer2Id, 'Player 2');

    return (
      <div className="relative flex w-full flex-col items-center justify-center gap-2 px-4 py-1.5 select-none">
        {/* Header */}
        <div className="flex w-full max-w-6xl items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-lg shadow-[#F5C542]/30">
              <Zap className="h-6 w-6 fill-current" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-[0.25em] text-[#F5C542] uppercase">
                Family Feud • Official Fast Money
              </p>
              <h1 className="font-display text-xl font-black tracking-wide text-gold-gradient xl:text-2xl">
                {currentFastMoneySet.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-[#F5C542]/40 bg-[#070A1A]/85 px-3.5 py-1.5 text-xs font-extrabold uppercase text-[#FFE28A]">
            <span>Active:</span>
            <span className="rounded bg-[#F5C542] px-2 py-0.5 text-[#0B1026]">
              {feud.fastMoneyActivePlayer === 1 ? p1Label : p2Label}
            </span>
          </div>

          {/* 20s / 25s Countdown Clock */}
          <div
            className={`flex items-center gap-2 rounded-2xl border-2 px-4 py-1.5 shadow-2xl transition-all ${
              displaySeconds <= 5 && feud.fastMoneyTimerRunning
                ? 'border-[#E62E38] bg-[#C81D25]/25 text-[#FFE28A] animate-pulse'
                : 'border-[#F5C542]/60 bg-[#070A1A]/90 text-[#F5C542]'
            }`}
          >
            <Timer className="h-5 w-5" />
            <span className="font-mono-score text-3xl font-black leading-none xl:text-4xl">
              {String(displaySeconds).padStart(2, '0')}
            </span>
          </div>
        </div>

        {/* 2-Player 5-Row Scoreboard */}
        <div className="w-full max-w-6xl rounded-3xl border-2 border-[#F5C542]/65 bg-gradient-to-b from-[#141C3A]/95 to-[#070A1A]/98 p-3.5 shadow-[0_0_50px_rgba(245,197,66,0.2)]">
          {/* Column Headers */}
          <div className="mb-2 grid grid-cols-2 gap-3 px-1">
            <div className="flex items-center justify-between rounded-xl bg-[#0B1026] px-3 py-1.5 border border-[#F5C542]/30">
              <span className="truncate text-sm font-black text-[#FFE28A]">
                1️⃣ {p1Label} {feud.fastMoneyHideP1 && '(HIDDEN)'}
              </span>
              <span className="font-mono-score text-lg font-black text-[#F5C542]">
                {feud.fastMoneyHideP1 ? '??' : fastMoneyTotals.p1}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-[#0B1026] px-3 py-1.5 border border-[#25A168]/40">
              <span className="truncate text-sm font-black text-emerald-300">2️⃣ {p2Label}</span>
              <span className="font-mono-score text-lg font-black text-[#25A168]">
                {fastMoneyTotals.p2}
              </span>
            </div>
          </div>

          {/* 5 Rows */}
          <div className="flex flex-col gap-1.5">
            {feud.fastMoneyRows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-2 gap-3">
                {/* Player 1 Slot */}
                <div className="grid grid-cols-[1fr_68px] items-center gap-2 rounded-xl border border-[#F5C542]/25 bg-[#0B1026]/90 p-1">
                  <div className="flex h-10 items-center overflow-hidden rounded-lg bg-[#0F1736] px-3 border border-white/10">
                    {row.p1Revealed && !feud.fastMoneyHideP1 ? (
                      <span className="truncate text-base font-extrabold tracking-wide text-white uppercase xl:text-lg animate-strike-pop">
                        {row.p1Text || '—'}
                      </span>
                    ) : (
                      <span className="h-2 w-28 rounded-full bg-slate-700/60" />
                    )}
                  </div>
                  <div
                    className={`flex h-10 items-center justify-center rounded-lg border font-mono-score text-xl font-black ${
                      row.p1Revealed && !feud.fastMoneyHideP1
                        ? row.p1Points > 0
                          ? 'border-[#F5C542] bg-[#1B7A4E] text-[#FFE28A]'
                          : 'border-[#C81D25]/60 bg-[#C81D25]/30 text-red-200'
                        : 'border-white/10 bg-[#070A1A] text-slate-600'
                    }`}
                  >
                    {row.p1Revealed && !feud.fastMoneyHideP1 ? row.p1Points : '—'}
                  </div>
                </div>

                {/* Player 2 Slot */}
                <div className="grid grid-cols-[1fr_68px] items-center gap-2 rounded-xl border border-[#25A168]/25 bg-[#0B1026]/90 p-1">
                  <div className="flex h-10 items-center overflow-hidden rounded-lg bg-[#0F1736] px-3 border border-white/10">
                    {row.p2Revealed ? (
                      <span className="truncate text-base font-extrabold tracking-wide text-white uppercase xl:text-lg animate-strike-pop">
                        {row.p2Text || '—'}
                      </span>
                    ) : (
                      <span className="h-2 w-28 rounded-full bg-slate-700/60" />
                    )}
                  </div>
                  <div
                    className={`flex h-10 items-center justify-center rounded-lg border font-mono-score text-xl font-black ${
                      row.p2Revealed
                        ? row.p2Points > 0
                          ? 'border-[#F5C542] bg-[#1B7A4E] text-[#FFE28A]'
                          : 'border-[#C81D25]/60 bg-[#C81D25]/30 text-red-200'
                        : 'border-white/10 bg-[#070A1A] text-slate-600'
                    }`}
                  >
                    {row.p2Revealed ? row.p2Points : '—'}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Combined Total Bar */}
          <div className="mt-2.5 flex items-center justify-between rounded-2xl border-2 border-[#F5C542]/75 bg-gradient-to-r from-[#0B1026] via-[#18224A] to-[#0B1026] px-5 py-2">
            <div className="flex items-center gap-2.5">
              <Trophy
                className={`h-6 w-6 ${
                  goalMet ? 'text-[#F5C542] animate-bounce' : 'text-slate-400'
                }`}
              />
              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] text-slate-300 uppercase">
                  Fast Money Target: {feud.fastMoneyGoal} Points
                </p>
                <p className="text-sm font-black text-[#FFE28A]">
                  {goalMet
                    ? '🏆 GRAND CHAMPIONS! 200+ POINTS!'
                    : feud.fastMoneyHideP1
                    ? 'Player 1 answers hidden while Player 2 plays!'
                    : `${Math.max(0, feud.fastMoneyGoal - fastMoneyTotals.combined)} points to win`}
                </p>
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-xs font-bold tracking-widest text-slate-400 uppercase">
                TOTAL
              </span>
              <span
                className={`font-mono-score text-4xl font-black ${
                  goalMet ? 'text-[#25A168]' : 'text-[#F5C542]'
                }`}
              >
                {feud.fastMoneyHideP1 ? fastMoneyTotals.p2 : fastMoneyTotals.combined}
              </span>
            </div>
          </div>
        </div>

        {/* Duplicate Answer "UH-OH!" Overlay */}
        {showDuplicateBanner && (
          <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[2px]">
            <div className="flex items-center gap-4 rounded-3xl border-4 border-[#FFE28A] bg-gradient-to-b from-[#E62E38] to-[#991118] px-10 py-6 shadow-[0_0_80px_rgba(230,46,56,0.95)] animate-strike-pop">
              <AlertTriangle className="h-14 w-14 text-[#FFE28A]" />
              <div>
                <p className="font-display text-5xl font-black text-white">UH-OH!</p>
                <p className="text-lg font-extrabold tracking-widest text-[#FFE28A] uppercase">
                  Duplicate Answer — Try Again!
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // === SHARED DEDICATED TEAM ONE VS. TEAM TWO SCOREBOARD HEADER ===
  const team1Pct = Math.min(100, Math.round((feud.team1Score / feud.targetScore) * 100));
  const team2Pct = Math.min(100, Math.round((feud.team2Score / feud.targetScore) * 100));
  const team1Active =
    (feud.phase === 'play' && feud.controllingTeam === 'team1') ||
    (feud.phase === 'steal' && stealingTeamKey === 'team1') ||
    (feud.phase === 'faceoff' && feud.faceOffFirstTeam === 'team1') ||
    (feud.phase === 'play-or-pass' && feud.faceOffWinnerTeam === 'team1');
  const team2Active =
    (feud.phase === 'play' && feud.controllingTeam === 'team2') ||
    (feud.phase === 'steal' && stealingTeamKey === 'team2') ||
    (feud.phase === 'faceoff' && feud.faceOffFirstTeam === 'team2') ||
    (feud.phase === 'play-or-pass' && feud.faceOffWinnerTeam === 'team2');

  const renderTeamHeader = () => (
    <div className="grid w-full max-w-6xl grid-cols-[1fr_auto_1fr] items-center gap-3">
      {/* Team One Card */}
      <div
        className={`relative overflow-hidden rounded-2xl border-2 px-4 py-2 transition-all duration-300 ${
          team1Active
            ? 'border-[#FFE28A] bg-gradient-to-r from-[#C81D25]/45 via-[#192554]/90 to-[#0B1026]/95 shadow-[0_0_28px_rgba(245,197,66,0.4)]'
            : 'border-[#C81D25]/50 bg-[#070A1A]/85'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-black tracking-wide text-white uppercase md:text-base">
              🔴 {feud.team1Name}
            </p>
            <div className="mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#C81D25] to-[#F5C542] transition-all duration-500"
                style={{ width: `${team1Pct}%` }}
              />
            </div>
          </div>
          <span className="font-mono-score text-3xl font-black text-[#FFE28A] xl:text-4xl">
            {feud.team1Score}
          </span>
        </div>
      </div>

      {/* Center Round Bank + Multiplier + Strikes */}
      <div className="flex flex-col items-center gap-1">
        <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#F5C542] bg-gradient-to-b from-[#192554] to-[#080D24] px-6 py-1 shadow-[0_0_30px_rgba(245,197,66,0.3)]">
          <div className="text-center">
            <p className="text-[9px] font-extrabold tracking-[0.22em] text-[#FFE28A] uppercase">
              {feud.phase === 'sudden-death' ? 'SUDDEN DEATH' : `ROUND ${feud.roundNumber}`}
            </p>
            <p className="font-mono-score text-3xl font-black leading-none text-gold-gradient xl:text-4xl">
              {feud.roundBank}
            </p>
          </div>
          <span
            className={`rounded-lg px-2 py-0.5 font-mono-score text-xs font-black ${
              feud.multiplier === 3
                ? 'bg-[#C81D25] text-white'
                : feud.multiplier === 2
                ? 'bg-[#F5C542] text-[#0B1026]'
                : 'bg-white/10 text-[#FFE28A]'
            }`}
          >
            {feud.multiplier}×
          </span>
        </div>

        {/* Strikes Mini-Bar */}
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`flex h-5 w-5 items-center justify-center rounded border text-[11px] font-black transition-all ${
                feud.strikes >= n
                  ? 'border-[#FF5C63] bg-[#C81D25] text-white shadow-[0_0_10px_rgba(200,29,37,0.8)]'
                  : 'border-white/10 bg-[#070A1A]/70 text-slate-600'
              }`}
            >
              ✕
            </span>
          ))}
          <span className="ml-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Goal: {feud.targetScore}
          </span>
        </div>
      </div>

      {/* Team Two Card */}
      <div
        className={`relative overflow-hidden rounded-2xl border-2 px-4 py-2 transition-all duration-300 ${
          team2Active
            ? 'border-[#FFE28A] bg-gradient-to-l from-[#1B7A4E]/45 via-[#192554]/90 to-[#0B1026]/95 shadow-[0_0_28px_rgba(245,197,66,0.4)]'
            : 'border-[#1B7A4E]/50 bg-[#070A1A]/85'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="font-mono-score text-3xl font-black text-[#FFE28A] xl:text-4xl">
            {feud.team2Score}
          </span>
          <div className="min-w-0 text-right">
            <p className="truncate text-sm font-black tracking-wide text-white uppercase md:text-base">
              {feud.team2Name} 🟢
            </p>
            <div className="ml-auto mt-1 h-1.5 w-28 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#1B7A4E] to-[#F5C542] transition-all duration-500"
                style={{ width: `${team2Pct}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // === SETUP PHASE SHOWCASE ===
  if (feud.phase === 'setup') {
    const t1Players = feud.team1PlayerIds
      .map((id) => contestantById.get(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));
    const t2Players = feud.team2PlayerIds
      .map((id) => contestantById.get(id))
      .filter((c): c is NonNullable<typeof c> => Boolean(c));

    return (
      <div className="relative flex w-full flex-col items-center justify-center gap-3 px-4 py-2 select-none">
        {renderTeamHeader()}

        <div className="w-full max-w-5xl rounded-[1.75rem] border-4 border-[#F5C542] bg-gradient-to-b from-[#16204A] via-[#0B1230] to-[#070B1E] p-5 text-center shadow-[0_0_55px_rgba(245,197,66,0.22)]">
          <div className="mb-1 flex items-center justify-center gap-2 text-[#F5C542]">
            <Swords className="h-6 w-6" />
            <span className="text-xs font-black tracking-[0.28em] uppercase">
              Official TV Show Match • First to {feud.targetScore} Points Wins!
            </span>
          </div>
          <h2 className="font-display text-3xl font-black text-gold-gradient md:text-4xl">
            FAMILY FEUD FACE-OFF
          </h2>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Team One Roster */}
            <div className="rounded-2xl border-2 border-[#C81D25]/60 bg-[#0B1026]/90 p-4">
              <p className="mb-2.5 text-lg font-black text-white">🔴 {feud.team1Name}</p>
              {t1Players.length === 0 ? (
                <p className="text-xs italic text-slate-400">Host is assigning players...</p>
              ) : (
                <div className="flex flex-wrap justify-center gap-2">
                  {t1Players.map((p) => (
                    <span
                      key={p.id}
                      className="rounded-xl border border-[#C81D25]/50 bg-[#C81D25]/20 px-3 py-1.5 text-sm font-bold text-white"
                    >
                      {p.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Team Two Roster */}
            <div className="rounded-2xl border-2 border-[#1B7A4E]/60 bg-[#0B1026]/90 p-4">
              <p className="mb-2.5 text-lg font-black text-white">🟢 {feud.team2Name}</p>
              {t2Players.length === 0 ? (
                <p className="text-xs italic text-slate-400">Host is assigning players...</p>
              ) : (
                <div className="flex flex-wrap justify-center gap-2">
                  {t2Players.map((p) => (
                    <span
                      key={p.id}
                      className="rounded-xl border border-[#1B7A4E]/50 bg-[#1B7A4E]/20 px-3 py-1.5 text-sm font-bold text-white"
                    >
                      {p.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <p className="mt-4 text-xs font-bold tracking-[0.2em] text-slate-300 uppercase">
            Rounds 1–2: Single (1×) • Round 3: Double (2×) • Round 4: Triple (3×) • Bonus: Fast Money
          </p>
        </div>
      </div>
    );
  }

  // === TILE RENDERER ===
  const renderTile = (slotIdx: number, largeSingle = false) => {
    const answer = currentRound.answers[slotIdx];
    const isScored = feud.revealedIndices.includes(slotIdx);
    const isUnclaimed = feud.unclaimedRevealedIndices.includes(slotIdx);
    const isRevealed = isScored || isUnclaimed;

    if (!answer) {
      return (
        <div
          key={slotIdx}
          className="h-14 xl:h-17 rounded-xl border border-[#F5C542]/15 bg-[#070A1A]/75 shadow-inner flex items-center justify-center"
        >
          <div className="h-1.5 w-14 rounded-full bg-white/5" />
        </div>
      );
    }

    return (
      <div
        key={slotIdx}
        className={`perspective-1000 w-full ${largeSingle ? 'h-24 xl:h-28 max-w-2xl mx-auto' : 'h-14 xl:h-17'}`}
      >
        <div
          className={`relative h-full w-full transform-style-3d flip-transition ${
            isRevealed ? 'rotate-x-180' : ''
          }`}
        >
          {/* FRONT: Hidden Numbered Tile */}
          <div className="backface-hidden absolute inset-0 flex items-center justify-center rounded-xl border-2 border-[#F5C542]/70 bg-gradient-to-b from-[#1A2B6B] via-[#122052] to-[#0B1438] shadow-[inset_0_2px_12px_rgba(255,255,255,0.16),0_6px_18px_rgba(0,0,0,0.45)]">
            <div className="flex h-9 w-16 items-center justify-center rounded-full border-2 border-[#F5C542]/80 bg-gradient-to-b from-[#0E1842] to-[#070D28] shadow-inner">
              <span className="font-mono-score text-xl font-black text-[#FFE28A] drop-shadow xl:text-2xl">
                {largeSingle ? '#1' : slotIdx + 1}
              </span>
            </div>
          </div>

          {/* BACK: Revealed Answer + Point Badge */}
          <div
            className={`backface-hidden rotate-x-180 absolute inset-0 flex items-center justify-between overflow-hidden rounded-xl border-2 pl-4 pr-1.5 ${
              isUnclaimed && !isScored
                ? 'border-slate-400/50 bg-gradient-to-r from-[#1E293B] to-[#0F172A] opacity-85'
                : 'border-[#FFE28A] bg-gradient-to-r from-[#13295E] via-[#1D3E8A] to-[#13295E] shadow-[0_0_25px_rgba(245,197,66,0.35)]'
            }`}
          >
            <span
              className={`truncate pr-3 font-extrabold tracking-wide text-white uppercase drop-shadow ${
                largeSingle ? 'text-2xl md:text-4xl' : 'text-base md:text-lg xl:text-2xl'
              }`}
            >
              {answer.text}
            </span>
            <div
              className={`flex shrink-0 items-center justify-center rounded-lg border-2 shadow-lg ${
                largeSingle ? 'h-16 w-22' : 'h-10 w-13 xl:h-13 xl:w-16'
              } ${
                isUnclaimed && !isScored
                  ? 'border-slate-400/40 bg-slate-700 text-slate-200'
                  : 'border-[#FFE28A]/80 bg-gradient-to-b from-[#F5C542] to-[#C8941A] text-[#0B1026]'
              }`}
            >
              <span
                className={`font-mono-score font-black ${
                  largeSingle ? 'text-3xl' : 'text-lg xl:text-2xl'
                }`}
              >
                {answer.points}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  };

  // === DYNAMIC LIVE PHASE BANNER ===
  const renderPhaseBanner = () => {
    if (feud.phase === 'faceoff' || feud.phase === 'sudden-death') {
      const p1 = getPlayerLabel(feud.faceOffTeam1PlayerId, feud.team1Name);
      const p2 = getPlayerLabel(feud.faceOffTeam2PlayerId, feud.team2Name);
      const isHidden = feud.faceOffQuestionState === 'hidden';
      const firstTeam = feud.faceOffFirstTeam;
      const isBothMissed =
        Boolean(firstTeam) && feud.faceOffFirstRank === -1 && feud.faceOffSecondRank === -1;
      const isRebuttal =
        Boolean(firstTeam) && feud.faceOffFirstRank !== null && !isBothMissed;
      const activeTeam: FeudTeamKey | null = isRebuttal
        ? firstTeam === 'team1'
          ? 'team2'
          : 'team1'
        : firstTeam;
      const activeName = activeTeam === 'team1' ? p1 : activeTeam === 'team2' ? p2 : null;

      let statusText = '• BUZZ IN!';
      let statusColor = 'text-emerald-300';
      if (isHidden) {
        statusText = '• GET READY!';
        statusColor = 'text-[#FFE28A]';
      } else if (isBothMissed) {
        statusText = '• BOTH MISSED — RE-ARM!';
        statusColor = 'text-amber-300';
      } else if (isRebuttal && activeName) {
        statusText = `• ${activeName.toUpperCase()}'S TURN TO ANSWER (${
          feud.faceOffFirstRank === -1 ? 'BEAT A MISS' : `BEAT #${(feud.faceOffFirstRank ?? 0) + 1}`
        })!`;
        statusColor = 'text-[#FFE28A] animate-pulse';
      } else if (activeName) {
        statusText = `• ${activeName.toUpperCase()} BUZZED!`;
        statusColor = 'text-[#25A168]';
      }

      return (
        <div className="flex flex-wrap items-center justify-center gap-3 rounded-full border-2 border-[#F5C542] bg-gradient-to-r from-[#141C3A] via-[#1E2E68] to-[#141C3A] px-6 py-1 shadow-[0_0_25px_rgba(245,197,66,0.3)]">
          <Mic className="h-4 w-4 text-[#F5C542]" />
          <span className="text-xs font-black tracking-[0.2em] text-[#FFE28A] uppercase">
            {feud.phase === 'sudden-death' ? '⚡ SUDDEN DEATH FACE-OFF:' : 'FACE-OFF:'}
          </span>
          <span
            className={`rounded-lg px-2.5 py-0.5 text-sm font-black ${
              activeTeam === 'team1'
                ? 'bg-[#F5C542] text-[#0B1026] animate-pulse'
                : 'bg-[#C81D25]/35 text-white'
            }`}
          >
            {p1}
          </span>
          <span className="text-xs font-black text-slate-300">VS</span>
          <span
            className={`rounded-lg px-2.5 py-0.5 text-sm font-black ${
              activeTeam === 'team2'
                ? 'bg-[#F5C542] text-[#0B1026] animate-pulse'
                : 'bg-[#1B7A4E]/35 text-white'
            }`}
          >
            {p2}
          </span>
          <span className={`text-xs font-black uppercase ${statusColor}`}>
            {statusText}
          </span>
        </div>
      );
    }

    if (feud.phase === 'play-or-pass') {
      return (
        <div className="flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-7 py-1 text-[#0B1026] shadow-[0_0_30px_rgba(245,197,66,0.6)] animate-pulse">
          <Crown className="h-5 w-5" />
          <span className="text-sm font-black tracking-[0.16em] uppercase md:text-base">
            {teamName(feud.faceOffWinnerTeam)} WON THE FACE-OFF — PLAY OR PASS?
          </span>
        </div>
      );
    }

    if (feud.phase === 'play') {
      return (
        <div className="flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-[#F5C542]/50 bg-[#070A1A]/85 px-5 py-1">
          <Users className="h-4 w-4 text-[#F5C542]" />
          <span className="text-xs font-extrabold tracking-widest text-slate-300 uppercase">
            In Control:
          </span>
          <span className="text-sm font-black text-[#FFE28A] uppercase">
            {teamName(feud.controllingTeam)}
          </span>
          {activePlayerUp && (
            <>
              <span className="text-slate-500">•</span>
              <span className="rounded-full bg-[#F5C542] px-3 py-0.5 text-xs font-black text-[#0B1026]">
                UP NOW: {activePlayerUp.name}
              </span>
            </>
          )}
        </div>
      );
    }

    if (feud.phase === 'steal') {
      return (
        <div className="flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#C81D25] via-[#E62E38] to-[#C81D25] px-7 py-1 shadow-[0_0_35px_rgba(200,29,37,0.85)] animate-pulse">
          <Flame className="h-5 w-5 text-[#FFE28A]" />
          <span className="text-sm font-black tracking-[0.16em] text-white uppercase md:text-base">
            ⚡ STEAL! {teamName(stealingTeamKey)} HUDDLE &amp; GIVE ONE ANSWER!
          </span>
          <Flame className="h-5 w-5 text-[#FFE28A]" />
        </div>
      );
    }

    if (feud.phase === 'round-end') {
      const champTeam: FeudTeamKey | null =
        matchWinnerTeam ??
        (feud.nightTotalAwarded
          ? feud.team2Score > feud.team1Score
            ? 'team2'
            : 'team1'
          : null);
      const isTie = feud.nightTotalAwarded && feud.team1Score === feud.team2Score;
      const champLabel = isTie
        ? `${feud.team1Name} & ${feud.team2Name} (TIE!)`
        : teamName(champTeam);

      return (
        <div className="flex items-center gap-2.5 rounded-full border-2 border-[#F5C542] bg-[#1B7A4E]/95 px-6 py-1 shadow-[0_0_28px_rgba(27,122,78,0.75)] animate-strike-pop">
          <Trophy className="h-5 w-5 shrink-0 text-[#FFE28A]" />
          <span className="text-xs font-black tracking-wide text-white uppercase md:text-sm">
            {champTeam
              ? state.funOnly
                ? `🎉 ${champLabel} WINS! (Fun Only Mode — No Night Points Added)`
                : `🏆 ${champLabel} WINS! +5 pts automatically added to each player's Game Night Total!`
              : feud.roundResultMessage || `${teamName(feud.roundWinnerTeam)} WINS THE ROUND!`}
          </span>
        </div>
      );
    }

    return null;
  };

  const leftSlots = [0, 1, 2, 3];
  const rightSlots = [4, 5, 6, 7];

  const isFaceOffOrSD = feud.phase === 'faceoff' || feud.phase === 'sudden-death';
  const isSpotlight = isFaceOffOrSD && feud.faceOffQuestionState === 'spotlight';
  const isQuestionHidden = isFaceOffOrSD && feud.faceOffQuestionState === 'hidden';

  if (isSpotlight) {
    const p1 = getPlayerLabel(feud.faceOffTeam1PlayerId, feud.team1Name);
    const p2 = getPlayerLabel(feud.faceOffTeam2PlayerId, feud.team2Name);

    return (
      <div className="relative flex w-full flex-col items-center justify-center gap-3 px-4 py-1.5 select-none">
        {renderTeamHeader()}

        {/* Giant Broadcast Spotlight Question Stage */}
        <div className="relative flex w-full max-w-6xl flex-col items-center justify-center overflow-hidden rounded-[2rem] border-4 border-[#FFE28A] bg-gradient-to-b from-[#1A2A6C] via-[#0E1845] to-[#070B22] px-8 py-8 text-center shadow-[0_0_80px_rgba(245,197,66,0.45),inset_0_0_40px_rgba(0,0,0,0.65)] animate-strike-pop xl:py-10">
          <div className="spotlight-beam spotlight-sweep absolute inset-0" />
          <div className="relative z-10 flex w-full flex-col items-center gap-4">
            {/* Pulsing BUZZ IN NOW Badge */}
            <div className="flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#C81D25] via-[#E62E38] to-[#C81D25] px-7 py-1.5 shadow-[0_0_35px_rgba(230,46,56,0.85)] animate-pulse">
              <Zap className="h-5 w-5 fill-current text-[#FFE28A]" />
              <span className="text-sm font-black tracking-[0.26em] text-white uppercase md:text-base">
                ⚡ BUZZ IN NOW!
              </span>
              <Zap className="h-5 w-5 fill-current text-[#FFE28A]" />
            </div>

            {/* 2 Face-Off Players */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="rounded-xl border border-[#C81D25]/70 bg-[#C81D25]/30 px-4 py-1 text-base font-black text-white md:text-lg">
                {p1}
              </span>
              <span className="text-sm font-black tracking-widest text-[#F5C542]">VS</span>
              <span className="rounded-xl border border-[#1B7A4E]/70 bg-[#1B7A4E]/30 px-4 py-1 text-base font-black text-white md:text-lg">
                {p2}
              </span>
            </div>

            {/* HUGE BOLD BLOCK-LETTER SURVEY QUESTION */}
            <h2 className="my-2 max-w-5xl text-3xl font-black leading-tight tracking-wide text-white uppercase drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] md:text-5xl xl:text-6xl">
              {currentRound.question}
            </h2>

            <p className="text-xs font-extrabold tracking-[0.25em] text-[#FFE28A]/90 uppercase">
              {feud.phase === 'sudden-death'
                ? 'SUDDEN DEATH • #1 ANSWER ONLY (3× TRIPLE POINTS)'
                : `ROUND ${feud.roundNumber} FACE-OFF • ${feud.multiplier}× POINTS`}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-2 px-4 py-1.5 select-none">
      {/* Dedicated Team One vs. Team Two Scoreboard Header */}
      {renderTeamHeader()}

      {/* Live Phase / Face-Off / Turn / Steal Banner */}
      {renderPhaseBanner()}

      {/* Survey Question Banner (Hidden until Host clicks Start in Face-Off / Sudden Death) */}
      <div className="w-full max-w-5xl text-center">
        {isQuestionHidden ? (
          <div className="mx-auto inline-flex items-center gap-2.5 rounded-2xl border border-[#F5C542]/45 bg-[#070A1A]/85 px-6 py-2 shadow-inner">
            <Sparkles className="h-5 w-5 text-[#F5C542] animate-pulse" />
            <span className="text-base font-black tracking-[0.2em] text-[#FFE28A] uppercase md:text-xl">
              GET READY — WAITING FOR HOST TO START
            </span>
            <Sparkles className="h-5 w-5 text-[#F5C542] animate-pulse" />
          </div>
        ) : (
          <h2 className="font-display text-lg font-bold leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)] md:text-2xl xl:text-3xl">
            “{currentRound.question}”
          </h2>
        )}
      </div>

      {/* Board: Sudden Death (#1 Only) vs Classic 2-Column 8-Slot Board */}
      {feud.phase === 'sudden-death' ? (
        <div className="w-full max-w-4xl rounded-[1.75rem] border-4 border-[#FFE28A] bg-gradient-to-b from-[#2A1748] via-[#121942] to-[#070B1E] p-6 text-center shadow-[0_0_60px_rgba(245,197,66,0.35)]">
          <div className="mb-3 flex items-center justify-center gap-2 text-[#FFE28A]">
            <Sparkles className="h-5 w-5" />
            <span className="text-sm font-black tracking-[0.25em] uppercase">
              TOP #1 ANSWER ONLY • TRIPLE POINTS (3×)
            </span>
            <Sparkles className="h-5 w-5" />
          </div>
          {renderTile(0, true)}
        </div>
      ) : (
        <div className="w-full max-w-6xl rounded-[1.75rem] border-4 border-[#F5C542] bg-gradient-to-b from-[#16204A] via-[#0B1230] to-[#070B1E] p-3 shadow-[0_0_55px_rgba(245,197,66,0.22),inset_0_0_30px_rgba(0,0,0,0.65)] xl:p-4">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-3.5">
            <div className="flex flex-col gap-2">{leftSlots.map((idx) => renderTile(idx))}</div>
            <div className="flex flex-col gap-2">{rightSlots.map((idx) => renderTile(idx))}</div>
          </div>
        </div>
      )}

      {/* Giant Animated Red X / XX / XXX Strike Overlay */}
      {visibleStrikeCount > 0 && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-[2px]">
          <div className="flex items-center gap-5 animate-strike-pop">
            {Array.from({ length: visibleStrikeCount }).map((_, i) => (
              <div
                key={i}
                className="flex h-40 w-40 items-center justify-center rounded-3xl border-[8px] border-[#FFE28A] bg-gradient-to-b from-[#E62E38] to-[#991118] shadow-[0_0_80px_rgba(230,46,56,0.95)] md:h-52 md:w-52"
              >
                <span className="text-[7rem] font-black leading-none text-white drop-shadow-[0_8px_16px_rgba(0,0,0,0.6)] md:text-[9rem]">
                  ✕
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
