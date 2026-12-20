import React from 'react';
import { Clapperboard, Sparkles } from 'lucide-react';

interface GetReadyCurtainProps {
  title: string;
  subtitle?: string;
}

export const GetReadyCurtain: React.FC<GetReadyCurtainProps> = ({ title, subtitle }) => (
  <div className="mx-auto flex w-full max-w-5xl flex-col items-center justify-center py-6">
    <div className="glass-panel gold-border-glow relative flex w-full flex-col items-center gap-4 overflow-hidden rounded-3xl px-6 py-10 text-center sm:py-14">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgba(245,197,66,0.30) 0%, rgba(200,29,37,0.12) 45%, transparent 72%)',
        }}
      />
      <div className="relative inline-flex items-center gap-2 rounded-full border border-[#F5C542]/50 bg-[#F5C542]/15 px-5 py-1.5 text-xs font-black tracking-[0.28em] text-[#F5C542] uppercase sm:text-sm">
        <Sparkles className="h-4 w-4" />
        Up Next • Get Ready!
        <Sparkles className="h-4 w-4" />
      </div>
      <h1 className="font-display text-gold-gradient relative text-5xl font-black tracking-tight sm:text-7xl">
        {title}
      </h1>
      {subtitle && (
        <p className="relative text-base font-medium text-slate-200 sm:text-xl">{subtitle}</p>
      )}
      <div className="relative mt-2 inline-flex animate-pulse items-center gap-2 rounded-full border border-emerald-400/50 bg-emerald-500/15 px-5 py-2 text-sm font-black text-emerald-200 sm:text-base">
        <Clapperboard className="h-5 w-5" />
        🎬 GAME STARTING SOON — EYES ON THE SCREEN!
      </div>
    </div>
  </div>
);

export default GetReadyCurtain;
