import React, { useEffect, useState } from 'react';
import { BookOpen, Eye, EyeOff, Lightbulb, Sparkles, Trophy, Users, X } from 'lucide-react';
import { GAME_RULES } from '../data/gameRules';
import { GameId } from '../types/game';

const ORDERED_GAME_IDS: GameId[] = [
  'lobby',
  'family-feud',
  'jeopardy',
  'wheel',
  'mystery-scene',
  'word-scramble',
  'emoji-rebus',
  'music-trivia',
  'price-year',
  'quick-fire',
  'five-second',
  'charades',
  'who-said-it',
  'scattergories',
  'two-truths',
  'kids-corner',
];

interface RulesModalProps {
  isOpen: boolean;
  mode: 'host' | 'tv';
  activeGame: GameId;
  selectedGameId?: GameId;
  onSelectGame?: (gameId: GameId) => void;
  showRulesOnTV?: boolean;
  onToggleShowRulesOnTV?: () => void;
  onClose?: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({
  isOpen,
  mode,
  activeGame,
  selectedGameId,
  onSelectGame,
  showRulesOnTV = false,
  onToggleShowRulesOnTV,
  onClose,
}) => {
  const [localGame, setLocalGame] = useState<GameId>(selectedGameId || activeGame);

  useEffect(() => {
    if (isOpen) {
      setLocalGame(selectedGameId || activeGame);
    }
  }, [isOpen, selectedGameId, activeGame]);

  // Allow Escape key to close in both Host and TV modes
  useEffect(() => {
    if (!isOpen || !onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const effectiveSelected: GameId = selectedGameId || localGame;
  const targetId: GameId = mode === 'tv' ? selectedGameId || activeGame : effectiveSelected;
  const rule = GAME_RULES[targetId] || GAME_RULES.lobby;

  const handleSelectChange = (nextId: GameId) => {
    setLocalGame(nextId);
    onSelectGame?.(nextId);
  };

  if (mode === 'tv') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`How to Play ${rule.title}`}
        className="fixed inset-0 z-40 flex items-center justify-center bg-[#070A1A]/88 p-4 backdrop-blur-md sm:p-6"
        onClick={onClose}
      >
        {/* Warm Gold Ambient Spotlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-45"
          style={{
            background:
              'radial-gradient(circle at 50% 18%, rgba(245, 197, 66, 0.34) 0%, rgba(27, 122, 78, 0.14) 48%, transparent 74%)',
          }}
        />

        <div
          className="glass-panel gold-border-glow relative flex max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl p-6 shadow-2xl sm:p-8"
          onClick={(e) => e.stopPropagation()}
        >
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit Rules"
              className="absolute right-4 top-4 inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-200 transition hover:border-[#F5C542]/60 hover:bg-white/20 hover:text-white"
            >
              <X className="h-4 w-4" />
              <span>Exit</span>
            </button>
          )}

          {/* Header */}
          <div className="shrink-0 text-center">
            <div className="mb-1.5 inline-flex items-center gap-2 rounded-full border border-[#F5C542]/45 bg-[#F5C542]/15 px-4 py-1 text-xs font-black tracking-[0.24em] text-[#F5C542] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              How to Play
              <Sparkles className="h-3.5 w-3.5" />
            </div>
            <h2 className="font-display text-gold-gradient text-3xl font-black tracking-tight sm:text-5xl">
              {rule.title}
            </h2>
            <p className="mt-1.5 text-base font-medium text-slate-200 sm:text-lg">
              {rule.tagline}
            </p>
          </div>

          {/* Players & Scoring Pills */}
          <div className="mt-4 flex shrink-0 flex-wrap items-center justify-center gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/30 bg-sky-500/15 px-4 py-1.5 text-xs font-bold text-sky-200 sm:text-sm">
              <Users className="h-4 w-4 text-sky-300" />
              <span>{rule.players}</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#F5C542]/35 bg-[#F5C542]/15 px-4 py-1.5 text-xs font-bold text-amber-100 sm:text-sm">
              <Trophy className="h-4 w-4 text-[#F5C542]" />
              <span>{rule.scoring}</span>
            </div>
          </div>

          {/* 4 Couch-Readable Numbered Steps */}
          <ol className="mt-5 grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {rule.steps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3.5 rounded-2xl border border-white/12 bg-[#0B1026]/85 p-4"
              >
                <span className="font-mono-score flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#F5C542] to-[#D99B1E] text-lg font-black text-[#0B1026] shadow-md">
                  {idx + 1}
                </span>
                <p className="text-sm leading-snug font-semibold text-white sm:text-base">
                  {step}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    );
  }

  // Host Mode Modal
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Game Rules and How to Play"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#070A1A]/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="glass-panel gold-border-glow relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F5C542]/15 text-[#F5C542]">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-black text-white">
                How to Play &amp; Host Guide
              </h2>
              <p className="text-xs text-slate-400">
                Browse rules for any game or project the active game&apos;s rules onto the TV.
              </p>
            </div>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Rules Modal"
              className="rounded-full p-2 text-slate-400 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Game Selector Dropdown + TV Broadcast Toggle */}
        <div className="mt-3.5 flex shrink-0 flex-wrap items-center justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <label
              htmlFor="rules-game-select"
              className="shrink-0 text-[11px] font-black tracking-wider text-slate-400 uppercase"
            >
              Game:
            </label>
            <select
              id="rules-game-select"
              value={effectiveSelected}
              onChange={(e) => handleSelectChange(e.target.value as GameId)}
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#0B1026] px-3 py-2 text-xs font-bold text-white focus:border-[#F5C542] focus:outline-none"
            >
              {ORDERED_GAME_IDS.map((id) => (
                <option key={id} value={id}>
                  {GAME_RULES[id].title}
                  {id === activeGame ? ' (Active on TV)' : ''}
                </option>
              ))}
            </select>
          </div>

          {onToggleShowRulesOnTV && (
            <button
              type="button"
              onClick={onToggleShowRulesOnTV}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-black transition active:scale-95 ${
                showRulesOnTV
                  ? 'bg-[#C81D25] text-white shadow-lg shadow-[#C81D25]/35 hover:brightness-110'
                  : 'bg-gradient-to-r from-[#F5C542] to-[#D99B1E] text-[#0B1026] shadow-md hover:brightness-110'
              }`}
            >
              {showRulesOnTV ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              {showRulesOnTV ? 'Hide Rules on TV' : 'Show Rules on TV'}
            </button>
          )}
        </div>

        {/* Scrollable Rule Sheet Body */}
        <div className="mt-4 min-h-0 flex-1 space-y-3.5 overflow-y-auto pr-1">
          <div className="rounded-2xl border border-white/10 bg-[#0B1026]/80 p-4">
            <h3 className="font-display text-gold-gradient text-2xl font-black">
              {rule.title}
            </h3>
            <p className="mt-1 text-sm text-slate-300">{rule.tagline}</p>

            <div className="mt-3 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-200">
                <Users className="h-3.5 w-3.5" />
                {rule.players}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5C542]/30 bg-[#F5C542]/10 px-3 py-1 text-xs font-semibold text-amber-200">
                <Trophy className="h-3.5 w-3.5" />
                {rule.scoring}
              </span>
            </div>
          </div>

          <ol className="space-y-2">
            {rule.steps.map((step, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-white/10 bg-[#0B1026]/70 px-3.5 py-2.5"
              >
                <span className="font-mono-score flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#F5C542]/20 text-xs font-black text-[#F5C542]">
                  {idx + 1}
                </span>
                <span className="text-xs leading-relaxed text-slate-200 sm:text-sm">
                  {step}
                </span>
              </li>
            ))}
          </ol>

          {/* Host-Only Tip Callout */}
          <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 p-3.5">
            <div className="mb-1 flex items-center gap-1.5 text-[11px] font-black tracking-wider text-emerald-300 uppercase">
              <Lightbulb className="h-3.5 w-3.5" />
              Host Tip (Not Shown on TV)
            </div>
            <p className="text-xs leading-relaxed text-emerald-100/90 sm:text-sm">
              {rule.hostTip}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RulesModal;
