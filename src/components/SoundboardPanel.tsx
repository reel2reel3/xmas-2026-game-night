import React, { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { SoundEffect } from '../types/game';
import {
  BUZZ_IN_OPTIONS,
  getActiveBuzzInSound,
  previewAudioUrl,
  setActiveBuzzInSound,
  unlockAudio,
} from '../lib/soundEngine';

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
    label: 'Sleigh Bells',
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

const KIDS_SOUNDBOARD_BUTTONS: SoundboardItem[] = [
  {
    sfx: 'pop',
    label: 'Pop!',
    emoji: '🫧',
    accent: 'hover:border-cyan-400/70 hover:bg-cyan-500/15 text-cyan-300',
  },
  {
    sfx: 'cheer',
    label: 'Yay!',
    emoji: '🎉',
    accent: 'hover:border-pink-400/70 hover:bg-pink-500/15 text-pink-300',
  },
  {
    sfx: 'boing',
    label: 'Boing',
    emoji: '🦘',
    accent: 'hover:border-lime-400/70 hover:bg-lime-500/15 text-lime-300',
  },
];

interface SoundboardPanelProps {
  onPlay: (sfx: SoundEffect) => void;
  muted?: boolean;
  onToggleMute?: () => void;
  selectedBuzzUrl?: string;
  onSelectBuzzSound?: (url: string) => void;
}

export const SoundboardPanel: React.FC<SoundboardPanelProps> = ({
  onPlay,
  muted = false,
  onToggleMute,
  selectedBuzzUrl: propSelectedBuzzUrl,
  onSelectBuzzSound,
}) => {
  const [activeKey, setActiveKey] = useState<SoundEffect | null>(null);
  const [showBuzzPicker, setShowBuzzPicker] = useState(false);
  const [previewingUrl, setPreviewingUrl] = useState<string | null>(null);
  const [localBuzzUrl, setLocalBuzzUrl] = useState<string>(() => getActiveBuzzInSound());
  const selectedBuzzUrl = propSelectedBuzzUrl || localBuzzUrl;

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

      {/* Kids & Reveal Fun SFX */}
      <div className="mt-2.5 border-t border-white/10 pt-2.5">
        <div className="mb-1.5 text-[10px] font-bold tracking-[0.16em] text-slate-400 uppercase">
          Kids &amp; Reveal SFX
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {KIDS_SOUNDBOARD_BUTTONS.map((item) => {
            const isPressed = activeKey === item.sfx;
            return (
              <button
                key={item.sfx}
                type="button"
                onClick={() => trigger(item.sfx)}
                className={`flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#0B1026]/80 px-2 py-2 text-xs font-bold transition duration-150 active:scale-95 ${
                  item.accent
                } ${isPressed ? 'scale-95 border-[#F5C542] bg-[#F5C542]/20' : ''}`}
              >
                <span className="text-sm leading-none">{item.emoji}</span>
                <span className="truncate text-slate-100">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
      {/* Buzz-In Sound Audition & Picker */}
      <div className="mt-2.5 border-t border-white/10 pt-2.5">
        <button
          type="button"
          onClick={() => setShowBuzzPicker((v) => !v)}
          className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-[#0B1026]/80 px-3 py-2 text-left text-[11px] font-bold text-slate-200 transition hover:border-[#F5C542]/50 hover:text-[#F5C542]"
        >
          <span>🔔 Buzz-In Sound Options (Listen &amp; Pick)</span>
          <span className="text-[10px] text-[#F5C542]">{showBuzzPicker ? 'Hide' : 'Open'}</span>
        </button>

        {showBuzzPicker && (
          <div className="mt-2 space-y-1.5">
            {BUZZ_IN_OPTIONS.map((opt) => {
              const isSelected = selectedBuzzUrl === opt.url;
              return (
                <div
                  key={opt.id}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                    isSelected
                      ? 'border-[#F5C542] bg-[#F5C542]/15 text-[#FFE28A]'
                      : 'border-white/10 bg-[#0B1026]/65 text-slate-200'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      previewAudioUrl(opt.url);
                      setPreviewingUrl(opt.url);
                      window.setTimeout(() => {
                        setPreviewingUrl((prev) => (prev === opt.url ? null : prev));
                      }, 900);
                    }}
                    className={`min-w-0 flex-1 text-left transition hover:text-white ${
                      previewingUrl === opt.url ? 'text-emerald-300' : ''
                    }`}
                    title="Click to listen"
                  >
                    <span className="block truncate font-bold">
                      {previewingUrl === opt.url ? '🔊 ' : '▶ '}
                      {opt.label}
                    </span>
                    <span className="block truncate text-[10px] text-slate-400">{opt.desc}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      unlockAudio();
                      setActiveBuzzInSound(opt.url);
                      setLocalBuzzUrl(opt.url);
                      onSelectBuzzSound?.(opt.url);
                      previewAudioUrl(opt.url);
                    }}
                    className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-black uppercase transition ${
                      isSelected
                        ? 'bg-[#F5C542] text-[#0B1026]'
                        : 'bg-white/10 text-slate-200 hover:bg-emerald-500/30 hover:text-emerald-200'
                    }`}
                  >
                    {isSelected ? 'Active' : 'Use'}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};

export default SoundboardPanel;
