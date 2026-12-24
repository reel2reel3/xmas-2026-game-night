import React, { useMemo } from 'react';
import { Check, Trophy } from 'lucide-react';
import type { GameId, GameState } from '../types/game';
import { TWO_TRUTHS_ITEMS } from '../data/partyExtras';
import { QUICK_FIRE_QUESTIONS } from '../data/quickFire';
import { SUDDEN_DEATH_QUICK_FIRE, SUDDEN_DEATH_TWO_TRUTHS } from '../data/suddenDeath';

interface TVContestantsPanelProps {
  state: GameState;
  gameId: GameId;
  title?: string;
}

export const TVContestantsPanel: React.FC<TVContestantsPanelProps> = ({
  state,
  gameId,
  title = 'Contestants',
}) => {
  const participatingIds = useMemo<string[]>(() => {
    const raw = state.gameData?.universalMatch?.[gameId]?.participatingIds;
    return Array.isArray(raw) ? raw : [];
  }, [state.gameData?.universalMatch, gameId]);

  const visibleContestants = useMemo(() => {
    const active = state.contestants.filter((c) => c.active !== false);
    const base = active.length > 0 ? active : state.contestants;
    if (participatingIds.includes('__NONE__')) return [];
    if (participatingIds.length > 0) {
      return base.filter((c) => participatingIds.includes(c.id));
    }
    return base;
  }, [state.contestants, participatingIds]);

  return (
    <div className="glass-panel col-span-5 flex flex-col justify-between rounded-3xl p-4">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-extrabold tracking-wider text-[#FFE28A] uppercase">
            <Trophy className="h-4 w-4 text-[#F5C542]" />
            {title}
          </h3>
          {state.activeBuzzer && (
            <span className="rounded-full bg-[#F5C542]/20 px-2.5 py-0.5 text-xs font-bold text-[#FFE28A]">
              🔔 {state.activeBuzzer.contestantName}
            </span>
          )}
        </div>

        <div
          className={`grid gap-2.5 ${
            visibleContestants.length > 4 ? 'grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {visibleContestants.map((c) => {
            const isBuzzed = state.activeBuzzer?.contestantId === c.id;
            const qIdx = state.buzzerQueue.findIndex((b) => b.contestantId === c.id);

            // Phone-pick status for simultaneous games (Two Truths, Quick-Fire, Who Said It)
            const isTwoTruths = gameId === 'two-truths';
            const isQuickFire = gameId === 'quick-fire';
            const isWhoSaidIt = gameId === 'who-said-it';
            const twoTruthsData = isTwoTruths ? state.gameData?.twoTruths : null;
            const quickFireData = isQuickFire ? state.gameData?.quickFire : null;
            const whoSaidItData = isWhoSaidIt ? state.gameData?.whoSaidIt : null;
            const whoGuess = isWhoSaidIt
              ? String(whoSaidItData?.guesses?.[c.id] ?? '').trim()
              : '';
            const whoGood = isWhoSaidIt && Boolean(whoSaidItData?.goodVotes?.[c.id]);
            const whoAnswersRevealed =
              isWhoSaidIt &&
              Boolean(whoSaidItData?.answersRevealed || whoSaidItData?.revealed);
            const phonePick: number | undefined = isTwoTruths
              ? twoTruthsData?.selections?.[c.id]
              : isQuickFire
              ? quickFireData?.selections?.[c.id]
              : undefined;
            const hasPhonePick = isWhoSaidIt ? whoGuess.length > 0 : typeof phonePick === 'number';
            const isRevealed = isTwoTruths
              ? Boolean(twoTruthsData?.revealed)
              : isQuickFire
              ? Boolean(quickFireData?.answerRevealed)
              : false;
            const isCorrectPick =
              isRevealed &&
              hasPhonePick &&
              (isTwoTruths
                ? phonePick ===
                  (TWO_TRUTHS_ITEMS.find((i) => i.id === twoTruthsData?.currentId)?.lieIndex ??
                    SUDDEN_DEATH_TWO_TRUTHS.find((i) => i.id === twoTruthsData?.currentId)
                      ?.lieIndex ??
                    -1)
                : phonePick ===
                  (QUICK_FIRE_QUESTIONS.find((q) => q.id === quickFireData?.currentId)
                    ?.correctIndex ??
                    SUDDEN_DEATH_QUICK_FIRE.find((q) => q.id === quickFireData?.currentId)
                      ?.correctIndex ??
                    -1));

            return (
              <div
                key={c.id}
                className={`relative flex items-center justify-between rounded-2xl border-2 px-3.5 py-2.5 transition-all duration-300 ${
                  isBuzzed
                    ? 'scale-[1.01] border-[#FFE28A] bg-gradient-to-r from-[#F5C542]/25 to-[#1B7A4E]/30 shadow-[0_0_20px_rgba(245,197,66,0.35)]'
                    : isRevealed && isCorrectPick
                    ? 'border-emerald-400/80 bg-emerald-500/15 shadow-[0_0_16px_rgba(52,211,153,0.25)]'
                    : hasPhonePick && !isRevealed
                    ? 'border-emerald-400/60 bg-emerald-500/10'
                    : 'border-white/10 bg-[#070A1A]/65'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="h-8 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: c.color }}
                  />
                  <div className="min-w-0 truncate text-base font-extrabold text-white">
                    {c.name}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {isWhoSaidIt ? (
                    whoAnswersRevealed ? (
                      hasPhonePick ? (
                        <div className="flex flex-col items-end gap-0.5">
                          <span className="max-w-[160px] truncate text-xs font-extrabold text-[#FFE28A]">
                            &ldquo;{whoGuess}&rdquo;
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-black ${
                              whoGood
                                ? 'bg-emerald-500 text-[#0B1026]'
                                : 'border border-white/15 bg-white/10 text-slate-300'
                            }`}
                          >
                            {whoGood ? '👍 +1 pt' : 'Submitted'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xs font-semibold italic text-slate-500">
                          No Answer
                        </span>
                      )
                    ) : hasPhonePick ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-black text-emerald-200">
                        <Check className="h-3.5 w-3.5" /> Locked In
                      </span>
                    ) : (
                      <span className="text-xs font-semibold italic text-slate-400">
                        Typing...
                      </span>
                    )
                  ) : isTwoTruths || isQuickFire ? (
                    isRevealed ? (
                      typeof phonePick === 'number' ? (
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-black ${
                            isCorrectPick
                              ? 'bg-emerald-500 text-[#0B1026]'
                              : 'border border-rose-400/40 bg-rose-500/20 text-rose-200'
                          }`}
                        >
                          {isTwoTruths
                            ? `#${phonePick + 1}`
                            : (['A', 'B', 'C', 'D'] as const)[phonePick]}
                          {isCorrectPick ? ' ✓ +1' : ' ✕'}
                        </span>
                      ) : (
                        <span className="text-xs font-semibold italic text-slate-500">
                          No Pick
                        </span>
                      )
                    ) : hasPhonePick ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/50 bg-emerald-500/20 px-2.5 py-0.5 text-xs font-black text-emerald-200">
                        <Check className="h-3.5 w-3.5" /> Locked In
                      </span>
                    ) : (
                      <span className="text-xs font-semibold italic text-slate-400">
                        {isTwoTruths && !twoTruthsData?.statementsRevealed
                          ? 'Ready...'
                          : 'Picking...'}
                      </span>
                    )
                  ) : isBuzzed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F5C542] px-2.5 py-0.5 text-xs font-black text-[#0B1026]">
                      🔔 BUZZED!
                    </span>
                  ) : qIdx > 0 ? (
                    <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-xs font-bold text-slate-200">
                      #{qIdx + 1}
                    </span>
                  ) : state.buzzerLocked ? (
                    <span className="text-xs font-semibold italic text-slate-500">
                      Locked
                    </span>
                  ) : (
                    <span className="text-xs font-semibold italic text-slate-400">
                      Ready...
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default TVContestantsPanel;
