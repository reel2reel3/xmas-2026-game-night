import React, { useState } from 'react';
import {
  Check,
  Crown,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  BuzzerEvent,
  CONTESTANT_AVATARS,
  CONTESTANT_COLORS,
  Contestant,
  SoundEffect,
} from '../types/game';

interface ContestantManagerProps {
  contestants: Contestant[];
  onChange: (next: Contestant[]) => void;
  onAwardPoints?: (contestantId: string, delta: number) => void;
  playSfx?: (sfx: SoundEffect) => void;
  activeBuzzer?: BuzzerEvent | null;
}

export const ContestantManager: React.FC<ContestantManagerProps> = ({
  contestants,
  onChange,
  onAwardPoints,
  playSfx,
  activeBuzzer = null,
}) => {
  const [newName, setNewName] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [customDeltas, setCustomDeltas] = useState<Record<string, string>>({});
  const [confirmReset, setConfirmReset] = useState(false);

  const maxScore = contestants.length > 0 ? Math.max(...contestants.map((c) => c.score)) : 0;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;

    const idx = contestants.length;
    const nextContestant: Contestant = {
      id: `team-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      score: 0,
      color: CONTESTANT_COLORS[idx % CONTESTANT_COLORS.length],
      avatar: CONTESTANT_AVATARS[idx % CONTESTANT_AVATARS.length],
      streak: 0,
    };

    onChange([...contestants, nextContestant]);
    setNewName('');
  };

  const handleSeedDefaults = () => {
    onChange([
      {
        id: 'team-santa',
        name: 'Team Santa',
        score: 0,
        color: '#C81D25',
        avatar: '🎅',
        streak: 0,
      },
      {
        id: 'team-grinch',
        name: 'Team Grinch',
        score: 0,
        color: '#1B7A4E',
        avatar: '🎄',
        streak: 0,
      },
    ]);
  };

  const adjustScore = (id: string, delta: number) => {
    if (!delta) return;
    if (onAwardPoints) {
      onAwardPoints(id, delta);
    } else {
      onChange(
        contestants.map((c) => (c.id === id ? { ...c, score: c.score + delta } : c))
      );
    }
    if (playSfx) {
      playSfx(delta > 0 ? 'ding' : 'wrong');
    }
  };

  const handleCustomDelta = (id: string, sign: 1 | -1) => {
    const raw = parseInt(customDeltas[id] || '', 10);
    if (Number.isNaN(raw) || raw === 0) return;
    adjustScore(id, Math.abs(raw) * sign);
    setCustomDeltas((prev) => ({ ...prev, [id]: '' }));
  };

  const cycleAvatar = (id: string) => {
    onChange(
      contestants.map((c) => {
        if (c.id !== id) return c;
        const currIdx = CONTESTANT_AVATARS.indexOf(
          c.avatar as (typeof CONTESTANT_AVATARS)[number]
        );
        const nextAvatar = CONTESTANT_AVATARS[(currIdx + 1) % CONTESTANT_AVATARS.length];
        return { ...c, avatar: nextAvatar };
      })
    );
  };

  const cycleColor = (id: string) => {
    onChange(
      contestants.map((c) => {
        if (c.id !== id) return c;
        const currIdx = CONTESTANT_COLORS.indexOf(
          c.color as (typeof CONTESTANT_COLORS)[number]
        );
        const nextColor = CONTESTANT_COLORS[(currIdx + 1) % CONTESTANT_COLORS.length];
        return { ...c, color: nextColor };
      })
    );
  };

  const startEdit = (c: Contestant) => {
    setEditingId(c.id);
    setEditValue(c.name);
  };

  const saveEdit = () => {
    if (!editingId) return;
    const trimmed = editValue.trim();
    if (trimmed) {
      onChange(
        contestants.map((c) => (c.id === editingId ? { ...c, name: trimmed } : c))
      );
    }
    setEditingId(null);
    setEditValue('');
  };

  const handleDelete = (id: string) => {
    onChange(contestants.filter((c) => c.id !== id));
  };

  const handleResetScores = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      window.setTimeout(() => setConfirmReset(false), 3000);
      return;
    }
    onChange(contestants.map((c) => ({ ...c, score: 0, streak: 0 })));
    setConfirmReset(false);
  };

  return (
    <section className="glass-card rounded-2xl p-4">
      {/* Header */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-[#F5C542]" />
          <h3 className="text-xs font-black tracking-[0.18em] text-slate-200 uppercase">
            Teams &amp; Scores ({contestants.length})
          </h3>
        </div>
        {contestants.length > 0 && (
          <button
            type="button"
            onClick={handleResetScores}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
              confirmReset
                ? 'bg-rose-600 text-white'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            <RotateCcw className="h-3 w-3" />
            {confirmReset ? 'Confirm Reset?' : 'Reset Scores'}
          </button>
        )}
      </div>

      {/* Add Contestant Form */}
      <form onSubmit={handleAdd} className="mb-3 flex gap-2">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add team or player..."
          maxLength={24}
          className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B1026]/80 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-[#F5C542] focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-gradient-to-r from-[#F5C542] to-[#D99B1E] px-3 py-2 text-xs font-black text-[#0B1026] transition hover:brightness-110 active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </form>

      {/* Empty State */}
      {contestants.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-4 text-center">
          <p className="text-xs text-slate-400">No contestants yet.</p>
          <button
            type="button"
            onClick={handleSeedDefaults}
            className="mt-2 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-bold text-[#F5C542] transition hover:bg-white/15"
          >
            Seed Team Santa &amp; Team Grinch
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {contestants.map((c) => {
            const isLeader = maxScore > 0 && c.score === maxScore;
            const isBuzzed = activeBuzzer?.contestantId === c.id;
            const isEditing = editingId === c.id;

            return (
              <div
                key={c.id}
                style={{
                  borderColor: isBuzzed
                    ? c.color
                    : isLeader
                    ? 'rgba(245, 197, 66, 0.45)'
                    : 'rgba(255, 255, 255, 0.08)',
                }}
                className="rounded-xl border bg-[#0B1026]/75 p-2.5 transition"
              >
                {/* Row 1: Identity + Score */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => cycleAvatar(c.id)}
                      title="Click to change emoji avatar"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 text-lg transition hover:bg-white/15"
                    >
                      {c.avatar}
                    </button>
                    <button
                      type="button"
                      onClick={() => cycleColor(c.id)}
                      title="Click to change team color"
                      className="h-3.5 w-3.5 shrink-0 rounded-full ring-2 ring-white/20 transition hover:scale-125"
                      style={{ backgroundColor: c.color }}
                    />

                    {isEditing ? (
                      <div className="flex min-w-0 items-center gap-1">
                        <input
                          type="text"
                          value={editValue}
                          onChange={(e) => setEditValue(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') saveEdit();
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          maxLength={24}
                          className="w-24 rounded border border-[#F5C542] bg-[#0B1026] px-1.5 py-0.5 text-xs text-white focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="rounded p-0.5 text-emerald-400 hover:bg-white/10"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded p-0.5 text-slate-400 hover:bg-white/10"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex min-w-0 items-center gap-1">
                        {isLeader && (
                          <Crown className="h-3.5 w-3.5 shrink-0 text-[#F5C542]" />
                        )}
                        <span className="truncate text-xs font-bold text-white">
                          {c.name}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    <span className="font-mono-score text-sm font-black text-[#F5C542]">
                      {c.score.toLocaleString()}
                    </span>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => startEdit(c)}
                        title="Rename"
                        className="rounded p-1 text-slate-500 transition hover:bg-white/10 hover:text-slate-200"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      title="Remove team"
                      className="rounded p-1 text-slate-500 transition hover:bg-rose-500/20 hover:text-rose-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>

                {/* Row 2: Quick Score Buttons + Custom Delta */}
                <div className="mt-2 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => adjustScore(c.id, -50)}
                    className="rounded-lg bg-rose-500/15 px-2 py-1 text-[11px] font-bold text-rose-300 transition hover:bg-rose-500/30 active:scale-95"
                  >
                    -50
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustScore(c.id, 50)}
                    className="rounded-lg bg-emerald-500/15 px-2 py-1 text-[11px] font-bold text-emerald-300 transition hover:bg-emerald-500/30 active:scale-95"
                  >
                    +50
                  </button>
                  <button
                    type="button"
                    onClick={() => adjustScore(c.id, 100)}
                    className="rounded-lg bg-[#F5C542]/15 px-2 py-1 text-[11px] font-bold text-[#F5C542] transition hover:bg-[#F5C542]/30 active:scale-95"
                  >
                    +100
                  </button>

                  {/* Custom Delta */}
                  <div className="ml-auto flex items-center gap-1">
                    <input
                      type="number"
                      inputMode="numeric"
                      value={customDeltas[c.id] || ''}
                      onChange={(e) =>
                        setCustomDeltas((prev) => ({ ...prev, [c.id]: e.target.value }))
                      }
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCustomDelta(c.id, 1);
                      }}
                      placeholder="Pts"
                      className="font-mono-score w-14 rounded-lg border border-white/10 bg-[#070A1A] px-1.5 py-1 text-center text-[11px] text-white placeholder:text-slate-600 focus:border-[#F5C542] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => handleCustomDelta(c.id, 1)}
                      title="Add custom points"
                      className="rounded-lg bg-emerald-500/20 px-1.5 py-1 text-[11px] font-black text-emerald-300 hover:bg-emerald-500/35"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCustomDelta(c.id, -1)}
                      title="Subtract custom points"
                      className="rounded-lg bg-rose-500/20 px-1.5 py-1 text-[11px] font-black text-rose-300 hover:bg-rose-500/35"
                    >
                      -
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export default ContestantManager;
