import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { SoundEffect } from '../types/game';
import { unlockAudio } from '../lib/soundEngine';

interface SoundboardItem {
  sfx: SoundEffect;
  label: string;
  emoji: string;
  accent: string;
}

const SOUNDBOARD_BUTTONS: SoundboardItem[] = [
  {
    sfx: 'ding',
    label: 'Ding!',
    emoji: '✨',
    accent: 'hover:border-emerald-400/70 hover:bg-emerald-500/15 text-emerald-300',
  },
  {
    sfx: 'wrong',
    label: 'Wrong',
    emoji: '😬',
    accent: 'hover:border-rose-400/70 hover:bg-rose-500/15 text-rose-300',
  },
  {
    sfx: 'strike',
    label: 'Strike X',
    emoji: '❌',
    accent: 'hover:border-red-500/80 hover:bg-red-600/20 text-red-400',
  },
  {
    sfx: 'drumroll',
    label: 'Drumroll',
    emoji: '🥁',
    accent: 'hover:border-amber-400/70 hover:bg-amber-500/15 text-amber-300',
  },
  {
    sfx: 'fanfare',
    label: 'Fanfare',
    emoji: '🎺',
    accent: 'hover:border-[#F5C542]/80 hover:bg-[#F5C542]/20 text-[#F5C542]',
  },
  {
    sfx: 'applause',
    label: 'Applause',
    emoji: '👏',
    accent: 'hover:border-sky-400/70 hover:bg-sky-500/15 text-sky-300',
  },
  {
    sfx: 'jingle',
    label: 'Jingle',
    emoji: '🔔',
    accent: 'hover:border-emerald-300/70 hover:bg-emerald-400/15 text-emerald-200',
  },
  {
    sfx: 'buzzer',
    label: 'Buzzer',
    emoji: '🚨',
    accent: 'hover:border-orange-400/70 hover:bg-orange-500/15 text-orange-300',
  },
];

interface SoundboardPanelProps {
  onPlay: (sfx: SoundEffect) => void;
  muted?: boolean;
  onToggleMute?: () => void;
}

export const SoundboardPanel: React.FC<SoundboardPanelProps> = ({
  onPlay,
  muted = false,
  onToggleMute,
}) => {
  const [activeKey, setActiveKey] = useState<SoundEffect | null>(null);

  const trigger = (sfx: SoundEffect) => {
    unlockAudio();
    onPlay(sfx);
    setActiveKey(sfx);
    window.setTimeout(() => {
      setActiveKey((prev) => (prev === sfx ? null : prev));
    }, 240);
  };

  return (
    <section className="glass-card rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Volume2 className="h-4 w-4 text-[#F5C542]" />
          <h3 className="text-xs font-black tracking-[0.18em] text-slate-200 uppercase">
            Studio Soundboard
          </h3>
        </div>
        {onToggleMute && (
          <button
            type="button"
            onClick={onToggleMute}
            className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
              muted
                ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30'
                : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
          >
            {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            {muted ? 'TV Muted' : 'Live TV SFX'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {SOUNDBOARD_BUTTONS.map((item) => {
          const isPressed = activeKey === item.sfx;
          return (
            <button
              key={item.sfx}
              type="button"
              onClick={() => trigger(item.sfx)}
              className={`flex items-center gap-2 rounded-xl border border-white/10 bg-[#0B1026]/80 px-3 py-2.5 text-left text-xs font-bold transition duration-150 active:scale-95 ${
                item.accent
              } ${isPressed ? 'scale-95 border-[#F5C542] bg-[#F5C542]/20' : ''}`}
            >
              <span className="text-base leading-none">{item.emoji}</span>
              <span className="truncate text-slate-100">{item.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default SoundboardPanel;
