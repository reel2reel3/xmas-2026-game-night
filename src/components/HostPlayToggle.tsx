import React from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface HostPlayToggleProps {
  hostReveal: boolean;
  onChange: (reveal: boolean) => void;
  compact?: boolean;
}

/**
 * Two-state pill toggle for Host Answer Key boxes.
 * Defaults to "Host Play" (answer blanked out so the host can play along).
 * Switching to "Host Reveal" shows the answer.
 */
export const HostPlayToggle: React.FC<HostPlayToggleProps> = ({
  hostReveal,
  onChange,
  compact = false,
}) => {
  const pad = compact ? 'px-2 py-1 text-[10px]' : 'px-2.5 py-1 text-[11px]';
  return (
    <div
      className="inline-flex items-center rounded-lg border border-white/15 bg-[#070A1A] p-0.5"
      role="group"
      aria-label="Host Answer Visibility"
    >
      <button
        type="button"
        onClick={() => onChange(false)}
        className={`inline-flex items-center gap-1 rounded-md font-black tracking-wide uppercase transition ${pad} ${
          !hostReveal
            ? 'bg-emerald-500 text-[#0B1026] shadow'
            : 'text-slate-300 hover:text-white'
        }`}
      >
        <EyeOff className="h-3 w-3" />
        Host Play
      </button>
      <button
        type="button"
        onClick={() => onChange(true)}
        className={`inline-flex items-center gap-1 rounded-md font-black tracking-wide uppercase transition ${pad} ${
          hostReveal
            ? 'bg-[#F5C542] text-[#0B1026] shadow'
            : 'text-slate-300 hover:text-white'
        }`}
      >
        <Eye className="h-3 w-3" />
        Host Reveal
      </button>
    </div>
  );
};
