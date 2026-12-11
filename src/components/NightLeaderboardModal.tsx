import React from 'react';
import { X } from 'lucide-react';
import {
  ChampionshipSort,
  CompletedPackRecord,
  Contestant,
  GameId,
  GameScoreRecord,
  MiniSessionPack,
  ScoreboardTab,
  TeamGroup,
} from '../types/game';
import { FullScoreboardView } from './FullScoreboardView';

interface NightLeaderboardModalProps {
  isOpen: boolean;
  contestants: Contestant[];
  gameHistory: GameScoreRecord[];
  activePack?: MiniSessionPack | null;
  completedPacks?: CompletedPackRecord[];
  customTeams?: TeamGroup[];
  activeTab?: ScoreboardTab;
  championshipSort?: ChampionshipSort;
  onSelectTab?: (tab: ScoreboardTab) => void;
  onSelectSort?: (sort: ChampionshipSort) => void;
  onLaunchGame?: (gameId: GameId) => void;
  onClose?: () => void;
}

export const NightLeaderboardModal: React.FC<NightLeaderboardModalProps> = ({
  isOpen,
  contestants,
  gameHistory,
  activePack = null,
  completedPacks = [],
  customTeams = [],
  activeTab = 'championship',
  championshipSort = 'points',
  onSelectTab,
  onSelectSort,
  onLaunchGame,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Christmas Eve Grand Leaderboard"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A1A]/88 p-4 backdrop-blur-md sm:p-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgba(245, 197, 66, 0.35) 0%, rgba(200, 29, 37, 0.12) 45%, transparent 72%)',
        }}
      />

      <div className="relative max-h-[92dvh] w-full max-w-5xl overflow-y-auto">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Night Leaderboard"
            className="absolute right-4 top-4 z-10 rounded-full bg-white/10 p-2 text-slate-300 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        )}

        <FullScoreboardView
          contestants={contestants}
          gameHistory={gameHistory}
          activePack={activePack}
          completedPacks={completedPacks}
          customTeams={customTeams}
          activeTab={activeTab}
          championshipSort={championshipSort}
          onSelectTab={onSelectTab}
          onSelectSort={onSelectSort}
          onLaunchGame={onLaunchGame}
          interactive={Boolean(onSelectTab)}
        />
      </div>
    </div>
  );
};

export default NightLeaderboardModal;
