import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Lightbulb,
  Shuffle,
  Sparkles,
  ThumbsUp,
  Trophy,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { WHO_SAID_IT_QUOTES } from '../data/partyExtras';
import { getSelectedPackItemIds } from '../data/gamePacks';
import { SUDDEN_DEATH_WHO_SAID_IT } from '../data/suddenDeath';
import { HostPlayToggle } from '../components/HostPlayToggle';
import {
  readUniversalMatch,
  type UniversalMatchData,
} from '../components/UniversalMatchHostBar';
import {
  DEFAULT_WHO_SAID_IT_DATA,
  type GameViewProps,
  type WhoSaidItData,
} from './WhoSaidItTV';

export const WhoSaidItHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardPoints,
  awardNightPoints,
}) => {
  const data: WhoSaidItData = {
    ...DEFAULT_WHO_SAID_IT_DATA,
    ...(state.gameData?.whoSaidIt || {}),
  };
  const [hostReveal, setHostReveal] = useState(false);

  const patchData = (patch: Partial<WhoSaidItData>) => {
    updateGameData({
      whoSaidIt: {
        ...data,
        ...patch,
      },
    });
  };

  const selectedPackItemIds = getSelectedPackItemIds(state.gameData, 'who-said-it');

  const filteredQuotes = useMemo(() => {
    if (selectedPackItemIds) {
      const byId = new Map(WHO_SAID_IT_QUOTES.map((q) => [q.id, q]));
      return selectedPackItemIds
        .map((id) => byId.get(id))
        .filter((q): q is (typeof WHO_SAID_IT_QUOTES)[number] => Boolean(q));
    }
    return WHO_SAID_IT_QUOTES.filter((q) => {
      const themeOk = data.themeFilter === 'all' || q.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || q.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [selectedPackItemIds, data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredQuotes.findIndex((q) => q.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredQuotes, data.currentId]);

  const currentQuote =
    SUDDEN_DEATH_WHO_SAID_IT.find((q) => q.id === data.currentId) ??
    filteredQuotes[currentIndex];

  useEffect(() => {
    const isSd = SUDDEN_DEATH_WHO_SAID_IT.some((q) => q.id === data.currentId);
    if (
      !isSd &&
      filteredQuotes.length > 0 &&
      !filteredQuotes.some((q) => q.id === data.currentId)
    ) {
      patchData({
        currentId: filteredQuotes[0].id,
        hintShown: false,
        revealed: false,
        guesses: {},
        answersRevealed: false,
        goodVotes: {},
        goodVotesLocked: {},
        roundScored: false,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredQuotes]);

  const loadQuote = (id: string) => {
    patchData({
      currentId: id,
      hintShown: false,
      revealed: false,
      guesses: {},
      answersRevealed: false,
      goodVotes: {},
      goodVotesLocked: {},
      roundScored: false,
    });
  };

  const handlePrev = () => {
    if (filteredQuotes.length === 0) return;
    loadQuote(
      filteredQuotes[(currentIndex - 1 + filteredQuotes.length) % filteredQuotes.length].id
    );
  };

  const handleNext = () => {
    if (filteredQuotes.length === 0) return;
    loadQuote(filteredQuotes[(currentIndex + 1) % filteredQuotes.length].id);
  };

  const handleRandom = () => {
    if (filteredQuotes.length <= 1) return;
    const others = filteredQuotes.filter((q) => q.id !== currentQuote?.id);
    loadQuote(others[Math.floor(Math.random() * others.length)].id);
  };

  const handleToggleHint = () => {
    const next = !data.hintShown;
    patchData({ hintShown: next });
    if (next) playSfx('reveal');
  };

  const handleReveal = () => {
    patchData({ revealed: true, answersRevealed: true });
    playSfx('fanfare');
    triggerConfetti();
  };

  const submittedEntries = Object.entries(data.guesses || {}).filter(
    ([, g]) => g.trim().length > 0
  );

  const toggleHostGoodVote = (cid: string) => {
    const next = { ...(data.goodVotes || {}) };
    next[cid] = !next[cid];
    patchData({ goodVotes: next });
  };

  const handleAwardAndNextRound = () => {
    if (data.roundScored) return;

    const systemGamesCount = Math.max(
      1,
      Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
    );
    const match = readUniversalMatch(state.gameData, 'who-said-it', systemGamesCount);
    const tiedSet = new Set(match.tiedIds || []);
    const isTiebreak = Boolean(match.tiebreakerActive && tiedSet.size > 0);

    const active = state.contestants.filter((c) => c.active !== false);
    const basePool = active.length > 0 ? active : state.contestants;
    const partIds = Array.isArray(match.participatingIds) ? match.participatingIds : [];
    const eligible = partIds.includes('__NONE__')
      ? []
      : partIds.length > 0
      ? basePool.filter((c) => partIds.includes(c.id))
      : basePool;

    const nextWins: Record<string, number> = { ...(match.wins || {}) };
    const goodVotes = data.goodVotes || {};

    for (const c of eligible) {
      if (!goodVotes[c.id]) continue;
      if (match.playerMode === 'teams') {
        if (match.team1Ids.includes(c.id) && (!isTiebreak || tiedSet.has('team1'))) {
          nextWins.team1 = (nextWins.team1 ?? 0) + 1;
          awardPoints(c.id, 1);
        } else if (match.team2Ids.includes(c.id) && (!isTiebreak || tiedSet.has('team2'))) {
          nextWins.team2 = (nextWins.team2 ?? 0) + 1;
          awardPoints(c.id, 1);
        }
      } else if (!isTiebreak || tiedSet.has(c.id)) {
        nextWins[c.id] = (nextWins[c.id] ?? 0) + 1;
        awardPoints(c.id, 1);
      }
    }

    const nextRounds = isTiebreak ? match.roundsCompleted : match.roundsCompleted + 1;
    let nextMatch: UniversalMatchData = {
      ...match,
      wins: nextWins,
      roundsCompleted: nextRounds,
      lockedOutIds: [],
    };

    let pendingNightAward: { ids: string[]; pts: number } | null = null;

    if ((nextRounds >= match.packSize || isTiebreak) && !match.nightPointsAwarded) {
      let championName = 'Draw';
      let recipientIds: string[] = [];
      let nextTied: string[] = [];

      if (match.playerMode === 'teams') {
        const t1 = nextWins.team1 ?? 0;
        const t2 = nextWins.team2 ?? 0;
        if (t1 > t2) {
          championName = match.team1Name;
          recipientIds = match.team1Ids;
        } else if (t2 > t1) {
          championName = match.team2Name;
          recipientIds = match.team2Ids;
        } else {
          nextTied = ['team1', 'team2'];
        }
      } else {
        const pool = isTiebreak ? eligible.filter((c) => tiedSet.has(c.id)) : eligible;
        const maxW = Math.max(0, ...pool.map((c) => nextWins[c.id] ?? 0));
        const winners = pool.filter((c) => (nextWins[c.id] ?? 0) === maxW);
        if (winners.length === 1 && maxW > 0) {
          championName = winners[0].name;
          recipientIds = [winners[0].id];
        } else {
          nextTied = (winners.length > 0 ? winners : eligible).map((w) => w.id);
        }
      }

      if (nextTied.length > 1) {
        nextMatch = {
          ...nextMatch,
          tiebreakerActive: true,
          tiedIds: nextTied,
          suddenDeathRound: (match.suddenDeathRound ?? 0) + 1,
        };
      } else {
        const pts = Math.max(0, match.nightRewardPoints);
        if (!state.funOnly && pts > 0 && recipientIds.length > 0) {
          pendingNightAward = { ids: recipientIds, pts };
        }
        const completedPacks = Array.isArray(match.completedPackIds) ? match.completedPackIds : [];
        const selectedPacks = Array.isArray(match.selectedPackIds) ? match.selectedPackIds : [];
        const nextCompletedPacks =
          selectedPacks.length > 0
            ? Array.from(new Set([...completedPacks, ...selectedPacks]))
            : completedPacks;
        nextMatch = {
          ...nextMatch,
          championName,
          nightPointsAwarded: true,
          tiebreakerActive: false,
          tiedIds: [],
          completedPackIds: nextCompletedPacks,
        };
      }
    }

    const isMatchDone = Boolean(nextMatch.nightPointsAwarded);
    const sdQuote = nextMatch.tiebreakerActive
      ? SUDDEN_DEATH_WHO_SAID_IT[
          Math.max(0, (nextMatch.suddenDeathRound ?? 1) - 1) %
            SUDDEN_DEATH_WHO_SAID_IT.length
        ]
      : null;
    const nextQuote =
      filteredQuotes.length > 0
        ? filteredQuotes[(currentIndex + 1) % filteredQuotes.length]
        : currentQuote;

    updateState({
      gameData: {
        ...(state.gameData || {}),
        whoSaidIt: isMatchDone
          ? {
              ...data,
              revealed: true,
              answersRevealed: true,
              roundScored: true,
            }
          : {
              ...data,
              currentId: sdQuote ? sdQuote.id : nextQuote?.id ?? data.currentId,
              hintShown: false,
              revealed: false,
              guesses: {},
              answersRevealed: false,
              goodVotes: {},
              goodVotesLocked: {},
              roundScored: false,
            },
        universalMatch: {
          ...(state.gameData?.universalMatch || {}),
          'who-said-it': nextMatch,
        },
      },
    });
    if (pendingNightAward) {
      awardNightPoints?.(pendingNightAward.ids, pendingNightAward.pts);
    }
    playSfx('fanfare');
    triggerConfetti();
  };

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Quote Navigator & Answer Preview */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <span>
              Quote{' '}
              <span className="font-mono-score font-bold text-[#F5C542]">
                {filteredQuotes.length > 0 ? currentIndex + 1 : 0}
              </span>{' '}
              of{' '}
              <span className="font-mono-score font-bold text-white">
                {filteredQuotes.length}
              </span>
            </span>
            {state.mirrorMode && !data.revealed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/30 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                <EyeOff className="h-3 w-3" /> Mirror Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            >
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <button
              onClick={handleRandom}
              className="flex items-center gap-1.5 rounded-xl border border-[#F5C542]/40 bg-[#F5C542]/15 px-3 py-2 text-sm font-semibold text-[#FFE28A] hover:bg-[#F5C542]/25"
            >
              <Shuffle className="h-4 w-4" /> Random
            </button>
            <button
              onClick={handleNext}
              className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-semibold hover:bg-white/15"
            >
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {currentQuote ? (
          <div className="space-y-3">
            <div className="rounded-xl border border-white/10 bg-[#070A1A]/75 p-4 text-lg font-bold italic text-white">
              &ldquo;{currentQuote.quote}&rdquo;
            </div>

            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-widest text-[#F5C542] uppercase">
                Host Answer Key
              </span>
              <HostPlayToggle hostReveal={hostReveal} onChange={setHostReveal} compact />
            </div>

            {state.mirrorMode && !data.revealed ? (
              <div className="rounded-xl border border-dashed border-white/15 bg-white/5 px-4 py-3 text-center text-xs text-slate-400">
                Secret character &amp; movie answer masked while Mirror Mode is on.
              </div>
            ) : !hostReveal && !data.revealed ? (
              <div className="rounded-xl border border-dashed border-emerald-400/30 bg-black/30 px-4 py-3 text-center text-xs font-semibold text-slate-400">
                Answer hidden — Host Play is ON (switch to Host Reveal to peek)
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-[#1B7A4E]/25 px-4 py-3">
                  <div>
                    <div className="text-[11px] font-bold tracking-wider text-emerald-300 uppercase">
                      Secret Answer
                    </div>
                    <div className="text-lg font-extrabold text-white">
                      {currentQuote.character}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-[#FFE28A]">
                      {currentQuote.source}
                    </div>
                    <div className="font-mono-score text-xs text-slate-300">
                      {currentQuote.year}
                    </div>
                  </div>
                </div>
                <div className="rounded-xl border border-[#F5C542]/25 bg-[#F5C542]/10 px-4 py-2 text-xs text-[#FFF4CC]">
                  <span className="font-bold text-[#F5C542]">Hint:</span> {currentQuote.hint}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No quotes match the current filters.
          </div>
        )}
      </div>

      {/* Phone Submissions & 👍 Voting */}
      <div className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold tracking-widest text-[#F5C542] uppercase">
              <Trophy className="h-4 w-4" /> Phone Answers &amp; Voting
            </div>
            <p className="mt-0.5 text-[11px] text-slate-400">
              Reveal answers on TV so everyone can vote Good/Bad, then players tap 👍 on their phones.
            </p>
          </div>
          <span className="font-mono-score rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-bold text-emerald-200">
            {submittedEntries.length} Submitted
          </span>
        </div>

        {submittedEntries.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-[#070A1A]/60 px-4 py-3 text-center text-xs text-slate-400">
            Waiting for players to submit their guesses on their phones...
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {submittedEntries.map(([cid, guess]) => {
              const name = state.contestants.find((c) => c.id === cid)?.name ?? 'Player';
              const isGood = Boolean(data.goodVotes?.[cid]);
              const isLocked = Boolean(data.goodVotesLocked?.[cid]);
              return (
                <button
                  key={cid}
                  type="button"
                  onClick={() => toggleHostGoodVote(cid)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    isGood
                      ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100'
                      : 'border-white/15 bg-[#070A1A]/75 text-slate-200 hover:border-white/30'
                  }`}
                >
                  <span className="text-[#FFE28A]">{name}:</span>
                  <span>{guess}</span>
                  <span
                    className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-black ${
                      isGood
                        ? 'bg-emerald-500 text-[#0B1026]'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    <ThumbsUp className="h-3 w-3" />
                    {isGood ? '+1' : '0'}
                  </span>
                  {isLocked && (
                    <span className="text-[10px] font-black text-emerald-300">✓</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        <div className="grid gap-2.5 sm:grid-cols-3">
          <button
            onClick={handleToggleHint}
            disabled={data.revealed}
            className="flex items-center justify-center gap-2 rounded-xl border border-amber-400/45 bg-amber-500/20 px-4 py-3 text-xs font-extrabold text-amber-200 transition hover:bg-amber-500/30 disabled:opacity-40"
          >
            <Lightbulb className="h-4 w-4" />
            {data.hintShown ? 'Hide Hint' : 'Show Hint on TV'}
          </button>

          <button
            type="button"
            onClick={() => {
              patchData({ answersRevealed: !data.answersRevealed });
              if (!data.answersRevealed) playSfx('reveal');
            }}
            disabled={submittedEntries.length === 0}
            className="flex items-center justify-center gap-2 rounded-xl border border-[#F5C542]/50 bg-[#F5C542]/15 px-4 py-3 text-xs font-black text-[#FFE28A] transition hover:bg-[#F5C542]/25 disabled:opacity-40"
          >
            <Eye className="h-4 w-4" />
            {data.answersRevealed ? 'Hide Answers on TV' : "Reveal Players' Answers"}
          </button>

          <button
            onClick={handleReveal}
            disabled={data.revealed}
            className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D99B1E] via-[#F5C542] to-[#D99B1E] px-4 py-3 text-xs font-black tracking-wide text-[#0B1026] shadow transition hover:brightness-110 disabled:opacity-50"
          >
            {data.revealed ? (
              <>
                <Sparkles className="h-4 w-4" /> QUOTE ANSWER REVEALED
              </>
            ) : (
              <>
                <Eye className="h-4 w-4" /> REVEAL QUOTE ANSWER
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={handleAwardAndNextRound}
          disabled={data.roundScored}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] px-6 py-3.5 text-sm font-black tracking-wide text-white shadow-lg transition hover:brightness-110 disabled:opacity-45"
        >
          <Check className="h-4 w-4" />
          {data.roundScored
            ? 'Round Points Awarded'
            : 'Go to Next Round & Award Points'}
        </button>
      </div>
    </div>
  );
};

export default WhoSaidItHost;
