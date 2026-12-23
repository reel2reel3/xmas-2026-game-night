export type GameId =
  | 'lobby'
  | 'scoreboard'
  | 'mystery-scene'
  | 'family-feud'
  | 'jeopardy'
  | 'wheel'
  | 'word-scramble'
  | 'emoji-rebus'
  | 'music-trivia'
  | 'price-year'
  | 'quick-fire'
  | 'five-second'
  | 'charades'
  | 'who-said-it'
  | 'scattergories'
  | 'two-truths'
  | 'kids-corner';

export type Difficulty = 'easy' | 'medium' | 'hard' | 'all';
export type ItemDifficulty = 'easy' | 'medium' | 'hard';

export type ThemeFilter = 'all' | 'christmas' | 'general';
export type ItemTheme = 'christmas' | 'general';

export type ClientRole = 'host' | 'tv' | 'buzzer';

export type ScoreboardTab =
  | 'single'
  | 'pack'
  | 'championship'
  | 'teams'
  | 'history'
  | 'awards';

export type ChampionshipSort = 'points' | 'trophies' | 'average';

export interface TeamGroup {
  id: string;
  name: string;
  emoji: string;
  color: string;
}

export const TEAM_HOUSES = [
  { name: 'Team Red', emoji: '🔴', color: '#C81D25' },
  { name: 'Team Green', emoji: '🟢', color: '#1B7A4E' },
  { name: 'Team Gold', emoji: '⭐', color: '#F5C542' },
  { name: 'Team Frost', emoji: '❄️', color: '#38BDF8' },
] as const;

export interface Contestant {
  id: string;
  name: string;
  score: number;
  packScore?: number;
  nightTotal: number;
  color: string;
  avatar: string;
  streak: number;
  active?: boolean;
  teamName?: string;
  gamesWon?: number;
  packsWon?: number;
  gamesPlayed?: number;
}

export interface GameScoreRecord {
  id: string;
  gameId: GameId;
  gameLabel: string;
  packId?: string;
  packName?: string;
  scores: Record<string, number>;
  winnerIds?: string[];
  timestamp: number;
}

export interface MiniSessionPack {
  id: string;
  name: string;
  targetGames: number; // 1, 2, 3, etc., or 0 for open-ended
  nightPointsWorth?: number; // Night points awarded to pack winner(s) upon completion (default 1)
  gamesCompleted: number;
  playlist: GameId[];
  completed: boolean;
  winnerIds: string[];
  startedAt: number;
}

export interface CompletedPackRecord {
  id: string;
  name: string;
  targetGames: number;
  gamesPlayed: number;
  scores: Record<string, number>;
  winnerNames: string[];
  completedAt: number;
}

export interface BuzzerEvent {
  contestantId: string;
  contestantName: string;
  color: string;
  timestamp: number;
}

export type SoundEffect =
  | 'ding'
  | 'wrong'
  | 'strike'
  | 'drumroll'
  | 'fanfare'
  | 'tick'
  | 'tick-fast'
  | 'timer-end'
  | 'buzzer'
  | 'applause'
  | 'jingle'
  | 'wheel-tick'
  | 'reveal'
  | 'pop'
  | 'cheer'
  | 'boing';

export interface TimerState {
  running: boolean;
  secondsLeft: number;
  totalSeconds: number;
  visible?: boolean;
  expired?: boolean;
}

export interface GameState {
  roomCode: string;
  activeGame: GameId;
  mirrorMode: boolean;
  snowEnabled: boolean;
  soundMuted: boolean;
  showQR: boolean;
  contestants: Contestant[];
  gameHistory: GameScoreRecord[];
  activePack?: MiniSessionPack | null;
  completedPacks?: CompletedPackRecord[];
  customTeams?: TeamGroup[];
  scoreboardTab?: ScoreboardTab;
  championshipSort?: ChampionshipSort;
  showNightLeaderboard: boolean;
  showTeamRoster?: boolean;
  showScoreboard?: boolean;
  showRules: boolean;
  funOnly?: boolean;
  defaultGamesCount?: number;
  defaultNightPoints?: number;
  scoreDisplayMode: 'both' | 'game' | 'pack' | 'night';
  buzzerLocked: boolean;
  activeBuzzer: BuzzerEvent | null;
  buzzerQueue: BuzzerEvent[];
  allowedBuzzerIds?: string[];
  buzzerRestrictionLabel?: string;
  timer: TimerState;
  gameData: Record<string, any>;
  buzzInSoundUrl?: string;
  lastSfx: { sfx: SoundEffect; id: number } | null;
  confettiTrigger: number;
  stateVersion?: number;
}

// --- 1. Family Feud ---
export interface FeudAnswer {
  text: string;
  points: number;
}

export interface FeudRound {
  id: string;
  question: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
  answers: FeudAnswer[];
}

export interface FastMoneyQuestion {
  question: string;
  answers: FeudAnswer[];
}

export interface FastMoneySet {
  id: string;
  title: string;
  questions: FastMoneyQuestion[];
}

// --- 2. Jeopardy! ---
export interface JeopardyClue {
  value: 100 | 200 | 300 | 400 | 500;
  clue: string;
  answer: string;
  isDailyDouble?: boolean;
  isAudioClue?: boolean;
  audioQuery?: string;
  isVideoClue?: boolean;
  youtubeId?: string;
  startSeconds?: number;
  endSeconds?: number;
}

export interface JeopardyCategory {
  title: string;
  clues: JeopardyClue[];
}

export interface FinalJeopardy {
  category: string;
  clue: string;
  answer: string;
}

export interface JeopardyBoard {
  id: string;
  title: string;
  theme: ItemTheme;
  categories: JeopardyCategory[];
  finalJeopardy: FinalJeopardy;
}

// --- 3. Word Scramble & Emoji Puzzles ---
export interface WordScrambleItem {
  id: string;
  scrambled: string;
  answer: string;
  hint: string;
  category: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

export interface EmojiPuzzleItem {
  id: string;
  emojis: string;
  answer: string;
  hint: string;
  category: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

export interface WordPuzzleItem {
  id: string;
  mode?: 'scramble' | 'emoji';
  scrambled?: string;
  emojis?: string;
  answer: string;
  hint: string;
  category: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

// --- 4. Music Trivia (Name That Tune & Finish the Lyric) ---
export interface MelodyNote {
  note: string;
  duration: number;
}

export interface NameThatTuneItem {
  id: string;
  title: string;
  artist: string;
  year: number;
  hint: string;
  melody: MelodyNote[];
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

export interface FinishLyricItem {
  id: string;
  lyricPrompt: string;
  missingLyric: string;
  songTitle: string;
  artist: string;
  year: number;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

export interface MusicTriviaItem {
  id: string;
  mode?: 'tune' | 'lyric';
  title?: string;
  songTitle?: string;
  artist: string;
  year: number;
  hint?: string;
  melody?: MelodyNote[];
  lyricPrompt?: string;
  missingLyric?: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

// --- 5. Wheel of Fortune ---
export interface WheelPhrase {
  id: string;
  phrase: string;
  category: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

// --- 6. Price Is Right / Guess the Year ---
export interface PriceYearItem {
  id: string;
  mode: 'year' | 'price';
  title: string;
  subtitle: string;
  emoji: string;
  actualValue: number;
  unit: 'year' | 'usd';
  funFact: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

// --- 7. Quick-Fire Trivia ---
export interface QuickFireQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  category: string;
  explanation: string;
  theme: ItemTheme;
  difficulty: ItemDifficulty;
}

// --- Shared Constants & Helpers ---
export const CONTESTANT_COLORS = [
  '#C81D25', // Festive Crimson
  '#1B7A4E', // Holiday Emerald
  '#F5C542', // Warm Gold
  '#3B82F6', // Winter Sapphire
  '#A855F7', // Sugar Plum
  '#EC4899', // Berry Rose
  '#14B8A6', // Frosted Teal
  '#F97316', // Fireside Amber
] as const;

export const CONTESTANT_AVATARS = [
  '🎅', '🤶', '🦌', '⛄', '🎄', '⭐', '🔔', '🎁', '🍪', '🎿', '🎷', '👑',
] as const;

export const DEFAULT_CONTESTANTS: Contestant[] = [
  { id: 'team-1', name: 'Team North Pole', score: 0, packScore: 0, nightTotal: 0, color: '#C81D25', avatar: '🎅', streak: 0, active: true, teamName: 'Team Red', gamesWon: 0, packsWon: 0, gamesPlayed: 0 },
  { id: 'team-2', name: 'Team Evergreen', score: 0, packScore: 0, nightTotal: 0, color: '#1B7A4E', avatar: '🎄', streak: 0, active: true, teamName: 'Team Green', gamesWon: 0, packsWon: 0, gamesPlayed: 0 },
  { id: 'team-3', name: 'Team Starlight', score: 0, packScore: 0, nightTotal: 0, color: '#F5C542', avatar: '⭐', streak: 0, active: true, teamName: 'Team Gold', gamesWon: 0, packsWon: 0, gamesPlayed: 0 },
];

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function createInitialGameState(roomCode: string): GameState {
  return {
    roomCode: roomCode.toUpperCase(),
    activeGame: 'lobby',
    mirrorMode: false,
    snowEnabled: true,
    soundMuted: false,
    showQR: false,
    contestants: DEFAULT_CONTESTANTS.map((c) => ({ ...c })),
    gameHistory: [],
    activePack: null,
    completedPacks: [],
    customTeams: [],
    scoreboardTab: 'championship',
    championshipSort: 'points',
    showNightLeaderboard: false,
    showTeamRoster: false,
    showScoreboard: false,
    showRules: false,
    funOnly: false,
    defaultGamesCount: 1,
    defaultNightPoints: 1,
    scoreDisplayMode: 'both',
    buzzerLocked: false,
    activeBuzzer: null,
    buzzerQueue: [],
    allowedBuzzerIds: [],
    buzzerRestrictionLabel: '',
    timer: {
      running: false,
      secondsLeft: 0,
      totalSeconds: 0,
      visible: false,
      expired: false,
    },
    gameData: {},
    lastSfx: null,
    confettiTrigger: 0,
    stateVersion: 0,
  };
}
