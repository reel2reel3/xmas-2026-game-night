import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import type { Difficulty, ThemeFilter } from '../types/game';
import { TWO_TRUTHS_ITEMS } from '../data/partyExtras';
import { SUDDEN_DEATH_TWO_TRUTHS } from '../data/suddenDeath';
import { getSelectedPackItemIds } from '../data/gamePacks';
import {
  DEFAULT_TWO_TRUTHS_DATA,
  type GameViewProps,
  type TwoTruthsData,
} from './TwoTruthsTV';
import { readUniversalMatch } from '../components/UniversalMatchHostBar';
import { getNextTeamTurnPatch, type TeamTurnData } from '../lib/teamTurnHelper';

const NUMBERS = ['1', '2', '3'] as const;

export const TwoTruthsHost: React.FC<GameViewProps> = ({
  state,
  updateState,
  updateGameData,
  playSfx,
  triggerConfetti,
  awardNightPoints,
}) => {
  const data: TwoTruthsData = {
    ...DEFAULT_TWO_TRUTHS_DATA,
    ...(state.gameData?.twoTruths || {}),
  };

  const [hostReveal, setHostReveal] = useState(false);

  const patchData = (patch: Partial<TwoTruthsData>) => {
    updateGameData({
      twoTruths: {
        ...data,
        ...patch,
      },
    });
  };

  const selectedPackItemIds = getSelectedPackItemIds(state.gameData, 'two-truths');

  const filteredItems = useMemo(() => {
    if (selectedPackItemIds) {
      const byId = new Map(TWO_TRUTHS_ITEMS.map((i) => [i.id, i]));
      return selectedPackItemIds
        .map((id) => byId.get(id))
        .filter((i): i is (typeof TWO_TRUTHS_ITEMS)[number] => Boolean(i));
    }
    return TWO_TRUTHS_ITEMS.filter((item) => {
      const themeOk = data.themeFilter === 'all' || item.theme === data.themeFilter;
      const diffOk =
        data.difficultyFilter === 'all' || item.difficulty === data.difficultyFilter;
      return themeOk && diffOk;
    });
  }, [selectedPackItemIds, data.themeFilter, data.difficultyFilter]);

  const currentIndex = useMemo(() => {
    const idx = filteredItems.findIndex((item) => item.id === data.currentId);
    return idx >= 0 ? idx : 0;
  }, [filteredItems, data.currentId]);

  const currentItem =
    TWO_TRUTHS_ITEMS.find((i) => i.id === data.currentId) ??
    SUDDEN_DEATH_TWO_TRUTHS.find((i) => i.id === data.currentId) ??
    filteredItems[currentIndex];

  useEffect(() => {
    const isSd = SUDDEN_DEATH_TWO_TRUTHS.some((i) => i.id === data.currentId);
    if (
      !isSd &&
      filteredItems.length > 0 &&
      !filteredItems.some((item) => item.id === data.currentId)
    ) {
      patchData({
        currentId: filteredItems[0].id,
        statementsRevealed: false,
        revealed: false,
        selections: {},
      });
      setHostReveal(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredItems]);

  const loadItem = (id: string) => {
    setHostReveal(false);
    const match = state.gameData?.universalMatch?.['two-truths'];
    patchData({
      currentId: id,
      ...getNextTeamTurnPatch(match, data as TeamTurnData),
      statementsRevealed: false,
      revealed: false,
      selections: {},
    });
  };

  const handlePrev = () => {
    if (filteredItems.length === 0) return;
    loadItem(
      filteredItems[(currentIndex - 1 + filteredItems.length) % filteredItems.length].id
    );
  };

  const handleNext = () => {
    if (filteredItems.length === 0) return;
    loadItem(filteredItems[(currentIndex + 1) % filteredItems.length].id);
  };

  const handleRandom = () => {
    if (filteredItems.length <= 1) return;
    const others = filteredItems.filter((item) => item.id !== currentItem?.id);
    loadItem(others[Math.floor(Math.random() * others.length)].id);
  };

  const handleRevealLie = () => {
    if (data.revealed || !currentItem) return;

    const selections = data.selections || {};
    const systemGamesCount = Math.max(
      1,
      Math.floor(Number(state.defaultGamesCount ?? state.gameData?.defaultGamesCount ?? 1) || 1)
    );
    const match = readUniversalMatch(state.gameData, 'two-truths', systemGamesCount);

    const activeContestants = state.contestants.filter((c) => c.active !== false);
    const baseContestants =
      activeContestants.length > 0 ? activeContestants : state.contestants;
    const partIds = Array.isArray(match.participatingIds) ? match.participatingIds : [];
    const eligibleContestants = partIds.includes('__NONE__')
      ? []
      : partIds.length > 0
      ? baseContestants.filter((c) => partIds.includes(c.id))
      : baseContestants;

    const nextWins: Record<string, number> = { ...(match.wins || {}) };
    const correctContestantIds = new Set<string>();
    const tiedSet = new Set(match.tiedIds || []);
    const isTiebreak = Boolean(match.tiebreakerActive && tiedSet.size > 0);

    if (match.playerMode === 'teams') {
      const t1Allowed = !isTiebreak || tiedSet.has('team1');
      const t2Allowed = !isTiebreak || tiedSet.has('team2');
      let t1Correct = 0;
      let t2Correct = 0;
      for (const c of eligibleContestants) {
        if (selections[c.id] === currentItem.lieIndex) {
          if (match.team1Ids.includes(c.id) && t1Allowed) {
            t1Correct += 1;
            correctContestantIds.add(c.id);
          } else if (match.team2Ids.includes(c.id) && t2Allowed) {
            t2Correct += 1;
            correctContestantIds.add(c.id);
          }
        }
      }
      if (t1Correct > 0) nextWins.team1 = (nextWins.team1 ?? 0) + t1Correct;
      if (t2Correct > 0) nextWins.team2 = (nextWins.team2 ?? 0) + t2Correct;
    } else {
      for (const c of eligibleContestants) {
        const allowed = !isTiebreak || tiedSet.has(c.id);
        if (allowed && selections[c.id] === currentItem.lieIndex) {
          nextWins[c.id] = (nextWins[c.id] ?? 0) + 1;
          correctContestantIds.add(c.id);
        }
      }
    }

    const nextRounds = isTiebreak ? match.roundsCompleted : match.roundsCompleted + 1;
    let championName = match.championName;
    let nightPointsAwarded = match.nightPointsAwarded;
    let nextTiebreakerActive = Boolean(match.tiebreakerActive);
    let nextTiedIds: string[] = Array.isArray(match.tiedIds) ? match.tiedIds : [];
    let nextSuddenDeathRound = match.suddenDeathRound ?? 0;
    let completedPacks = Array.isArray(match.completedPackIds)
      ? match.completedPackIds
      : [];

    let pendingNightAward: { ids: string[]; pts: number } | null = null;

    if ((nextRounds >= match.packSize || isTiebreak) && !match.nightPointsAwarded) {
      let recipientIds: string[] = [];
      let isTie = false;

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
          isTie = true;
          nextTiedIds = ['team1', 'team2'];
        }
      } else {
        const pool = isTiebreak
          ? eligibleContestants.filter((c) => tiedSet.has(c.id))
          : eligibleContestants;
        const maxW = Math.max(0, ...pool.map((c) => nextWins[c.id] ?? 0));
        const winners = pool.filter((c) => (nextWins[c.id] ?? 0) === maxW);
        if (winners.length === 1 && maxW > 0) {
          championName = winners[0].name;
          recipientIds = [winners[0].id];
        } else {
          isTie = true;
          nextTiedIds = (winners.length > 0 ? winners : eligibleContestants).map((w) => w.id);
        }
      }

      if (isTie && nextTiedIds.length > 1) {
        nextTiebreakerActive = true;
        nextSuddenDeathRound += 1;
      } else {
        nextTiebreakerActive = false;
        nextTiedIds = [];
        const pts = Math.max(0, match.nightRewardPoints);
        if (!state.funOnly && pts > 0 && recipientIds.length > 0) {
          pendingNightAward = { ids: recipientIds, pts };
        }
        nightPointsAwarded = true;
        const selectedPacks = Array.isArray(match.selectedPackIds)
          ? match.selectedPackIds
          : [];
        if (selectedPacks.length > 0) {
          completedPacks = Array.from(new Set([...completedPacks, ...selectedPacks]));
        }
      }
    }

    const isFunOnly = Boolean(state.funOnly);
    const hasPack = Boolean(state.activePack && !state.activePack.completed);
    const nextContestants =
      correctContestantIds.size > 0
        ? state.contestants.map((c) =>
            correctContestantIds.has(c.id)
              ? {
                  ...c,
                  score: c.score + 1,
                  packScore:
                    !isFunOnly && hasPack ? (c.packScore ?? 0) + 1 : c.packScore ?? 0,
                }
              : c
          )
        : state.contestants;

    updateState({
      contestants: nextContestants,
      gameData: {
        ...(state.gameData || {}),
        twoTruths: {
          ...data,
          statementsRevealed: true,
          revealed: true,
        },
        universalMatch: {
          ...(state.gameData?.universalMatch || {}),
          'two-truths': {
            ...match,
            wins: nextWins,
            roundsCompleted: nextRounds,
            championName,
            nightPointsAwarded,
            tiebreakerActive: nextTiebreakerActive,
            tiedIds: nextTiedIds,
            suddenDeathRound: nextSuddenDeathRound,
            completedPackIds: completedPacks,
          },
        },
      },
    });
    if (pendingNightAward) {
      awardNightPoints?.(pendingNightAward.ids, pendingNightAward.pts);
    }
    playSfx('fanfare');
    triggerConfetti();
  };

  const lockedInCount = Object.keys(data.selections || {}).length;

  const showSecret = data.revealed || (!state.mirrorMode && hostReveal);

  return (
    <div className="flex flex-col gap-5 text-white">
      {/* Round Navigator & Statements Preview */}
      <div className="glass-panel gold-border-glow rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <span>
              Round{' '}
              <span className="font-mono-score font-bold text-[#F5C542]">
                {filteredItems.length > 0 ? currentIndex + 1 : 0}
              </span>{' '}
              of{' '}
              <span className="font-mono-score font-bold text-white">
                {filteredItems.length}
              </span>
            </span>
            {currentItem && (
              <span className="rounded-md bg-white/10 px-2 py-0.5 text-xs font-bold text-[#FFE28A]">
                {currentItem.topic}
              </span>
            )}
            {state.mirrorMode && !data.revealed && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C81D25]/30 px-2.5 py-0.5 text-[11px] font-bold text-rose-200">
                <EyeOff className="h-3 w-3" /> Mirror Mode
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!state.mirrorMode && !data.revealed && (
              <button
                type="button"
                onClick={() => setHostReveal((v) => !v)}
                className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  hostReveal
                    ? 'border-[#F5C542] bg-[#F5C542]/20 text-[#FFE28A]'
                    : 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/15'
                }`}
                title="Toggle Host-only answer spoiler (hide to play along!)"
              >
                {hostReveal ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" /> Hide Host Answer
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" /> Host Reveal
                  </>
                )}
              </button>
            )}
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

        {currentItem ? (
          <div className="space-y-2.5">
            {currentItem.statements.map((stmt, idx) => {
              const isLie = idx === currentItem.lieIndex;
              const highlightLie = showSecret && isLie;
              const highlightTruth = showSecret && !isLie;

              return (
                <div
                  key={idx}
                  className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-sm font-semibold transition ${
                    highlightLie
                      ? 'border-rose-400 bg-[#C81D25]/30 text-rose-100'
                      : highlightTruth
                      ? 'border-emerald-400/50 bg-[#1B7A4E]/20 text-emerald-100'
                      : 'border-white/10 bg-[#070A1A]/75 text-slate-200'
                  }`}
                >
                  <span
                    className={`font-mono-score flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black ${
                      highlightLie
                        ? 'bg-[#C81D25] text-white'
                        : highlightTruth
                        ? 'bg-emerald-400 text-[#0B1026]'
                        : 'bg-white/10 text-[#F5C542]'
                    }`}
                  >
                    {NUMBERS[idx]}
                  </span>
                  <span className="flex-1">{stmt}</span>
                  {highlightLie && (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#C81D25] px-2 py-0.5 text-[11px] font-black text-white uppercase">
                      <ShieldAlert className="h-3.5 w-3.5" /> LIE
                    </span>
                  )}
                  {highlightTruth && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-300" />
                  )}
                </div>
              );
            })}

            {showSecret ? (
              <div className="rounded-xl border border-[#F5C542]/25 bg-[#F5C542]/10 px-4 py-2.5 text-xs text-[#FFF4CC]">
                <span className="font-bold text-[#F5C542]">Explanation:</span>{' '}
                {currentItem.explanation}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-white/15 bg-white/5 px-4 py-2.5 text-center text-xs text-slate-400">
                {state.mirrorMode
                  ? 'Which statement is the lie is masked while Mirror Mode is on.'
                  : 'Lie is hidden so Host can play along — click "Host Reveal" above to peek.'}
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center text-slate-400">
            No rounds match the current filters.
          </div>
        )}
      </div>

      {/* Reveal Controls & Phone Picks Count */}
      <div className="glass-panel space-y-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-300">
          <span>
            {data.statementsRevealed
              ? 'Players pick #1, #2, or #3 on their phones'
              : 'Statements hidden on TV & Phones until you click Reveal'}
          </span>
          <span className="font-mono-score rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-emerald-200">
            {lockedInCount} Locked In
          </span>
        </div>

        {lockedInCount > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(data.selections || {}).map(([cid, pickIdx]) => {
              const name = state.contestants.find((c) => c.id === cid)?.name ?? cid;
              const isCorrect = currentItem && pickIdx === currentItem.lieIndex;
              return (
                <span
                  key={cid}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    data.revealed
                      ? isCorrect
                        ? 'border-emerald-400/60 bg-emerald-500/20 text-emerald-200'
                        : 'border-rose-400/40 bg-rose-500/15 text-rose-200'
                      : 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200'
                  }`}
                >
                  {name}
                  {data.revealed
                    ? ` → #${Number(pickIdx) + 1} ${isCorrect ? '✓ +1' : '✕'}`
                    : ' ✓'}
                </span>
              );
            })}
          </div>
        )}

        {!data.statementsRevealed ? (
          <button
            type="button"
            onClick={() => {
              patchData({ statementsRevealed: true });
              playSfx('reveal');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#1B7A4E] to-[#25A168] px-6 py-4 text-base font-black tracking-wide text-white shadow-lg transition hover:brightness-110"
          >
            <Eye className="h-5 w-5" /> REVEAL STATEMENTS TO TV &amp; PHONES
          </button>
        ) : (
          <button
            onClick={handleRevealLie}
            disabled={data.revealed}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C81D25] via-[#E62E38] to-[#C81D25] px-6 py-4 text-base font-black tracking-wide text-white shadow-[0_0_28px_rgba(200,29,37,0.45)] transition hover:brightness-110 disabled:opacity-50"
          >
            {data.revealed ? (
              <>
                <Sparkles className="h-5 w-5 text-[#FFE28A]" /> THE LIE HAS BEEN REVEALED
              </>
            ) : (
              <>
                <Eye className="h-5 w-5" /> REVEAL THE LIE &amp; SCORE!
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default TwoTruthsHost;
