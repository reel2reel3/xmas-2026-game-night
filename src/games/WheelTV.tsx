import React, { useMemo } from 'react';
import { Sparkles, Trophy } from 'lucide-react';
import type { GameState, SoundEffect } from '../types/game';
import { WHEEL_OF_FORTUNE_PHRASES, type WheelPhrase } from '../data/wheelOfFortune';

export interface GameViewProps {
  state: GameState;
  updateState: (patch: Partial<GameState>) => void;
  updateGameData: (patch: Record<string, any>) => void;
  playSfx: (sfx: SoundEffect) => void;
  triggerConfetti: () => void;
  awardPoints: (contestantId: string, delta: number) => void;
  awardNightPoints?: (contestantIds: string[], delta: number) => void;
}

export type WheelMode = 'classic' | 'teams';

export interface WheelWedge {
  label: string;
  shortLabel: string;
  type: 'cash' | 'bankrupt' | 'lose-turn' | 'free-play';
  value: number;
  color: string;
  textColor: string;
}

export const WHEEL_WEDGES: WheelWedge[] = [
  { label: 'HOLIDAY $1500', shortLabel: '$1500 ★', type: 'cash', value: 1500, color: '#F5C542', textColor: '#0B1026' },
  { label: '$300', shortLabel: '$300', type: 'cash', value: 300, color: '#C81D25', textColor: '#FFFFFF' },
  { label: '$500', shortLabel: '$500', type: 'cash', value: 500, color: '#1B7A4E', textColor: '#FFFFFF' },
  { label: 'BANKRUPT', shortLabel: 'BANKRUPT', type: 'bankrupt', value: 0, color: '#111827', textColor: '#F87171' },
  { label: '$400', shortLabel: '$400', type: 'cash', value: 400, color: '#2563EB', textColor: '#FFFFFF' },
  { label: '$600', shortLabel: '$600', type: 'cash', value: 600, color: '#9333EA', textColor: '#FFFFFF' },
  { label: '$200', shortLabel: '$200', type: 'cash', value: 200, color: '#EA580C', textColor: '#FFFFFF' },
  { label: 'LOSE TURN', shortLabel: 'LOSE TURN', type: 'lose-turn', value: 0, color: '#E2E8F0', textColor: '#0F172A' },
  { label: '$800', shortLabel: '$800', type: 'cash', value: 800, color: '#0D9488', textColor: '#FFFFFF' },
  { label: '$100', shortLabel: '$100', type: 'cash', value: 100, color: '#DB2777', textColor: '#FFFFFF' },
  { label: '$1000', shortLabel: '$1000', type: 'cash', value: 1000, color: '#D97706', textColor: '#FFFFFF' },
  { label: 'FREE PLAY', shortLabel: 'FREE PLAY', type: 'free-play', value: 500, color: '#16A34A', textColor: '#FFFFFF' },
  { label: '$350', shortLabel: '$350', type: 'cash', value: 350, color: '#4F46E5', textColor: '#FFFFFF' },
  { label: '$700', shortLabel: '$700', type: 'cash', value: 700, color: '#DC2626', textColor: '#FFFFFF' },
  { label: '$250', shortLabel: '$250', type: 'cash', value: 250, color: '#0284C7', textColor: '#FFFFFF' },
  { label: '$900', shortLabel: '$900', type: 'cash', value: 900, color: '#7C3AED', textColor: '#FFFFFF' },
];

export const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

export interface WheelGameData {
  mode: WheelMode;
  phraseId: string;
  guessedLetters: string[];
  solved: boolean;
  wheelRotation: number;
  currentWedgeIndex: number | null;
  spinId: number;
  roundPot: number;
  lastGuessedLetter: string | null;
  lastGuessCount: number | null;

  // Optional 2-Team Alternating Mode
  team1Name: string;
  team2Name: string;
  team1Ids: string[];
  team2Ids: string[];
  team1Total: number;
  team2Total: number;
  nightPointsWorth?: number;
  team1RoundBank: number;
  team2RoundBank: number;
  activeTeam: 1 | 2;
  team1TurnIdx: number;
  team2TurnIdx: number;
  turnNotice: string | null;
  matchFinished: boolean;
  winnerBanner: string | null;
  nightPointsAwarded: boolean;
  puzzlesPerMatch: number;
  puzzlesCompleted: number;

  // Classic Mode turn order & rotation
  classicOrder: string[];
  classicTurnIdx: number;
  classicStarterIdx: number;
}

export function createDefaultWheelData(): WheelGameData {
  return {
    mode: 'classic',
    phraseId: WHEEL_OF_FORTUNE_PHRASES[0].id,
    guessedLetters: [],
    solved: false,
    wheelRotation: 0,
    currentWedgeIndex: null,
    spinId: 0,
    roundPot: 0,
    lastGuessedLetter: null,
    lastGuessCount: null,

    team1Name: 'Team One',
    team2Name: 'Team Two',
    team1Ids: [],
    team2Ids: [],
    team1Total: 0,
    team2Total: 0,
    team1RoundBank: 0,
    team2RoundBank: 0,
    activeTeam: 1,
    team1TurnIdx: 0,
    team2TurnIdx: 0,
    turnNotice: null,
    matchFinished: false,
    winnerBanner: null,
    nightPointsAwarded: false,
    puzzlesPerMatch: 1,
    puzzlesCompleted: 0,

    classicOrder: [],
    classicTurnIdx: 0,
    classicStarterIdx: 0,
  };
}

export function getWheelData(gameData: Record<string, any>): WheelGameData {
  const defaults = createDefaultWheelData();
  const raw = gameData?.wheel;
  if (!raw) return defaults;
  return {
    ...defaults,
    ...raw,
    guessedLetters: Array.isArray(raw.guessedLetters) ? raw.guessedLetters : [],
    team1Ids: Array.isArray(raw.team1Ids) ? raw.team1Ids : [],
    team2Ids: Array.isArray(raw.team2Ids) ? raw.team2Ids : [],
    classicOrder: Array.isArray(raw.classicOrder) ? raw.classicOrder : [],
    classicTurnIdx: typeof raw.classicTurnIdx === 'number' ? raw.classicTurnIdx : 0,
    classicStarterIdx: typeof raw.classicStarterIdx === 'number' ? raw.classicStarterIdx : 0,
    puzzlesPerMatch:
      typeof raw.puzzlesPerMatch === 'number' && raw.puzzlesPerMatch >= 1
        ? Math.floor(raw.puzzlesPerMatch)
        : 1,
    puzzlesCompleted:
      typeof raw.puzzlesCompleted === 'number' && raw.puzzlesCompleted >= 0
        ? Math.floor(raw.puzzlesCompleted)
        : 0,
  };
}

export function resolveClassicOrder(
  savedOrder: string[],
  contestantIds: string[]
): string[] {
  const validSet = new Set(contestantIds);
  const kept = savedOrder.filter((id) => validSet.has(id));
  const keptSet = new Set(kept);
  const missing = contestantIds.filter((id) => !keptSet.has(id));
  return [...kept, ...missing];
}

function wrapPhraseToRows(phrase: string, maxCols = 14): string[] {
  const words = phrase.toUpperCase().split(/\s+/).filter(Boolean);
  const rows: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxCols) {
      current += ' ' + word;
    } else {
      rows.push(current);
      current = word;
    }
  }
  if (current) rows.push(current);
  return rows;
}

const SLICE_DEG = 360 / WHEEL_WEDGES.length;

function polarToCartesian(cx: number, cy: number, r: number, angleDegFromTop: number) {
  const rad = ((angleDegFromTop - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function createWedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number) {
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, endDeg);
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y} Z`;
}

export const WheelTV: React.FC<GameViewProps> = ({ state }) => {
  const wheel = useMemo(() => getWheelData(state.gameData), [state.gameData]);

  const currentPhrase: WheelPhrase = useMemo(
    () =>
      WHEEL_OF_FORTUNE_PHRASES.find((p) => p.id === wheel.phraseId) ??
      WHEEL_OF_FORTUNE_PHRASES[0],
    [wheel.phraseId]
  );

  const contestantById = useMemo(
    () => new Map(state.contestants.map((c) => [c.id, c])),
    [state.contestants]
  );

  const activeT1Player = useMemo(() => {
    if (wheel.team1Ids.length === 0) return null;
    return contestantById.get(wheel.team1Ids[wheel.team1TurnIdx % wheel.team1Ids.length]) ?? null;
  }, [wheel.team1Ids, wheel.team1TurnIdx, contestantById]);

  const activeT2Player = useMemo(() => {
    if (wheel.team2Ids.length === 0) return null;
    return contestantById.get(wheel.team2Ids[wheel.team2TurnIdx % wheel.team2Ids.length]) ?? null;
  }, [wheel.team2Ids, wheel.team2TurnIdx, contestantById]);

  const phraseUpper = currentPhrase.phrase.toUpperCase();
  const rows = useMemo(() => wrapPhraseToRows(phraseUpper, 14), [phraseUpper]);
  const guessedSet = useMemo(() => new Set(wheel.guessedLetters), [wheel.guessedLetters]);

  const activeWedge =
    wheel.currentWedgeIndex !== null ? WHEEL_WEDGES[wheel.currentWedgeIndex] : null;

  const isTeamMode = wheel.mode === 'teams';

  const classicOrder = useMemo(
    () =>
      resolveClassicOrder(
        wheel.classicOrder,
        state.contestants.map((c) => c.id)
      ),
    [wheel.classicOrder, state.contestants]
  );

  const activeClassicPlayer = useMemo(() => {
    if (classicOrder.length === 0) return null;
    const id = classicOrder[wheel.classicTurnIdx % classicOrder.length];
    return contestantById.get(id) ?? null;
  }, [classicOrder, wheel.classicTurnIdx, contestantById]);

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-2 px-4 py-1 select-none">
      {/* === TOP BAR: TEAM MODE SCOREBOARD OR CLASSIC HEADER === */}
      {isTeamMode ? (
        <div className="grid w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3">
          {/* Team One Card */}
          <div
            className={`rounded-2xl border-2 px-3.5 py-1.5 transition-all duration-300 ${
              wheel.activeTeam === 1
                ? 'border-[#FFE28A] bg-gradient-to-r from-[#C81D25]/45 via-[#142568]/90 to-[#070A1A]/95 shadow-[0_0_24px_rgba(245,197,66,0.35)]'
                : 'border-[#C81D25]/45 bg-[#070A1A]/85'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-black text-white uppercase">
                    🔴 {wheel.team1Name}
                  </span>
                  {wheel.activeTeam === 1 && (
                    <span className="shrink-0 rounded bg-[#F5C542] px-1.5 py-0.5 text-[9px] font-black text-[#0B1026] uppercase">
                      ACTIVE TURN
                    </span>
                  )}
                </div>
                <p className="truncate text-[11px] font-bold text-[#FFE28A]">
                  {activeT1Player
                    ? `Up: ${activeT1Player.name}`
                    : 'Round Bank'}{' '}
                  • Bank: <span className="font-mono-score">${wheel.team1RoundBank}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-bold uppercase text-slate-400">Match</p>
                <p className="font-mono-score text-2xl font-black leading-none text-[#F5C542]">
                  ${wheel.team1Total}
                </p>
              </div>
            </div>
          </div>

          {/* Center Category & Current Spin */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-2 rounded-full border-2 border-[#F5C542] bg-gradient-to-r from-[#141C3A] via-[#1B2B5C] to-[#141C3A] px-5 py-1 shadow-[0_0_20px_rgba(245,197,66,0.28)]">
              <Sparkles className="h-4 w-4 text-[#F5C542]" />
              <span className="text-xs font-black tracking-[0.16em] text-[#FFE28A] uppercase md:text-sm">
                {currentPhrase.category}
              </span>
            </div>
            {activeWedge && (
              <span
                className="rounded-lg border border-[#FFE28A]/60 px-2.5 py-0.5 font-mono-score text-xs font-black"
                style={{ backgroundColor: activeWedge.color, color: activeWedge.textColor }}
              >
                Spin: {activeWedge.label}
              </span>
            )}
          </div>

          {/* Team Two Card */}
          <div
            className={`rounded-2xl border-2 px-3.5 py-1.5 transition-all duration-300 ${
              wheel.activeTeam === 2
                ? 'border-[#FFE28A] bg-gradient-to-l from-[#1B7A4E]/45 via-[#142568]/90 to-[#070A1A]/95 shadow-[0_0_24px_rgba(245,197,66,0.35)]'
                : 'border-[#1B7A4E]/45 bg-[#070A1A]/85'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-left">
                <p className="text-[9px] font-bold uppercase text-slate-400">Match</p>
                <p className="font-mono-score text-2xl font-black leading-none text-[#F5C542]">
                  ${wheel.team2Total}
                </p>
              </div>
              <div className="min-w-0 text-right">
                <div className="flex items-center justify-end gap-1.5">
                  {wheel.activeTeam === 2 && (
                    <span className="shrink-0 rounded bg-[#F5C542] px-1.5 py-0.5 text-[9px] font-black text-[#0B1026] uppercase">
                      ACTIVE TURN
                    </span>
                  )}
                  <span className="truncate text-sm font-black text-white uppercase">
                    {wheel.team2Name} 🟢
                  </span>
                </div>
                <p className="truncate text-[11px] font-bold text-emerald-300">
                  Bank: <span className="font-mono-score">${wheel.team2RoundBank}</span> •{' '}
                  {activeT2Player
                    ? `Up: ${activeT2Player.name}`
                    : 'Round Bank'}
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex w-full max-w-7xl flex-wrap items-center justify-between gap-2.5">
          <div>
            <p className="text-[10px] font-extrabold tracking-[0.26em] text-[#F5C542] uppercase">
              Holiday Spin Showcase
            </p>
            <h1 className="font-display text-xl font-black tracking-wide text-gold-gradient xl:text-2xl">
              WHEEL OF FORTUNE
            </h1>
          </div>

          {/* Category Ribbon */}
          <div className="flex items-center gap-2 rounded-full border-2 border-[#F5C542] bg-gradient-to-r from-[#141C3A] via-[#1B2B5C] to-[#141C3A] px-6 py-1.5 shadow-[0_0_25px_rgba(245,197,66,0.3)]">
            <Sparkles className="h-4 w-4 text-[#F5C542]" />
            <span className="text-sm font-black tracking-[0.18em] text-[#FFE28A] uppercase md:text-lg">
              {currentPhrase.category}
            </span>
          </div>

          {/* Spin Value, Active Turn & Round Pot */}
          <div className="flex items-center gap-2.5">
            {activeClassicPlayer && (
              <div className="rounded-xl border-2 border-[#FFE28A]/80 bg-gradient-to-b from-[#142568] to-[#070A1A] px-3.5 py-1.5 text-center shadow-[0_0_20px_rgba(245,197,66,0.3)]">
                <p className="text-[9px] font-extrabold tracking-widest text-[#FFE28A] uppercase">
                  Up to Spin
                </p>
                <p className="max-w-[140px] truncate text-sm font-black leading-tight text-white">
                  {activeClassicPlayer.avatar} {activeClassicPlayer.name}
                </p>
              </div>
            )}

            {activeWedge && (
              <div
                className="rounded-xl border-2 border-[#FFE28A]/80 px-3.5 py-1.5 text-center shadow-lg"
                style={{
                  backgroundColor: activeWedge.color,
                  color: activeWedge.textColor,
                }}
              >
                <p className="text-[9px] font-extrabold tracking-widest uppercase opacity-80">
                  Current Spin
                </p>
                <p className="font-mono-score text-base font-black leading-tight">
                  {activeWedge.label}
                </p>
              </div>
            )}

            <div className="rounded-xl border border-[#F5C542]/50 bg-[#070A1A]/90 px-3.5 py-1.5 text-center">
              <p className="text-[9px] font-bold tracking-widest text-slate-400 uppercase">
                Round Pot
              </p>
              <p className="font-mono-score text-lg font-black text-[#F5C542]">
                ${wheel.roundPot}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Match Champion Banner (Team Mode) */}
      {isTeamMode && wheel.matchFinished && wheel.winnerBanner && (
        <div className="flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-6 py-1 text-[#0B1026] shadow-[0_0_30px_rgba(245,197,66,0.65)] animate-strike-pop">
          <Trophy className="h-5 w-5 shrink-0" />
          <span className="text-xs font-black tracking-wide uppercase md:text-sm">
            {wheel.winnerBanner}
          </span>
        </div>
      )}

      {/* Main Content: Spinning SVG Wheel + Glowing Emerald/Gold Letter Board */}
      <div className="grid w-full max-w-7xl grid-cols-1 items-center gap-4 lg:grid-cols-[270px_1fr] xl:grid-cols-[320px_1fr]">
        {/* === LEFT: ANIMATED SVG PRIZE WHEEL === */}
        <div className="relative mx-auto flex flex-col items-center justify-center">
          {/* Top Pointer */}
          <div className="relative z-20 -mb-3.5 flex flex-col items-center">
            <div className="h-0 w-0 border-l-[13px] border-r-[13px] border-t-[24px] border-l-transparent border-r-transparent border-t-[#E62E38] drop-shadow-[0_4px_10px_rgba(0,0,0,0.8)]" />
            <div className="absolute -top-1.5 h-3 w-3 rounded-full border-2 border-[#0B1026] bg-[#F5C542]" />
          </div>

          {/* Wheel Container */}
          <div className="relative h-[245px] w-[245px] xl:h-[305px] xl:w-[305px]">
            <svg
              viewBox="0 0 360 360"
              className="h-full w-full drop-shadow-[0_12px_40px_rgba(0,0,0,0.75)]"
            >
              <circle
                cx="180"
                cy="180"
                r="176"
                fill="#070A1A"
                stroke="#F5C542"
                strokeWidth="6"
              />

              <g
                style={{
                  transform: `rotate(${wheel.wheelRotation}deg)`,
                  transformOrigin: '180px 180px',
                  transition: 'transform 4.2s cubic-bezier(0.12, 0.82, 0.18, 1)',
                }}
              >
                {WHEEL_WEDGES.map((wedge, idx) => {
                  const centerDeg = idx * SLICE_DEG;
                  const startDeg = centerDeg - SLICE_DEG / 2;
                  const endDeg = centerDeg + SLICE_DEG / 2;
                  const pathD = createWedgePath(180, 180, 166, startDeg, endDeg);

                  return (
                    <g key={idx}>
                      <path
                        d={pathD}
                        fill={wedge.color}
                        stroke="#F8FAFC"
                        strokeWidth="1.5"
                      />
                      <text
                        x="180"
                        y="46"
                        fill={wedge.textColor}
                        fontSize={wedge.shortLabel.length > 7 ? '9.5' : '11.5'}
                        fontWeight="900"
                        textAnchor="middle"
                        transform={`rotate(${centerDeg}, 180, 180)`}
                        style={{
                          fontFamily: 'var(--font-mono)',
                          letterSpacing: '0.03em',
                        }}
                      >
                        {wedge.shortLabel}
                      </text>
                    </g>
                  );
                })}

                {WHEEL_WEDGES.map((_, idx) => {
                  const pegPos = polarToCartesian(180, 180, 166, idx * SLICE_DEG - SLICE_DEG / 2);
                  return (
                    <circle
                      key={`peg-${idx}`}
                      cx={pegPos.x}
                      cy={pegPos.y}
                      r="3.2"
                      fill="#FFE28A"
                      stroke="#0B1026"
                      strokeWidth="1"
                    />
                  );
                })}
              </g>

              <circle
                cx="180"
                cy="180"
                r="34"
                fill="url(#hubGrad)"
                stroke="#FFE28A"
                strokeWidth="3"
              />
              <text
                x="180"
                y="186"
                fill="#0B1026"
                fontSize="16"
                fontWeight="900"
                textAnchor="middle"
              >
                ★
              </text>
              <defs>
                <radialGradient id="hubGrad" cx="35%" cy="35%" r="70%">
                  <stop offset="0%" stopColor="#FFF0B3" />
                  <stop offset="55%" stopColor="#F5C542" />
                  <stop offset="100%" stopColor="#B88014" />
                </radialGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* === RIGHT: CLASSIC EMERALD/GOLD LETTER BOARD === */}
        <div className="flex flex-col items-center gap-2.5">
          <div className="w-full rounded-[1.75rem] border-4 border-[#F5C542] bg-gradient-to-b from-[#135A39] via-[#0D422A] to-[#082A1B] p-3.5 shadow-[0_0_50px_rgba(27,122,78,0.45),inset_0_0_30px_rgba(0,0,0,0.65)] xl:p-5">
            <div className="flex flex-col items-center gap-2">
              {rows.map((row, rowIdx) => (
                <div key={rowIdx} className="flex flex-wrap justify-center gap-1.5">
                  {row.split('').map((ch, colIdx) => {
                    const isLetter = /[A-Z]/.test(ch);
                    if (!isLetter) {
                      return (
                        <div
                          key={colIdx}
                          className="h-10 w-6 md:h-11 md:w-7 xl:h-13 xl:w-9 rounded-lg bg-[#072215]/75 border border-[#1B7A4E]/40"
                        />
                      );
                    }
                    const isRevealed = wheel.solved || guessedSet.has(ch);

                    return (
                      <div
                        key={colIdx}
                        className="perspective-1000 h-10 w-8 md:h-11 md:w-9 xl:h-13 xl:w-11"
                      >
                        <div
                          className={`relative h-full w-full transform-style-3d flip-transition ${
                            isRevealed ? 'rotate-y-180' : ''
                          }`}
                        >
                          <div className="backface-hidden absolute inset-0 rounded-lg border-2 border-[#F5C542]/65 bg-gradient-to-b from-[#FFFDF5] to-[#E7DFC6] shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),0_4px_10px_rgba(0,0,0,0.45)]" />

                          <div className="backface-hidden rotate-y-180 absolute inset-0 flex items-center justify-center rounded-lg border-2 border-[#FFE28A] bg-gradient-to-b from-[#FFFFFF] via-[#FFF6D6] to-[#F5C542]/40 shadow-[0_0_18px_rgba(245,197,66,0.65)]">
                            <span className="font-mono-score text-xl font-black text-[#0B1026] md:text-2xl xl:text-3xl">
                              {ch}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>

          {/* Solved Banner / Team Turn Notice / Last Guess Feedback */}
          {wheel.solved ? (
            <div className="flex items-center gap-2.5 rounded-full border-2 border-[#FFE28A] bg-gradient-to-r from-[#1B7A4E] via-[#25A168] to-[#1B7A4E] px-6 py-1 shadow-[0_0_30px_rgba(37,161,104,0.75)] animate-strike-pop">
              <Trophy className="h-5 w-5 text-[#FFE28A]" />
              <span className="text-sm font-black tracking-widest text-white uppercase">
                {isTeamMode && wheel.turnNotice ? wheel.turnNotice : 'PUZZLE SOLVED!'}
              </span>
            </div>
          ) : wheel.turnNotice ? (
            <div className="rounded-full border border-[#F5C542]/50 bg-[#070A1A]/90 px-5 py-1 text-xs font-extrabold text-[#FFE28A] md:text-sm">
              {wheel.turnNotice}
            </div>
          ) : (
            wheel.lastGuessedLetter && (
              <div className="rounded-full border border-white/15 bg-[#070A1A]/85 px-5 py-1 text-xs font-bold text-slate-200 md:text-sm">
                Letter{' '}
                <span className="font-mono-score text-sm font-black text-[#F5C542] md:text-base">
                  {wheel.lastGuessedLetter}
                </span>
                :{' '}
                {wheel.lastGuessCount && wheel.lastGuessCount > 0 ? (
                  <span className="text-[#25A168]">
                    Found {wheel.lastGuessCount} {wheel.lastGuessCount === 1 ? 'time' : 'times'}!
                  </span>
                ) : (
                  <span className="text-red-400">Not in puzzle</span>
                )}
              </div>
            )
          )}

          {/* Used Letters Tray */}
          <div className="w-full rounded-2xl border border-white/10 bg-[#070A1A]/80 px-4 py-1.5">
            <div className="mb-1 flex items-center justify-between">
              <span className="text-[10px] font-bold tracking-[0.2em] text-slate-400 uppercase">
                Used Letters
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                {wheel.guessedLetters.length} called
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 min-h-[26px]">
              {wheel.guessedLetters.length === 0 ? (
                <span className="text-xs italic text-slate-500">No letters guessed yet</span>
              ) : (
                wheel.guessedLetters.map((letter) => {
                  const hit = phraseUpper.includes(letter);
                  return (
                    <span
                      key={letter}
                      className={`flex h-6 w-6 items-center justify-center rounded-md font-mono-score text-xs font-black ${
                        hit
                          ? 'bg-[#1B7A4E] text-white border border-[#25A168]'
                          : 'bg-[#C81D25]/30 text-red-300 border border-[#C81D25]/50 line-through'
                      }`}
                    >
                      {letter}
                    </span>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
